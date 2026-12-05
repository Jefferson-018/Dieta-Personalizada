// src/components/Reminders.tsx
// Fase 2 — lembretes: próximo check-in semanal, horários das refeições
// e notificações locais do navegador.
//
// IMPORTANTE (e dito com clareza na tela): os lembretes só aparecem
// enquanto o app estiver aberto. Não há notificações push nem service
// worker neste app, então nada é enviado quando o app está fechado.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../services/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import {
  ArrowLeft, Bell, BellOff, CalendarCheck, Clock, Loader2, UtensilsCrossed,
} from 'lucide-react';
import { DietResult, ProgressEntry } from '../types';
import { User as FirebaseUser } from 'firebase/auth';
import { toDate } from '../utils/gamification';

interface RemindersProps {
  user: FirebaseUser | null;
  result: DietResult | null;
  onBack: () => void;
}

interface ReminderPrefs {
  checkin: boolean;
  meals: boolean;
}

const REMINDERS_KEY = 'dieta-reminders';
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

// Horários padrão quando o plano não traz horários próprios.
const DEFAULT_MEAL_TIMES: { label: string; time: string }[] = [
  { label: 'Café da manhã', time: '07:30' },
  { label: 'Almoço', time: '12:30' },
  { label: 'Lanche', time: '16:00' },
  { label: 'Jantar', time: '20:00' },
];

// Extrai "HH:MM" de um texto (ex.: "07:30" ou "Café da manhã - 07:30").
const parseTime = (text: string): string | null => {
  const m = text.match(/(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
};

const loadPrefs = (): ReminderPrefs => {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    if (!raw) return { checkin: true, meals: true };
    const parsed = JSON.parse(raw);
    return {
      checkin: parsed.checkin !== false,
      meals: parsed.meals !== false,
    };
  } catch {
    return { checkin: true, meals: true };
  }
};

const minutesOf = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

export const Reminders: React.FC<RemindersProps> = ({ user, result, onBack }) => {
  const [loading, setLoading] = useState(true);
  const [lastCheckin, setLastCheckin] = useState<Date | null>(null);
  const [prefs, setPrefs] = useState<ReminderPrefs>(loadPrefs);
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default',
  );
  const [notice, setNotice] = useState('');
  const timersRef = useRef<number[]>([]);

  // Horários das refeições: do plano, quando houver; senão, os padrões.
  const meals = useMemo(() => {
    if (result?.meals?.length) {
      const fromPlan = result.meals.map((meal, i) => ({
        label: meal.name,
        time: parseTime(meal.time) ?? DEFAULT_MEAL_TIMES[i]?.time ?? '08:00',
      }));
      return fromPlan.sort((a, b) => minutesOf(a.time) - minutesOf(b.time));
    }
    return DEFAULT_MEAL_TIMES;
  }, [result]);

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nextMealIndex = meals.findIndex((m) => minutesOf(m.time) > nowMinutes);

  // Próximo check-in: último registro + 7 dias.
  const nextCheckin = useMemo(() => {
    if (!lastCheckin) return null;
    return new Date(lastCheckin.getTime() + WEEK_MS);
  }, [lastCheckin]);

  const daysUntilCheckin = nextCheckin
    ? Math.max(0, Math.ceil((nextCheckin.getTime() - now.getTime()) / DAY_MS))
    : null;

  useEffect(() => {
    if (!user?.uid) { setLoading(false); return; }
    const fetchLast = async () => {
      setLoading(true);
      try {
        const snap = await getDocs(
          query(collection(db, 'progress'), where('userId', '==', user.uid)),
        );
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ProgressEntry));
        const dates = list
          .map((e) => toDate(e.date) ?? toDate(e.createdAt))
          .filter((d): d is Date => d !== null);
        if (dates.length > 0) setLastCheckin(new Date(Math.max(...dates.map((d) => d.getTime()))));
      } catch (e) {
        console.error('Erro ao buscar último check-in:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchLast();
  }, [user?.uid]);

  // Limpa os agendamentos ao sair da tela.
  useEffect(() => () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
  }, []);

  const savePrefs = (next: ReminderPrefs) => {
    setPrefs(next);
    try {
      localStorage.setItem(REMINDERS_KEY, JSON.stringify(next));
    } catch {
      // localStorage indisponível: a preferência só não é persistida.
    }
  };

  const scheduleLocal = (when: Date, title: string, body: string) => {
    const delay = when.getTime() - Date.now();
    if (delay <= 0 || delay > 7 * DAY_MS) return; // setTimeout não cobre prazos longos
    const id = window.setTimeout(() => {
      new Notification(title, { body });
    }, delay);
    timersRef.current.push(id);
  };

  const handleActivate = async () => {
    if (typeof Notification === 'undefined') {
      setNotice('Este navegador não suporta notificações.');
      return;
    }
    const resultPermission = await Notification.requestPermission();
    setPermission(resultPermission);
    if (resultPermission !== 'granted') {
      setNotice('Permissão negada. Ative as notificações nas configurações do navegador para receber os lembretes.');
      return;
    }

    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];

    if (prefs.meals && nextMealIndex >= 0) {
      const meal = meals[nextMealIndex];
      const [h, m] = meal.time.split(':').map(Number);
      const when = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m);
      scheduleLocal(when, `Hora de ${meal.label.toLowerCase()}`, `Está na hora de ${meal.label.toLowerCase()} — ${meal.time}.`);
    }
    if (prefs.checkin && nextCheckin) {
      scheduleLocal(nextCheckin, 'Check-in semanal', 'Está na hora do seu check-in semanal de peso e medidas.');
    }
    setNotice('Lembretes ativados. Eles aparecem enquanto o app estiver aberto nesta aba.');
  };

  const handleDeactivate = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    setNotice('Lembretes desativados nesta aba.');
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button onClick={onBack} aria-label="Voltar ao painel" className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white leading-tight flex items-center gap-2">
              <Bell size={22} className="text-emerald-400" /> Lembretes
            </h1>
            <p className="text-slate-400 text-sm">
              Check-in semanal e horários das suas refeições.
            </p>
          </div>
        </div>

        {/* Aviso honesto sobre o alcance dos lembretes */}
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4">
          <p className="text-sm text-amber-200 font-bold flex items-center gap-2">
            <Bell size={16} /> Como funcionam os lembretes
          </p>
          <p className="text-sm text-amber-200/80 mt-1">
            Os lembretes aparecem como notificação do navegador somente enquanto
            o app estiver aberto. Este app não tem notificações push nem service
            worker, então nenhum lembrete chega com o app fechado.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="animate-spin text-emerald-500" size={32} />
          </div>
        ) : (
          <>
            {/* Próximo check-in semanal */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h2 className="font-bold text-white flex items-center gap-2">
                <CalendarCheck size={18} className="text-emerald-400" /> Próximo check-in semanal
              </h2>
              {lastCheckin === null ? (
                <p className="text-sm text-slate-400 mt-3">
                  Faça seu primeiro check-in — registre seu peso e suas medidas
                  para começar o acompanhamento semanal.
                </p>
              ) : (
                <div className="mt-3">
                  <p className="text-sm text-slate-400">
                    Último check-in:{' '}
                    <span className="font-bold text-white">
                      {lastCheckin.toLocaleDateString('pt-BR')}
                    </span>
                  </p>
                  <p className="text-lg font-black text-white mt-2">
                    Próximo check-in:{' '}
                    <span className="text-emerald-400">
                      {nextCheckin?.toLocaleDateString('pt-BR')}
                    </span>
                  </p>
                  <p className="text-sm text-slate-400 mt-1">
                    {daysUntilCheckin === 0
                      ? 'O check-in é hoje.'
                      : daysUntilCheckin === 1
                        ? 'Falta 1 dia.'
                        : `Faltam ${daysUntilCheckin} dias.`}
                  </p>
                </div>
              )}
            </div>

            {/* Horários das refeições */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h2 className="font-bold text-white flex items-center gap-2">
                <UtensilsCrossed size={18} className="text-emerald-400" /> Horários das refeições
              </h2>
              {!result?.meals?.length && (
                <p className="text-xs text-slate-500 mt-1">
                  Você ainda não tem um plano gerado — mostrando os horários padrão.
                </p>
              )}
              <ul className="divide-y divide-slate-800 mt-3">
                {meals.map((meal, i) => {
                  const isNext = i === nextMealIndex;
                  return (
                    <li key={`${meal.label}-${meal.time}`} className="py-3 flex items-center justify-between gap-3">
                      <span className="flex items-center gap-3 text-sm">
                        <Clock size={16} className={isNext ? 'text-emerald-400' : 'text-slate-500'} />
                        <span className={isNext ? 'font-bold text-white' : 'text-slate-300'}>
                          {meal.label}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        {isNext && (
                          <span className="text-xs font-bold bg-emerald-500/15 text-emerald-400 px-2 py-1 rounded-full">
                            Próxima refeição
                          </span>
                        )}
                        <span className="font-bold text-white text-sm">{meal.time}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              {nextMealIndex === -1 && (
                <p className="text-xs text-slate-500 mt-2">
                  Todas as refeições de hoje já passaram. A próxima é o café da manhã de amanhã.
                </p>
              )}
            </div>

            {/* Ativação e preferências */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h2 className="font-bold text-white flex items-center gap-2">
                <Bell size={18} className="text-emerald-400" /> Notificações neste navegador
              </h2>

              <div className="space-y-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-sm text-slate-300">Lembrar do check-in semanal</span>
                  <input
                    type="checkbox"
                    checked={prefs.checkin}
                    onChange={(e) => savePrefs({ ...prefs, checkin: e.target.checked })}
                    className="w-5 h-5 accent-emerald-500"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="text-sm text-slate-300">Lembrar dos horários das refeições</span>
                  <input
                    type="checkbox"
                    checked={prefs.meals}
                    onChange={(e) => savePrefs({ ...prefs, meals: e.target.checked })}
                    className="w-5 h-5 accent-emerald-500"
                  />
                </label>
              </div>

              <p className="text-xs text-slate-500">
                Permissão atual: {permission === 'granted' ? 'concedida' : permission === 'denied' ? 'negada' : 'ainda não pedida'}.
                Suas escolhas acima ficam salvas neste navegador.
              </p>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleActivate}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl px-6 py-3 flex items-center gap-2 transition-all"
                >
                  <Bell size={18} /> Ativar lembretes
                </button>
                <button
                  onClick={handleDeactivate}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl px-6 py-3 flex items-center gap-2 border border-slate-700 transition-all"
                >
                  <BellOff size={18} /> Desativar lembretes
                </button>
              </div>

              {notice && (
                <p className="text-sm text-slate-300 bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3">
                  {notice}
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// src/components/WorkoutTracker.tsx
// Fase 2 — treino: registro de cargas e repetições por exercício, com
// vídeo de execução, último registro no Firestore e sugestão simples
// de progressão. Os treinos e exercícios vêm de workoutDatabase
// (src/data/database.ts); os vídeos vêm de EXERCISE_VIDEOS
// (src/data/exerciseVideos.ts). Os registros ficam na coleção
// "workoutLogs" do Firestore, um documento por exercício registrado.
import React, { useEffect, useState } from 'react';
import { db } from '../services/firebase';
import { collection, addDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import {
  ArrowLeft, Dumbbell, ExternalLink, TrendingUp, History,
  Loader2, Check, ChevronDown, ChevronUp, Save, PlayCircle,
} from 'lucide-react';
import { workoutDatabase } from '../data/database';
import { EXERCISE_VIDEOS } from '../data/exerciseVideos';
import { UserProfile } from '../types';
import { User as FirebaseUser } from 'firebase/auth';

interface WorkoutTrackerProps {
  user: FirebaseUser | null;
  profile?: UserProfile | null;
  onBack: () => void;
}

type SessionKey = 'push' | 'pull' | 'legs';

interface WorkoutSet {
  weight: number; // kg
  reps: number;
}

// Um documento da coleção "workoutLogs": um exercício de um treino.
interface WorkoutLog {
  id?: string;
  userId: string;
  companyId?: string | null;
  date: any;
  session: SessionKey;
  exercise: string;
  sets: WorkoutSet[];
  createdAt: any;
}

// Formulário de um exercício: uma carga (kg) e as repetições de cada série.
interface ExerciseForm {
  weight: string;
  reps: string[];
}

const toDate = (ts: any): Date | null => {
  if (!ts) return null;
  if (ts.seconds) return new Date(ts.seconds * 1000);
  if (ts instanceof Date) return ts;
  return null;
};

const formatDate = (ts: any): string => {
  const d = toDate(ts);
  return d ? d.toLocaleDateString('pt-BR') : '';
};

const formatWeight = (w: number): string => {
  return w.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
};

// "4x 8-12" -> 4 séries, faixa 8-12 reps. "3x 15 (até falhar)" -> 3 séries de 15.
const parseSets = (sets: string): { count: number; min: number; max: number } => {
  const countMatch = sets.match(/^(\d+)\s*x/i);
  const count = countMatch ? parseInt(countMatch[1], 10) : 1;
  const afterX = sets.split(/x/i)[1] ?? sets;
  const range = afterX.match(/(\d+)\s*(?:-\s*(\d+))?/);
  const min = range ? parseInt(range[1], 10) : 0;
  const max = range && range[2] ? parseInt(range[2], 10) : min;
  return { count, min, max };
};

const SESSION_LABELS: Record<SessionKey, string> = {
  push: 'Treino A',
  pull: 'Treino B',
  legs: 'Treino C',
};

export const WorkoutTracker: React.FC<WorkoutTrackerProps> = ({ user, profile, onBack }) => {
  const [selectedSession, setSelectedSession] = useState<SessionKey>('push');
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [logsLoaded, setLogsLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState<Record<string, ExerciseForm>>({});

  const session = workoutDatabase[selectedSession];

  const fetchLogs = async (uid: string): Promise<WorkoutLog[]> => {
    try {
      const q = query(collection(db, 'workoutLogs'), where('userId', '==', uid));
      const snapshot = await getDocs(q);
      const list = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as WorkoutLog));
      // Ordenação no cliente para não exigir índice composto no Firestore.
      list.sort((a, b) => {
        const ta = toDate(a.date)?.getTime() ?? toDate(a.createdAt)?.getTime() ?? 0;
        const tb = toDate(b.date)?.getTime() ?? toDate(b.createdAt)?.getTime() ?? 0;
        return tb - ta;
      });
      return list;
    } catch (e) {
      console.error('Erro ao buscar registros de treino:', e);
      return [];
    }
  };

  useEffect(() => {
    if (!user?.uid) { setLogs([]); setLoading(false); setLogsLoaded(true); return; }
    setLoading(true);
    fetchLogs(user.uid).then((list) => {
      setLogs(list);
      setLoading(false);
      setLogsLoaded(true);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  // Último registro de um exercício (o mais recente da lista ordenada).
  const lastLogFor = (exerciseName: string, list: WorkoutLog[] = logs): WorkoutLog | undefined =>
    list.find((l) => l.exercise === exerciseName);

  // Regra de progressão (simples, por exercício):
  // - se todas as séries do último treino atingiram o topo da faixa de
  //   repetições, sugere subir 2 kg;
  // - caso contrário, sugere tentar mais 1 repetição por série com a
  //   mesma carga;
  // - sem registro anterior, não há sugestão.
  const getSuggestion = (exerciseName: string, setsLabel: string, list: WorkoutLog[] = logs) => {
    const last = lastLogFor(exerciseName, list);
    if (!last || last.sets.length === 0) return null;
    const range = parseSets(setsLabel);
    const lastWeight = last.sets[0].weight;
    const allAtTop = last.sets.every((s) => s.reps >= range.max);
    if (allAtTop) {
      const nextWeight = Math.round((lastWeight + 2) * 10) / 10;
      return {
        text: `Na última vez você completou todas as séries no topo da faixa — tente subir para ${formatWeight(nextWeight)} kg.`,
        nextWeight,
      };
    }
    return {
      text: 'Tente mais 1 repetição por série em relação ao último treino.',
      nextWeight: lastWeight,
    };
  };

  // Pré-preenche o formulário do treino selecionado com o último registro
  // de cada exercício (carga sugerida e repetições da última vez).
  const buildPrefill = (sessionKey: SessionKey, list: WorkoutLog[]): Record<string, ExerciseForm> => {
    const prefill: Record<string, ExerciseForm> = {};
    workoutDatabase[sessionKey].exercises.forEach((ex) => {
      const range = parseSets(ex.sets);
      const last = lastLogFor(ex.name, list);
      const suggestion = getSuggestion(ex.name, ex.sets, list);
      if (last && suggestion) {
        prefill[ex.name] = {
          weight: String(suggestion.nextWeight),
          reps: last.sets.map((s) => String(s.reps)).slice(0, range.count),
        };
      } else {
        prefill[ex.name] = { weight: '', reps: Array(range.count).fill('') };
      }
      // Garante uma entrada de repetições por série prevista.
      while (prefill[ex.name].reps.length < range.count) prefill[ex.name].reps.push('');
    });
    return prefill;
  };

  useEffect(() => {
    if (!logsLoaded) return;
    setForm(buildPrefill(selectedSession, logs));
    setExpanded({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSession, logsLoaded]);

  const toggleExpanded = (name: string) =>
    setExpanded((prev) => ({ ...prev, [name]: !prev[name] }));

  const updateForm = (name: string, patch: Partial<ExerciseForm>) =>
    setForm((prev) => ({ ...prev, [name]: { ...(prev[name] ?? { weight: '', reps: [] }), ...patch } }));

  const updateReps = (name: string, index: number, value: string) => {
    const current = form[name] ?? { weight: '', reps: [] };
    const reps = [...current.reps];
    reps[index] = value;
    updateForm(name, { reps });
  };

  const handleSave = async () => {
    if (!user?.uid) return;
    // Monta os exercícios preenchidos: carga e todas as repetições.
    const toSave: { name: string; sets: WorkoutSet[] }[] = [];
    for (const ex of session.exercises) {
      const f = form[ex.name];
      if (!f) continue;
      const weight = Number(String(f.weight).replace(',', '.'));
      const range = parseSets(ex.sets);
      const reps = f.reps.slice(0, range.count).map((r) => Number(r));
      const filled = weight > 0 || reps.some((r) => r > 0);
      if (!filled) continue;
      if (!weight || weight <= 0 || reps.some((r) => !r || r <= 0)) {
        alert(`Preencha a carga e as repetições de todas as séries de "${ex.name}".`);
        return;
      }
      toSave.push({ name: ex.name, sets: reps.map((r) => ({ weight, reps: r })) });
    }
    if (toSave.length === 0) {
      alert('Preencha pelo menos um exercício para salvar o treino.');
      return;
    }
    setSaving(true);
    try {
      for (const item of toSave) {
        await addDoc(collection(db, 'workoutLogs'), {
          userId: user.uid,
          companyId: profile?.companyId || null,
          date: serverTimestamp(),
          session: selectedSession,
          exercise: item.name,
          sets: item.sets,
          createdAt: serverTimestamp(),
        });
      }
      const fresh = await fetchLogs(user.uid);
      setLogs(fresh);
      setForm(buildPrefill(selectedSession, fresh));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error('Erro ao salvar treino:', err);
      alert('Erro ao salvar. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const recentLogs = logs.slice(0, 10);

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button onClick={onBack} aria-label="Voltar ao painel" className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white leading-tight flex items-center gap-2">
              <Dumbbell size={22} className="text-emerald-400" /> Meu treino
            </h1>
            <p className="text-slate-400 text-sm">
              Escolha o treino, veja a execução de cada exercício e registre carga e repetições.
            </p>
          </div>
        </div>

        {/* Seleção do treino */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(Object.keys(workoutDatabase) as SessionKey[]).map((key) => (
            <button
              key={key}
              onClick={() => setSelectedSession(key)}
              className={`text-left rounded-2xl border p-4 transition-colors ${
                selectedSession === key
                  ? 'bg-emerald-600/15 border-emerald-500 text-white'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-400">{SESSION_LABELS[key]}</p>
              <p className="font-bold mt-1">{workoutDatabase[key].title.replace(/^Treino [A-C]: /, '')}</p>
              <p className="text-xs text-slate-400 mt-1">{workoutDatabase[key].exercises.length} exercícios</p>
            </button>
          ))}
        </div>

        {/* Exercícios do treino selecionado */}
        <div className="space-y-3">
          {session.exercises.map((ex) => {
            const range = parseSets(ex.sets);
            const f = form[ex.name] ?? { weight: '', reps: Array(range.count).fill('') };
            const last = lastLogFor(ex.name);
            const suggestion = getSuggestion(ex.name, ex.sets);
            const videoUrl = EXERCISE_VIDEOS[ex.name];
            const isOpen = !!expanded[ex.name];
            return (
              <div key={ex.name} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <button
                  onClick={() => toggleExpanded(ex.name)}
                  className="w-full flex items-center gap-3 p-4 text-left"
                >
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-white truncate">{ex.name}</span>
                    <span className="block text-xs text-slate-400 mt-0.5">
                      {ex.sets}
                      {last ? ` — último: ${formatWeight(last.sets[0]?.weight ?? 0)} kg, ${last.sets.map((s) => s.reps).join('-')} reps` : ' — sem registro ainda'}
                    </span>
                  </span>
                  {isOpen ? <ChevronUp size={18} className="text-slate-400 shrink-0" /> : <ChevronDown size={18} className="text-slate-400 shrink-0" />}
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 space-y-4 border-t border-slate-800">
                    {videoUrl && (
                      <a
                        href={videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm font-bold text-emerald-400 hover:text-emerald-300"
                      >
                        <PlayCircle size={18} /> Ver execução
                        <ExternalLink size={14} />
                      </a>
                    )}

                    {last ? (
                      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-sm space-y-1">
                        <p className="text-slate-300">
                          <span className="font-bold text-white">Último treino{formatDate(last.date) || formatDate(last.createdAt) ? ` (${formatDate(last.date) || formatDate(last.createdAt)})` : ''}: </span>
                          {formatWeight(last.sets[0]?.weight ?? 0)} kg, {last.sets.map((s) => s.reps).join('-')} reps
                        </p>
                        {suggestion && (
                          <p className="text-emerald-400 flex items-start gap-2">
                            <TrendingUp size={16} className="shrink-0 mt-0.5" />
                            <span>{suggestion.text}</span>
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">
                        Primeira vez neste exercício — comece com uma carga leve e foque na execução.
                      </p>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500">CARGA (KG)</label>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={f.weight}
                          onChange={(e) => updateForm(ex.name, { weight: e.target.value })}
                          placeholder="20"
                          className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-white font-bold outline-none focus:border-emerald-500"
                        />
                      </div>
                      {Array.from({ length: range.count }).map((_, i) => (
                        <div key={i} className="space-y-1">
                          <label className="text-xs font-bold text-slate-500">
                            SÉRIE {i + 1} (REPS{range.min !== range.max ? ` ${range.min}–${range.max}` : ` ${range.min}`})
                          </label>
                          <input
                            type="number"
                            step="1"
                            min="0"
                            max="99"
                            value={f.reps[i] ?? ''}
                            onChange={(e) => updateReps(ex.name, i, e.target.value)}
                            placeholder={String(range.max)}
                            className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-white font-bold outline-none focus:border-emerald-500"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <button
          onClick={handleSave}
          disabled={saving || loading}
          className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl px-6 py-3 flex items-center justify-center gap-2 transition-all disabled:opacity-70"
        >
          {saving ? (
            <><Loader2 size={18} className="animate-spin" /> Salvando...</>
          ) : saved ? (
            <><Check size={18} /> Treino registrado</>
          ) : (
            <><Save size={18} /> Salvar treino</>
          )}
        </button>

        {/* Histórico */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h2 className="font-bold text-white mb-4 flex items-center gap-2">
            <History size={18} className="text-emerald-400" /> Histórico de treinos
          </h2>
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>
          ) : recentLogs.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">Nenhum treino registrado ainda. Complete um exercício acima e salve.</p>
          ) : (
            <ul className="divide-y divide-slate-800">
              {recentLogs.map((l) => (
                <li key={l.id} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="font-bold text-white">{formatDate(l.date) || formatDate(l.createdAt)}</span>
                  <span className="text-slate-400">{SESSION_LABELS[l.session]} — {l.exercise}</span>
                  <span className="text-emerald-400 font-bold">
                    {formatWeight(l.sets[0]?.weight ?? 0)} kg, {l.sets.map((s) => s.reps).join('-')} reps
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

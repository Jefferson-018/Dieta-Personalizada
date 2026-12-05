// src/components/HealthDashboard.tsx
// Fase 4 — tela "Saúde do app", só para admin.
// Mostra o resultado de GET /api/health (status geral, hora da
// verificação, Groq e Mercado Pago configurados ou não) e os últimos
// erros da coleção `apiLogs` do Firestore (20 mais recentes).
// A ligação no App.tsx (view 'health') e o botão no Dashboard são
// feitos por outra frente — este arquivo só entrega o componente.
import React, { useEffect, useState } from 'react';
import { db } from '../services/firebase';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { ArrowLeft, Activity, Loader2 } from 'lucide-react';
import { UserProfile } from '../types';
import { User as FirebaseUser } from 'firebase/auth';

interface HealthDashboardProps {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  onBack: () => void;
}

interface HealthStatus {
  status: string;
  time: string;
  services: { groq: boolean; mercadopago: boolean };
}

interface ApiLog {
  id: string;
  service: string;
  event: string;
  message: string;
  createdAt: any;
}

const toDate = (value: any): Date | null => {
  if (!value) return null;
  if (typeof value.toDate === 'function') {
    try {
      return value.toDate();
    } catch {
      return null;
    }
  }
  if (value.seconds) return new Date(value.seconds * 1000);
  if (value instanceof Date) return value;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
};

const formatDateTime = (value: any): string => {
  const d = toDate(value);
  if (!d || isNaN(d.getTime())) return 'Data inválida';
  return d.toLocaleString('pt-BR');
};

export const HealthDashboard: React.FC<HealthDashboardProps> = ({ user, profile, onBack }) => {
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [healthError, setHealthError] = useState('');
  const [logs, setLogs] = useState<ApiLog[]>([]);
  const [logsError, setLogsError] = useState('');

  const isAdmin = profile?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/health');
        if (!res.ok) throw new Error('health_' + res.status);
        const data = (await res.json()) as HealthStatus;
        setHealth(data);
      } catch (e) {
        console.error('Erro ao verificar saúde do app', e);
        setHealthError('Não foi possível verificar a saúde do app. Tente novamente.');
      }
      try {
        const q = query(collection(db, 'apiLogs'), orderBy('createdAt', 'desc'), limit(20));
        const snap = await getDocs(q);
        setLogs(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApiLog, 'id'>) }))
        );
      } catch (e) {
        console.error('Erro ao buscar logs da API', e);
        setLogsError('Não foi possível carregar os erros registrados.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex items-center gap-3">
            <button onClick={onBack} aria-label="Voltar ao painel" className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-colors">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-2xl font-bold tracking-tight text-white leading-tight">Saúde do app</h1>
          </div>
          <p className="text-sm text-slate-400">Acesso restrito a administradores.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button onClick={onBack} aria-label="Voltar ao painel" className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white leading-tight flex items-center gap-2">
              <Activity size={22} className="text-emerald-400" /> Saúde do app
            </h1>
            <p className="text-slate-400 text-sm">
              Status das integrações e últimos erros registrados.
              {user?.email ? ` Logado como ${user.email}.` : ''}
            </p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-white">Status geral</h2>
          {loading ? (
            <div className="flex justify-center py-6"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>
          ) : healthError ? (
            <p className="text-sm text-amber-400">{healthError}</p>
          ) : health ? (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between items-center bg-slate-950/50 p-2 rounded-lg">
                <dt className="text-slate-400">Status</dt>
                <dd className="text-white font-bold">{health.status === 'ok' ? 'Operacional' : health.status}</dd>
              </div>
              <div className="flex justify-between items-center bg-slate-950/50 p-2 rounded-lg">
                <dt className="text-slate-400">Hora da verificação</dt>
                <dd className="text-white font-bold">{formatDateTime(health.time)}</dd>
              </div>
              <div className="flex justify-between items-center bg-slate-950/50 p-2 rounded-lg">
                <dt className="text-slate-400">Groq (IA)</dt>
                <dd className={`font-bold ${health.services.groq ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {health.services.groq ? 'Configurado' : 'Não configurado'}
                </dd>
              </div>
              <div className="flex justify-between items-center bg-slate-950/50 p-2 rounded-lg">
                <dt className="text-slate-400">Mercado Pago</dt>
                <dd className={`font-bold ${health.services.mercadopago ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {health.services.mercadopago ? 'Configurado' : 'Não configurado'}
                </dd>
              </div>
            </dl>
          ) : null}
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h2 className="font-bold text-white mb-4">Últimos erros registrados</h2>
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>
          ) : logsError ? (
            <p className="text-sm text-amber-400">{logsError}</p>
          ) : logs.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">Nenhum erro registrado.</p>
          ) : (
            <ul className="divide-y divide-slate-800">
              {logs.map((log) => (
                <li key={log.id} className="py-3 space-y-1 text-sm">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-bold text-white">{log.service}</span>
                    <span className="text-emerald-400 font-bold">{log.event}</span>
                    <span className="text-slate-500">{formatDateTime(log.createdAt)}</span>
                  </div>
                  <p className="text-slate-400 break-words">{log.message}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

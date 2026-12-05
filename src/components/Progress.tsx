// src/components/Progress.tsx
// Fase 1 — acompanhamento: registro de peso e medidas, check-in semanal
// e gráfico de evolução. O paciente registra os próprios dados; o
// profissional vê a evolução dos pacientes dele (somente leitura).
import React, { useEffect, useState } from 'react';
import { db } from '../services/firebase';
import { collection, addDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { ArrowLeft, TrendingUp, Scale, Loader2, Check } from 'lucide-react';
import { ProgressEntry, UserProfile } from '../types';
import { User as FirebaseUser } from 'firebase/auth';

interface ProgressProps {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  onBack: () => void;
}

interface PatientOption {
  id: string;
  name: string;
  email: string;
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

export const Progress: React.FC<ProgressProps> = ({ user, profile, onBack }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');

  const [weight, setWeight] = useState('');
  const [waist, setWaist] = useState('');
  const [hip, setHip] = useState('');
  const [chest, setChest] = useState('');
  const [arm, setArm] = useState('');
  const [adherence, setAdherence] = useState(5);
  const [notes, setNotes] = useState('');

  const role = profile?.role ?? 'patient';
  const isProfessionalView = role === 'professional' || role === 'admin';
  // Paciente vê e registra os próprios dados; profissional escolhe o paciente.
  const targetUserId = isProfessionalView ? selectedPatientId : user?.uid || '';
  const isOwn = targetUserId === user?.uid;

  // Pacientes do profissional (a partir das dietas que ele criou).
  useEffect(() => {
    if (!isProfessionalView || !user?.uid) return;
    const fetchPatients = async () => {
      try {
        const dietCollection = collection(db, "diets");
        const q = role === 'admin'
          ? query(dietCollection)
          : query(dietCollection, where("professionalId", "==", user.uid));
        const snapshot = await getDocs(q);
        const map = new Map<string, PatientOption>();
        snapshot.docs.forEach(doc => {
          const d = doc.data() as any;
          if (d.ownerId && d.userData?.name) {
            map.set(d.ownerId, { id: d.ownerId, name: d.userData.name, email: d.ownerEmail || '' });
          }
        });
        const list = Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        setPatients(list);
        if (list.length > 0) setSelectedPatientId(list[0].id);
      } catch (e) {
        console.error("Erro ao buscar pacientes:", e);
      }
    };
    fetchPatients();
  }, [isProfessionalView, role, user?.uid]);

  const fetchEntries = async (uid: string) => {
    if (!uid) { setEntries([]); setLoading(false); return; }
    setLoading(true);
    try {
      const q = query(collection(db, "progress"), where("userId", "==", uid));
      const snapshot = await getDocs(q);
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProgressEntry));
      // Ordenação no cliente para não exigir índice composto no Firestore.
      list.sort((a, b) => {
        const ta = toDate(a.date)?.getTime() ?? toDate(a.createdAt)?.getTime() ?? 0;
        const tb = toDate(b.date)?.getTime() ?? toDate(b.createdAt)?.getTime() ?? 0;
        return tb - ta;
      });
      setEntries(list);
    } catch (e) {
      console.error("Erro ao buscar evolução:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries(targetUserId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetUserId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(weight);
    if (!w || w <= 0) {
      alert("Digite o peso para registrar o check-in.");
      return;
    }
    if (!user?.uid) return;
    setSaving(true);
    try {
      await addDoc(collection(db, "progress"), {
        userId: user.uid,
        date: serverTimestamp(),
        weight: w,
        waist: waist ? Number(waist) : null,
        hip: hip ? Number(hip) : null,
        chest: chest ? Number(chest) : null,
        arm: arm ? Number(arm) : null,
        adherence,
        notes: notes.trim(),
        // Fase 3 — empresa do usuário no momento do check-in.
        companyId: profile?.companyId || null,
        createdAt: serverTimestamp(),
      });
      setWeight(''); setWaist(''); setHip(''); setChest(''); setArm(''); setNotes('');
      setAdherence(5);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      await fetchEntries(user.uid);
    } catch (err) {
      console.error("Erro ao salvar check-in", err);
      alert("Erro ao salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  // Resumo: peso inicial, atual, variação total e variação da última semana.
  const ascending = [...entries].reverse();
  const firstWeight = ascending.length > 0 ? ascending[0].weight : null;
  const lastWeight = entries.length > 0 ? entries[0].weight : null;
  const totalChange = firstWeight !== null && lastWeight !== null
    ? Math.round((lastWeight - firstWeight) * 10) / 10 : null;
  const prevWeight = entries.length > 1 ? entries[1].weight : null;
  const weekChange = lastWeight !== null && prevWeight !== null
    ? Math.round((lastWeight - prevWeight) * 10) / 10 : null;

  // Gráfico SVG de evolução do peso (sem dependência nova).
  const renderChart = () => {
    if (ascending.length < 2) {
      return (
        <p className="text-sm text-slate-500 text-center py-8">
          Registre pelo menos 2 pesos para ver o gráfico de evolução.
        </p>
      );
    }
    const W = 600, H = 220, PAD_X = 36, PAD_Y = 24;
    const weights = ascending.map(e => e.weight);
    let min = Math.min(...weights);
    let max = Math.max(...weights);
    if (min === max) { min -= 1; max += 1; }
    const x = (i: number) => PAD_X + (i * (W - PAD_X * 2)) / (ascending.length - 1);
    const y = (w: number) => PAD_Y + (1 - (w - min) / (max - min)) * (H - PAD_Y * 2);
    const points = ascending.map((e, i) => `${x(i)},${y(e.weight)}`).join(' ');
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Gráfico de evolução do peso">
        {[0, 1, 2, 3, 4].map(i => {
          const gy = PAD_Y + (i * (H - PAD_Y * 2)) / 4;
          const gv = max - (i * (max - min)) / 4;
          return (
            <g key={i}>
              <line x1={PAD_X} y1={gy} x2={W - PAD_X} y2={gy} stroke="#1e293b" strokeWidth="1" />
              <text x={PAD_X - 6} y={gy + 4} textAnchor="end" fontSize="10" fill="#64748b">{gv.toFixed(0)}kg</text>
            </g>
          );
        })}
        <polyline points={points} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {ascending.map((e, i) => (
          <g key={e.id || i}>
            <circle cx={x(i)} cy={y(e.weight)} r="4" fill="#10b981" stroke="#022c22" strokeWidth="1.5" />
            <text x={x(i)} y={y(e.weight) - 10} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#a7f3d0">{e.weight}kg</text>
          </g>
        ))}
        {[0, Math.floor((ascending.length - 1) / 2), ascending.length - 1].map(i => (
          <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#64748b">
            {formatDate(ascending[i].date) || formatDate(ascending[i].createdAt)}
          </text>
        ))}
      </svg>
    );
  };

  const selectedPatient = patients.find(p => p.id === selectedPatientId);

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button onClick={onBack} aria-label="Voltar ao painel" className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white leading-tight flex items-center gap-2">
              <TrendingUp size={22} className="text-emerald-400" /> Minha Evolução
            </h1>
            <p className="text-slate-400 text-sm">
              {isProfessionalView
                ? 'Acompanhe a evolução de peso e medidas dos seus pacientes.'
                : 'Registre seu peso e suas medidas toda semana e acompanhe sua evolução.'}
            </p>
          </div>
        </div>

        {isProfessionalView && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <label className="text-xs font-bold text-slate-500 uppercase">Paciente</label>
            {patients.length === 0 ? (
              <p className="text-sm text-slate-400 mt-2">Nenhum paciente com dieta salva ainda.</p>
            ) : (
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="mt-2 w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white text-sm outline-none"
              >
                {patients.map(p => (
                  <option key={p.id} value={p.id}>{p.name}{p.email ? ` — ${p.email}` : ''}</option>
                ))}
              </select>
            )}
          </div>
        )}

        {lastWeight !== null && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-slate-500 uppercase">Peso inicial</p>
              <p className="text-2xl font-black text-white mt-1">{firstWeight} kg</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-slate-500 uppercase">Peso atual</p>
              <p className="text-2xl font-black text-white mt-1">{lastWeight} kg</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-slate-500 uppercase">Variação total</p>
              <p className={`text-2xl font-black mt-1 ${(totalChange ?? 0) <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {totalChange !== null ? `${totalChange > 0 ? '+' : ''}${totalChange} kg` : '—'}
              </p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-bold text-slate-500 uppercase">Última semana</p>
              <p className={`text-2xl font-black mt-1 ${(weekChange ?? 0) <= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {weekChange !== null ? `${weekChange > 0 ? '+' : ''}${weekChange} kg` : '—'}
              </p>
            </div>
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h2 className="font-bold text-white mb-4">Evolução do peso{selectedPatient ? ` — ${selectedPatient.name}` : ''}</h2>
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>
          ) : (
            renderChart()
          )}
        </div>

        {isOwn && (
          <form onSubmit={handleSave} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h2 className="font-bold text-white flex items-center gap-2">
              <Scale size={18} className="text-emerald-400" /> Registrar check-in semanal
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">PESO (KG) *</label>
                <input type="number" step="0.1" min="20" max="400" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="75,5" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-white font-bold outline-none focus:border-emerald-500" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">CINTURA (CM)</label>
                <input type="number" step="0.5" value={waist} onChange={(e) => setWaist(e.target.value)} placeholder="80" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-white font-bold outline-none focus:border-emerald-500" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">QUADRIL (CM)</label>
                <input type="number" step="0.5" value={hip} onChange={(e) => setHip(e.target.value)} placeholder="95" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-white font-bold outline-none focus:border-emerald-500" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">PEITO (CM)</label>
                <input type="number" step="0.5" value={chest} onChange={(e) => setChest(e.target.value)} placeholder="100" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-white font-bold outline-none focus:border-emerald-500" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">BRAÇO (CM)</label>
                <input type="number" step="0.5" value={arm} onChange={(e) => setArm(e.target.value)} placeholder="32" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-white font-bold outline-none focus:border-emerald-500" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">ADERÊNCIA NA SEMANA (1 A 5)</label>
                <select value={adherence} onChange={(e) => setAdherence(Number(e.target.value))} className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white font-bold outline-none">
                  <option value={1}>1 — Não segui a dieta</option>
                  <option value={2}>2 — Segui pouco</option>
                  <option value={3}>3 — Segui mais ou menos</option>
                  <option value={4}>4 — Segui bem</option>
                  <option value={5}>5 — Segui tudo</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500">OBSERVAÇÕES</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Ex: semana corrida, treinei 3 vezes" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-white text-sm outline-none focus:border-emerald-500 resize-none" />
            </div>
            <button type="submit" disabled={saving} className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl px-6 py-3 flex items-center justify-center gap-2 transition-all disabled:opacity-70">
              {saving ? 'Salvando...' : saved ? <><Check size={18} /> Check-in registrado</> : 'Registrar check-in'}
            </button>
          </form>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h2 className="font-bold text-white mb-4">Histórico de registros</h2>
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>
          ) : entries.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">Nenhum registro ainda. Faça seu primeiro check-in semanal acima.</p>
          ) : (
            <ul className="divide-y divide-slate-800">
              {entries.map((e) => (
                <li key={e.id} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="font-bold text-white">{formatDate(e.date) || formatDate(e.createdAt)}</span>
                  <span className="text-emerald-400 font-bold">{e.weight} kg</span>
                  {e.waist ? <span className="text-slate-400">Cintura {e.waist} cm</span> : null}
                  {e.hip ? <span className="text-slate-400">Quadril {e.hip} cm</span> : null}
                  {e.chest ? <span className="text-slate-400">Peito {e.chest} cm</span> : null}
                  {e.arm ? <span className="text-slate-400">Braço {e.arm} cm</span> : null}
                  {e.adherence ? <span className="text-slate-400">Aderência {e.adherence}/5</span> : null}
                  {e.notes ? <span className="text-slate-500 w-full">{e.notes}</span> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

// src/components/CompanyDashboard.tsx
// Fase 3 — painel da empresa (só para o profissional/admin da empresa).
//
// Relatórios AGREGADOS, calculados no cliente a partir de `progress` e
// `users` da empresa. Nunca mostra peso, medidas ou nomes individuais em
// listas — só totais e médias. Sem dados suficientes, mostra
// "Dados insuficientes" em vez de zero enganoso.
import React, { useEffect, useState } from 'react';
import { db, getCompany, createCompany, createInvite } from '../services/firebase';
import {
  collection,
  getDocs,
  query,
  where,
  updateDoc,
  doc,
  deleteField,
} from 'firebase/firestore';
import {
  ArrowLeft,
  Building2,
  Users,
  TrendingUp,
  Scale,
  Trophy,
  Mail,
  Loader2,
  X,
  UserPlus,
  UserMinus,
} from 'lucide-react';
import { Company, Invite, ProgressEntry, UserProfile } from '../types';
import { User as FirebaseUser } from 'firebase/auth';

interface CompanyDashboardProps {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  onBack: () => void;
  // Fase 4 — recarrega o perfil no App depois de criar a empresa, para
  // o companyId passar a valer sem precisar sair e entrar de novo.
  onProfileRefresh?: () => Promise<void>;
}

const toDate = (value: any): Date | null => {
  if (!value) return null;
  if (value.seconds) return new Date(value.seconds * 1000);
  if (value instanceof Date) return value;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const CompanyDashboard: React.FC<CompanyDashboardProps> = ({ user, profile, onBack, onProfileRefresh }) => {
  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState<Company | null>(null);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [weekCheckins, setWeekCheckins] = useState(0);
  const [avgWeightChange, setAvgWeightChange] = useState<number | null>(null);
  const [activeChallenges, setActiveChallenges] = useState<number | null>(null);
  const [tab, setTab] = useState<'relatorios' | 'convites' | 'equipe'>('relatorios');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Criar empresa.
  const [companyName, setCompanyName] = useState('');
  const [creating, setCreating] = useState(false);

  // Criar convite.
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'professional' | 'patient'>('patient');
  const [creatingInvite, setCreatingInvite] = useState(false);

  const role = profile?.role ?? 'patient';
  // companyId local: depois de criar a empresa nesta sessão, o perfil do
  // App ainda não foi recarregado — o painel usa o id local.
  const [localCompanyId, setLocalCompanyId] = useState<string | null>(null);
  const companyId = profile?.companyId || localCompanyId;

  useEffect(() => {
    const load = async () => {
      if (!companyId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError('');
      try {
        const c = await getCompany(companyId);
        setCompany(c);
        if (!c) {
          setLoading(false);
          return;
        }

        const membersSnap = await getDocs(
          query(collection(db, 'users'), where('companyId', '==', companyId))
        );
        const memberList = membersSnap.docs.map((d) => d.data() as UserProfile);
        setMembers(memberList);

        const invitesSnap = await getDocs(
          query(collection(db, 'invites'), where('companyId', '==', companyId))
        );
        const inviteList = invitesSnap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as Invite)
        );
        inviteList.sort((a, b) => {
          const ta = toDate(a.createdAt)?.getTime() ?? 0;
          const tb = toDate(b.createdAt)?.getTime() ?? 0;
          return tb - ta;
        });
        setInvites(inviteList);

        // Funcionários ativos: pacientes ou funcionários da empresa.
        const employees = memberList.filter(
          (m) => m.role === 'patient' || m.companyRole === 'employee'
        );
        const employeeIds = employees.map((m) => m.uid);
        const weekStart = Date.now() - WEEK_MS;

        // Progresso dos funcionários, em lotes de 10 uids.
        const allEntries: ProgressEntry[] = [];
        for (let i = 0; i < employeeIds.length; i += 10) {
          const batch = employeeIds.slice(i, i + 10);
          try {
            const snap = await getDocs(
              query(collection(db, 'progress'), where('userId', 'in', batch))
            );
            snap.docs.forEach((d) => allEntries.push(d.data() as ProgressEntry));
          } catch (e) {
            console.error('Erro ao buscar progresso da empresa:', e);
          }
        }

        const byUser = new Map<string, ProgressEntry[]>();
        for (const entry of allEntries) {
          const list = byUser.get(entry.userId) || [];
          list.push(entry);
          byUser.set(entry.userId, list);
        }

        let withCheckin = 0;
        const changes: number[] = [];
        for (const uid of employeeIds) {
          const entries = (byUser.get(uid) || [])
            .map((e) => ({ ...e, d: toDate(e.date) || toDate(e.createdAt) }))
            .filter((e) => e.d !== null)
            .sort((a, b) => (a.d as Date).getTime() - (b.d as Date).getTime());
          if (entries.some((e) => (e.d as Date).getTime() >= weekStart)) withCheckin++;
          if (entries.length >= 2) {
            const first = entries[0].weight;
            const last = entries[entries.length - 1].weight;
            if (typeof first === 'number' && typeof last === 'number') {
              changes.push(last - first);
            }
          }
        }
        setWeekCheckins(withCheckin);
        setAvgWeightChange(
          changes.length > 0
            ? changes.reduce((s, v) => s + v, 0) / changes.length
            : null
        );

        // Desafios ativos: conquistas da empresa na semana, contadas
        // direto pela empresa (where companyId == companyId). Só a
        // contagem é usada — nenhum dado individual é exposto. A regra
        // do Firestore (Fase 4) libera a leitura de conquistas da
        // empresa para o admin dela — se a leitura falhar, mostra
        // "Sem dados ainda" em vez de inventar um número. O filtro
        // dos últimos 7 dias é feito no cliente para não exigir índice
        // composto no Firestore.
        try {
          const snap = await getDocs(
            query(collection(db, 'achievements'), where('companyId', '==', companyId))
          );
          let total = 0;
          for (const d of snap.docs) {
            const earnedAt = toDate((d.data() as any).earnedAt);
            if (earnedAt && earnedAt.getTime() >= weekStart) total++;
          }
          setActiveChallenges(total > 0 ? total : null);
        } catch (e) {
          console.error('Conquistas da empresa indisponíveis:', e);
          setActiveChallenges(null);
        }
      } catch (e) {
        console.error('Erro ao carregar empresa:', e);
        setError('Não foi possível carregar os dados da empresa. Tente novamente.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [companyId]);

  const employees = members.filter((m) => m.role === 'patient' || m.companyRole === 'employee');
  const adhesion =
    employees.length > 0 ? Math.round((weekCheckins / employees.length) * 100) : null;

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      setError('Digite o nome da empresa.');
      return;
    }
    if (!user?.uid) return;
    setCreating(true);
    setError('');
    setMessage('');
    try {
      const id = await createCompany(companyName.trim(), user.uid);
      setLocalCompanyId(id);
      // Fase 4 — atualiza o perfil no App para o companyId valer já.
      if (onProfileRefresh) {
        try { await onProfileRefresh(); } catch { /* o perfil antigo continua valendo */ }
      }
      setMessage('Empresa criada. Você é o administrador dela.');
    } catch (err) {
      console.error('Erro ao criar empresa:', err);
      setError('Não foi possível criar a empresa. Tente novamente.');
      setCreating(false);
    }
  };

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    if (!email) {
      setError('Digite o e-mail de quem vai receber o convite.');
      return;
    }
    if (!companyId || !user?.uid) return;
    setCreatingInvite(true);
    setError('');
    setMessage('');
    try {
      const invite = await createInvite(companyId, email, inviteRole, user.uid);
      setInvites((prev) => [invite, ...prev]);
      setInviteEmail('');
      setMessage(`Convite criado. Código: ${invite.code} — compartilhe com ${email}.`);
    } catch (err) {
      console.error('Erro ao criar convite:', err);
      setError('Não foi possível criar o convite. Tente novamente.');
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleRevokeInvite = async (invite: Invite) => {
    try {
      await updateDoc(doc(db, 'invites', invite.id), { status: 'revoked' });
      setInvites((prev) =>
        prev.map((i) => (i.id === invite.id ? { ...i, status: 'revoked' } : i))
      );
    } catch (err) {
      console.error('Erro ao revogar convite:', err);
      setError('Não foi possível revogar o convite. Tente novamente.');
    }
  };

  const handleRemoveMember = async (member: UserProfile) => {
    if (!window.confirm(`Remover ${member.name} da empresa? A conta dele continua existindo, só sai da empresa.`)) {
      return;
    }
    try {
      await updateDoc(doc(db, 'users', member.uid), {
        companyId: deleteField(),
        companyRole: deleteField(),
      });
      setMembers((prev) => prev.filter((m) => m.uid !== member.uid));
      setMessage(`${member.name} foi removido da empresa.`);
    } catch (err) {
      console.error('Erro ao remover membro:', err);
      setError('Não foi possível remover o membro. Tente novamente.');
    }
  };

  const roleLabel = (m: UserProfile) => {
    if (m.companyRole === 'company_admin') return 'Administrador da empresa';
    if (m.companyRole === 'professional' || m.role === 'professional') return 'Profissional';
    return 'Paciente';
  };

  const statusLabel = (status: Invite['status']) =>
    status === 'pending' ? 'Pendente' : status === 'accepted' ? 'Aceito' : 'Revogado';

  // O painel é do profissional. Paciente não entra.
  if (role === 'patient') {
    return (
      <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
        <div className="max-w-3xl mx-auto space-y-6">
          <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white">
            <ArrowLeft size={18} /> Voltar ao painel
          </button>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
            <Building2 size={40} className="mx-auto mb-4 text-slate-600" />
            <h1 className="text-xl font-bold text-white">Minha empresa</h1>
            <p className="text-sm text-slate-400 mt-2">
              O painel da empresa é do profissional responsável. Se você foi convidado para uma empresa, seu acesso já vale dentro dela.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Profissional ainda sem empresa: só a ação de criar.
  if (!companyId) {
    return (
      <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
        <div className="max-w-3xl mx-auto space-y-6">
          <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white">
            <ArrowLeft size={18} /> Voltar ao painel
          </button>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 shrink-0">
                <Building2 size={22} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Minha empresa</h1>
                <p className="text-slate-400 text-sm">Crie o espaço da sua empresa para convidar profissionais e pacientes.</p>
              </div>
            </div>
            {error && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/50 rounded-xl text-red-400 text-sm font-bold">{error}</div>
            )}
            {message && (
              <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/50 rounded-xl text-emerald-400 text-sm font-bold">{message}</div>
            )}
            <form onSubmit={handleCreateCompany} className="mt-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 ml-1">NOME DA EMPRESA</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ex: Clínica Vida Saudável"
                  className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-sm font-medium outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                />
              </div>
              <button
                type="submit"
                disabled={creating}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all disabled:opacity-70"
              >
                {creating ? 'Criando...' : 'Criar empresa'}
              </button>
              <p className="text-xs text-slate-500 leading-relaxed">
                Ao criar a empresa você vira o administrador dela, no plano Empresa. Os dados da empresa ficam separados dos dados de outras empresas.
              </p>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white">
            <ArrowLeft size={18} /> Voltar ao painel
          </button>
          {company && (
            <span className="text-xs font-bold bg-slate-900 border border-slate-800 text-slate-300 px-3 py-1.5 rounded-full">
              {company.name} • Plano Empresa
            </span>
          )}
        </div>

        <div>
          <h1 className="text-2xl font-bold text-white">Minha empresa</h1>
          <p className="text-slate-400 text-sm mt-1">Relatórios agregados da equipe — sem dados individuais de saúde.</p>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/50 rounded-xl text-red-400 text-sm font-bold">{error}</div>
        )}
        {message && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/50 rounded-xl text-emerald-400 text-sm font-bold">{message}</div>
        )}

        {/* Abas */}
        <div className="flex p-1 bg-slate-800/50 rounded-xl border border-slate-700">
          {([
            { id: 'relatorios', label: 'Relatórios' },
            { id: 'convites', label: 'Convites' },
            { id: 'equipe', label: 'Equipe' },
          ] as const).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${
                tab === t.id ? 'bg-slate-700 text-white shadow-md' : 'text-slate-500'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-emerald-500" size={40} />
          </div>
        ) : tab === 'relatorios' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center gap-2 text-slate-400 text-sm font-bold">
                <Users size={18} className="text-emerald-400" /> Funcionários ativos
              </div>
              <p className="text-4xl font-black text-white mt-3">{employees.length}</p>
              <p className="text-xs text-slate-500 mt-1">Pacientes e funcionários vinculados à empresa.</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center gap-2 text-slate-400 text-sm font-bold">
                <TrendingUp size={18} className="text-emerald-400" /> Adesão aos check-ins da semana
              </div>
              {adhesion === null ? (
                <p className="text-lg font-bold text-white mt-3">Dados insuficientes</p>
              ) : (
                <p className="text-4xl font-black text-white mt-3">{adhesion}%</p>
              )}
              <p className="text-xs text-slate-500 mt-1">
                {adhesion === null
                  ? 'Ainda não há funcionários ativos para medir a adesão.'
                  : `${weekCheckins} de ${employees.length} fizeram check-in nos últimos 7 dias.`}
              </p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center gap-2 text-slate-400 text-sm font-bold">
                <Scale size={18} className="text-emerald-400" /> Variação média de peso
              </div>
              {avgWeightChange === null ? (
                <p className="text-lg font-bold text-white mt-3">Dados insuficientes</p>
              ) : (
                <p className="text-4xl font-black text-white mt-3">
                  {avgWeightChange > 0 ? '+' : ''}
                  {avgWeightChange.toFixed(1)} kg
                </p>
              )}
              <p className="text-xs text-slate-500 mt-1">Média entre o primeiro e o último registro de quem tem 2 ou mais check-ins.</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex items-center gap-2 text-slate-400 text-sm font-bold">
                <Trophy size={18} className="text-emerald-400" /> Desafios ativos na semana
              </div>
              {activeChallenges === null ? (
                <p className="text-lg font-bold text-white mt-3">Sem dados ainda</p>
              ) : (
                <p className="text-4xl font-black text-white mt-3">{activeChallenges}</p>
              )}
              <p className="text-xs text-slate-500 mt-1">Conquistas desbloqueadas pela equipe nos últimos 7 dias.</p>
            </div>
          </div>
        ) : tab === 'convites' ? (
          <div className="space-y-6">
            <form onSubmit={handleCreateInvite} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
              <h2 className="font-bold text-white flex items-center gap-2">
                <UserPlus size={18} className="text-emerald-400" /> Convidar para a empresa
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-500 ml-1">E-MAIL DO CONVIDADO</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="email@exemplo.com"
                      className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3.5 pl-11 pr-4 text-white text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 ml-1">PAPEL</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'professional' | 'patient')}
                    className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3.5 px-4 text-white text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="patient">Paciente</option>
                    <option value="professional">Profissional</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={creatingInvite}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all disabled:opacity-70"
              >
                {creatingInvite ? 'Criando...' : 'Criar convite'}
              </button>
              <p className="text-xs text-slate-500 leading-relaxed">
                O convidado informa o código no cadastro, com o mesmo e-mail do convite. O código aparece aqui e na confirmação.
              </p>
            </form>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <h2 className="font-bold text-white p-5 pb-0">Convites</h2>
              {invites.length === 0 ? (
                <p className="text-sm text-slate-500 p-5">Nenhum convite criado ainda.</p>
              ) : (
                <ul className="divide-y divide-slate-800">
                  {invites.map((invite) => (
                    <li key={invite.id} className="p-5 flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white truncate">{invite.email}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {invite.role === 'professional' ? 'Profissional' : 'Paciente'} • Código{' '}
                          <span className="font-mono font-bold text-slate-300">{invite.code}</span> • {statusLabel(invite.status)}
                        </p>
                      </div>
                      {invite.status === 'pending' && (
                        <button
                          onClick={() => handleRevokeInvite(invite)}
                          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-bold flex items-center gap-2 transition-all shrink-0"
                        >
                          <X size={15} /> Revogar
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <h2 className="font-bold text-white p-5 pb-0">Equipe</h2>
            {members.length === 0 ? (
              <p className="text-sm text-slate-500 p-5">Nenhum membro na empresa ainda. Crie um convite na aba Convites.</p>
            ) : (
              <ul className="divide-y divide-slate-800">
                {members.map((m) => (
                  <li key={m.uid} className="p-5 flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-emerald-500 font-bold border border-slate-700 shrink-0">
                        {m.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{m.name}</p>
                        <p className="text-xs text-slate-500 truncate">{roleLabel(m)}</p>
                      </div>
                    </div>
                    {m.uid !== user?.uid && (
                      <button
                        onClick={() => handleRemoveMember(m)}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-red-500/20 hover:text-red-400 border border-slate-700 text-white text-sm font-bold flex items-center gap-2 transition-all shrink-0"
                      >
                        <UserMinus size={15} /> Remover da empresa
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-slate-500 p-5 pt-0">
              Remover da empresa só tira o vínculo — a conta da pessoa continua existindo.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

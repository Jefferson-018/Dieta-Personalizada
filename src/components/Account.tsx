// src/components/Account.tsx
// Fase 3 — LGPD: "Minha conta".
//
// - Mostra nome, e-mail, papel, plano e empresa (quando houver).
// - "Exportar meus dados": baixa um JSON com diets, progress, customMeals,
//   workoutLogs, achievements, aiChats e o próprio perfil do usuário.
// - "Apagar minha conta": confirmação em duas etapas; apaga todos os
//   documentos do usuário nas coleções acima (em lotes) e tenta apagar o
//   login com deleteUser. Se o Firebase exigir login recente, avisa para
//   entrar novamente e repetir — nunca apaga dados de outros usuários.
import React, { useEffect, useState } from 'react';
import { db, auth, getCompany } from '../services/firebase';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  writeBatch,
} from 'firebase/firestore';
import { deleteUser } from 'firebase/auth';
import { ArrowLeft, Download, Loader2, ShieldCheck, Trash2, User as UserIcon } from 'lucide-react';
import { Company, UserProfile } from '../types';
import { getPlan } from '../data/plans';
import { User as FirebaseUser } from 'firebase/auth';

interface AccountProps {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  onBack: () => void;
  onLogout: () => void;
  onPrivacy?: () => void;
}

const USER_COLLECTIONS = ['diets', 'progress', 'customMeals', 'workoutLogs', 'achievements'] as const;

export const Account: React.FC<AccountProps> = ({ user, profile, onBack, onLogout, onPrivacy }) => {
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const load = async () => {
      if (!profile?.companyId) return;
      try {
        setCompany(await getCompany(profile.companyId));
      } catch (e) {
        console.error('Erro ao carregar empresa:', e);
      }
    };
    load();
  }, [profile?.companyId]);

  const roleLabel =
    profile?.role === 'admin'
      ? 'Administrador'
      : profile?.role === 'professional'
        ? 'Nutricionista ou personal'
        : 'Paciente';
  const plan = getPlan(profile?.planId);

  const handleExport = async () => {
    if (!user?.uid) return;
    setExporting(true);
    setError('');
    setMessage('');
    try {
      const data: Record<string, unknown> = {
        exportadoEm: new Date().toISOString(),
        usuario: profile,
      };
      // Cada coleção é buscada pelos documentos do próprio usuário.
      for (const name of USER_COLLECTIONS) {
        const field = name === 'diets' ? 'ownerId' : 'userId';
        const snap = await getDocs(
          query(collection(db, name), where(field, '==', user.uid))
        );
        data[name] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      const aiSnap = await getDoc(doc(db, 'aiChats', user.uid));
      data.aiChats = aiSnap.exists() ? aiSnap.data() : null;

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'meus-dados-dieta.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMessage('Seus dados foram exportados para o arquivo meus-dados-dieta.json.');
    } catch (e) {
      console.error('Erro ao exportar dados:', e);
      setError('Não foi possível exportar seus dados. Tente novamente.');
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    if (!user?.uid) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      setMessage('Toque novamente em "Apagar minha conta" para confirmar. Essa ação não pode ser desfeita.');
      return;
    }
    setDeleting(true);
    setError('');
    setMessage('');
    try {
      // Apaga os documentos do usuário em lotes (só os dele — nunca os de outros).
      const refs: { ref: any }[] = [];
      for (const name of USER_COLLECTIONS) {
        const field = name === 'diets' ? 'ownerId' : 'userId';
        const snap = await getDocs(
          query(collection(db, name), where(field, '==', user.uid))
        );
        snap.docs.forEach((d) => refs.push({ ref: d.ref }));
      }
      const aiSnap = await getDoc(doc(db, 'aiChats', user.uid));
      if (aiSnap.exists()) refs.push({ ref: aiSnap.ref });
      refs.push({ ref: doc(db, 'users', user.uid) });

      for (let i = 0; i < refs.length; i += 400) {
        const batch = writeBatch(db);
        refs.slice(i, i + 400).forEach((r) => batch.delete(r.ref));
        await batch.commit();
      }

      // Apaga o login. O Firebase pode exigir login recente.
      try {
        if (auth.currentUser) {
          await deleteUser(auth.currentUser);
        }
      } catch (authErr: any) {
        console.error('Erro ao apagar login:', authErr);
        if (authErr?.code === 'auth/requires-recent-login') {
          setError(
            'Seus dados no aplicativo foram apagados. Por segurança, entre novamente e repita a exclusão para apagar o login.'
          );
          await onLogout();
          return;
        }
        throw authErr;
      }
      alert('Sua conta e seus dados foram apagados.');
      await onLogout();
    } catch (e) {
      console.error('Erro ao apagar conta:', e);
      setError('Não foi possível apagar a conta. Tente novamente.');
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
      <div className="max-w-3xl mx-auto space-y-6">
        <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white">
          <ArrowLeft size={18} /> Voltar ao painel
        </button>

        <div>
          <h1 className="text-2xl font-bold text-white">Minha conta</h1>
          <p className="text-slate-400 text-sm mt-1">Seus dados, sua privacidade e sua conta.</p>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/50 rounded-xl text-red-400 text-sm font-bold">{error}</div>
        )}
        {message && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/50 rounded-xl text-emerald-400 text-sm font-bold">{message}</div>
        )}

        {/* Dados da conta */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-emerald-500 font-bold border border-slate-700 shrink-0">
              <UserIcon size={22} />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-white text-lg truncate">{profile?.name || 'Usuário'}</h2>
              <p className="text-sm text-slate-400 truncate">{profile?.email || user?.email || ''}</p>
            </div>
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between bg-slate-950/50 p-3 rounded-lg">
              <dt className="text-slate-400">Papel</dt>
              <dd className="text-white font-bold">{roleLabel}</dd>
            </div>
            <div className="flex justify-between bg-slate-950/50 p-3 rounded-lg">
              <dt className="text-slate-400">Plano</dt>
              <dd className="text-white font-bold">{plan.name}</dd>
            </div>
            {company && (
              <div className="flex justify-between bg-slate-950/50 p-3 rounded-lg">
                <dt className="text-slate-400">Empresa</dt>
                <dd className="text-white font-bold">{company.name}</dd>
              </div>
            )}
            <div className="flex justify-between bg-slate-950/50 p-3 rounded-lg">
              <dt className="text-slate-400">Consentimento à privacidade</dt>
              <dd className="text-white font-bold">
                {profile?.consentAt ? 'Aceito (v1)' : 'Não registrado'}
              </dd>
            </div>
          </dl>
          {onPrivacy && (
            <button
              onClick={onPrivacy}
              className="mt-4 text-sm text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-2"
            >
              <ShieldCheck size={16} /> Ler a Política de Privacidade
            </button>
          )}
        </div>

        {/* Exportar dados */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-white">Exportar meus dados</h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Baixe um arquivo JSON com suas dietas, seu acompanhamento, suas refeições, seus treinos, suas conquistas e
            suas conversas com a IA.
          </p>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-70"
          >
            {exporting ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
            {exporting ? 'Exportando...' : 'Exportar meus dados'}
          </button>
        </div>

        {/* Apagar conta */}
        <div className="bg-slate-900 border border-red-500/30 rounded-2xl p-6 space-y-3">
          <h2 className="font-bold text-white">Apagar minha conta</h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Apaga sua conta, seu login e todos os seus dados no aplicativo: dietas, acompanhamento, refeições, treinos,
            conquistas e conversas com a IA. Essa ação não pode ser desfeita. Os dados de outros usuários não são
            apagados.
          </p>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className={`w-full sm:w-auto px-6 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-70 ${
              confirmDelete
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white'
            }`}
          >
            {deleting ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
            {deleting ? 'Apagando...' : confirmDelete ? 'Confirmar: apagar minha conta' : 'Apagar minha conta'}
          </button>
          {confirmDelete && !deleting && (
            <button
              onClick={() => setConfirmDelete(false)}
              className="text-sm text-slate-400 hover:text-white font-semibold"
            >
              Cancelar
            </button>
          )}
        </div>

        {loading && <p className="text-xs text-slate-500">Carregando...</p>}
      </div>
    </div>
  );
};

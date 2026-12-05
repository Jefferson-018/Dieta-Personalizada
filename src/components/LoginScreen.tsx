// src/components/LoginScreen.tsx
import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, ShieldCheck, AlertTriangle, User as UserIcon } from 'lucide-react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, User } from 'firebase/auth'; // Importa funções de login, cadastro e redefinição de senha
import { auth, ensureUserProfile, resolveInviteByCode, acceptInvite } from '../services/firebase'; // Importa nossa conexão
import { serverTimestamp } from 'firebase/firestore';
import { IMAGES } from '../data/images';
import { SafeImg } from './SafeImg';
import { PrivacyPolicy } from './PrivacyPolicy'; // Fase 3 — LGPD: política em modal
import { UserRole } from '../types';

interface LoginScreenProps {
  onLogin: (user: User) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('patient');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  // Fase 3 — LGPD: consentimento obrigatório no cadastro e convite da empresa.
  const [consent, setConsent] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [showPrivacy, setShowPrivacy] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setError('');

    try {
      // Tenta logar no Google com email e senha reais
      const cred = await signInWithEmailAndPassword(auth, email, password);
      // Contas criadas antes da Fase 1 não têm documento no Firestore:
      // cria agora com papel de paciente (profissionais antigos têm o papel
      // ajustado manualmente no console do Firestore).
      await ensureUserProfile(cred.user, 'patient');
      // Se der certo, avisa o App que logou
      onLogin(cred.user);
    } catch (err) {
      // Se der errado (senha errada, usuário não existe), mostra erro
      console.error(err);
      setError('Acesso negado. Verifique e-mail e senha.');
      setLoading(false);
    }
  };


  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    if (!name.trim()) {
      setError('Digite seu nome para criar a conta.');
      return;
    }
    // Fase 3 — LGPD: sem consentimento, não cria a conta.
    if (!consent) {
      setError('É preciso aceitar a Política de Privacidade para criar a conta.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      // Fase 3 — convite da empresa (opcional): valida ANTES de criar a
      // conta. O e-mail do cadastro tem que ser o e-mail do convite.
      let invite = null;
      if (inviteCode.trim()) {
        invite = await resolveInviteByCode(inviteCode.trim());
        if (!invite) {
          setError('Código de convite inválido ou já usado. Confira o código e tente novamente.');
          setLoading(false);
          return;
        }
        if (invite.email !== email.trim().toLowerCase()) {
          setError('O e-mail do convite não é o mesmo do cadastro. Use o e-mail que recebeu o convite.');
          setLoading(false);
          return;
        }
      }

      // Cria a conta no Firebase com e-mail e senha escolhidos pelo usuário
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      // Cria o perfil no Firestore com o papel escolhido no cadastro e o
      // consentimento LGPD registrado.
      await ensureUserProfile(cred.user, role, name.trim(), {
        consentAt: serverTimestamp(),
        consentVersion: 'v1',
      });
      // Vincula à empresa do convite, quando houver.
      if (invite) {
        await acceptInvite(invite, cred.user);
      }
      // Conta criada, entra direto no app
      onLogin(cred.user);
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError('Esse e-mail já tem uma conta. Toque em "Já tem conta? Entrar".');
      } else if (err.code === 'auth/weak-password') {
        setError('A senha precisa ter pelo menos 6 caracteres.');
      } else if (err.code === 'auth/invalid-email') {
        setError('E-mail inválido. Confira e digite novamente.');
      } else {
        setError('Não foi possível criar a conta. Verifique os dados e tente novamente.');
      }
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setMessage('');
      setError('Digite seu e-mail acima para receber o link de redefinição.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      await sendPasswordResetEmail(auth, email);
      setMessage(`Link de redefinição enviado para ${email}. Confira sua caixa de entrada.`);
    } catch (err) {
      console.error(err);
      setError('Não foi possível enviar o link. Verifique se o e-mail está cadastrado.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex relative overflow-hidden">
      {/* Painel com foto — só em telas grandes */}
      <div className="hidden lg:flex lg:w-1/2 relative img-shell">
        <SafeImg src={IMAGES.loginHero} alt="Prato saudável com ovos, abacate e legumes" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
        <div className="relative z-10 mt-auto p-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-500 mb-5 shadow-lg shadow-emerald-500/30">
            <ShieldCheck size={28} className="text-white" />
          </div>
          <h1 className="text-4xl font-black text-white leading-tight">Dieta Personalizada</h1>
          <p className="text-slate-300 mt-3 text-lg leading-relaxed max-w-md">Monte dietas e treinos sob medida em minutos — com cálculo automático, troca de alimentos e ajuda da IA em cada passo.</p>
          <div className="flex gap-2 mt-6 flex-wrap">
            <span className="text-xs font-bold bg-white/10 border border-white/15 text-white px-3 py-1.5 rounded-full">Cálculo automático</span>
            <span className="text-xs font-bold bg-white/10 border border-white/15 text-white px-3 py-1.5 rounded-full">Troca de alimentos</span>
            <span className="text-xs font-bold bg-white/10 border border-white/15 text-white px-3 py-1.5 rounded-full">Assistente de IA</span>
          </div>
        </div>
      </div>

      {/* Coluna do formulário */}
      <div className="flex-1 flex flex-col items-center justify-center p-4 relative z-10">
        {/* Banner com foto no celular */}
        <div className="w-full max-w-md h-44 rounded-3xl overflow-hidden relative mb-5 lg:hidden img-shell">
          <SafeImg src={IMAGES.loginHero} alt="Prato saudável com ovos, abacate e legumes" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent"></div>
          <p className="absolute bottom-3 left-4 text-white font-black text-xl">Dieta Personalizada</p>
        </div>

      <div className="w-full max-w-md bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 to-green-500 mb-6 shadow-lg shadow-emerald-500/30">
            <ShieldCheck size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Dieta Personalizada</h1>
          <p className="text-slate-400">Área restrita para profissionais.</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/50 rounded-xl flex items-center gap-2 text-red-400 text-sm font-bold">
            <AlertTriangle size={16} /> {error}
          </div>
        )}

        {message && (
          <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/50 rounded-xl flex items-center gap-2 text-emerald-400 text-sm font-bold">
            <ShieldCheck size={16} /> {message}
          </div>
        )}

        <form onSubmit={mode === 'login' ? handleLogin : handleSignup} className="space-y-6">
          {mode === 'signup' && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 ml-1 uppercase">Seu nome</label>
              <div className="relative">
                <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-800/50 border border-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-600 outline-none transition-all"
                  placeholder="Seu nome completo"
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 ml-1 uppercase">Email Cadastrado</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-800/50 border border-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-600 outline-none transition-all"
                placeholder="admin@dieta.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 ml-1 uppercase">Senha de Acesso</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-800/50 border border-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-600 outline-none transition-all"
                placeholder="••••••••"
              />
            </div>
          </div>

          {mode === 'signup' && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 ml-1 uppercase">Você é</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('patient')}
                  className={`py-3 px-2 rounded-xl text-sm font-bold border transition-all ${role === 'patient' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-500'}`}
                >
                  Sou paciente
                </button>
                <button
                  type="button"
                  onClick={() => setRole('professional')}
                  className={`py-3 px-2 rounded-xl text-sm font-bold border transition-all ${role === 'professional' ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-500'}`}
                >
                  Sou nutricionista ou personal
                </button>
              </div>
            </div>
          )}

          {mode === 'signup' && (
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 ml-1 uppercase">Código de convite da empresa (opcional)</label>
              <input
                type="text"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                className="w-full bg-slate-800/50 border border-slate-700 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 rounded-xl py-4 px-4 text-white placeholder-slate-600 outline-none transition-all uppercase tracking-widest font-mono"
                placeholder="Ex: K7M2QX"
                maxLength={6}
              />
              <p className="text-[11px] text-slate-500 leading-relaxed">Se você recebeu um convite da empresa, digite o código de 6 caracteres. O e-mail do cadastro precisa ser o mesmo do convite.</p>
            </div>
          )}

          {mode === 'signup' && (
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 w-5 h-5 shrink-0 accent-emerald-500"
              />
              <span className="text-sm text-slate-300 leading-relaxed">
                Li e concordo com a{' '}
                <button type="button" onClick={() => setShowPrivacy(true)} className="text-emerald-400 hover:text-emerald-300 font-semibold underline">
                  Política de Privacidade
                </button>{' '}
                e o uso dos meus dados de saúde para gerar minha dieta e meu treino.
              </span>
            </label>
          )}

          <button
            disabled={loading}
            className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white rounded-xl py-4 font-bold text-lg shadow-lg shadow-emerald-500/25 transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                Verificando...
              </span>
            ) : (
              <>{mode === 'login' ? 'Entrar no Sistema' : 'Criar minha conta'} <ArrowRight size={20} /></>
            )}
          </button>

          {mode === 'login' && (
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={loading}
              className="w-full text-center text-sm text-emerald-400 hover:text-emerald-300 font-semibold py-2 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              Esqueci minha senha
            </button>
          )}

          <button
            type="button"
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); setMessage(''); }}
            disabled={loading}
            className="w-full text-center text-sm text-slate-400 hover:text-white font-semibold py-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {mode === 'login' ? 'Não tem conta? Criar uma' : 'Já tem conta? Entrar'}
          </button>

          <button
            type="button"
            onClick={() => setShowPrivacy(true)}
            className="w-full text-center text-xs text-slate-500 hover:text-slate-300 font-semibold py-1"
          >
            Política de Privacidade
          </button>
        </form>
      </div>
      </div>

      {/* Fase 3 — LGPD: política de privacidade em modal, sem sair do login. */}
      {showPrivacy && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm overflow-y-auto" role="dialog" aria-label="Política de Privacidade">
          <div className="min-h-full p-4 flex items-start sm:items-center justify-center">
            <div className="w-full max-w-3xl">
              <PrivacyPolicy onBack={() => setShowPrivacy(false)} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

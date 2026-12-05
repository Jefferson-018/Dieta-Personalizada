// src/App.tsx
import React, { useState, lazy, Suspense } from 'react';
import { useDietCalculator } from './hooks/useDietCalculator';
import { LoginScreen } from './components/LoginScreen';
// Fase 4 — telas secundárias carregadas sob demanda (code splitting):
// só entram no bundle quando o usuário abre a tela. LoginScreen e o
// wizard da calculadora continuam carregados de imediato.
import { normalizeText } from './utils/text'; // usado no passo 3 da calculadora
const Dashboard = lazy(() => import('./components/Dashboard').then(m => ({ default: m.Dashboard }))); // <--- NOVO
const Progress = lazy(() => import('./components/Progress').then(m => ({ default: m.Progress }))); // Fase 1 — acompanhamento
const MealBuilder = lazy(() => import('./components/MealBuilder').then(m => ({ default: m.MealBuilder }))); // Fase 2 — refeição livre e busca
const ShoppingList = lazy(() => import('./components/ShoppingList').then(m => ({ default: m.ShoppingList }))); // Fase 2 — lista de compras
const WorkoutTracker = lazy(() => import('./components/WorkoutTracker').then(m => ({ default: m.WorkoutTracker }))); // Fase 2 — treino com progressão
const Gamification = lazy(() => import('./components/Gamification').then(m => ({ default: m.Gamification }))); // Fase 2 — conquistas
const Reminders = lazy(() => import('./components/Reminders').then(m => ({ default: m.Reminders }))); // Fase 2 — lembretes
const CompanyDashboard = lazy(() => import('./components/CompanyDashboard').then(m => ({ default: m.CompanyDashboard }))); // Fase 3 — empresa
const Plans = lazy(() => import('./components/Plans').then(m => ({ default: m.Plans }))); // Fase 3 — planos
const Account = lazy(() => import('./components/Account').then(m => ({ default: m.Account }))); // Fase 3 — LGPD: minha conta
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy').then(m => ({ default: m.PrivacyPolicy }))); // Fase 3 — LGPD: privacidade
const HealthDashboard = lazy(() => import('./components/HealthDashboard').then(m => ({ default: m.HealthDashboard }))); // Fase 4 — saúde do app
// Fase 4 — o PDF (jsPDF) só é carregado quando o usuário pede o download:
// o import de generatePDF virou dinâmico no botão "Baixar PDF".
import { db, auth, getCurrentUserProfile, resolveUserByEmail } from './services/firebase'; // <--- NOVO
import { signOut, User } from 'firebase/auth';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'; // <--- NOVO
import { foodDatabase, ROLE_LABELS, MEAL_LABELS } from './data/database';
import { Activity, ChevronRight, ChevronLeft, Flame, Dumbbell, Utensils, Check, BrainCircuit, ShoppingCart, Save, Sparkles, RefreshCw, Beef, Wheat, Droplet, Droplets, Search, X } from 'lucide-react';
import { UserData, FoodRole, HealthProfile, UserProfile } from './types';
import { AIChat } from './components/AIChat';
import { AIAssistant } from './components/AIAssistant';
import { IMAGES } from './data/images';
import { SafeImg } from './components/SafeImg';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  // Fase 1 — usuário logado e perfil (papel) guardados no App.
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currentView, setCurrentView] = useState<'dashboard' | 'calculator' | 'progress' | 'mealBuilder' | 'shopping' | 'workout' | 'rewards' | 'reminders' | 'company' | 'plans' | 'account' | 'privacy' | 'health'>('dashboard'); // Controla a tela
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false); // Loading do salvamento
  
  const [step, setStep] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'diet' | 'workout' | 'ai'>('diet');
  const [selectedFoods, setSelectedFoods] = useState<number[]>([]);
  // Fase 2 — busca por nome no passo 3 (preferências).
  const [foodSearch, setFoodSearch] = useState('');
  const [healthProfile, setHealthProfile] = useState<HealthProfile>({ dietary: [], allergies: '', pain: '' });

  // Nomes dos alimentos que a pessoa curtiu — a IA usa como ponto de partida
  // e recomenda a melhor versão de cada um para o objetivo dela.
  const selectedFoodNames = foodDatabase
      .filter(f => f.id && selectedFoods.includes(f.id))
      .map(f => f.name);

  const toggleDietary = (option: string) => {
      setHealthProfile(prev => ({
          ...prev,
          dietary: prev.dietary.includes(option)
              ? prev.dietary.filter(d => d !== option)
              : [...prev.dietary, option]
      }));
  };

  const [userData, setUserData] = useState<UserData>({
      name: '', goal: 'loss', weight: '', height: '', age: '', sex: 'male', activityLevel: 'moderate'
  });

  // Fase 1 — e-mail do paciente da dieta (preenchido pelo profissional).
  const [patientEmail, setPatientEmail] = useState('');

  const { calculate, result, swapItem, swapOptions } = useDietCalculator();

  const toggleFood = (id: number) => {
      setSelectedFoods(prev => 
        prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
      );
  };

  const handleCalculate = () => {
    setIsProcessing(true);

    setTimeout(() => {
        calculate(userData, selectedFoods);
        setIsProcessing(false);
        setStep(4);
    }, 900);
  };

  // FUNÇÃO DE SALVAR NO FIREBASE
  // Fase 1 — a dieta salva carrega o dono (paciente, resolvido pelo e-mail)
  // e o profissional que criou. Sem dono, a dieta fica visível só para admin.
  const handleSaveDiet = async () => {
      if (!result) return;
      setIsSaving(true);
      try {
          let ownerId = user?.uid || '';
          let ownerEmail = user?.email || '';
          let patientWithoutAccount = false;
          const targetEmail = (patientEmail || '').trim().toLowerCase();
          if (targetEmail && targetEmail !== (user?.email || '').toLowerCase()) {
              const patient = await resolveUserByEmail(targetEmail);
              if (patient) {
                  ownerId = patient.uid;
                  ownerEmail = patient.email;
              } else {
                  patientWithoutAccount = true;
              }
          }
          await addDoc(collection(db, "diets"), {
              userData,
              healthProfile,
              result,
              selectedFoods,
              ownerId,
              ownerEmail,
              professionalId: user?.uid || '',
              // Fase 3 — empresa do profissional no momento do salvamento.
              companyId: profile?.companyId || null,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
          });
          alert(patientWithoutAccount
              ? "Dieta salva! O paciente ainda não tem conta — peça para criar com este e-mail: " + targetEmail
              : "Paciente salvo com sucesso!");
          setCurrentView('dashboard'); // Volta pro painel
          setStep(1); // Reseta a calculadora
          setUserData({ name: '', goal: 'loss', weight: '', height: '', age: '', sex: 'male', activityLevel: 'moderate' });
          setSelectedFoods([]);
          setPatientEmail('');
      } catch (e) {
          console.error("Erro ao salvar", e);
          alert("Erro ao salvar. Tente novamente.");
      } finally {
          setIsSaving(false);
      }
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setUserData(prev => ({ ...prev, [name]: value }));
  };

  const handleOptionSelect = (key: keyof UserData, value: any) => {
    setUserData(prev => ({ ...prev, [key]: value }));
  };

  const nextStep = () => { 
      if (step === 2) {
         if (!userData.name || !userData.weight || !userData.height || !userData.age) {
            alert("Preencha todos os dados para continuar.");
            return;
         }
      }
      if (step === 3) handleCalculate(); 
      else setStep(prev => prev + 1); 
  };
  
  // Fase 1 — ao logar, guarda o usuário e carrega o perfil (papel) do Firestore.
  const handleLogin = async (loggedUser: User) => {
      setUser(loggedUser);
      setIsAuthenticated(true);
      try {
          const p = await getCurrentUserProfile();
          setProfile(p);
      } catch (e) {
          console.error("Erro ao carregar perfil", e);
          setProfile(null);
      }
  };

  // Fase 4 — recarrega o perfil (ex.: após mudança de plano na empresa).
  const refreshProfile = async () => {
      try {
          const p = await getCurrentUserProfile();
          setProfile(p);
      } catch (e) {
          console.error("Erro ao recarregar perfil", e);
      }
  };

  // Fase 4 — o PDF (jsPDF) só é carregado quando o usuário pede o download.
  const handleDownloadPDF = async () => {
      if (!result) return;
      const { generatePDF } = await import('./utils/generatePDF');
      generatePDF(userData, result);
  };

  const prevStep = () => setStep(prev => prev - 1);
  const handleLogout = async () => {
      try { await signOut(auth); } catch (e) { console.error("Erro ao sair", e); }
      setIsAuthenticated(false);
      setUser(null);
      setProfile(null);
      setStep(1);
      setSelectedFoods([]);
  };

  // Seleção por FUNÇÃO do alimento. Cada alimento mostra em quais
  // refeições ele entra (Café, Almoço, Lanche, Jantar), para o usuário
  // escolher o que gosta sabendo onde aquilo vai aparecer no plano.
  const ROLE_GROUPS: { role: FoodRole; title: string; hint: string; img: string }[] = [
      { role: 'protein', title: 'Proteínas', hint: 'Carnes, ovos e whey', img: IMAGES.role.protein },
      { role: 'carb', title: 'Carboidratos', hint: 'Pães, arroz, batata e tapioca', img: IMAGES.role.carb },
      { role: 'bean', title: 'Leguminosas', hint: 'Feijão e lentilha', img: IMAGES.role.bean },
      { role: 'fruit', title: 'Frutas', hint: 'Para o café da manhã e os lanches', img: IMAGES.role.fruit },
      { role: 'dairy', title: 'Laticínios', hint: 'Queijos, iogurte e requeijão', img: IMAGES.role.dairy },
      { role: 'fat', title: 'Gorduras boas', hint: 'Pasta de amendoim e abacate', img: IMAGES.role.fat },
      { role: 'veg', title: 'Vegetais', hint: 'Brócolis, cenoura e abobrinha para acompanhar', img: IMAGES.role.veg },
  ];

  const DIETARY_OPTIONS = ['Sem lactose', 'Sem glúten', 'Vegetariano', 'Vegano', 'Sem carne vermelha', 'Sem açúcar'];

  // Textos da assistente de IA em cada passo do fluxo.
  const AI_STEP_COPY: Record<number, { title: string; subtitle: string; suggestions: string[] }> = {
      1: { title: 'Assistente IA', subtitle: 'Converse sobre objetivo, restrições, alergias e dores', suggestions: ['Gosto de arroz e quero secar. Qual a melhor versão?', 'Tenho dor no joelho, o que muda no treino?', 'Sou intolerante à lactose, e agora?'] },
      2: { title: 'Assistente IA', subtitle: 'Tire dúvidas sobre seus dados e sua rotina', suggestions: ['Qual nível de atividade devo colocar?', 'Tenho dor nas costas, posso treinar?'] },
      3: { title: 'Assistente IA', subtitle: 'Peça recomendações com base no que você gosta', suggestions: ['Quais as melhores versões dos alimentos que curti?', 'Não gosto de frango, o que comer no lugar?', 'Monte meu café da manhã com o que eu gosto'] },
  };
  const aiCopy = AI_STEP_COPY[step];

  // Fase 4 — fallback das telas carregadas sob demanda.
  const loadingFallback = (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
          <p className="text-slate-400 font-medium">Carregando...</p>
      </div>
  );

  // 1. LOGIN
  if (!isAuthenticated) return <LoginScreen onLogin={handleLogin} />;

  // 2. DASHBOARD (PAINEL)
  if (currentView === 'dashboard') {
      return (
          <Suspense fallback={loadingFallback}>
              <Dashboard user={user} profile={profile} onLogout={handleLogout} onNewDiet={() => setCurrentView('calculator')} onProgress={() => setCurrentView('progress')} onMealBuilder={() => setCurrentView('mealBuilder')} onShopping={() => setCurrentView('shopping')} onWorkout={() => setCurrentView('workout')} onRewards={() => setCurrentView('rewards')} onReminders={() => setCurrentView('reminders')} onCompany={() => setCurrentView('company')} onPlans={() => setCurrentView('plans')} onAccount={() => setCurrentView('account')} onPrivacy={() => setCurrentView('privacy')} onHealth={() => setCurrentView('health')} />
          </Suspense>
      );
  }

  // 2a. FASE 4 — saúde do app (só admin; o botão fica no Dashboard).
  if (currentView === 'health') {
      return (
          <Suspense fallback={loadingFallback}>
              <HealthDashboard user={user} profile={profile} onBack={() => setCurrentView('dashboard')} />
          </Suspense>
      );
  }

  // 2b. EVOLUÇÃO (ACOMPANHAMENTO)
  if (currentView === 'progress') {
      return (
          <Suspense fallback={loadingFallback}>
              <Progress user={user} profile={profile} onBack={() => setCurrentView('dashboard')} />
          </Suspense>
      );
  }

  // 2c. FASE 2 — montar refeição livre
  if (currentView === 'mealBuilder') {
      return (
          <Suspense fallback={loadingFallback}>
              <MealBuilder user={user} profile={profile} onBack={() => setCurrentView('dashboard')} />
          </Suspense>
      );
  }

  // 2d. FASE 2 — lista de compras da semana
  if (currentView === 'shopping') {
      return (
          <Suspense fallback={loadingFallback}>
              <ShoppingList result={result} user={user} onBack={() => setCurrentView('dashboard')} />
          </Suspense>
      );
  }

  // 2e. FASE 2 — treino com progressão
  if (currentView === 'workout') {
      return (
          <Suspense fallback={loadingFallback}>
              <WorkoutTracker user={user} profile={profile} onBack={() => setCurrentView('dashboard')} />
          </Suspense>
      );
  }

  // 2f. FASE 2 — conquistas e gamificação
  if (currentView === 'rewards') {
      return (
          <Suspense fallback={loadingFallback}>
              <Gamification user={user} profile={profile} onBack={() => setCurrentView('dashboard')} />
          </Suspense>
      );
  }

  // 2g. FASE 2 — lembretes
  if (currentView === 'reminders') {
      return (
          <Suspense fallback={loadingFallback}>
              <Reminders user={user} result={result} onBack={() => setCurrentView('dashboard')} />
          </Suspense>
      );
  }

  // 2h. FASE 3 — painel da empresa
  if (currentView === 'company') {
      return (
          <Suspense fallback={loadingFallback}>
              <CompanyDashboard user={user} profile={profile} onBack={() => setCurrentView('dashboard')} onProfileRefresh={refreshProfile} />
          </Suspense>
      );
  }

  // 2i. FASE 3 — planos e assinatura
  if (currentView === 'plans') {
      return (
          <Suspense fallback={loadingFallback}>
              <Plans profile={profile} onBack={() => setCurrentView('dashboard')} />
          </Suspense>
      );
  }

  // 2j. FASE 3 — minha conta (LGPD: exportar e apagar dados)
  if (currentView === 'account') {
      return (
          <Suspense fallback={loadingFallback}>
              <Account user={user} profile={profile} onBack={() => setCurrentView('dashboard')} onLogout={handleLogout} onPrivacy={() => setCurrentView('privacy')} />
          </Suspense>
      );
  }

  // 2k. FASE 3 — política de privacidade
  if (currentView === 'privacy') {
      return (
          <Suspense fallback={loadingFallback}>
              <PrivacyPolicy onBack={() => setCurrentView('dashboard')} />
          </Suspense>
      );
  }

  // 3. LOADING CALCULADORA
  if (isProcessing) {
      return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
            <div className="relative">
                <div className="w-24 h-24 border-4 border-emerald-900 rounded-full"></div>
                <div className="w-24 h-24 border-4 border-t-emerald-500 border-r-emerald-500 border-b-transparent border-l-transparent rounded-full animate-spin absolute top-0 left-0"></div>
                <BrainCircuit className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-emerald-400 animate-pulse" size={40} />
            </div>
            <h2 className="text-white text-xl font-bold mt-8 mb-2">Processando</h2>
            <p className="text-emerald-400 font-mono text-sm">IA analisando perfil...</p>
        </div>
      );
  }

  // 4. CALCULADORA (WIZARD)
  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-emerald-500 selection:text-white flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-800 overflow-hidden flex flex-col h-[90vh] md:h-[800px] relative">
        <div className="absolute top-[-10%] left-[-10%] w-64 h-64 bg-emerald-600 rounded-full mix-blend-multiply filter blur-[100px] opacity-20 animate-pulse"></div>
        
        {/* Header */}
        <div className="relative z-10 px-6 pt-6 pb-5 bg-slate-900/80 backdrop-blur-md border-b border-white/5">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 shrink-0"><Dumbbell size={20} /></div>
                    <div>
                        <span className="text-[11px] font-bold tracking-[0.18em] text-emerald-500 uppercase">Dieta Personalizada</span>
                        <h1 className="text-xl font-bold tracking-tight text-white leading-tight">
                            {step === 1 && "Defina a Meta"}
                            {step === 2 && "Dados do Aluno"}
                            {step === 3 && "Preferências"}
                            {step === 4 && "Protocolo Gerado"}
                        </h1>
                    </div>
                </div>
                <button onClick={() => setCurrentView('dashboard')} aria-label="Voltar ao Painel" className="text-slate-500 hover:text-white hover:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 text-sm font-bold bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 transition-colors shrink-0">CANCELAR</button>
            </div>
            <div className="flex gap-1.5 mt-4" aria-hidden="true">
                {[1, 2, 3, 4].map((n) => (
                    <div key={n} className={`h-1.5 flex-1 rounded-full transition-colors ${step >= n ? 'bg-emerald-500' : 'bg-slate-800'}`} />
                ))}
            </div>
            <p className="text-xs text-slate-500 mt-2 font-medium">Passo {step} de 4</p>
        </div>

        <div className="relative z-10 flex-1 overflow-y-auto p-6 scrollbar-hide">
            {step < 4 && (
                <div className="mb-6">
                    <AIAssistant
                        userData={userData}
                        healthProfile={healthProfile}
                        result={result}
                        step={step}
                        selectedFoodNames={selectedFoodNames}
                        title={aiCopy.title}
                        subtitle={aiCopy.subtitle}
                        suggestions={aiCopy.suggestions}
                        userId={user?.uid}
                        onPlans={() => setCurrentView('plans')}
                        planId={profile?.planId || 'free'}
                    />
                </div>
            )}
            {step === 1 && (
                <div className="space-y-4 animate-fade-in-up">
                    {[{ id: 'loss', icon: Flame, title: "Secar Gordura", desc: "Definição máxima (-15%)", color: "from-orange-500 to-red-600", img: IMAGES.goalLoss }, { id: 'maintain', icon: Activity, title: "Manutenção", desc: "Saúde e Performance", color: "from-blue-500 to-cyan-500", img: IMAGES.goalMaintain }, { id: 'mass', icon: Dumbbell, title: "Ganhar Massa", desc: "Volume muscular (+15%)", color: "from-emerald-500 to-green-600", img: IMAGES.goalMass }].map((option) => {
                        const isSelected = userData.goal === option.id;
                        return (
                            <button key={option.id} onClick={() => { handleOptionSelect('goal', option.id); setTimeout(() => setStep(2), 200); }} className={`w-full group relative p-1 rounded-2xl transition-all duration-300 ${isSelected ? 'scale-[1.02]' : 'hover:scale-[1.01]'}`}>
                                <div className={`absolute inset-0 rounded-2xl bg-gradient-to-r ${option.color} transition-opacity duration-300 ${isSelected ? 'opacity-100' : 'opacity-0'}`}></div>
                                <div className="relative bg-slate-800 h-full rounded-xl overflow-hidden border border-slate-700/50 text-left">
                                    <div className="relative h-28 img-shell">
                                        <SafeImg src={option.img} alt={option.title} className="absolute inset-0 w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-800 via-slate-800/20 to-transparent"></div>
                                    </div>
                                    <div className="p-5 flex items-center gap-4">
                                        <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${option.color} flex items-center justify-center shadow-lg text-white shrink-0`}><option.icon size={24} /></div>
                                        <div className="text-left flex-1"><h3 className={`font-bold text-lg ${isSelected ? 'text-white' : 'text-slate-300'}`}>{option.title}</h3><p className="text-xs text-slate-500 font-medium">{option.desc}</p></div>
                                        {isSelected && <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center text-emerald-600 shrink-0"><Check size={14} strokeWidth={4} /></div>}
                                    </div>
                                </div>
                            </button>
                        )
                    })}
                    <div className="space-y-4 pt-2">
                        <div>
                            <h3 className="text-sm font-bold text-slate-300">Saúde e restrições</h3>
                            <p className="text-xs text-slate-500 mt-1">A IA usa estas informações para adaptar sua dieta e seu treino. Você também pode conversar sobre isso com a assistente acima.</p>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 ml-1">RESTRIÇÕES ALIMENTARES</label>
                            <div className="flex flex-wrap gap-2">
                                {DIETARY_OPTIONS.map((option) => {
                                    const isSelected = healthProfile.dietary.includes(option);
                                    return (
                                        <button key={option} type="button" onClick={() => toggleDietary(option)} className={`px-3 py-2 rounded-full text-xs font-bold border transition-all ${isSelected ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-500'}`}>{option}</button>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-500 ml-1">ALERGIAS</label>
                            <input type="text" value={healthProfile.allergies} onChange={(e) => setHealthProfile(prev => ({ ...prev, allergies: e.target.value }))} placeholder="Ex: camarão, castanhas, glúten" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-sm font-medium outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-bold text-slate-500 ml-1">DOR, LESÃO OU LIMITAÇÃO DE MOVIMENTO</label>
                            <textarea value={healthProfile.pain} onChange={(e) => setHealthProfile(prev => ({ ...prev, pain: e.target.value }))} placeholder="Ex: dor no joelho direito, não consigo agachar nem subir escadas" rows={3} className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-sm font-medium outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all resize-none" />
                        </div>
                    </div>
                </div>
            )}
            
            {step === 2 && (
                <div className="space-y-6 animate-fade-in-up">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 ml-1">NOME COMPLETO</label>
                        <input type="text" name="name" value={userData.name} onChange={handleInput} placeholder="Ex: João Silva" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-lg font-bold outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" />
                    </div>
                    {/* Fase 1 — e-mail do paciente: o profissional informa para vincular a dieta à conta do paciente. Para o paciente, o campo vem travado com o próprio e-mail. */}
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 ml-1">E-MAIL DO PACIENTE</label>
                        <input
                            type="email"
                            value={profile?.role === 'professional' ? patientEmail : (user?.email || '')}
                            onChange={(e) => setPatientEmail(e.target.value)}
                            disabled={profile?.role !== 'professional'}
                            placeholder={profile?.role === 'professional' ? 'E-mail da conta do paciente (opcional)' : ''}
                            className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-sm font-medium outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all disabled:opacity-60"
                        />
                        <p className="text-[11px] text-slate-500 leading-relaxed">A dieta fica vinculada a este e-mail. Se o paciente ainda não tiver conta, peça para criar uma com este e-mail.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 bg-slate-800 p-1 rounded-xl border border-slate-700">{['male', 'female'].map(s => (<button key={s} onClick={() => handleOptionSelect('sex', s)} className={`py-3 rounded-lg text-sm font-bold transition-all ${userData.sex === s ? 'bg-slate-700 text-white shadow-lg' : 'text-slate-500'}`}>{s === 'male' ? 'Homem' : 'Mulher'}</button>))}</div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1"><label className="text-xs font-bold text-slate-500 ml-1">PESO (KG)</label><input type="number" name="weight" value={userData.weight} onChange={handleInput} placeholder="75" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-xl font-bold outline-none" /></div>
                        <div className="space-y-1"><label className="text-xs font-bold text-slate-500 ml-1">ALTURA (CM)</label><input type="number" name="height" value={userData.height} onChange={handleInput} placeholder="175" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-xl font-bold outline-none" /></div>
                    </div>
                    <div className="space-y-1"><label className="text-xs font-bold text-slate-500 ml-1">IDADE</label><input type="number" name="age" value={userData.age} onChange={handleInput} placeholder="25" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-xl font-bold outline-none" /></div>
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 ml-1">NÍVEL DE ATIVIDADE</label>
                        <select name="activityLevel" aria-label="Nível de Atividade" value={userData.activityLevel} onChange={handleInput} className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-sm font-medium outline-none cursor-pointer">
                            <option value="sedentary">Sedentário</option>
                            <option value="light">Leve</option>
                            <option value="moderate">Moderado</option>
                            <option value="active">Ativo</option>
                        </select>
                    </div>
                </div>
            )}

            {step === 3 && (
                <div className="space-y-8 animate-fade-in-up pb-10">
                    <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl flex gap-3">
                        <div className="text-emerald-400 mt-0.5"><ShoppingCart size={20}/></div>
                        <p className="text-xs text-emerald-200/80 leading-relaxed">Selecione o que o aluno gosta em cada grupo. Cada alimento só aparece nas refeições indicadas nele — e depois dá para trocar qualquer item do plano por outro da mesma função.</p>
                    </div>

                    {/* Fase 2 — busca por nome: filtra os alimentos de todos os grupos. */}
                    <div className="relative">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                        <input
                            type="text"
                            value={foodSearch}
                            onChange={(e) => setFoodSearch(e.target.value)}
                            placeholder="Buscar alimento por nome..."
                            aria-label="Buscar alimento por nome"
                            className="w-full bg-slate-800/50 border border-slate-700 rounded-xl pl-10 pr-10 py-3 text-white text-sm outline-none focus:border-emerald-500"
                        />
                        {foodSearch && (
                            <button onClick={() => setFoodSearch('')} aria-label="Limpar busca" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                                <X size={18} />
                            </button>
                        )}
                    </div>

                    {ROLE_GROUPS.map((group) => {
                        const term = normalizeText(foodSearch);
                        const foods = foodDatabase
                            .filter(f => f.role === group.role)
                            .filter(f => term === '' || normalizeText(f.name).includes(term));
                        if (foods.length === 0) return null;
                        const selectedCount = foods.filter(f => f.id && selectedFoods.includes(f.id)).length;
                        return (
                        <div key={group.role} className="space-y-3">
                            <div className="flex items-center gap-3">
                                <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 img-shell border border-slate-700/50">
                                    <SafeImg src={group.img} alt={group.title} className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-baseline justify-between gap-2">
                                        <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider">{group.title}</h3>
                                        <span className="text-xs font-bold text-emerald-400 whitespace-nowrap">{selectedCount} selecionado{selectedCount === 1 ? '' : 's'}</span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">{group.hint}</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                {foods.map((food) => {
                                    const isSelected = food.id && selectedFoods.includes(food.id);
                                    return (
                                        <button key={food.id} onClick={() => food.id && toggleFood(food.id)} className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden ${isSelected ? 'bg-emerald-900/30 border-emerald-500/50' : 'bg-slate-800/40 border-slate-700 hover:border-slate-600'}`}>
                                            <span className={`text-sm font-bold block pr-5 ${isSelected ? 'text-emerald-400' : 'text-slate-300'}`}>{food.name}</span>
                                            <span className="text-xs text-slate-500 block mt-1">{food.calories} kcal / 100g</span>
                                            <span className="flex flex-wrap gap-1 mt-2">{(food.meals || []).map(m => (<span key={m} className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-400">{MEAL_LABELS[m]}</span>))}</span>
                                            {isSelected && <div className="absolute top-2 right-2 text-emerald-500"><Check size={14} strokeWidth={4} /></div>}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        );
                    })}
                    {foodSearch.trim() !== '' && ROLE_GROUPS.every(g => foodDatabase.filter(f => f.role === g.role).filter(f => normalizeText(f.name).includes(normalizeText(foodSearch))).length === 0) && (
                        <p className="text-sm text-slate-500 text-center py-6">Nenhum alimento encontrado para "{foodSearch}".</p>
                    )}
                </div>
            )}
            
            {step === 4 && result && (
                <div className="space-y-6 animate-fade-in-up pb-20">
                     <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 to-green-700 rounded-3xl p-6 text-center shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-400/30">
                        <SafeImg src={IMAGES.dashboardBanner} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20" />
                        <div className="relative z-10">
                        <p className="text-emerald-200 text-sm uppercase font-bold">Meta Diária</p>
                        <h2 className="text-5xl font-black text-white my-2">{result.calories} <span className="text-xl font-normal">kcal</span></h2>
                        <div className="flex justify-center gap-4 text-xs font-bold bg-black/20 py-2 rounded-full mx-auto w-fit px-6">
                            <span className="flex items-center gap-1"><Beef size={14} /> {result.macros.p}g Prot</span>
                            <span className="flex items-center gap-1"><Wheat size={14} /> {result.macros.c}g Carb</span>
                            <span className="flex items-center gap-1"><Droplet size={14} /> {result.macros.f}g Gord</span>
                            <span className="flex items-center gap-1"><Droplets size={14} /> {(Number(userData.weight) * 35 / 1000).toFixed(1)}L Água</span>
                        </div>
                        </div>
                    </div>

                    <div className="flex p-1 bg-slate-800/50 rounded-xl border border-slate-700"><button onClick={() => setActiveTab('diet')} className={`flex-1 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${activeTab === 'diet' ? 'bg-slate-700 text-white shadow-md' : 'text-slate-500'}`}><Utensils size={16} /> Dieta</button><button onClick={() => setActiveTab('workout')} className={`flex-1 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${activeTab === 'workout' ? 'bg-slate-700 text-white shadow-md' : 'text-slate-500'}`}><Dumbbell size={16} /> Treino</button><button onClick={() => setActiveTab('ai')} className={`flex-1 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${activeTab === 'ai' ? 'bg-slate-700 text-white shadow-md' : 'text-slate-500'}`}><Sparkles size={16} /> IA</button></div>
                    
                    {activeTab === 'diet' && (
                        <div className="space-y-4">
                            <div className="bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl flex gap-2 items-start">
                                <RefreshCw size={16} className="text-emerald-400 mt-0.5 shrink-0" />
                                <p className="text-xs text-emerald-200/80 leading-relaxed">Não gostou de um item? Toque no botão de trocar ao lado dele: entra outro alimento da mesma função, e as calorias da refeição são recalculadas.</p>
                            </div>
                            {result.meals.map((meal, idx) => (
                                <div key={idx} className="bg-slate-800/40 border border-slate-700/50 hover:border-slate-600 rounded-2xl overflow-hidden transition-colors">
                                    <div className="relative h-32 img-shell">
                                        <SafeImg src={IMAGES.meal[meal.id ?? 'lunch']} alt={meal.name} className="absolute inset-0 w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/30 to-transparent"></div>
                                        <div className="absolute bottom-3 left-4 flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center text-white text-xs font-bold">{meal.time.split(':')[0]}h</div>
                                            <span className="font-bold text-white text-lg drop-shadow">{meal.name}</span>
                                        </div>
                                        <span className="absolute bottom-3 right-4 text-xs font-bold text-white bg-black/50 backdrop-blur px-2 py-1 rounded-md border border-white/20">{meal.calories} kcal</span>
                                    </div>
                                    <div className="p-5">
                                    <ul className="space-y-3">{meal.items.map((item, i) => {
                                        const canSwap = !!item.slotRoles && swapOptions(idx, i).length > 0;
                                        const roleLabel = item.slotRoles && item.slotRoles.length > 0 ? ROLE_LABELS[item.slotRoles[0]] : null;
                                        return (
                                        <li key={i} className="text-sm text-slate-300 flex items-center justify-between gap-2 border-b border-slate-700/50 pb-2 last:border-0 last:pb-0">
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap"><span className="font-medium text-slate-200">{item.name}</span>{roleLabel && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">{roleLabel}</span>}</div>
                                                <div className="text-xs text-slate-500 mt-0.5">{item.obs}{item.displayPortion ? ` • ${item.displayPortion}` : ''}</div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="text-emerald-400 font-bold text-xs whitespace-nowrap">{item.itemCalories ?? ''} kcal</span>
                                                {item.slotRoles && (
                                                    <button type="button" onClick={() => swapItem(idx, i)} disabled={!canSwap} title={canSwap ? 'Trocar por outro alimento da mesma função' : 'Sem outra opção nesta função'} aria-label={`Trocar ${item.name}`} className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-emerald-400 hover:bg-slate-700 hover:border-emerald-500/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                                                        <RefreshCw size={15} />
                                                    </button>
                                                )}
                                            </div>
                                        </li>);
                                    })}</ul>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {activeTab === 'workout' && (
                         <div className="space-y-4">
                             <AIAssistant
                                 userData={userData}
                                 healthProfile={healthProfile}
                                 result={result}
                                 step={4}
                                 selectedFoodNames={selectedFoodNames}
                                 title="IA do treino"
                                 subtitle="Adapta os exercícios à sua dor e às suas limitações"
                                 suggestions={['Adapte o treino para a minha dor', 'Não consigo agachar, o que fazer no lugar?', 'Quero um treino sem impacto para hoje']}
                                 userId={user?.uid}
                                 onPlans={() => setCurrentView('plans')}
                                 planId={profile?.planId || 'free'}
                             />
                             {/* Fase 2 — registrar o treino com carga, repetições e progressão. */}
                             <button onClick={() => setCurrentView('workout')} className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 transition-all">
                                 <Dumbbell size={18} /> Registrar treino de hoje
                             </button>
                             {result.workoutPlan.map((workout, idx) => (<div key={idx} className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden"><div className="relative h-28 img-shell"><SafeImg src={IMAGES.workout} alt="Treino com barra na academia" className="absolute inset-0 w-full h-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/30 to-transparent"></div><h4 className="absolute bottom-3 left-4 font-bold text-white flex items-center gap-2"><Dumbbell size={18} className="text-emerald-400"/> {workout.title}</h4></div><div className="divide-y divide-slate-700/50">{workout.exercises.map((ex, i) => (<div key={i} className="p-4 flex justify-between items-center"><span className="text-sm font-medium text-slate-300">{ex.name}</span><span className="text-xs font-bold text-white bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700">{ex.sets}</span></div>))}</div></div>))}
                         </div>
                    )}
                    {activeTab === 'ai' && (
                        <AIChat userData={userData} result={result} healthProfile={healthProfile} selectedFoodNames={selectedFoodNames} step={4} userId={user?.uid} onPlans={() => setCurrentView('plans')} planId={profile?.planId || 'free'} />
                    )}
                </div>
            )}
        </div>

        {step > 1 && (
            <div className="p-6 bg-slate-900 border-t border-slate-800 flex gap-4 relative z-20">
                <button onClick={prevStep} aria-label="Voltar" className="p-4 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 border border-transparent transition-all"><ChevronLeft /></button>
                {step === 4 ? (
                    <div className="flex-1 flex gap-2">
                        <button onClick={handleSaveDiet} disabled={isSaving} className="bg-slate-800 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 active:scale-[0.98] text-white font-bold rounded-xl px-6 flex items-center gap-2 border border-slate-700 transition-all">
                             {isSaving ? "Salvando..." : <><Save size={18}/> Salvar</>}
                        </button>
                        <button onClick={handleDownloadPDF} className="flex-1 bg-emerald-600 hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 active:scale-[0.98] text-white font-bold rounded-xl py-4 flex justify-center gap-2 items-center transition-all">Baixar PDF <Check size={18}/></button>
                    </div>
                ) : (
                    <button onClick={nextStep} className="flex-1 bg-emerald-600 hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 active:scale-[0.98] text-white font-bold rounded-xl py-4 flex justify-center gap-2 items-center transition-all">{step === 3 ? 'Calcular Protocolo' : 'Continuar'} <ChevronRight /></button>
                )}
            </div>
        )}
      </div>
    </div>
  );
}

export default App;

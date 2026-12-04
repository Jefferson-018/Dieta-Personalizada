// src/App.tsx
import React, { useState } from 'react';
import { useDietCalculator } from './hooks/useDietCalculator';
import { LoginScreen } from './components/LoginScreen';
import { Dashboard } from './components/Dashboard'; // <--- NOVO
import { generatePDF } from './utils/generatePDF'; 
import { db } from './services/firebase'; // <--- NOVO
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'; // <--- NOVO
import { foodDatabase, ROLE_LABELS, MEAL_LABELS } from './data/database';
import { Activity, ChevronRight, ChevronLeft, Flame, Dumbbell, Utensils, Check, BrainCircuit, ShoppingCart, Save, Sparkles, RefreshCw } from 'lucide-react';
import { UserData, FoodRole } from './types';
import { AIChat } from './components/AIChat';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentView, setCurrentView] = useState<'dashboard' | 'calculator'>('dashboard'); // Controla a tela
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false); // Loading do salvamento
  
  const [step, setStep] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'diet' | 'workout' | 'ai'>('diet');
  const [selectedFoods, setSelectedFoods] = useState<number[]>([]);

  const [userData, setUserData] = useState<UserData>({ 
      name: '', goal: 'loss', weight: '', height: '', age: '', sex: 'male', activityLevel: 'moderate' 
  });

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
    }, 3200);
  };

  // FUNÇÃO DE SALVAR NO FIREBASE
  const handleSaveDiet = async () => {
      if (!result) return;
      setIsSaving(true);
      try {
          await addDoc(collection(db, "diets"), {
              userData,
              result,
              selectedFoods,
              createdAt: serverTimestamp()
          });
          alert("Paciente salvo com sucesso!");
          setCurrentView('dashboard'); // Volta pro painel
          setStep(1); // Reseta a calculadora
          setUserData({ name: '', goal: 'loss', weight: '', height: '', age: '', sex: 'male', activityLevel: 'moderate' });
          setSelectedFoods([]);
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
  
  const prevStep = () => setStep(prev => prev - 1);
  const handleLogout = () => { setIsAuthenticated(false); setStep(1); setSelectedFoods([]); };

  // Seleção por FUNÇÃO do alimento. Cada alimento mostra em quais
  // refeições ele entra (Café, Almoço, Lanche, Jantar), para o usuário
  // escolher o que gosta sabendo onde aquilo vai aparecer no plano.
  const ROLE_GROUPS: { role: FoodRole; title: string; hint: string }[] = [
      { role: 'protein', title: 'Proteínas', hint: 'Carnes, ovos e whey' },
      { role: 'carb', title: 'Carboidratos', hint: 'Pães, arroz, batata e tapioca' },
      { role: 'bean', title: 'Leguminosas', hint: 'Feijão e lentilha' },
      { role: 'fruit', title: 'Frutas', hint: 'Para o café da manhã e os lanches' },
      { role: 'dairy', title: 'Laticínios', hint: 'Queijos, iogurte e requeijão' },
      { role: 'fat', title: 'Gorduras boas', hint: 'Pasta de amendoim' },
  ];

  // 1. LOGIN
  if (!isAuthenticated) return <LoginScreen onLogin={() => setIsAuthenticated(true)} />;

  // 2. DASHBOARD (PAINEL)
  if (currentView === 'dashboard') {
      return <Dashboard onLogout={handleLogout} onNewDiet={() => setCurrentView('calculator')} />;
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
            {step === 1 && (
                <div className="space-y-4 animate-fade-in-up">
                    {[{ id: 'loss', icon: Flame, title: "Secar Gordura", desc: "Definição máxima (-15%)", color: "from-orange-500 to-red-600" }, { id: 'maintain', icon: Activity, title: "Manutenção", desc: "Saúde e Performance", color: "from-blue-500 to-cyan-500" }, { id: 'mass', icon: Dumbbell, title: "Ganhar Massa", desc: "Volume muscular (+15%)", color: "from-emerald-500 to-green-600" }].map((option) => {
                        const isSelected = userData.goal === option.id;
                        return (
                            <button key={option.id} onClick={() => { handleOptionSelect('goal', option.id); setTimeout(() => setStep(2), 200); }} className={`w-full group relative p-1 rounded-2xl transition-all duration-300 ${isSelected ? 'scale-[1.02]' : 'hover:scale-[1.01]'}`}>
                                <div className={`absolute inset-0 rounded-2xl bg-gradient-to-r ${option.color} transition-opacity duration-300 ${isSelected ? 'opacity-100' : 'opacity-0'}`}></div>
                                <div className="relative bg-slate-800 h-full rounded-xl p-5 flex items-center gap-4 border border-slate-700/50">
                                    <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${option.color} flex items-center justify-center shadow-lg text-white`}><option.icon size={24} /></div>
                                    <div className="text-left flex-1"><h3 className={`font-bold text-lg ${isSelected ? 'text-white' : 'text-slate-300'}`}>{option.title}</h3><p className="text-xs text-slate-500 font-medium">{option.desc}</p></div>
                                    {isSelected && <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center text-emerald-600"><Check size={14} strokeWidth={4} /></div>}
                                </div>
                            </button>
                        )
                    })}
                </div>
            )}
            
            {step === 2 && (
                <div className="space-y-6 animate-fade-in-up">
                    <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 ml-1">NOME COMPLETO</label>
                        <input type="text" name="name" value={userData.name} onChange={handleInput} placeholder="Ex: João Silva" className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-white text-lg font-bold outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" />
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

                    {ROLE_GROUPS.map((group) => {
                        const foods = foodDatabase.filter(f => f.role === group.role);
                        const selectedCount = foods.filter(f => f.id && selectedFoods.includes(f.id)).length;
                        return (
                        <div key={group.role} className="space-y-3">
                            <div className="flex items-baseline justify-between">
                                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">{group.title}</h3>
                                <span className="text-xs font-bold text-slate-500">{selectedCount} selecionado{selectedCount === 1 ? '' : 's'}</span>
                            </div>
                            <p className="text-xs text-slate-500 -mt-1">{group.hint}</p>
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
                </div>
            )}
            
            {step === 4 && result && (
                <div className="space-y-6 animate-fade-in-up pb-20">
                     <div className="bg-gradient-to-br from-emerald-600 to-green-700 rounded-3xl p-6 text-center shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-400/30">
                        <p className="text-emerald-200 text-sm uppercase font-bold">Meta Diária</p>
                        <h2 className="text-5xl font-black text-white my-2">{result.calories} <span className="text-xl font-normal">kcal</span></h2>
                        <div className="flex justify-center gap-4 text-xs font-bold bg-black/20 py-2 rounded-full mx-auto w-fit px-6">
                            <span>🥩 {result.macros.p}g Prot</span>
                            <span>🍚 {result.macros.c}g Carb</span>
                            <span>🧈 {result.macros.f}g Gord</span>
                            <span>💧 {(Number(userData.weight) * 35 / 1000).toFixed(1)}L Água</span>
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
                                <div key={idx} className="bg-slate-800/40 border border-slate-700/50 hover:border-slate-600 rounded-2xl p-5 transition-colors">
                                    <div className="flex justify-between items-center mb-4"><div className="flex items-center gap-3"><div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-emerald-400 text-xs font-bold">{meal.time.split(':')[0]}h</div><span className="font-bold text-white">{meal.name}</span></div><span className="text-xs font-bold text-slate-500 bg-slate-900 px-2 py-1 rounded-md border border-slate-700">{meal.calories} kcal</span></div>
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
                            ))}
                        </div>
                    )}
                    {activeTab === 'workout' && (
                         <div className="space-y-4">{result.workoutPlan.map((workout, idx) => (<div key={idx} className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden"><div className="bg-slate-700/50 p-4 border-b border-slate-700"><h4 className="font-bold text-white flex items-center gap-2"><Dumbbell size={18} className="text-emerald-400"/> {workout.title}</h4></div><div className="divide-y divide-slate-700/50">{workout.exercises.map((ex, i) => (<div key={i} className="p-4 flex justify-between items-center"><span className="text-sm font-medium text-slate-300">{ex.name}</span><span className="text-xs font-bold text-white bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-700">{ex.sets}</span></div>))}</div></div>))}</div>
                    )}
                    {activeTab === 'ai' && (
                        <AIChat userData={userData} result={result} />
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
                        <button onClick={() => result && generatePDF(userData, result)} className="flex-1 bg-emerald-600 hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 active:scale-[0.98] text-white font-bold rounded-xl py-4 flex justify-center gap-2 items-center transition-all">Baixar PDF <Check size={18}/></button>
                    </div>
                ) : (
                    <button onClick={nextStep} className="flex-1 bg-emerald-600 hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 active:scale-[0.98] text-white font-bold rounded-xl py-4 flex justify-center gap-2 transition-all">{step === 3 ? 'Calcular Protocolo' : 'Continuar'} <ChevronRight /></button>
                )}
            </div>
        )}
      </div>
    </div>
  );
}

export default App;
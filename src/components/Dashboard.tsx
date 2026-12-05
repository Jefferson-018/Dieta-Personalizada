// src/components/Dashboard.tsx
import React, { useEffect, useState } from 'react';
import { db } from '../services/firebase';
import { collection, getDocs, query, where, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Plus, Search, FileText, User, Calendar, LogOut, Loader2, Dumbbell, TrendingUp, Copy, Check, Pencil, Share2, RefreshCw, X, Trophy, Bell, UtensilsCrossed, ShoppingCart, Building2, CreditCard, ShieldCheck, Activity } from 'lucide-react';
import { DietResult, UserData, SavedDiet, UserProfile, FoodItem, Meal } from '../types';
import { foodDatabase } from '../data/database';
import { IMAGES } from '../data/images';
import { SafeImg } from './SafeImg';
import { User as FirebaseUser } from 'firebase/auth';

interface DashboardProps {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  onNewDiet: () => void;
  onLogout: () => void;
  onProgress?: () => void;
  // Fase 2 — ferramentas.
  onMealBuilder?: () => void;
  onShopping?: () => void;
  onWorkout?: () => void;
  onRewards?: () => void;
  onReminders?: () => void;
  // Fase 3 — empresa, planos e conta.
  onCompany?: () => void;
  onPlans?: () => void;
  onAccount?: () => void;
  onPrivacy?: () => void;
  // Fase 4 — saúde do app (só admin).
  onHealth?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, profile, onNewDiet, onLogout, onProgress, onMealBuilder, onShopping, onWorkout, onRewards, onReminders, onCompany, onPlans, onAccount, onPrivacy, onHealth }) => {
  const [loading, setLoading] = useState(true);
  const [diets, setDiets] = useState<SavedDiet[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [codeCopied, setCodeCopied] = useState(false);
  // Fase 1 — edição da dieta salva.
  const [editingDiet, setEditingDiet] = useState<SavedDiet | null>(null);
  const [editedResult, setEditedResult] = useState<DietResult | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const role = profile?.role ?? 'patient';
  const title = role === 'admin' ? 'Todas as dietas' : role === 'professional' ? 'Painel do Especialista' : 'Minhas dietas';
  const subtitle = role === 'admin'
    ? 'Você vê todas as dietas, incluindo as antigas sem dono.'
    : role === 'professional'
      ? 'Gerencie seus pacientes e protocolos.'
      : 'Suas dietas e treinos em um só lugar.';

  useEffect(() => {
    const fetchDiets = async () => {
      try {
        const dietCollection = collection(db, "diets");
        // Fase 1 — isolamento por papel: cada um só busca as dietas que pode ver.
        // A ordenação é feita no cliente para não exigir índice composto no Firestore.
        let q;
        if (role === 'admin') {
          q = query(dietCollection);
        } else if (role === 'professional') {
          q = query(dietCollection, where("professionalId", "==", user?.uid || ''));
        } else {
          q = query(dietCollection, where("ownerId", "==", user?.uid || ''));
        }
        const snapshot = await getDocs(q);
        const dietList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SavedDiet));
        dietList.sort((a, b) => {
          const ta = a.createdAt?.seconds ?? 0;
          const tb = b.createdAt?.seconds ?? 0;
          return tb - ta;
        });
        setDiets(dietList);
      } catch (error) {
        console.error("Erro ao buscar dietas:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDiets();
  }, [role, user?.uid]);

  const filteredDiets = diets.filter(d =>
    d.userData.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const copyProfessionalCode = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCodeCopied(true);
      setTimeout(() => setCodeCopied(false), 2000);
    } catch (e) {
      console.error("Erro ao copiar código", e);
    }
  };

  // -------------------------------------------------------------------------
  // Fase 1 — edição da dieta salva e compartilhamento
  // -------------------------------------------------------------------------

  // Monta um item com porção em gramas e calorias recalculadas, igual ao
  // cálculo do plano original (medida caseira quando o alimento tem unidade).
  const buildEditedItem = (food: FoodItem, targetCals: number, slotRoles: string[], slotShare: number, obs: string): FoodItem => {
    if (!food.calories || food.calories <= 0) {
      return { ...food, obs, displayPortion: food.displayPortion || 'À vontade', portionGrams: 0, itemCalories: 0, slotRoles: slotRoles as any, slotShare };
    }
    let grams = Math.round((targetCals / food.calories) * 100);
    if (food.maxGrams && grams > food.maxGrams) grams = food.maxGrams;
    let displayPortion: string;
    let portionGrams = grams;
    if (food.unit && food.unitGrams) {
      const units = Math.max(1, Math.round(grams / food.unitGrams));
      portionGrams = units * food.unitGrams;
      const unitLabel = units === 1 ? food.unit : (food.unitPlural || food.unit);
      displayPortion = `${units} ${unitLabel} (${portionGrams}g)`;
    } else {
      displayPortion = `${grams}g`;
    }
    const itemCalories = Math.round((portionGrams / 100) * food.calories);
    return { ...food, obs, displayPortion, portionGrams, itemCalories, slotRoles: slotRoles as any, slotShare };
  };

  const recalcResult = (meals: Meal[]): DietResult | null => {
    if (!editedResult) return null;
    const calories = meals.reduce((sum, m) => sum + m.calories, 0);
    return { ...editedResult, meals, calories };
  };

  const openEdit = (diet: SavedDiet) => {
    setEditingDiet(diet);
    setEditedResult(JSON.parse(JSON.stringify(diet.result)));
  };

  // Troca um item por outro alimento da mesma função e refeição.
  const swapSavedItem = (mealIndex: number, itemIndex: number) => {
    if (!editedResult) return;
    const meal = editedResult.meals[mealIndex];
    const item = meal?.items[itemIndex];
    if (!meal || !item || !item.slotRoles || !item.id) return;
    const options = foodDatabase.filter(f =>
      f.id !== item.id && f.role && item.slotRoles!.includes(f.role) && f.meals?.includes(meal.id!)
    );
    if (options.length === 0) return;
    const next = options[Math.floor(Math.random() * options.length)];
    const targetCals = (meal.requiredCals || meal.calories) * (item.slotShare || 0);
    const newItem = buildEditedItem(next, targetCals, item.slotRoles, item.slotShare || 0, item.obs || '');
    const meals = editedResult.meals.map((m, mi) => {
      if (mi !== mealIndex) return m;
      const items = m.items.map((it, ii) => (ii === itemIndex ? newItem : it));
      return { ...m, items, calories: items.reduce((s, i) => s + (i.itemCalories ?? 0), 0) };
    });
    setEditedResult(recalcResult(meals));
  };

  // Altera a porção em gramas de um item e recalcula as calorias.
  const changePortion = (mealIndex: number, itemIndex: number, grams: number) => {
    if (!editedResult || !grams || grams <= 0) return;
    const meal = editedResult.meals[mealIndex];
    const item = meal?.items[itemIndex];
    if (!meal || !item) return;
    const finalItem: FoodItem = { ...item, portionGrams: grams, itemCalories: Math.round((grams / 100) * (item.calories || 0)) };
    if (item.unit && item.unitGrams) {
      const units = Math.max(1, Math.round(grams / item.unitGrams));
      finalItem.portionGrams = units * item.unitGrams;
      const unitLabel = units === 1 ? item.unit : (item.unitPlural || item.unit);
      finalItem.displayPortion = `${units} ${unitLabel} (${finalItem.portionGrams}g)`;
      finalItem.itemCalories = Math.round((finalItem.portionGrams / 100) * (item.calories || 0));
    } else {
      finalItem.displayPortion = `${grams}g`;
    }
    const meals = editedResult.meals.map((m, mi) => {
      if (mi !== mealIndex) return m;
      const items = m.items.map((it, ii) => (ii === itemIndex ? finalItem : it));
      return { ...m, items, calories: items.reduce((s, i) => s + (i.itemCalories ?? 0), 0) };
    });
    setEditedResult(recalcResult(meals));
  };

  const saveEditedDiet = async () => {
    if (!editingDiet || !editedResult) return;
    setSavingEdit(true);
    try {
      await updateDoc(doc(db, "diets", editingDiet.id), {
        result: editedResult,
        updatedAt: serverTimestamp(),
      });
      setDiets(prev => prev.map(d => d.id === editingDiet.id ? { ...d, result: editedResult, updatedAt: new Date() as any } : d));
      setEditingDiet(null);
      setEditedResult(null);
      alert("Dieta atualizada com sucesso!");
    } catch (e) {
      console.error("Erro ao salvar edição", e);
      alert("Erro ao salvar a edição. Tente novamente.");
    } finally {
      setSavingEdit(false);
    }
  };

  // Fase 4 — PDF da dieta: o jsPDF só é carregado quando o usuário pede o download.
  const downloadDietPDF = async (diet: SavedDiet) => {
      const { generatePDF } = await import('../utils/generatePDF');
      generatePDF(diet.userData as UserData, diet.result as DietResult);
  };

  // Compartilha a dieta: usa o compartilhamento do sistema quando disponível
  // (abre WhatsApp, e-mail etc.) ou copia um resumo em texto.
  const shareDiet = async (diet: SavedDiet) => {
    const mealsText = diet.result.meals.map(m =>
      `${m.name} (${m.calories} kcal): ${m.items.map(i => `${i.name} ${i.displayPortion || ''}`).join(', ')}`
    ).join('\n');
    const text = `Dieta Personalizada — ${diet.userData.name}\nMeta diária: ${diet.result.calories} kcal\n\n${mealsText}\n\nVeja no app: https://dieta-personalizada-psi.vercel.app`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Dieta — ${diet.userData.name}`, text });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        alert("Resumo da dieta copiado. Cole onde quiser compartilhar.");
      } else {
        alert(text);
      }
    } catch (e) {
      // O usuário cancelou o compartilhamento — não é erro.
      console.error("Compartilhamento cancelado ou indisponível", e);
    }
  };

  // Fase 2 — ferramentas do painel.
  const tools = [
    { label: 'Montar refeição', icon: UtensilsCrossed, onClick: onMealBuilder },
    { label: 'Lista de compras', icon: ShoppingCart, onClick: onShopping },
    { label: 'Meu treino', icon: Dumbbell, onClick: onWorkout },
    { label: 'Conquistas', icon: Trophy, onClick: onRewards },
    { label: 'Lembretes', icon: Bell, onClick: onReminders },
  ];

  // Fase 3 — empresa, planos e conta (só os botões com destino definido).
  const accountTools = [
    ...(role === 'professional' ? [{ label: 'Minha empresa', icon: Building2, onClick: onCompany }] : []),
    { label: 'Planos', icon: CreditCard, onClick: onPlans },
    { label: 'Minha conta', icon: User, onClick: onAccount },
    { label: 'Privacidade', icon: ShieldCheck, onClick: onPrivacy },
  ].filter((t) => !!t.onClick);

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
      <div className="max-w-5xl mx-auto space-y-8">

        {/* Header do Painel */}
        <div className="relative overflow-hidden rounded-3xl border border-white/5">
            <SafeImg src={IMAGES.dashboardBanner} alt="Bowl saudável com legumes e vegetais" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-slate-950/75"></div>
            <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:justify-between sm:items-center p-6">
            <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 shrink-0"><Dumbbell size={22} /></div>
                <div>
                    <span className="text-[11px] font-bold tracking-[0.18em] text-emerald-500 uppercase">Dieta Personalizada</span>
                    <h1 className="text-2xl font-bold tracking-tight text-white leading-tight">{title}</h1>
                    <p className="text-slate-400 text-sm">{subtitle}</p>
                </div>
            </div>
            <div className="flex gap-3 flex-wrap">
                {onProgress && (
                    <button onClick={onProgress} className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 text-white font-bold flex items-center gap-2 transition-all border border-slate-700">
                        <TrendingUp size={20} /> {role === 'professional' ? 'Evolução dos pacientes' : 'Minha Evolução'}
                    </button>
                )}
                {/* Fase 4 — saúde do app: só aparece para admin. */}
                {role === 'admin' && onHealth && (
                    <button onClick={onHealth} className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 text-white font-bold flex items-center gap-2 transition-all border border-slate-700">
                        <Activity size={20} /> Saúde do app
                    </button>
                )}
                {/* CORREÇÃO AQUI: Adicionado aria-label="Sair" */}
                <button onClick={onLogout} aria-label="Sair" className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:text-red-400 hover:border-red-400/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors border border-slate-700">
                    <LogOut size={20} />
                </button>
                <button onClick={onNewDiet} className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 active:scale-[0.98] text-white font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/20">
                    <Plus size={20} /> Novo Paciente
                </button>
            </div>
            </div>
        </div>

        {/* Código do profissional — o paciente usa este código para se vincular */}
        {role === 'professional' && user?.uid && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-500 uppercase">Seu código de profissional</p>
                    <p className="text-sm text-slate-300 font-mono truncate mt-1">{user.uid}</p>
                    <p className="text-xs text-slate-500 mt-1">Compartilhe este código com seus pacientes para vincular as dietas a você.</p>
                </div>
                <button onClick={copyProfessionalCode} className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-bold flex items-center gap-2 transition-all shrink-0">
                    {codeCopied ? <><Check size={16} className="text-emerald-400" /> Copiado</> : <><Copy size={16} /> Copiar código</>}
                </button>
            </div>
        )}

        {/* Fase 2 — ferramentas: refeição livre, lista de compras, treino, conquistas e lembretes. */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {tools.map((tool) => {
                const ToolIcon = tool.icon;
                return (
                    <button
                        key={tool.label}
                        onClick={tool.onClick}
                        className="bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-4 flex flex-col items-start gap-2 text-left transition-all"
                    >
                        <ToolIcon size={20} className="text-emerald-400" />
                        <span className="text-sm font-bold text-white">{tool.label}</span>
                    </button>
                );
            })}
        </div>

        {/* Fase 3 — empresa, planos e conta. */}
        {accountTools.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {accountTools.map((tool) => {
                  const ToolIcon = tool.icon;
                  return (
                      <button
                          key={tool.label}
                          onClick={tool.onClick}
                          className="bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-4 flex flex-col items-start gap-2 text-left transition-all"
                      >
                          <ToolIcon size={20} className="text-emerald-400" />
                          <span className="text-sm font-bold text-white">{tool.label}</span>
                      </button>
                  );
              })}
          </div>
        )}

        {/* Barra de Pesquisa */}
        <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
            <input
                type="text"
                placeholder="Buscar paciente por nome..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-4 pl-12 pr-4 text-white placeholder-slate-500 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none transition-all"
            />
        </div>

        {/* Lista de Pacientes */}
        {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="animate-spin text-emerald-500" size={40} /></div>
        ) : filteredDiets.length === 0 ? (
            <div className="text-center py-20 opacity-50 border-2 border-dashed border-slate-800 rounded-3xl">
                <User size={48} className="mx-auto mb-4 text-slate-600" />
                <p className="font-medium text-slate-300">Nenhum paciente cadastrado ainda.</p>
                <p className="text-sm text-slate-500 mt-1">Clique em Novo Paciente para criar o primeiro protocolo.</p>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDiets.map((diet) => (
                    <div key={diet.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-emerald-500/50 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/30 transition-all group relative">
                        <div className="relative h-24 img-shell">
                            <SafeImg src={diet.userData.goal === 'mass' ? IMAGES.goalMass : diet.userData.goal === 'loss' ? IMAGES.goalLoss : IMAGES.goalMaintain} alt={diet.userData.goal === 'mass' ? 'Ganhar massa' : diet.userData.goal === 'loss' ? 'Secar gordura' : 'Manutenção'} className="absolute inset-0 w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/20 to-transparent"></div>
                            <span className="absolute bottom-2 left-4 text-[11px] font-bold uppercase tracking-wider bg-black/50 backdrop-blur text-emerald-300 px-2 py-1 rounded-md border border-white/10">{diet.userData.goal === 'loss' ? 'Secar' : diet.userData.goal === 'mass' ? 'Hipertrofia' : 'Manter'}</span>
                        </div>
                        <div className="p-5">
                        <div className="absolute top-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                             {/* CORREÇÃO AQUI: Adicionado aria-label="Baixar PDF" */}
                             <button
                                onClick={() => downloadDietPDF(diet)}
                                aria-label="Baixar PDF"
                                className="bg-emerald-600 text-white p-2 rounded-lg shadow-lg hover:scale-110 transition-transform"
                                title="Baixar PDF Novamente"
                             >
                                <FileText size={18} />
                             </button>
                        </div>

                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-emerald-500 font-bold border border-slate-700">
                                {diet.userData.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                                <h3 className="font-bold text-white truncate w-40">{diet.userData.name}</h3>
                            </div>
                        </div>

                        <div className="space-y-2 text-sm text-slate-400 mb-4">
                            <div className="flex justify-between items-center bg-slate-950/50 p-2 rounded-lg">
                                <span className="flex items-center gap-2"><Calendar size={14}/> Data</span>
                                <span className="text-white">{diet.createdAt ? new Date(diet.createdAt.seconds * 1000).toLocaleDateString() : 'Hoje'}</span>
                            </div>
                            <div className="flex justify-between items-center bg-slate-950/50 p-2 rounded-lg">
                                <span>Calorias</span>
                                <span className="text-emerald-400 font-bold">{diet.result.calories} kcal</span>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => openEdit(diet)}
                                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all"
                            >
                                <Pencil size={15} /> Editar
                            </button>
                            <button
                                onClick={() => shareDiet(diet)}
                                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-all"
                            >
                                <Share2 size={15} /> Compartilhar
                            </button>
                        </div>
                        </div>
                    </div>
                ))}
            </div>
        )}

        {/* Modal de edição da dieta salva */}
        {editingDiet && editedResult && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4" role="dialog" aria-label="Editar dieta">
            <div className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-3xl max-h-[90vh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between p-5 border-b border-slate-800">
                <div>
                  <h2 className="font-bold text-white text-lg">Editar dieta — {editingDiet.userData.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Troque a porção em gramas ou troque o item por outro da mesma função. Total atual: <span className="text-emerald-400 font-bold">{editedResult.calories} kcal</span></p>
                </div>
                <button onClick={() => { setEditingDiet(null); setEditedResult(null); }} aria-label="Fechar edição" className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white border border-slate-700">
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {editedResult.meals.map((meal, mi) => (
                  <div key={mi} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold text-white text-sm">{meal.name}</h3>
                      <span className="text-xs font-bold text-emerald-400">{meal.calories} kcal</span>
                    </div>
                    <ul className="space-y-2">
                      {meal.items.map((item, ii) => {
                        const canSwap = !!item.slotRoles && item.id !== undefined;
                        return (
                          <li key={ii} className="bg-slate-800/50 border border-slate-700 rounded-xl p-3 flex items-center gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-slate-200 truncate">{item.name}</p>
                              <p className="text-xs text-slate-500">{item.displayPortion || ''} • {item.itemCalories ?? ''} kcal</p>
                            </div>
                            {(item.portionGrams ?? 0) > 0 && (
                              <label className="flex items-center gap-1 text-xs text-slate-400 shrink-0">
                                <input
                                  type="number"
                                  min={10}
                                  max={1000}
                                  defaultValue={item.portionGrams}
                                  onBlur={(e) => { const v = Number(e.target.value); if (v > 0) changePortion(mi, ii, v); }}
                                  className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white text-sm font-bold outline-none focus:border-emerald-500"
                                  aria-label={`Porção em gramas de ${item.name}`}
                                />
                                g
                              </label>
                            )}
                            {canSwap && (
                              <button
                                type="button"
                                onClick={() => swapSavedItem(mi, ii)}
                                title="Trocar por outro alimento da mesma função"
                                aria-label={`Trocar ${item.name}`}
                                className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-emerald-400 hover:bg-slate-700 shrink-0"
                              >
                                <RefreshCw size={15} />
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="p-5 border-t border-slate-800 flex gap-3">
                <button onClick={() => { setEditingDiet(null); setEditedResult(null); }} className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold transition-all">
                  Cancelar
                </button>
                <button onClick={saveEditedDiet} disabled={savingEdit} className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-all disabled:opacity-70">
                  {savingEdit ? 'Salvando...' : 'Salvar alterações'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

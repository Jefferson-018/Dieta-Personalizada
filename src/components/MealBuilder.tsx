// src/components/MealBuilder.tsx
// Fase 2 — Montar refeição livre: o usuário escolhe a refeição, busca
// alimentos por nome, define a quantidade em gramas (com atalho de
// medida caseira) e salva a refeição no Firestore (coleção customMeals).
import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../services/firebase';
import { collection, addDoc, getDocs, query, where, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { ArrowLeft, Search, Plus, Trash2, Loader2, Check, UtensilsCrossed, Save, X } from 'lucide-react';
import { FoodItem, MealId, UserProfile } from '../types';
import { foodDatabase, MEAL_LABELS } from '../data/database';
import { User as FirebaseUser } from 'firebase/auth';

interface MealBuilderProps {
  user: FirebaseUser | null;
  profile?: UserProfile | null;
  onBack: () => void;
}

// Item de uma refeição livre salva no Firestore.
export interface CustomMealItem {
  foodId?: number;
  name: string;
  grams: number;
  calories: number;
  macros: { p: number; c: number; f: number };
}

export interface CustomMeal {
  id?: string;
  userId: string;
  companyId?: string | null;
  mealId: MealId;
  name: string;
  items: CustomMealItem[];
  totals: { calories: number; p: number; c: number; f: number };
  createdAt?: any;
}

// Um alimento adicionado à refeição em montagem, antes de salvar.
interface DraftItem {
  food: FoodItem;
  grams: number;
}

// Normaliza para busca sem acento ("maca" encontra "maçã").
// Fase 4 — a função vive em utils/text.ts para não puxar o MealBuilder
// inteiro para o bundle inicial; aqui só é reexportada para quem já
// importava dela.
export { normalizeText } from '../utils/text';

// Totais de um item a partir dos valores por 100g da base.
const itemTotals = (food: FoodItem, grams: number): CustomMealItem => {
  const factor = grams / 100;
  return {
    foodId: food.id,
    name: food.name,
    grams,
    calories: Math.round(food.calories * factor),
    macros: {
      p: Math.round((food.macros?.P ?? 0) * factor * 10) / 10,
      c: Math.round((food.macros?.C ?? 0) * factor * 10) / 10,
      f: Math.round((food.macros?.G ?? 0) * factor * 10) / 10,
    },
  };
};

// Medida caseira aproximada ("2 fatias (50g)").
const householdLabel = (food: FoodItem, grams: number): string => {
  if (!food.unit || !food.unitGrams) return `${grams}g`;
  const units = Math.max(1, Math.round(grams / food.unitGrams));
  const label = units === 1 ? food.unit : (food.unitPlural || food.unit);
  return `${units} ${label} (${units * food.unitGrams}g)`;
};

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

const MEAL_ORDER: MealId[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export const MealBuilder: React.FC<MealBuilderProps> = ({ user, profile, onBack }) => {
  const [mealId, setMealId] = useState<MealId>('lunch');
  const [search, setSearch] = useState('');
  const [gramsInput, setGramsInput] = useState<Record<number, string>>({});
  const [draft, setDraft] = useState<DraftItem[]>([]);
  const [name, setName] = useState('');
  const [savedMeals, setSavedMeals] = useState<CustomMeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Alimentos da refeição escolhida, filtrados pela busca (nome sem acento).
  const results = useMemo(() => {
    const term = normalizeText(search);
    return foodDatabase
      .filter(f => f.meals?.includes(mealId))
      .filter(f => term === '' || normalizeText(f.name).includes(term))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [mealId, search]);

  const totals = useMemo(() => {
    const items = draft.map(d => itemTotals(d.food, d.grams));
    return {
      calories: items.reduce((s, i) => s + i.calories, 0),
      p: Math.round(items.reduce((s, i) => s + i.macros.p, 0) * 10) / 10,
      c: Math.round(items.reduce((s, i) => s + i.macros.c, 0) * 10) / 10,
      f: Math.round(items.reduce((s, i) => s + i.macros.f, 0) * 10) / 10,
    };
  }, [draft]);

  const fetchSavedMeals = async () => {
    if (!user?.uid) { setSavedMeals([]); setLoading(false); return; }
    setLoading(true);
    try {
      const q = query(collection(db, "customMeals"), where("userId", "==", user.uid));
      const snapshot = await getDocs(q);
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as CustomMeal));
      // Ordenação no cliente para não exigir índice composto no Firestore.
      list.sort((a, b) => (toDate(b.createdAt)?.getTime() ?? 0) - (toDate(a.createdAt)?.getTime() ?? 0));
      setSavedMeals(list);
    } catch (e) {
      console.error("Erro ao buscar refeições livres:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedMeals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  const addFood = (food: FoodItem) => {
    const key = food.id ?? 0;
    const raw = gramsInput[key];
    let grams = raw ? Number(raw.replace(',', '.')) : 0;
    if (!grams || grams <= 0) grams = food.unitGrams ?? 100;
    if (food.maxGrams && grams > food.maxGrams) grams = food.maxGrams;
    setDraft(prev => {
      const existing = prev.findIndex(d => d.food.id === food.id);
      if (existing >= 0) {
        const next = [...prev];
        next[existing] = { food, grams: next[existing].grams + grams };
        return next;
      }
      return [...prev, { food, grams }];
    });
    setGramsInput(prev => ({ ...prev, [key]: '' }));
  };

  const setUnitShortcut = (food: FoodItem, units: number) => {
    if (!food.unitGrams) return;
    const grams = units * food.unitGrams;
    setDraft(prev => {
      const existing = prev.findIndex(d => d.food.id === food.id);
      if (existing >= 0) {
        const next = [...prev];
        next[existing] = { food, grams };
        return next;
      }
      return [...prev, { food, grams }];
    });
  };

  const removeDraftItem = (foodId?: number) => {
    setDraft(prev => prev.filter(d => d.food.id !== foodId));
  };

  const handleSave = async () => {
    if (!user?.uid) return;
    if (draft.length === 0) {
      alert("Adicione pelo menos um alimento para salvar a refeição.");
      return;
    }
    setSaving(true);
    try {
      const items = draft.map(d => itemTotals(d.food, d.grams));
      await addDoc(collection(db, "customMeals"), {
        userId: user.uid,
        companyId: profile?.companyId || null,
        mealId,
        name: name.trim() || `${MEAL_LABELS[mealId]} livre`,
        items,
        totals,
        createdAt: serverTimestamp(),
      });
      setDraft([]);
      setName('');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      await fetchSavedMeals();
    } catch (err) {
      console.error("Erro ao salvar refeição livre:", err);
      alert("Erro ao salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (!window.confirm("Excluir esta refeição livre?")) return;
    setDeletingId(id);
    try {
      await deleteDoc(doc(db, "customMeals", id));
      setSavedMeals(prev => prev.filter(m => m.id !== id));
    } catch (err) {
      console.error("Erro ao excluir refeição livre:", err);
      alert("Erro ao excluir. Tente novamente.");
    } finally {
      setDeletingId(null);
    }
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
              <UtensilsCrossed size={22} className="text-emerald-400" /> Montar refeição livre
            </h1>
            <p className="text-slate-400 text-sm">
              Escolha a refeição, busque os alimentos e monte a porção em gramas. Os valores são calculados na hora, a partir da base por 100g.
            </p>
          </div>
        </div>

        {/* Refeição */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-white">Qual refeição?</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {MEAL_ORDER.map(m => (
              <button
                key={m}
                onClick={() => setMealId(m)}
                className={`p-3 rounded-xl border text-sm font-bold transition-all ${mealId === m ? 'bg-emerald-900/30 border-emerald-500/50 text-emerald-400' : 'bg-slate-800/40 border-slate-700 text-slate-300 hover:border-slate-600'}`}
              >
                {MEAL_LABELS[m]}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500">NOME DA REFEIÇÃO (OPCIONAL)</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`${MEAL_LABELS[mealId]} livre`}
              className="w-full bg-slate-800/50 border border-slate-700 rounded-xl p-3 text-white text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar alimento por nome..."
              className="w-full bg-slate-800/50 border border-slate-700 rounded-xl pl-10 pr-10 py-3 text-white text-sm outline-none focus:border-emerald-500"
            />
            {search && (
              <button onClick={() => setSearch('')} aria-label="Limpar busca" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white">
                <X size={18} />
              </button>
            )}
          </div>

          {results.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">
              Nenhum alimento encontrado{search ? ` para "${search}"` : ''} nesta refeição.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800 max-h-96 overflow-y-auto">
              {results.map(food => {
                const key = food.id ?? 0;
                const inDraft = draft.some(d => d.food.id === food.id);
                return (
                  <li key={food.id} className="py-3 flex flex-wrap items-center gap-2">
                    <div className="flex-1 min-w-[140px]">
                      <p className="text-sm font-bold text-white">
                        {food.name}
                        {inDraft && <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-900/40 border border-emerald-500/40 text-emerald-400">ADICIONADO</span>}
                      </p>
                      <p className="text-xs text-slate-500">
                        {food.calories} kcal / 100g
                        {food.unit && food.unitGrams ? ` · 1 ${food.unit} = ${food.unitGrams}g` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="1"
                        value={gramsInput[key] ?? ''}
                        onChange={(e) => setGramsInput(prev => ({ ...prev, [key]: e.target.value }))}
                        placeholder={food.unitGrams ? String(food.unitGrams) : '100'}
                        aria-label={`Quantidade em gramas de ${food.name}`}
                        className="w-20 bg-slate-800/50 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm font-bold outline-none focus:border-emerald-500"
                      />
                      <span className="text-xs text-slate-500">g</span>
                      {food.unit && food.unitGrams && (
                        <button
                          onClick={() => setUnitShortcut(food, 1)}
                          title={`1 ${food.unit} (${food.unitGrams}g)`}
                          className="text-xs font-bold px-2.5 py-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:border-emerald-500 hover:text-emerald-400 transition-colors"
                        >
                          1 {food.unit}
                        </button>
                      )}
                      <button
                        onClick={() => addFood(food)}
                        aria-label={`Adicionar ${food.name}`}
                        className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Refeição em montagem */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-white">
            Sua refeição — {MEAL_LABELS[mealId]}
            <span className="ml-2 text-xs font-bold text-slate-500">{draft.length} {draft.length === 1 ? 'item' : 'itens'}</span>
          </h2>
          {draft.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">
              Nenhum alimento adicionado ainda. Busque acima e informe a quantidade em gramas.
            </p>
          ) : (
            <>
              <ul className="divide-y divide-slate-800">
                {draft.map(d => {
                  const t = itemTotals(d.food, d.grams);
                  return (
                    <li key={d.food.id} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="font-bold text-white flex-1 min-w-[120px]">{d.food.name}</span>
                      <span className="text-slate-400">{householdLabel(d.food, d.grams)}</span>
                      <span className="text-slate-400">P {t.macros.p}g · C {t.macros.c}g · G {t.macros.f}g</span>
                      <span className="text-emerald-400 font-bold">{t.calories} kcal</span>
                      <button onClick={() => removeDraftItem(d.food.id)} aria-label={`Remover ${d.food.name}`} className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-3">
                  <p className="text-xs font-bold text-slate-500 uppercase">Calorias</p>
                  <p className="text-xl font-black text-white mt-1">{totals.calories} kcal</p>
                </div>
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-3">
                  <p className="text-xs font-bold text-slate-500 uppercase">Proteína</p>
                  <p className="text-xl font-black text-white mt-1">{totals.p} g</p>
                </div>
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-3">
                  <p className="text-xs font-bold text-slate-500 uppercase">Carboidrato</p>
                  <p className="text-xl font-black text-white mt-1">{totals.c} g</p>
                </div>
                <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-3">
                  <p className="text-xs font-bold text-slate-500 uppercase">Gordura</p>
                  <p className="text-xl font-black text-white mt-1">{totals.f} g</p>
                </div>
              </div>
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl px-6 py-3 flex items-center justify-center gap-2 transition-all disabled:opacity-70"
              >
                {saving ? 'Salvando...' : saved ? <><Check size={18} /> Refeição salva</> : <><Save size={18} /> Salvar refeição</>}
              </button>
            </>
          )}
        </div>

        {/* Refeições livres salvas */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <h2 className="font-bold text-white mb-4">Refeições livres salvas</h2>
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>
          ) : savedMeals.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">Nenhuma refeição livre salva ainda.</p>
          ) : (
            <ul className="divide-y divide-slate-800">
              {savedMeals.map(m => (
                <li key={m.id} className="py-4 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white">{m.name}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400">{MEAL_LABELS[m.mealId]}</span>
                    <span className="text-xs text-slate-500">{formatDate(m.createdAt)}</span>
                    <span className="text-emerald-400 font-bold text-sm ml-auto">{m.totals?.calories ?? 0} kcal</span>
                    <button
                      onClick={() => handleDelete(m.id)}
                      disabled={deletingId === m.id}
                      aria-label={`Excluir ${m.name}`}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-slate-800 transition-colors disabled:opacity-50"
                    >
                      {deletingId === m.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                    </button>
                  </div>
                  <p className="text-sm text-slate-400">
                    {m.items.map(i => `${i.name} (${i.grams}g)`).join(' · ')}
                  </p>
                  <p className="text-xs text-slate-500">
                    P {m.totals?.p ?? 0}g · C {m.totals?.c ?? 0}g · G {m.totals?.f ?? 0}g
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

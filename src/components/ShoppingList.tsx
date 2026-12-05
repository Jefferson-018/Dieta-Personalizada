// src/components/ShoppingList.tsx
// Fase 2 — Lista de compras da semana: soma, por alimento, a quantidade
// da semana (porção do plano x 7 dias), agrupa por função e soma também
// os itens das refeições livres salvas (coleção customMeals, uma vez cada).
// O usuário marca o que já comprou, copia a lista como texto ou compartilha.
import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../services/firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { ArrowLeft, ShoppingCart, Copy, Share2, Check, Loader2, ListChecks } from 'lucide-react';
import { DietResult, FoodItem, FoodRole, SavedDiet } from '../types';
import { foodDatabase, ROLE_LABELS } from '../data/database';
import { User as FirebaseUser } from 'firebase/auth';
import { CustomMeal } from './MealBuilder';

interface ShoppingListProps {
  result: DietResult | null;
  user: FirebaseUser | null;
  onBack: () => void;
}

// Um alimento agregado na lista, com a quantidade total da semana.
interface ShoppingItem {
  key: string;
  foodId?: number;
  name: string;
  grams: number;
  role?: FoodRole;
  freeMeal: boolean;
  food?: FoodItem;
}

const DAYS = 7;

// Medida caseira aproximada ("2,5 kg" ou "≈ 5 filés médios (600g)").
const householdAmount = (item: ShoppingItem): string => {
  const food = item.food;
  if (!food?.unit || !food.unitGrams) return '';
  const units = item.grams / food.unitGrams;
  const rounded = Math.round(units * 10) / 10;
  const label = rounded === 1 ? food.unit : (food.unitPlural || food.unit);
  return `≈ ${String(rounded).replace('.', ',')} ${label}`;
};

const formatGrams = (grams: number): string => {
  if (grams >= 1000) return `${String(Math.round(grams / 100) / 10).replace('.', ',')} kg`;
  return `${Math.round(grams)} g`;
};

const ROLE_ORDER: FoodRole[] = ['protein', 'carb', 'fruit', 'dairy', 'fat', 'bean', 'veg'];

export const ShoppingList: React.FC<ShoppingListProps> = ({ result, user, onBack }) => {
  const [customMeals, setCustomMeals] = useState<CustomMeal[]>([]);
  const [loadingCustom, setLoadingCustom] = useState(true);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState('');
  // Fase 2 (integração) — sem protocolo gerado nesta sessão, usa a dieta
  // salva mais recente do usuário (como dono ou como profissional).
  const [savedResult, setSavedResult] = useState<DietResult | null>(null);
  const [loadingDiet, setLoadingDiet] = useState(false);

  useEffect(() => {
    if (result || !user?.uid) return;
    const fetchLatestDiet = async () => {
      setLoadingDiet(true);
      try {
        const uid = user.uid;
        const fetchBy = async (field: string) => {
          const snap = await getDocs(query(collection(db, "diets"), where(field, "==", uid)));
          return snap.docs.map(d => ({ id: d.id, ...d.data() } as SavedDiet));
        };
        let diets = await fetchBy("ownerId");
        if (diets.length === 0) diets = await fetchBy("professionalId");
        diets.sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
        if (diets[0]?.result) setSavedResult(diets[0].result);
      } catch (e) {
        console.error("Erro ao buscar dieta salva:", e);
      } finally {
        setLoadingDiet(false);
      }
    };
    fetchLatestDiet();
  }, [result, user?.uid]);

  // O plano usado é o da sessão ou, sem ele, o da dieta salva mais recente.
  const effectiveResult = result ?? savedResult;

  // Refeições livres salvas do usuário (somadas uma vez cada).
  useEffect(() => {
    const fetchCustomMeals = async () => {
      if (!user?.uid) { setCustomMeals([]); setLoadingCustom(false); return; }
      setLoadingCustom(true);
      try {
        const q = query(collection(db, "customMeals"), where("userId", "==", user.uid));
        const snapshot = await getDocs(q);
        setCustomMeals(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as CustomMeal)));
      } catch (e) {
        console.error("Erro ao buscar refeições livres:", e);
      } finally {
        setLoadingCustom(false);
      }
    };
    fetchCustomMeals();
  }, [user?.uid]);

  // Agrega tudo: plano da semana + refeições livres.
  const groups = useMemo(() => {
    const byKey = new Map<string, ShoppingItem>();
    const add = (foodId: number | undefined, name: string, grams: number, role: FoodRole | undefined, freeMeal: boolean) => {
      if (!grams || grams <= 0) return;
      const key = foodId ? `food-${foodId}` : `name-${name}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.grams += grams;
        if (freeMeal) existing.freeMeal = true;
      } else {
        byKey.set(key, { key, foodId, name, grams, role, freeMeal, food: foodId ? foodDatabase.find(f => f.id === foodId) : undefined });
      }
    };

    // Plano: porção de cada item x 7 dias.
    effectiveResult?.meals.forEach(meal => {
      meal.items.forEach(item => {
        const grams = (item.portionGrams ?? 0) * DAYS;
        if (grams <= 0) return;
        // Vegetais fixos do plano não têm id: entram pelo nome, como vegetal.
        const role = item.role ?? (item.slotRoles?.[0] as FoodRole | undefined) ?? (item.name === 'Vegetais Cozidos' ? 'veg' : undefined);
        add(item.id, item.name, grams, role, false);
      });
    });

    // Refeições livres: cada item somado uma única vez.
    customMeals.forEach(meal => {
      meal.items.forEach(item => {
        const food = item.foodId ? foodDatabase.find(f => f.id === item.foodId) : undefined;
        add(item.foodId, item.name, item.grams, food?.role, true);
      });
    });

    const ordered: { role: FoodRole | 'free'; label: string; items: ShoppingItem[] }[] = [];
    ROLE_ORDER.forEach(role => {
      const items = Array.from(byKey.values())
        .filter(i => i.role === role)
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      if (items.length > 0) ordered.push({ role, label: ROLE_LABELS[role], items });
    });
    // Itens sem função conhecida (ex.: alimento de refeição livre fora da base).
    const noRole = Array.from(byKey.values())
      .filter(i => !i.role)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    if (noRole.length > 0) ordered.push({ role: 'free', label: 'Refeição livre', items: noRole });
    return ordered;
  }, [effectiveResult, customMeals]);

  const allItems = useMemo(() => groups.flatMap(g => g.items), [groups]);
  const checkedCount = allItems.filter(i => checked.has(i.key)).length;

  const toggleChecked = (key: string) => {
    setChecked(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Texto da lista, agrupado por função, para copiar ou compartilhar.
  const listText = useMemo(() => {
    const lines: string[] = ['Lista de compras da semana'];
    groups.forEach(g => {
      lines.push('', `${g.label}:`);
      g.items.forEach(i => {
        const measure = householdAmount(i);
        const bought = checked.has(i.key) ? ' [comprado]' : '';
        lines.push(`- ${i.name}: ${formatGrams(i.grams)}${measure ? ` (${measure})` : ''}${i.freeMeal ? ' (refeição livre)' : ''}${bought}`);
      });
    });
    return lines.join('\n');
  }, [groups, checked]);

  const copyList = async () => {
    try {
      await navigator.clipboard.writeText(listText);
      setCopied(true);
      setFeedback('Lista copiada.');
    } catch {
      setFeedback('Não foi possível copiar. Selecione o texto manualmente.');
    }
    setTimeout(() => { setCopied(false); setFeedback(''); }, 3000);
  };

  const shareList = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Lista de compras da semana', text: listText });
      } catch (e) {
        // Compartilhamento cancelado pelo usuário: não é erro.
        if ((e as Error)?.name !== 'AbortError') await copyList();
      }
    } else {
      await copyList();
    }
  };

  // Sem dieta gerada nem salva, não há plano semanal para somar.
  if (!effectiveResult) {
    return (
      <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex items-center gap-3">
            <button onClick={onBack} aria-label="Voltar ao painel" className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-colors">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white leading-tight flex items-center gap-2">
                <ShoppingCart size={22} className="text-emerald-400" /> Lista de compras da semana
              </h1>
              <p className="text-slate-400 text-sm">Tudo o que você precisa comprar para seguir o plano por 7 dias.</p>
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center">
            {loadingDiet ? (
              <div className="flex justify-center py-10"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>
            ) : (
              <>
                <ListChecks size={32} className="text-emerald-400 mx-auto" />
                <h2 className="font-bold text-white mt-3">Nenhum protocolo gerado ainda</h2>
                <p className="text-sm text-slate-400 mt-2">
                  Gere o protocolo primeiro (passos 1 a 3: meta, dados e preferências) para montar a lista de compras da semana com as porções do seu plano.
                </p>
              </>
            )}
          </div>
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
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-white leading-tight flex items-center gap-2">
              <ShoppingCart size={22} className="text-emerald-400" /> Lista de compras da semana
            </h1>
            <p className="text-slate-400 text-sm">
              Porções do plano x 7 dias{customMeals.length > 0 ? ', mais os itens das suas refeições livres' : ''}. Toque num item para marcar como comprado.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={copyList} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold rounded-xl px-4 py-2.5 flex items-center gap-2 text-sm transition-colors">
            {copied ? <><Check size={16} className="text-emerald-400" /> Copiado</> : <><Copy size={16} /> Copiar lista</>}
          </button>
          <button onClick={shareList} className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl px-4 py-2.5 flex items-center gap-2 text-sm transition-colors">
            <Share2 size={16} /> Compartilhar
          </button>
          <span className="text-sm text-slate-400 ml-1">
            {checkedCount} de {allItems.length} {allItems.length === 1 ? 'item comprado' : 'itens comprados'}
          </span>
          {feedback && <span className="text-sm text-emerald-400">{feedback}</span>}
        </div>

        {loadingCustom ? (
          <div className="flex justify-center py-10"><Loader2 className="animate-spin text-emerald-500" size={32} /></div>
        ) : groups.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-10">Nenhum item na lista ainda.</p>
        ) : (
          groups.map(g => (
            <div key={g.role} className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h2 className="font-bold text-white mb-3">{g.label}</h2>
              <ul className="divide-y divide-slate-800">
                {g.items.map(item => {
                  const isChecked = checked.has(item.key);
                  const measure = householdAmount(item);
                  return (
                    <li key={item.key}>
                      <button onClick={() => toggleChecked(item.key)} className="w-full py-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-left">
                        <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${isChecked ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-600 text-transparent'}`}>
                          <Check size={14} strokeWidth={4} />
                        </span>
                        <span className={`font-bold text-sm flex-1 min-w-[120px] ${isChecked ? 'text-slate-500 line-through' : 'text-white'}`}>
                          {item.name}
                          {item.freeMeal && (
                            <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 no-underline">REFEIÇÃO LIVRE</span>
                          )}
                        </span>
                        <span className="text-sm text-slate-400">{formatGrams(item.grams)}</span>
                        {measure && <span className="text-xs text-slate-500">{measure}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

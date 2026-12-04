// src/hooks/useDietCalculator.ts
import { useState } from 'react';
import { foodDatabase, workoutDatabase, activityFactors } from '../data/database';
import { UserData, DietResult, FoodItem, Meal, FoodRole, MealId } from '../types';

// Cada refeição é montada por FUNÇÃO, como num plano de nutricionista:
// café da manhã = carboidrato + proteína + fruta; almoço/jantar =
// proteína + carboidrato + leguminosa + vegetal; lanche = proteína
// leve + fruta. Cada função ocupa uma fração das calorias da refeição,
// e a troca de um item só acontece dentro da mesma função e refeição.
interface MealSlot {
  roles: FoodRole[];
  label: string;
  share: number;
}

interface MealTemplate {
  id: MealId;
  name: string;
  time: string;
  calPct: number;
  slots: MealSlot[];
  fixed?: FoodItem;
}

const MEAL_TEMPLATES: MealTemplate[] = [
  {
    id: 'breakfast', name: 'Café da Manhã', time: '07:30', calPct: 0.25,
    slots: [
      { roles: ['carb'], label: 'Energia', share: 0.45 },
      { roles: ['protein', 'dairy'], label: 'Proteína', share: 0.35 },
      { roles: ['fruit'], label: 'Fruta', share: 0.20 },
    ],
  },
  {
    id: 'lunch', name: 'Almoço', time: '12:30', calPct: 0.35,
    slots: [
      { roles: ['protein'], label: 'Proteína', share: 0.40 },
      { roles: ['carb'], label: 'Carboidrato', share: 0.30 },
      { roles: ['bean'], label: 'Leguminosa', share: 0.15 },
    ],
    fixed: { name: 'Salada Colorida', calories: 0, obs: 'Fibras — à vontade', displayPortion: 'À vontade', portionGrams: 0, itemCalories: 0 },
  },
  {
    id: 'snack', name: 'Lanche da Tarde', time: '16:00', calPct: 0.15,
    slots: [
      { roles: ['dairy', 'protein'], label: 'Proteína leve', share: 0.60 },
      { roles: ['fruit'], label: 'Fruta', share: 0.40 },
    ],
  },
  {
    id: 'dinner', name: 'Jantar', time: '20:00', calPct: 0.25,
    slots: [
      { roles: ['protein'], label: 'Proteína', share: 0.55 },
      { roles: ['carb'], label: 'Carboidrato', share: 0.25 },
    ],
    fixed: { name: 'Vegetais Cozidos', calories: 30, obs: 'Saciedade sem peso', displayPortion: '1 porção (100g)', portionGrams: 100, itemCalories: 30 },
  },
];

export const useDietCalculator = () => {
  const [result, setResult] = useState<DietResult | null>(null);
  const [likedIds, setLikedIds] = useState<number[]>([]);

  const pick = (list: FoodItem[]): FoodItem => {
    if (!list || list.length === 0) return { name: 'Opção Padrão', calories: 0, displayPortion: 'À vontade', portionGrams: 0, itemCalories: 0 };
    return list[Math.floor(Math.random() * list.length)];
  };

  // Alimentos da função e da refeição certas; prefere os que o usuário curtiu.
  const optionsFor = (slot: MealSlot, mealId: MealId): FoodItem[] => {
    return foodDatabase.filter(f =>
      f.role && slot.roles.includes(f.role) && f.meals?.includes(mealId)
    );
  };

  // Um alimento só "preenche" a cota se a porção máxima realista dele
  // alcança pelo menos 70% das calorias do item (evita ex.: 60g de
  // queijo tentando cobrir 200 kcal e deixando a refeição curta).
  const canFill = (food: FoodItem, slotCals: number): boolean => {
    const cap = food.maxGrams ?? 300;
    return (cap / 100) * (food.calories || 0) >= slotCals * 0.7;
  };

  const pickFor = (slot: MealSlot, mealId: MealId, selectedIds: number[], slotCals: number): FoodItem => {
    const allOptions = optionsFor(slot, mealId);
    const favorites = allOptions.filter(f => f.id && selectedIds.includes(f.id));
    const likedFilling = favorites.filter(f => canFill(f, slotCals));
    if (likedFilling.length > 0) return pick(likedFilling);
    if (favorites.length > 0) return pick(favorites);
    const filling = allOptions.filter(f => canFill(f, slotCals));
    return pick(filling.length > 0 ? filling : allOptions);
  };

  // Porção em medida caseira ("2 fatias (50g)", "4 colheres de sopa (100g)").
  // As calorias do item são recalculadas a partir da porção real mostrada,
  // para o total da refeição sempre bater com o que está na tela.
  const buildItem = (food: FoodItem, slotCals: number, slot: MealSlot): FoodItem => {
    if (!food.calories || food.calories <= 0) {
      return { ...food, obs: slot.label, displayPortion: food.displayPortion || 'À vontade', portionGrams: 0, itemCalories: 0, slotRoles: slot.roles, slotShare: slot.share };
    }

    let grams = Math.round((slotCals / food.calories) * 100);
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
    return { ...food, obs: slot.label, displayPortion, portionGrams, itemCalories, slotRoles: slot.roles, slotShare: slot.share };
  };

  const buildMeal = (template: MealTemplate, finalCals: number, selectedIds: number[]): Meal => {
    const targetCals = Math.round(finalCals * template.calPct);
    const items = template.slots.map(slot => {
      const food = pickFor(slot, template.id, selectedIds, targetCals * slot.share);
      return buildItem(food, targetCals * slot.share, slot);
    });
    if (template.fixed) items.push({ ...template.fixed });

    const calories = items.reduce((sum, i) => sum + (i.itemCalories ?? 0), 0);
    return { id: template.id, name: template.name, time: template.time, calories, requiredCals: targetCals, items };
  };

  // Opções de troca para um item: mesma função, mesma refeição,
  // de preferência entre os alimentos que o usuário curtiu.
  const swapOptionsFor = (meal: Meal, item: FoodItem): FoodItem[] => {
    if (!meal.id || !item.slotRoles || !item.id) return [];
    const candidates = foodDatabase.filter(f =>
      f.id !== item.id && f.role && item.slotRoles!.includes(f.role) && f.meals?.includes(meal.id!)
    );
    const liked = candidates.filter(f => f.id && likedIds.includes(f.id));
    return liked.length > 0 ? liked : candidates;
  };

  const swapOptions = (mealIndex: number, itemIndex: number): FoodItem[] => {
    const meal = result?.meals[mealIndex];
    const item = meal?.items[itemIndex];
    if (!meal || !item) return [];
    return swapOptionsFor(meal, item);
  };

  // Troca um item por outro da mesma função e recalcula as calorias
  // da refeição (e o total do dia) com base na porção do novo item.
  const swapItem = (mealIndex: number, itemIndex: number) => {
    setResult(prev => {
      if (!prev) return prev;
      const meal = prev.meals[mealIndex];
      const item = meal?.items[itemIndex];
      if (!meal || !item) return prev;
      const options = swapOptionsFor(meal, item);
      if (options.length === 0) return prev;

      const next = options[Math.floor(Math.random() * options.length)];
      const slot: MealSlot = { roles: item.slotRoles || [], label: item.obs || '', share: item.slotShare || 0 };
      const targetCals = meal.requiredCals || meal.calories;
      const newItem = buildItem(next, targetCals * slot.share, slot);

      const meals = prev.meals.map((m, mi) => {
        if (mi !== mealIndex) return m;
        const items = m.items.map((it, ii) => (ii === itemIndex ? newItem : it));
        const calories = items.reduce((sum, i) => sum + (i.itemCalories ?? 0), 0);
        return { ...m, items, calories };
      });
      const calories = meals.reduce((sum, m) => sum + m.calories, 0);
      return { ...prev, meals, calories };
    });
  };

  const calculate = (userData: UserData, selectedFoods: number[] = []) => {
    setLikedIds(selectedFoods);
    const weight = Number(userData.weight) || 70;
    const height = Number(userData.height) || 170;
    const age = Number(userData.age) || 25;

    const bmr = userData.sex === 'male'
      ? (10 * weight) + (6.25 * height) - (5 * age) + 5
      : (10 * weight) + (6.25 * height) - (5 * age) - 161;

    const tdee = bmr * (activityFactors[userData.activityLevel] || 1.55);
    let finalCals = userData.goal === 'mass' ? tdee * 1.15 : userData.goal === 'loss' ? tdee * 0.85 : tdee;

    finalCals = Math.round(finalCals);

    const meals = MEAL_TEMPLATES.map(t => buildMeal(t, finalCals, selectedFoods));
    const totalCalories = meals.reduce((sum, m) => sum + m.calories, 0);

    const workoutPlan = [workoutDatabase.push, workoutDatabase.pull, workoutDatabase.legs];

    const data: DietResult = {
      calories: totalCalories,
      macros: {
        p: Math.round(weight * 2),
        c: Math.round((finalCals - (weight * 2 * 4) - (weight * 0.8 * 9)) / 4),
        f: Math.round(weight * 0.8)
      },
      meals,
      workoutPlan
    };

    setResult(data);
  };

  return { calculate, result, swapItem, swapOptions };
};

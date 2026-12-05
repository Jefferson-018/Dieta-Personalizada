// src/hooks/useDietCalculator.test.ts
// Fase 4 — testes da calculadora de dieta (Mifflin-St Jeor, TDEE,
// meta calórica, macros e montagem/troca de refeições por função).
//
// A montagem das refeições sorteia alimentos com Math.random, por isso
// os testes afirmam propriedades determinísticas (macros exatos,
// somas que batem, mesma função na troca) e nunca valores sorteados.
import { renderHook, act } from '@testing-library/react';
import { useDietCalculator } from './useDietCalculator';
import { UserData } from '../types';

const baseUser: UserData = {
  name: 'Teste',
  goal: 'loss',
  weight: 80,
  height: 180,
  age: 30,
  sex: 'male',
  activityLevel: 'moderate',
};

describe('useDietCalculator', () => {
  it('calculate() produz macros determinísticos e 4 refeições', () => {
    const { result } = renderHook(() => useDietCalculator());

    act(() => {
      result.current.calculate(baseUser);
    });

    const diet = result.current.result;
    expect(diet).not.toBeNull();
    expect(diet!.meals).toHaveLength(4);
    expect(diet!.meals.map((m) => m.id)).toEqual(['breakfast', 'lunch', 'snack', 'dinner']);
    // BMR (homem): 10*80 + 6,25*180 - 5*30 + 5 = 1780.
    // TDEE moderado (x1,55) = 2759; meta loss (-15%) = 2345 kcal.
    // Proteína = peso*2 = 160 g; gordura = peso*0,8 = 64 g;
    // carbo = (2345 - 160*4 - 64*9) / 4 = 282 g.
    expect(diet!.macros.p).toBe(160);
    expect(diet!.macros.f).toBe(64);
    expect(diet!.macros.c).toBe(282);
    expect(diet!.calories).toBeGreaterThan(0);
    expect(diet!.workoutPlan).toHaveLength(3);
  });

  it('cada refeição soma os itens e nenhum item tem caloria negativa', () => {
    const { result } = renderHook(() => useDietCalculator());

    act(() => {
      result.current.calculate(baseUser);
    });

    const diet = result.current.result;
    expect(diet).not.toBeNull();
    for (const meal of diet!.meals) {
      expect(meal.items.length).toBeGreaterThan(0);
      for (const item of meal.items) {
        expect(item.itemCalories ?? 0).toBeGreaterThanOrEqual(0);
      }
      const soma = meal.items.reduce((s, i) => s + (i.itemCalories ?? 0), 0);
      expect(meal.calories).toBe(soma);
    }
    const total = diet!.meals.reduce((s, m) => s + m.calories, 0);
    expect(diet!.calories).toBe(total);
  });

  it('meta mass tem mais calorias que maintain, que tem mais que loss', () => {
    const { result } = renderHook(() => useDietCalculator());

    const caloriesFor = (goal: UserData['goal']): number => {
      act(() => {
        result.current.calculate({ ...baseUser, goal });
      });
      return result.current.result?.calories ?? 0;
    };

    const loss = caloriesFor('loss');
    const maintain = caloriesFor('maintain');
    const mass = caloriesFor('mass');
    expect(loss).toBeGreaterThan(0);
    expect(maintain).toBeGreaterThan(loss);
    expect(mass).toBeGreaterThan(maintain);
  });

  it('swapOptions retorna vazio para item fixo sem função', () => {
    const { result } = renderHook(() => useDietCalculator());

    act(() => {
      result.current.calculate(baseUser);
    });

    const lunchIndex = result.current.result!.meals.findIndex((m) => m.id === 'lunch');
    expect(lunchIndex).toBeGreaterThanOrEqual(0);
    const fixedIndex = result.current.result!.meals[lunchIndex].items.findIndex(
      (i) => i.name === 'Salada Colorida'
    );
    expect(fixedIndex).toBeGreaterThanOrEqual(0);
    expect(result.current.swapOptions(lunchIndex, fixedIndex)).toEqual([]);
  });

  it('swapItem troca o item mantendo a função e recalcula o total', () => {
    const { result } = renderHook(() => useDietCalculator());

    act(() => {
      result.current.calculate(baseUser);
    });

    // Encontra um item que tenha opção de troca na mesma função e refeição.
    let target: { mealIndex: number; itemIndex: number } | null = null;
    result.current.result!.meals.forEach((meal, mealIndex) => {
      meal.items.forEach((item, itemIndex) => {
        if (
          !target &&
          item.slotRoles &&
          result.current.swapOptions(mealIndex, itemIndex).length > 0
        ) {
          target = { mealIndex, itemIndex };
        }
      });
    });
    expect(target).not.toBeNull();
    const { mealIndex, itemIndex } = target!;

    const before = result.current.result!;
    const oldItem = before.meals[mealIndex].items[itemIndex];

    act(() => {
      result.current.swapItem(mealIndex, itemIndex);
    });

    const after = result.current.result!;
    const newItem = after.meals[mealIndex].items[itemIndex];
    // Outro alimento (id diferente), da mesma função e com a mesma
    // fração das calorias da refeição.
    expect(newItem.id).not.toBe(oldItem.id);
    expect(newItem.slotRoles).toEqual(oldItem.slotRoles);
    expect(newItem.slotShare).toBe(oldItem.slotShare);
    // Os demais itens da refeição não mudaram.
    after.meals[mealIndex].items.forEach((item, ii) => {
      if (ii !== itemIndex) {
        expect(item).toEqual(before.meals[mealIndex].items[ii]);
      }
    });
    // Totais recalculados a partir dos itens.
    const mealSum = after.meals[mealIndex].items.reduce(
      (s, i) => s + (i.itemCalories ?? 0),
      0
    );
    expect(after.meals[mealIndex].calories).toBe(mealSum);
    const totalSum = after.meals.reduce((s, m) => s + m.calories, 0);
    expect(after.calories).toBe(totalSum);
  });
});

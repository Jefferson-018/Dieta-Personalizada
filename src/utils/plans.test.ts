// src/utils/plans.test.ts
// Fase 4 — testes dos planos e dos limites diários de IA por plano.
//
// getAiDailyLimit é criado por outra frente da Fase 4 e existe no merge
// (assinatura esperada: getAiDailyLimit(planId?: PlanId | null): number,
// com o limite do plano gratuito quando o id é inválido ou ausente).
// Este teste importa a função diretamente, assumindo que ela existe.
import { PLANS, DEFAULT_PLAN_ID, getPlan, getAiDailyLimit } from '../data/plans';
import { PlanId } from '../types';

describe('getPlan', () => {
  it('retorna o plano gratuito quando o id é inválido ou ausente', () => {
    expect(getPlan().id).toBe('free');
    expect(getPlan(null).id).toBe('free');
    expect(getPlan(undefined).id).toBe('free');
    expect(getPlan('inexistente' as PlanId).id).toBe('free');
  });

  it('retorna o plano pedido quando o id é válido', () => {
    expect(getPlan('professional').id).toBe('professional');
    expect(getPlan('business').id).toBe('business');
    expect(getPlan('free').id).toBe('free');
  });

  it('todo plano tem id, nome, preço e ao menos 1 recurso', () => {
    expect(PLANS).toHaveLength(3);
    expect(PLANS.map((p) => p.id).sort()).toEqual(['business', 'free', 'professional']);
    for (const plan of PLANS) {
      expect(plan.id).toBeTruthy();
      expect(plan.name).toBeTruthy();
      expect(plan.price).toBeTruthy();
      expect(Array.isArray(plan.features)).toBe(true);
      expect(plan.features.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('o plano padrão é o gratuito', () => {
    expect(DEFAULT_PLAN_ID).toBe('free');
    expect(getPlan(DEFAULT_PLAN_ID).id).toBe('free');
  });
});

describe('getAiDailyLimit', () => {
  it('o limite cresce com o plano: free < professional < business', () => {
    const free = getAiDailyLimit('free');
    const professional = getAiDailyLimit('professional');
    const business = getAiDailyLimit('business');
    expect(typeof free).toBe('number');
    expect(typeof professional).toBe('number');
    expect(typeof business).toBe('number');
    expect(free).toBeGreaterThanOrEqual(0);
    expect(professional).toBeGreaterThan(free);
    expect(business).toBeGreaterThan(professional);
  });

  it('sem plano informado, vale o limite do plano gratuito', () => {
    expect(getAiDailyLimit()).toBe(getAiDailyLimit('free'));
    expect(getAiDailyLimit(null)).toBe(getAiDailyLimit('free'));
  });
});

// src/utils/gamification.ts
// Fase 2 — gamificação: sequências, conquistas e desafios semanais.
// Funções puras e constantes, sem dependência de Firebase. Toda data
// é tratada no fuso horário local do navegador do usuário.

import type { ProgressEntry } from '../types';

// ---------------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------------

// Um exercício registrado num treino (coleção `workoutLogs`).
export interface WorkoutLog {
  id?: string;
  userId: string;
  companyId?: string | null;
  date: any; // Timestamp do Firestore
  session: 'push' | 'pull' | 'legs';
  exercise: string;
  sets: { weight: number; reps: number }[];
  createdAt?: any;
}

// Tudo que uma conquista ou um desafio precisa saber para ser avaliado.
export interface AchievementContext {
  entries: ProgressEntry[];
  workoutLogs: WorkoutLog[];
  customMealsCount: number;
  dayStreak: number;
  weekStreak: number;
  totalWeightLost: number; // kg perdidos desde o primeiro registro (>= 0)
  visitDays: string[]; // datas "YYYY-MM-DD" em que o usuário abriu o app
}

export interface Achievement {
  key: string;
  title: string;
  description: string;
  test: (ctx: AchievementContext) => boolean;
}

export interface WeeklyChallenge {
  key: string;
  title: string;
  description: string;
  target: number;
  current: (ctx: AchievementContext) => number;
}

// ---------------------------------------------------------------------------
// Datas
// ---------------------------------------------------------------------------

// Início da semana (segunda-feira) da data informada, às 00:00.
export const getWeekStart = (d: Date): Date => {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = out.getDay(); // 0 = domingo
  const diff = day === 0 ? -6 : 1 - day; // volta até a segunda-feira
  out.setDate(out.getDate() + diff);
  return out;
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (d: Date): Date =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Converte um Timestamp do Firestore (ou Date) em Date, ou null.
export const toDate = (ts: any): Date | null => {
  if (!ts) return null;
  if (ts.seconds) return new Date(ts.seconds * 1000);
  if (ts instanceof Date) return ts;
  if (typeof ts === 'string' || typeof ts === 'number') {
    const d = new Date(ts);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
};

// "YYYY-MM-DD" no fuso horário local (sem o deslocamento de toISOString).
export const toLocalDateKey = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// ---------------------------------------------------------------------------
// Sequências
// ---------------------------------------------------------------------------

// Número de semanas consecutivas (segunda a domingo) com pelo menos um
// check-in, contando até a semana atual. Se o usuário ainda não fez o
// check-in desta semana, a contagem começa na semana anterior e a
// sequência não quebra.
export const computeWeekStreak = (entries: ProgressEntry[]): number => {
  const weeks = new Set<number>();
  for (const e of entries) {
    const d = toDate(e.date) ?? toDate(e.createdAt);
    if (d) weeks.add(getWeekStart(d).getTime());
  }
  if (weeks.size === 0) return 0;

  let cursor = getWeekStart(new Date()).getTime();
  // Semana atual sem check-in: começa a contar da semana anterior.
  if (!weeks.has(cursor)) cursor -= WEEK_MS;

  let streak = 0;
  while (weeks.has(cursor)) {
    streak += 1;
    cursor -= WEEK_MS;
  }
  return streak;
};

// Dias consecutivos em que o usuário abriu o app, até hoje. Se hoje ele
// ainda não abriu, conta até ontem (a sequência não quebra no mesmo dia).
export const computeDayStreak = (visitDays: string[]): number => {
  const days = new Set(visitDays);
  if (days.size === 0) return 0;

  let cursor = startOfDay(new Date());
  if (!days.has(toLocalDateKey(cursor))) cursor = new Date(cursor.getTime() - DAY_MS);

  let streak = 0;
  while (days.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - DAY_MS);
  }
  return streak;
};

// Quantos dias desta semana (segunda a domingo) o usuário abriu o app.
export const countVisitDaysThisWeek = (visitDays: string[]): number => {
  const start = getWeekStart(new Date()).getTime();
  const end = start + WEEK_MS;
  const seen = new Set<string>();
  for (const key of visitDays) {
    const [y, m, d] = key.split('-').map(Number);
    if (!y || !m || !d) continue;
    const t = new Date(y, m - 1, d).getTime();
    if (t >= start && t < end) seen.add(key);
  }
  return seen.size;
};

// Quantos treinos registrados nesta semana (segunda a domingo).
export const countWorkoutsThisWeek = (workoutLogs: WorkoutLog[]): number => {
  const start = getWeekStart(new Date()).getTime();
  const end = start + WEEK_MS;
  let count = 0;
  for (const log of workoutLogs) {
    const d = toDate(log.date) ?? toDate(log.createdAt);
    if (d && d.getTime() >= start && d.getTime() < end) count += 1;
  }
  return count;
};

// O usuário fez check-in nesta semana (segunda a domingo)?
export const hasCheckinThisWeek = (entries: ProgressEntry[]): boolean => {
  const start = getWeekStart(new Date()).getTime();
  const end = start + WEEK_MS;
  return entries.some((e) => {
    const d = toDate(e.date) ?? toDate(e.createdAt);
    return d !== null && d.getTime() >= start && d.getTime() < end;
  });
};

// Kg perdidos desde o primeiro registro (0 se ganhou peso ou não há dados).
export const computeTotalWeightLost = (entries: ProgressEntry[]): number => {
  if (entries.length < 2) return 0;
  const sorted = [...entries].sort((a, b) => {
    const ta = toDate(a.date)?.getTime() ?? toDate(a.createdAt)?.getTime() ?? 0;
    const tb = toDate(b.date)?.getTime() ?? toDate(b.createdAt)?.getTime() ?? 0;
    return ta - tb;
  });
  const lost = sorted[0].weight - sorted[sorted.length - 1].weight;
  return lost > 0 ? Math.round(lost * 10) / 10 : 0;
};

// ---------------------------------------------------------------------------
// Visitas diárias (localStorage)
// ---------------------------------------------------------------------------

export const VISIT_DAYS_KEY = 'dieta-visit-days';

// Lê as datas de visita guardadas (lista de "YYYY-MM-DD").
export const readVisitDays = (): string[] => {
  try {
    const raw = localStorage.getItem(VISIT_DAYS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
};

// Registra a visita de hoje (sem duplicar) e devolve a lista atualizada.
export const recordVisitDay = (today: Date = new Date()): string[] => {
  const days = readVisitDays();
  const key = toLocalDateKey(today);
  if (!days.includes(key)) {
    days.push(key);
    try {
      localStorage.setItem(VISIT_DAYS_KEY, JSON.stringify(days));
    } catch {
      // localStorage indisponível: a sequência só não é persistida.
    }
  }
  return days;
};

// ---------------------------------------------------------------------------
// Conquistas
// ---------------------------------------------------------------------------

// Dados de um documento da coleção `achievements` (um por conquista,
// id = userId + '_' + key). O `earnedAt` (serverTimestamp) é acrescentado
// por quem grava; esta função só monta os campos próprios da conquista.
export interface AchievementDocData {
  userId: string;
  key: string;
  companyId: string | null;
}

// Monta os dados de uma conquista desbloqueada, carimbando a empresa do
// usuário no momento do desbloqueio. O `companyId` é opcional para não
// quebrar chamadas antigas: sem empresa, grava `null`.
export const buildAchievementDoc = (
  userId: string,
  key: string,
  companyId?: string | null,
): AchievementDocData => ({
  userId,
  key,
  companyId: companyId || null,
});

export const ACHIEVEMENTS: Achievement[] = [
  {
    key: 'first-checkin',
    title: 'Primeiro passo',
    description: 'Faça seu primeiro check-in semanal.',
    test: (ctx) => ctx.entries.length >= 1,
  },
  {
    key: 'streak-4-weeks',
    title: 'Constância de ouro',
    description: 'Complete 4 semanas seguidas de check-in.',
    test: (ctx) => ctx.weekStreak >= 4,
  },
  {
    key: 'lost-5kg',
    title: 'Menos 5 kg',
    description: 'Perca 5 kg desde o primeiro registro.',
    test: (ctx) => ctx.totalWeightLost >= 5,
  },
  {
    key: 'first-workout',
    title: 'Primeiro treino',
    description: 'Registre seu primeiro treino.',
    test: (ctx) => ctx.workoutLogs.length >= 1,
  },
  {
    key: 'workouts-10',
    title: 'Rotina de treino',
    description: 'Registre 10 treinos.',
    test: (ctx) => ctx.workoutLogs.length >= 10,
  },
  {
    key: 'first-custom-meal',
    title: 'Chef da própria dieta',
    description: 'Monte sua primeira refeição livre.',
    test: (ctx) => ctx.customMealsCount >= 1,
  },
  {
    key: 'streak-7-days',
    title: 'Toda semana no app',
    description: 'Abra o app 7 dias seguidos.',
    test: (ctx) => ctx.dayStreak >= 7,
  },
  {
    key: 'adherence-5',
    title: 'Semana perfeita',
    description: 'Marque aderência 5 em um check-in.',
    test: (ctx) => ctx.entries.some((e) => e.adherence === 5),
  },
];

// ---------------------------------------------------------------------------
// Desafios semanais (reiniciam toda segunda-feira)
// ---------------------------------------------------------------------------

export const WEEKLY_CHALLENGES: WeeklyChallenge[] = [
  {
    key: 'workouts-3-week',
    title: 'Treine 3 vezes na semana',
    description: 'Registre 3 treinos nesta semana.',
    target: 3,
    current: (ctx) => countWorkoutsThisWeek(ctx.workoutLogs),
  },
  {
    key: 'checkin-week',
    title: 'Check-in da semana',
    description: 'Faça o check-in semanal de peso e medidas.',
    target: 1,
    current: (ctx) => (hasCheckinThisWeek(ctx.entries) ? 1 : 0),
  },
  {
    key: 'visits-5-week',
    title: '5 dias no app',
    description: 'Abra o app em 5 dias diferentes nesta semana.',
    target: 5,
    current: (ctx) => countVisitDaysThisWeek(ctx.visitDays),
  },
];

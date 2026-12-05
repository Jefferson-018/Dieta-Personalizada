// src/components/Gamification.tsx
// Fase 2 — gamificação: sequências, conquistas e desafios semanais.
// Lê `progress`, `workoutLogs` e `customMeals` do Firestore, calcula
// tudo com as funções puras de ../utils/gamification e grava as
// conquistas recém-desbloqueadas na coleção `achievements` (um documento
// por conquista, id = userId + '_' + key).
import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../services/firebase';
import {
  collection, doc, getDocs, query, setDoc, where, serverTimestamp,
} from 'firebase/firestore';
import {
  ArrowLeft, Flame, Trophy, Target, Medal, Lock, Loader2, Check,
  CalendarDays, Dumbbell,
} from 'lucide-react';
import { ProgressEntry, UserProfile } from '../types';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ACHIEVEMENTS,
  WEEKLY_CHALLENGES,
  AchievementContext,
  WorkoutLog,
  buildAchievementDoc,
  computeDayStreak,
  computeTotalWeightLost,
  computeWeekStreak,
  countVisitDaysThisWeek,
  recordVisitDay,
  toDate,
} from '../utils/gamification';

interface GamificationProps {
  user: FirebaseUser | null;
  profile?: UserProfile | null;
  onBack: () => void;
}

interface EarnedAchievement {
  key: string;
  earnedAt?: any;
}

const formatDate = (ts: any): string => {
  const d = toDate(ts);
  return d ? d.toLocaleDateString('pt-BR') : '';
};

export const Gamification: React.FC<GamificationProps> = ({ user, profile, onBack }) => {
  const [loading, setLoading] = useState(true);
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);
  const [customMealsCount, setCustomMealsCount] = useState(0);
  const [earned, setEarned] = useState<EarnedAchievement[]>([]);
  const [visitDays, setVisitDays] = useState<string[]>([]);

  useEffect(() => {
    if (!user?.uid) { setLoading(false); return; }
    // Registrar a visita de hoje alimenta a sequência de dias no app.
    setVisitDays(recordVisitDay());

    const fetchAll = async () => {
      setLoading(true);
      try {
        const uid = user.uid;

        const progressSnap = await getDocs(
          query(collection(db, 'progress'), where('userId', '==', uid)),
        );
        const progressList = progressSnap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as ProgressEntry),
        );
        // Ordenação no cliente para não exigir índice composto no Firestore.
        progressList.sort((a, b) => {
          const ta = toDate(a.date)?.getTime() ?? toDate(a.createdAt)?.getTime() ?? 0;
          const tb = toDate(b.date)?.getTime() ?? toDate(b.createdAt)?.getTime() ?? 0;
          return tb - ta;
        });
        setEntries(progressList);

        const workoutSnap = await getDocs(
          query(collection(db, 'workoutLogs'), where('userId', '==', uid)),
        );
        const workoutList = workoutSnap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as WorkoutLog),
        );
        workoutList.sort((a, b) => {
          const ta = toDate(a.date)?.getTime() ?? toDate(a.createdAt)?.getTime() ?? 0;
          const tb = toDate(b.date)?.getTime() ?? toDate(b.createdAt)?.getTime() ?? 0;
          return tb - ta;
        });
        setWorkoutLogs(workoutList);

        const mealsSnap = await getDocs(
          query(collection(db, 'customMeals'), where('userId', '==', uid)),
        );
        setCustomMealsCount(mealsSnap.size);

        const earnedSnap = await getDocs(
          query(collection(db, 'achievements'), where('userId', '==', uid)),
        );
        setEarned(earnedSnap.docs.map((d) => {
          const data = d.data() as any;
          return { key: data.key as string, earnedAt: data.earnedAt };
        }));
      } catch (e) {
        console.error('Erro ao buscar dados de gamificação:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [user?.uid]);

  const ctx: AchievementContext = useMemo(() => {
    const weekStreak = computeWeekStreak(entries);
    const dayStreak = computeDayStreak(visitDays);
    return {
      entries,
      workoutLogs,
      customMealsCount,
      dayStreak,
      weekStreak,
      totalWeightLost: computeTotalWeightLost(entries),
      visitDays,
    };
  }, [entries, workoutLogs, customMealsCount, visitDays]);

  // Grava as conquistas recém-desbloqueadas (só as que ainda não existem).
  useEffect(() => {
    if (loading || !user?.uid) return;
    const alreadyEarned = new Set(earned.map((a) => a.key));
    const newlyUnlocked = ACHIEVEMENTS.filter(
      (a) => a.test(ctx) && !alreadyEarned.has(a.key),
    );
    if (newlyUnlocked.length === 0) return;

    const persist = async () => {
      try {
        await Promise.all(newlyUnlocked.map((a) =>
          setDoc(
            doc(db, 'achievements', `${user.uid}_${a.key}`),
            { ...buildAchievementDoc(user.uid, a.key, profile?.companyId), earnedAt: serverTimestamp() },
            { merge: true },
          ),
        ));
        setEarned((prev) => [
          ...prev,
          ...newlyUnlocked.map((a) => ({ key: a.key, earnedAt: new Date() })),
        ]);
      } catch (e) {
        console.error('Erro ao gravar conquistas:', e);
      }
    };
    persist();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user?.uid, profile?.companyId, ctx]);

  const earnedMap = new Map(earned.map((a) => [a.key, a]));
  const unlockedCount = ACHIEVEMENTS.filter((a) => earnedMap.has(a.key)).length;
  const visitsThisWeek = countVisitDaysThisWeek(visitDays);

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <button onClick={onBack} aria-label="Voltar ao painel" className="p-3 rounded-xl bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white leading-tight flex items-center gap-2">
              <Trophy size={22} className="text-emerald-400" /> Conquistas
            </h1>
            <p className="text-slate-400 text-sm">
              Suas sequências, conquistas e desafios da semana.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="animate-spin text-emerald-500" size={32} />
          </div>
        ) : (
          <>
            {/* Cartões de sequência */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
                  <Flame size={28} />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase">Sequência de check-ins</p>
                  <p className="text-3xl font-black text-white mt-1">
                    {ctx.weekStreak} {ctx.weekStreak === 1 ? 'semana' : 'semanas'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {ctx.weekStreak === 0
                      ? 'Faça um check-in para começar sua sequência.'
                      : 'Semanas seguidas com pelo menos um check-in.'}
                  </p>
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center gap-4">
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400">
                  <CalendarDays size={28} />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase">Sequência de dias no app</p>
                  <p className="text-3xl font-black text-white mt-1">
                    {ctx.dayStreak} {ctx.dayStreak === 1 ? 'dia' : 'dias'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {ctx.dayStreak === 0
                      ? 'Abra o app todos os dias para manter a sequência.'
                      : `${visitsThisWeek} ${visitsThisWeek === 1 ? 'dia' : 'dias'} no app nesta semana.`}
                  </p>
                </div>
              </div>
            </div>

            {/* Resumo rápido */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                <Dumbbell size={20} className="text-emerald-400 mx-auto" />
                <p className="text-2xl font-black text-white mt-2">{workoutLogs.length}</p>
                <p className="text-xs font-bold text-slate-500 uppercase mt-1">Treinos</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                <Medal size={20} className="text-emerald-400 mx-auto" />
                <p className="text-2xl font-black text-white mt-2">{unlockedCount}/{ACHIEVEMENTS.length}</p>
                <p className="text-xs font-bold text-slate-500 uppercase mt-1">Conquistas</p>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
                <Target size={20} className="text-emerald-400 mx-auto" />
                <p className="text-2xl font-black text-white mt-2">
                  {ctx.totalWeightLost > 0 ? `-${ctx.totalWeightLost} kg` : '—'}
                </p>
                <p className="text-xs font-bold text-slate-500 uppercase mt-1">Peso perdido</p>
              </div>
            </div>

            {/* Desafios da semana */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h2 className="font-bold text-white mb-1 flex items-center gap-2">
                <Target size={18} className="text-emerald-400" /> Desafios da semana
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Os desafios reiniciam toda segunda-feira.
              </p>
              <div className="space-y-4">
                {WEEKLY_CHALLENGES.map((c) => {
                  const current = Math.min(c.current(ctx), c.target);
                  const done = current >= c.target;
                  const pct = Math.round((current / c.target) * 100);
                  return (
                    <div key={c.key}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-bold text-white flex items-center gap-2">
                          {done
                            ? <Check size={16} className="text-emerald-400" />
                            : <Target size={16} className="text-slate-500" />}
                          {c.title}
                        </span>
                        <span className="text-slate-400 font-bold whitespace-nowrap">
                          {current}/{c.target}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 mb-2">{c.description}</p>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${done ? 'bg-emerald-400' : 'bg-emerald-600'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Grade de conquistas */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <h2 className="font-bold text-white mb-4 flex items-center gap-2">
                <Trophy size={18} className="text-emerald-400" /> Todas as conquistas
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ACHIEVEMENTS.map((a) => {
                  const unlocked = earnedMap.get(a.key);
                  return (
                    <div
                      key={a.key}
                      className={`border rounded-2xl p-4 flex items-start gap-3 ${
                        unlocked
                          ? 'bg-slate-800/60 border-emerald-500/40'
                          : 'bg-slate-900 border-slate-800 opacity-70'
                      }`}
                    >
                      <div className={`p-2.5 rounded-xl shrink-0 ${
                        unlocked ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-slate-600'
                      }`}>
                        {unlocked ? <Trophy size={20} /> : <Lock size={20} />}
                      </div>
                      <div className="min-w-0">
                        <p className={`font-bold ${unlocked ? 'text-white' : 'text-slate-400'}`}>
                          {a.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">{a.description}</p>
                        {unlocked && (
                          <p className="text-xs text-emerald-400 font-bold mt-1.5">
                            Desbloqueada{unlocked.earnedAt ? ` em ${formatDate(unlocked.earnedAt)}` : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// src/hooks/useAiQuota.ts
// Fase 4 — cota diária de mensagens da IA.
//
// Lê o documento aiUsage/{userId} no Firestore e controla quantas
// mensagens da IA o usuário ainda pode enviar hoje, conforme o limite
// do plano dele (free 10/dia, professional 50/dia, business 200/dia).
// Quando o documento guardado é de outro dia, a contagem volta a zero.
// O incremento é gravado APÓS uma resposta bem-sucedida da IA, pelo
// componente que envia a mensagem (recordUse).
//
// Sem usuário logado (sem userId), não há cota para controlar: o hook
// libera o envio e recordUse não faz nada.
import { useCallback, useEffect, useState } from 'react';
import { db } from '../services/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { AiUsage, PlanId } from '../types';
import { getAiDailyLimit } from '../data/plans';

// Dia local no formato 'AAAA-MM-DD'.
const todayKey = (): string => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export interface AiQuota {
  // Limite diário de mensagens da IA do plano atual.
  limit: number;
  // Quantas mensagens ainda podem ser enviadas hoje.
  remaining: number;
  // Quantas mensagens já foram enviadas hoje.
  used: number;
  // Verdadeiro enquanto a cota ainda está sendo lida do Firestore.
  loading: boolean;
  // Verdadeiro quando ainda há cota para enviar uma mensagem.
  canSend: boolean;
  // Registra uma mensagem enviada (chamar após resposta 200 da IA).
  recordUse: () => Promise<void>;
}

export const useAiQuota = (
  userId?: string | null,
  planId?: PlanId | null,
): AiQuota => {
  const limit = getAiDailyLimit(planId);
  const [used, setUsed] = useState(0);
  const [loading, setLoading] = useState(!!userId);

  useEffect(() => {
    if (!userId) {
      setUsed(0);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getDoc(doc(db, 'aiUsage', userId))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data() as AiUsage;
          // Registro de outro dia: a contagem do dia anterior não vale mais.
          setUsed(data.date === todayKey() ? data.count || 0 : 0);
        } else {
          setUsed(0);
        }
      })
      .catch((e) => {
        // Se a cota não puder ser lida, não bloqueia o usuário:
        // o envio segue liberado e a trava do servidor continua valendo.
        console.error('Erro ao ler cota de IA', e);
        if (!cancelled) setUsed(0);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const recordUse = useCallback(async () => {
    if (!userId) return;
    try {
      const ref = doc(db, 'aiUsage', userId);
      // Lê de novo antes de gravar para não perder um uso registrado
      // por outra aba ou sessão no mesmo dia.
      const snap = await getDoc(ref);
      const today = todayKey();
      const current = snap.exists() ? (snap.data() as AiUsage) : null;
      const nextCount =
        current && current.date === today ? (current.count || 0) + 1 : 1;
      await setDoc(
        ref,
        {
          userId,
          date: today,
          count: nextCount,
          planId: planId || 'free',
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      setUsed(nextCount);
    } catch (e) {
      console.error('Erro ao registrar uso da IA', e);
    }
  }, [userId, planId]);

  const remaining = Math.max(0, limit - used);
  return {
    limit,
    remaining,
    used,
    loading,
    canSend: remaining > 0,
    recordUse,
  };
};

// src/components/Plans.tsx
// Fase 3 — planos e assinatura (modo demonstração, SEM cobrança real).
//
// Sem credencial do Mercado Pago configurada, a API /api/mercadopago
// responde { configured: false } e a tela apenas informa que a cobrança
// ainda não está ativa. Nenhum pagamento é simulado nem redirecionado.
import React, { useState } from 'react';
import { ArrowLeft, Check, CreditCard, Loader2 } from 'lucide-react';
import { PLANS } from '../data/plans';
import { getPlan } from '../data/plans';
import { UserProfile, PlanId } from '../types';

interface PlansProps {
  profile: UserProfile | null;
  onBack: () => void;
}

export const Plans: React.FC<PlansProps> = ({ profile, onBack }) => {
  const [loadingPlan, setLoadingPlan] = useState<PlanId | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Plano atual: o da empresa, quando o usuário pertence a uma, senão o do perfil.
  const currentPlanId: PlanId = profile?.planId || 'free';
  const currentPlan = getPlan(currentPlanId);

  const handleSubscribe = async (planId: PlanId) => {
    setLoadingPlan(planId);
    setMessage('');
    setError('');
    try {
      const res = await fetch('/api/mercadopago', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Não foi possível iniciar a assinatura. Tente novamente.');
        return;
      }
      if (data?.configured === false) {
        setMessage(
          'A cobrança ainda não está ativa. O pagamento será ativado após configurar o Mercado Pago.'
        );
        return;
      }
      if (data?.init_point) {
        window.location.href = data.init_point;
        return;
      }
      setMessage('Assinatura iniciada. Siga as instruções de pagamento.');
    } catch (e) {
      console.error('Erro ao assinar plano:', e);
      setError('Não foi possível falar com o servidor de pagamento. Tente novamente.');
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 font-sans text-slate-200">
      <div className="max-w-5xl mx-auto space-y-8">
        <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-white">
          <ArrowLeft size={18} /> Voltar ao painel
        </button>

        <div>
          <h1 className="text-2xl font-bold text-white">Planos</h1>
          <p className="text-slate-400 text-sm mt-1">
            Seu plano atual é <span className="text-emerald-400 font-bold">{currentPlan.name}</span>
            {profile?.companyId ? ' (plano da sua empresa).' : '.'}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Valores de demonstração — a cobrança ainda não está ativa.
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/50 rounded-xl text-red-400 text-sm font-bold">{error}</div>
        )}
        {message && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/50 rounded-xl text-emerald-400 text-sm font-bold">{message}</div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLANS.map((plan) => {
            const isCurrent = plan.id === currentPlanId;
            return (
              <div
                key={plan.id}
                className={`bg-slate-900 border rounded-2xl p-6 flex flex-col ${
                  isCurrent ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white">{plan.name}</h2>
                  {isCurrent && (
                    <span className="text-[11px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-1 rounded-md">
                      Plano atual
                    </span>
                  )}
                </div>
                <p className="text-2xl font-black text-white mt-3">{plan.price}</p>
                <p className="text-sm text-slate-400 mt-1">{plan.description}</p>
                <ul className="space-y-2 mt-5 flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm text-slate-300">
                      <Check size={16} className="text-emerald-400 mt-0.5 shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>
                {plan.id === 'free' ? (
                  <button
                    disabled
                    className="mt-6 w-full py-3 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 font-bold cursor-default"
                  >
                    Plano gratuito
                  </button>
                ) : (
                  <button
                    onClick={() => handleSubscribe(plan.id)}
                    disabled={isCurrent || loadingPlan !== null}
                    className="mt-6 w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-70"
                  >
                    {loadingPlan === plan.id ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <CreditCard size={18} />
                    )}
                    {isCurrent ? 'Plano atual' : loadingPlan === plan.id ? 'Iniciando...' : 'Assinar'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          A assinatura é processada pelo Mercado Pago. Enquanto a cobrança não estiver ativa, o botão Assinar só informa que o pagamento ainda não foi configurado — nenhum valor é cobrado.
        </p>
      </div>
    </div>
  );
};

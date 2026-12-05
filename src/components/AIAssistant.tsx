import React, { useState } from 'react';
import { Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { AIChat } from './AIChat';
import { UserData, DietResult, HealthProfile, PlanId } from '../types';

// Assistente de IA presente em todos os passos do fluxo (objetivo, dados,
// alimentos e treino). Começa recolhido para não atrapalhar e, ao abrir,
// conversa com o contexto acumulado: objetivo, dados, perfil de saúde,
// alimentos curtidos e resultado parcial.
interface AIAssistantProps {
  userData: UserData;
  healthProfile: HealthProfile;
  result: DietResult | null;
  step: number;
  selectedFoodNames: string[];
  title: string;
  subtitle: string;
  suggestions: string[];
  // Fase 1 — memória da IA: o uid é repassado ao AIChat.
  userId?: string | null;
  // Fase 4 — cota diária de mensagens da IA: repassada ao AIChat.
  // O aviso de limite é curto para caber no painel compacto.
  planId?: PlanId;
  onPlans?: () => void;
}

export const AIAssistant: React.FC<AIAssistantProps> = ({
  userData,
  healthProfile,
  result,
  step,
  selectedFoodNames,
  title,
  subtitle,
  suggestions,
  userId,
  planId,
  onPlans,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-slate-800/60 border border-emerald-500/30 rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full flex items-center gap-3 p-4 text-left hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors"
      >
        <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 shrink-0">
          <Sparkles size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-white text-sm">{title}</h3>
          <p className="text-xs text-slate-400 truncate">{subtitle}</p>
        </div>
        <span className="text-emerald-400 shrink-0">
          {open ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </span>
      </button>
      {open && (
        <div className="px-4 pb-4 pt-4 border-t border-slate-700/50">
          <AIChat
            compact
            userData={userData}
            result={result}
            healthProfile={healthProfile}
            selectedFoodNames={selectedFoodNames}
            step={step}
            suggestions={suggestions}
            userId={userId}
            planId={planId}
            onPlans={onPlans}
          />
        </div>
      )}
    </div>
  );
};

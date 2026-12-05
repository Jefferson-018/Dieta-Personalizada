// src/components/AIChat.tsx
import React, { useState, useEffect } from 'react';
import { Send, Sparkles, AlertTriangle, Trash2 } from 'lucide-react';
import { UserData, DietResult, HealthProfile, ChatMessage } from '../types';
import { IMAGES } from '../data/images';
import { SafeImg } from './SafeImg';
import { db } from '../services/firebase';
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface AIChatProps {
  userData: UserData;
  result: DietResult | null;
  // Contexto acumulado do fluxo: a IA responde sabendo objetivo, dados,
  // saúde/movimento, alimentos curtidos e o passo atual.
  healthProfile?: HealthProfile | null;
  selectedFoodNames?: string[];
  step?: number;
  // Modo compacto: usado dentro do painel AIAssistant em todos os passos.
  compact?: boolean;
  suggestions?: string[];
  // Fase 1 — memória da IA: com o uid, a conversa é salva no Firestore
  // (coleção aiChats) e carregada quando o usuário volta.
  userId?: string | null;
}

const DEFAULT_INTRO =
  'Olá! Sou a IA do app. Pergunte o que quiser sobre sua dieta e seu treino — por exemplo, peça um café da manhã, uma troca de alimento ou um treino para hoje. Já sei seus dados e o protocolo calculado.';

const COMPACT_INTRO =
  'Olá! Estou acompanhando você neste passo. Pergunte sobre objetivo, restrições, alergias, dores ou alimentos — já sei o que você preencheu até aqui.';

const INTRO_MESSAGES = [DEFAULT_INTRO, COMPACT_INTRO];

// As últimas 30 mensagens ficam salvas; as últimas 10 vão para a IA.
const MAX_STORED_MESSAGES = 30;
const MAX_HISTORY_SENT = 10;

export const AIChat: React.FC<AIChatProps> = ({
  userData,
  result,
  healthProfile,
  selectedFoodNames,
  step,
  compact,
  suggestions,
  userId,
}) => {
  const intro = compact ? COMPACT_INTRO : DEFAULT_INTRO;
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: intro },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [historyLoaded, setHistoryLoaded] = useState(false);

  // Fase 1 — carrega o histórico salvo do usuário (ou começa com a introdução).
  useEffect(() => {
    if (!userId) {
      setMessages([{ role: 'assistant', content: intro }]);
      setHistoryLoaded(true);
      return;
    }
    let cancelled = false;
    setHistoryLoaded(false);
    getDoc(doc(db, "aiChats", userId))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data() as { messages?: ChatMessage[] };
          const saved = (data.messages || []).filter(m => m && m.content);
          if (saved.length > 0) {
            setMessages(saved.map(m => ({ role: m.role, content: m.content })));
          } else {
            setMessages([{ role: 'assistant', content: intro }]);
          }
        } else {
          setMessages([{ role: 'assistant', content: intro }]);
        }
      })
      .catch((e) => {
        console.error("Erro ao carregar histórico da IA", e);
        if (!cancelled) setMessages([{ role: 'assistant', content: intro }]);
      })
      .finally(() => {
        if (!cancelled) setHistoryLoaded(true);
      });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, compact]);

  const saveHistory = async (updated: Message[]) => {
    if (!userId) return;
    try {
      const toStore: ChatMessage[] = updated
        .filter(m => !INTRO_MESSAGES.includes(m.content))
        .slice(-MAX_STORED_MESSAGES)
        .map(m => ({ role: m.role, content: m.content, ts: Date.now() }));
      await setDoc(doc(db, "aiChats", userId), {
        userId,
        messages: toStore,
        updatedAt: serverTimestamp(),
      }, { merge: true });
    } catch (e) {
      console.error("Erro ao salvar histórico da IA", e);
    }
  };

  const handleClearHistory = async () => {
    if (!userId) return;
    if (!window.confirm("Apagar toda a conversa com a IA?")) return;
    try {
      await deleteDoc(doc(db, "aiChats", userId));
      setMessages([{ role: 'assistant', content: intro }]);
    } catch (e) {
      console.error("Erro ao apagar conversa", e);
      setError("Não foi possível apagar a conversa. Tente novamente.");
    }
  };

  const handleSend = async (preset?: string) => {
    const text = (preset ?? input).trim();
    if (!text || loading) return;

    const userMessage: Message = { role: 'user', content: text };
    const withUser = [...messages, userMessage];
    setMessages(withUser);
    setInput('');
    setError('');
    setLoading(true);

    try {
      // Histórico enviado à IA: últimas trocas, sem a mensagem de introdução.
      const history = withUser
        .filter(m => !INTRO_MESSAGES.includes(m.content))
        .slice(-MAX_HISTORY_SENT);
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          userData,
          result,
          healthProfile: healthProfile ?? null,
          selectedFoods: selectedFoodNames ?? [],
          step: step ?? 4,
          history,
          userId: userId ?? null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'A IA não conseguiu responder agora.');
      }
      const updated = [...withUser, { role: 'assistant' as const, content: data.reply }];
      setMessages(updated);
      // Fase 1 — persiste a conversa para a IA lembrar na próxima vez.
      await saveHistory(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao falar com a IA. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="relative h-24 rounded-2xl overflow-hidden img-shell">
          <SafeImg
            src={IMAGES.loginHero}
            alt="Prato saudável com ovos, abacate e legumes"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 via-slate-900/50 to-transparent"></div>
          <div className="relative z-10 h-full flex items-center gap-3 px-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-lg shrink-0">
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className="font-bold text-white">Pergunte à IA</h3>
              <p className="text-xs text-slate-300">Sua dieta e seu treino, explicados em linguagem simples.</p>
            </div>
          </div>
        </div>
      )}

      {!compact && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl flex gap-3">
          <div className="text-emerald-400 mt-0.5"><Sparkles size={20} /></div>
          <p className="text-xs text-emerald-200/80 leading-relaxed">
            Pergunte à IA usando seus dados e o protocolo gerado. Isto não substitui um nutricionista nem um educador físico.
          </p>
        </div>
      )}

      {suggestions && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => handleSend(s)}
              disabled={loading}
              className="text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 rounded-full px-3 py-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div className={`space-y-3 ${compact ? 'max-h-72 overflow-y-auto scrollbar-hide pr-1' : ''}`}>
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`animate-fade-in-up p-4 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
              msg.role === 'user'
                ? 'bg-emerald-600/20 border border-emerald-500/30 text-emerald-100 ml-6'
                : 'bg-slate-800/60 border border-slate-700 text-slate-200 mr-6'
            }`}
          >
            {msg.content}
          </div>
        ))}
        {loading && (
          <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700 text-sm text-slate-400 mr-6">
            A IA está pensando...
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/50 rounded-xl flex items-center gap-2 text-red-400 text-sm font-bold">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
          placeholder="Pergunte sobre dieta ou treino..."
          className="flex-1 bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        />
        <button
          onClick={() => handleSend()}
          disabled={loading || !input.trim()}
          aria-label="Enviar pergunta"
          className="bg-emerald-600 hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl px-4 flex items-center justify-center transition-all"
        >
          <Send size={18} />
        </button>
      </div>

      {userId && historyLoaded && messages.some(m => !INTRO_MESSAGES.includes(m.content)) && (
        <button
          type="button"
          onClick={handleClearHistory}
          className="text-xs text-slate-500 hover:text-red-400 font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Trash2 size={13} /> Limpar conversa
        </button>
      )}

      {compact && (
        <p className="text-[11px] text-slate-500 leading-relaxed">
          A IA adapta as respostas ao seu objetivo, restrições, alergias e dores. Isto não substitui um nutricionista nem um educador físico.
        </p>
      )}
    </div>
  );
};

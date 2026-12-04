// src/components/AIChat.tsx
import React, { useState } from 'react';
import { Send, Sparkles, AlertTriangle } from 'lucide-react';
import { UserData, DietResult } from '../types';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface AIChatProps {
  userData: UserData;
  result: DietResult | null;
}

export const AIChat: React.FC<AIChatProps> = ({ userData, result }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Olá! Sou a IA do app. Pergunte o que quiser sobre sua dieta e seu treino — por exemplo, peça um café da manhã, uma troca de alimento ou um treino para hoje. Já sei seus dados e o protocolo calculado.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMessage: Message = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, userData, result }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'A IA não conseguiu responder agora.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao falar com a IA. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-xl flex gap-3">
        <div className="text-emerald-400 mt-0.5"><Sparkles size={20} /></div>
        <p className="text-xs text-emerald-200/80 leading-relaxed">
          Pergunte à IA usando seus dados e o protocolo gerado. Isto não substitui um nutricionista nem um educador físico.
        </p>
      </div>

      <div className="space-y-3">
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
          onClick={handleSend}
          disabled={loading || !input.trim()}
          aria-label="Enviar pergunta"
          className="bg-emerald-600 hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl px-4 flex items-center justify-center transition-all"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
};

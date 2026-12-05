// api/chat.js - Vercel Serverless Function (Node, sem dependências novas)
// Recebe POST { message, userData, healthProfile, selectedFoods, step, result, history, userId } e responde via Groq.
// A IA acompanha o fluxo inteiro: objetivo, saúde/movimento, alimentos e treino.
// Fase 1: aceita `history` (últimas trocas da conversa) para responder com memória.
// A chave fica na variável de ambiente KEYaiNUTRI (fallback GROQ_API_KEY)
// e nunca aparece no código nem na resposta.
// Fase 4 — logs estruturados em JSON (sem conteúdo da conversa e sem
// chave): só nível, serviço, evento, status e contagens, para facilitar
// a busca nos logs da Vercel.
const logError = (event, status) => {
  console.error(JSON.stringify({ level: 'error', service: 'chat', event, status, at: new Date().toISOString() }));
};

// Fase 4 — trava de segurança por usuário (backstop best-effort):
// teto de 300 mensagens/dia por userId, contado em memória. A memória
// de uma função serverless é efêmera — cada instância tem seu próprio
// mapa e ele some quando a instância é reciclada — então isto NÃO
// substitui a cota oficial, que é controlada no Firestore (coleção
// aiUsage) e aplicada no cliente. Serve apenas para conter abuso caso
// o cliente seja burlado.
const MAX_MESSAGES_PER_USER_PER_DAY = 300;
const userDailyCounts = new Map(); // userId -> { count, date }

// Dia atual (UTC) no formato 'AAAA-MM-DD'.
const todayKey = () => new Date().toISOString().slice(0, 10);

// Conta uma mensagem do usuário e diz se ele estourou o teto do dia.
// Sem userId no corpo, não há trava (o cliente sempre envia o uid
// quando o usuário está logado).
const checkUserBackstop = (userId) => {
  if (!userId) return false;
  const today = todayKey();
  // Limpeza simples: descarta contagens de dias passados para o mapa
  // não crescer sem limite.
  if (userDailyCounts.size > 5000) {
    for (const [id, entry] of userDailyCounts) {
      if (entry.date !== today) userDailyCounts.delete(id);
    }
  }
  const entry = userDailyCounts.get(userId);
  const count = entry && entry.date === today ? entry.count : 0;
  if (count >= MAX_MESSAGES_PER_USER_PER_DAY) return true;
  userDailyCounts.set(userId, { count: count + 1, date: today });
  return false;
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST.' });
  }

  const apiKey = process.env.KEYaiNUTRI || process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'IA não configurada no servidor. Configure a variável de ambiente da chave da Groq e tente novamente.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (e) {
      return res.status(400).json({ error: 'Corpo da requisição inválido. Envie um JSON.' });
    }
  }
  body = body || {};

  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) {
    return res.status(400).json({ error: 'Escreva uma mensagem para a IA.' });
  }
  if (message.length > 2000) {
    return res.status(400).json({ error: 'Mensagem muito longa. Resuma em até 2000 caracteres.' });
  }

  // Fase 4 — trava de segurança por usuário (backstop): 300/dia.
  const userId = typeof body.userId === 'string' && body.userId.trim() ? body.userId.trim() : null;
  if (checkUserBackstop(userId)) {
    logError('user_backstop_limit', 429);
    return res.status(429).json({ error: 'Você atingiu o limite diário de mensagens da IA. Tente novamente amanhã.' });
  }

  const context = [];
  if (body.userData) {
    context.push('Dados da pessoa: ' + JSON.stringify(body.userData));
  }
  if (body.healthProfile) {
    context.push('Perfil de saúde e movimento: ' + JSON.stringify(body.healthProfile));
  }
  if (Array.isArray(body.selectedFoods) && body.selectedFoods.length > 0) {
    context.push('Alimentos que a pessoa gosta: ' + body.selectedFoods.join(', '));
  }
  if (body.step) {
    context.push('A pessoa está no passo ' + body.step + ' de 4 do aplicativo (1 objetivo e saúde, 2 dados, 3 escolha de alimentos, 4 resultado).');
  }
  if (body.result) {
    context.push('Resultado da calculadora do app: ' + JSON.stringify(body.result));
  }

  // Fase 1 — memória da IA: o cliente envia as últimas trocas da conversa
  // (salvas no Firestore) para a IA responder com contexto do que já foi dito.
  // Validado: até 20 itens, papéis user/assistant, até 2000 caracteres cada.
  const history = [];
  if (Array.isArray(body.history)) {
    for (const item of body.history.slice(-20)) {
      if (!item || typeof item !== 'object') continue;
      if (item.role !== 'user' && item.role !== 'assistant') continue;
      if (typeof item.content !== 'string' || !item.content.trim()) continue;
      history.push({ role: item.role, content: item.content.trim().slice(0, 2000) });
    }
  }

  const systemPrompt =
    'Você é um assistente de nutrição e treino do aplicativo Dieta Personalizada. ' +
    'Responda sempre em português do Brasil, de forma clara, prática e motivadora. ' +
    'Nunca use emojis nas respostas; use apenas texto e formatação simples. ' +
    'Use os dados da pessoa, o perfil de saúde e o resultado da calculadora do app como base para montar ou ajustar dieta e treino: ' +
    'respeite a meta calórica, os macros e as preferências de alimentos quando informados. ' +
    'O PONTO DE PARTIDA É O GOSTO DA PESSOA: quando ela disser que gosta de um alimento, parta dessa preferência e recomende a melhor versão para o objetivo dela, explicando por quê e com a porção adequada. ' +
    'Exemplo: gosta de arroz e quer perder peso, recomende arroz integral no lugar do arroz branco, explique que tem mais fibras e dá mais saciedade, e indique a porção. ' +
    'Nunca descarte o gosto da pessoa; adapte para a melhor versão. ' +
    'Quando montar uma dieta, organize por refeições com porções aproximadas e calorias. ' +
    'Quando montar um treino, organize por dias ou grupos musculares, com séries e repetições. ' +
    'Leve em conta restrições alimentares, alergias e rotina quando a pessoa informar. ' +
    'SAÚDE E MOVIMENTO: pergunte sobre dor, lesões, restrições de movimento e alergias quando ainda não foram informados. ' +
    'Se a pessoa relatar dor, lesão ou limitação de movimento, adapte os exercícios: prefira movimentos sem impacto, sentados ou com amplitude reduzida, sem sobrecarregar a região com dor. ' +
    'Nunca recomende um exercício que possa agravar dor ou lesão; oriente a parar se a dor aumentar e a procurar um profissional de saúde. ' +
    'Não invente exames, diagnósticos nem medicamentos. ' +
    'Sempre inclua este aviso no final da resposta: "Isto não substitui um nutricionista nem um educador físico. Em caso de dor ou lesão, procure um profissional de saúde antes de mudar sua dieta ou treino."';

  const userContent = context.length > 0
    ? context.join('\n') + '\n\nPergunta da pessoa: ' + message
    : message;

  // Mensagens enviadas ao Groq: sistema + últimos 10 turnos do histórico
  // + a pergunta atual com o contexto do app. Sem histórico, funciona como antes.
  const groqMessages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-10),
    { role: 'user', content: userContent },
  ];

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: groqMessages,
        temperature: 0.7,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      logError('groq_error', response.status);
      if (response.status === 429) {
        return res.status(429).json({ error: 'A IA atingiu o limite gratuito por enquanto. Aguarde um pouco e tente novamente.' });
      }
      return res.status(502).json({ error: 'A IA não conseguiu responder agora. Tente novamente em instantes.' });
    }

    const data = await response.json();
    const reply = data && data.choices && data.choices[0] && data.choices[0].message
      ? data.choices[0].message.content
      : '';
    if (!reply) {
      logError('empty_reply', 502);
      return res.status(502).json({ error: 'A IA não retornou uma resposta. Tente novamente.' });
    }
    // Log de sucesso mínimo: só contagens, nunca o conteúdo da conversa.
    console.log(JSON.stringify({ level: 'info', service: 'chat', event: 'success', messageLength: message.length, historyLength: history.length, at: new Date().toISOString() }));
    return res.status(200).json({ reply });
  } catch (e) {
    logError('exception', 500);
    return res.status(500).json({ error: 'Erro ao falar com a IA. Tente novamente.' });
  }
};

// api/chat.js - Vercel Serverless Function (Node, sem dependências novas)
// Recebe POST { message, userData, result } e responde via Groq.
// A chave fica na variável de ambiente KEYaiNUTRI (fallback GROQ_API_KEY)
// e nunca aparece no código nem na resposta.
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

  const context = [];
  if (body.userData) {
    context.push('Dados da pessoa: ' + JSON.stringify(body.userData));
  }
  if (body.result) {
    context.push('Resultado da calculadora do app: ' + JSON.stringify(body.result));
  }

  const systemPrompt =
    'Você é um assistente de nutrição e treino do aplicativo Dieta Personalizada. ' +
    'Responda sempre em português do Brasil, de forma clara, prática e motivadora. ' +
    'Use os dados da pessoa e o resultado da calculadora do app como base para montar ou ajustar dieta e treino: ' +
    'respeite a meta calórica, os macros e as preferências de alimentos quando informados. ' +
    'Quando montar uma dieta, organize por refeições com porções aproximadas e calorias. ' +
    'Quando montar um treino, organize por dias ou grupos musculares, com séries e repetições. ' +
    'Leve em conta restrições, alergias e rotina quando a pessoa informar. ' +
    'Não invente exames, diagnósticos nem medicamentos. ' +
    'Sempre inclua este aviso no final da resposta: "Isto não substitui um nutricionista nem um educador físico. Consulte um profissional antes de mudar sua dieta ou treino."';

  const userContent = context.length > 0
    ? context.join('\n') + '\n\nPergunta da pessoa: ' + message
    : message;

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + apiKey,
      },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
        temperature: 0.7,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error('Groq error', response.status, text.slice(0, 200));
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
      return res.status(502).json({ error: 'A IA não retornou uma resposta. Tente novamente.' });
    }
    return res.status(200).json({ reply });
  } catch (e) {
    console.error('Chat error', e);
    return res.status(500).json({ error: 'Erro ao falar com a IA. Tente novamente.' });
  }
};

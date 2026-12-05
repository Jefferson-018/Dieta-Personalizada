// api/mercadopago.js - Vercel Serverless Function (Node, sem dependências novas)
// Fase 3 — assinatura de planos via Mercado Pago, em modo demonstração.
//
// POST { planId }:
// - Sem MP_ACCESS_TOKEN configurado: responde 200 { configured: false }.
//   Nunca retorna erro 500 por falta de credencial.
// - Com MP_ACCESS_TOKEN: cria a preferência de pagamento em modo sandbox
//   (teste) e devolve `init_point`.
// - planId fora dos 3 planos conhecidos: 400.
// Não há webhook nesta fase: a confirmação de pagamento e a liberação do
// plano ficam para depois da ativação da cobrança real.
// Nenhuma credencial aparece no código nem na resposta.
const PLANS = {
  free: { title: 'Dieta Personalizada — Plano Gratuito', price: 0 },
  professional: { title: 'Dieta Personalizada — Plano Profissional', price: 49 },
  business: { title: 'Dieta Personalizada — Plano Empresa', price: 199 },
};

// Fase 4 — log estruturado em JSON (mesmo formato do chat):
// só nível, serviço, evento e status, sem dados da requisição.
const logError = (event, status) => {
  console.error(JSON.stringify({ level: 'error', service: 'mercadopago', event, status, at: new Date().toISOString() }));
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido. Use POST.' });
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

  const planId = typeof body.planId === 'string' ? body.planId.trim() : '';
  if (!PLANS[planId]) {
    return res.status(400).json({ error: 'Plano inválido. Use free, professional ou business.' });
  }

  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    return res.status(200).json({
      configured: false,
      message: 'Mercado Pago não configurado',
    });
  }

  const plan = PLANS[planId];
  if (plan.price <= 0) {
    return res.status(200).json({
      configured: true,
      message: 'O plano gratuito não precisa de pagamento.',
    });
  }

  try {
    const response = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + accessToken,
      },
      body: JSON.stringify({
        items: [
          {
            title: plan.title,
            quantity: 1,
            unit_price: plan.price,
            currency_id: 'BRL',
          },
        ],
        // Modo sandbox/teste: a cobrança real só vale com o token de produção
        // e após a ativação. Sem webhook nesta fase.
        sandbox: true,
      }),
    });

    if (!response.ok) {
      logError('mercadopago_error', response.status);
      return res.status(502).json({ error: 'Não foi possível iniciar o pagamento agora. Tente novamente em instantes.' });
    }

    const data = await response.json();
    if (!data.init_point) {
      return res.status(502).json({ error: 'O Mercado Pago não retornou o link de pagamento. Tente novamente.' });
    }
    return res.status(200).json({ configured: true, init_point: data.init_point });
  } catch (e) {
    logError('exception', 500);
    return res.status(500).json({ error: 'Erro ao falar com o Mercado Pago. Tente novamente.' });
  }
};

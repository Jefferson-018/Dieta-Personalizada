// api/health.js - Vercel Serverless Function (Node, sem dependências novas)
// GET /api/health — saúde do app para o painel do admin.
// Responde 200 { status, time, services: { groq, mercadopago } }.
// Só informa SE cada serviço está configurado (booleano); nenhum valor
// de credencial aparece na resposta.
module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método não permitido. Use GET.' });
  }

  return res.status(200).json({
    status: 'ok',
    time: new Date().toISOString(),
    services: {
      groq: Boolean(process.env.KEYaiNUTRI || process.env.GROQ_API_KEY),
      mercadopago: Boolean(process.env.MP_ACCESS_TOKEN),
    },
  });
};

// Membros do grupo por dia: ponte para a VPS (mesma ideia do /api/cliques).
// O painel /grupo roda no domínio (https) e não pode falar direto com a VPS.
const BASE = process.env.OFERTAS_API || 'http://185.115.161.188:8184';

export default async function handler(req, res) {
  const dia = String(req.query.dia || '').replace(/[^0-9-]/g, '').slice(0, 10);
  const n = Number(req.query.n);
  const escrevendo = req.method === 'POST' && /^\d{4}-\d{2}-\d{2}$/.test(dia) && isFinite(n) && n >= 0;

  const alvo = `${BASE}/api/membros${escrevendo ? `?dia=${dia}&n=${Math.round(n)}` : ''}`;

  try {
    const r = await fetch(alvo, {
      method: escrevendo ? 'POST' : 'GET',
      headers: { 'user-agent': 'hermes-painel-grupo/1.0' },
      signal: AbortSignal.timeout(10000),
    });
    const texto = await r.text();
    res.statusCode = r.status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    return res.end(texto);
  } catch (e) {
    res.statusCode = 502;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    return res.end(JSON.stringify({
      erro: 'não consegui falar com a VPS agora',
      detalhe: String((e && e.message) || e),
    }));
  }
}

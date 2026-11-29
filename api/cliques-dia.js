// Série de cliques por dia (separada por origem) para o painel grupo × cliques.
// Ponte simples para a VPS: a página /grupo roda no domínio (https) e não pode
// chamar a VPS em http direto — mixed content. Aqui o servidor busca e devolve.
const BASE = process.env.OFERTAS_API || 'http://185.115.161.188:8184';

export default async function handler(req, res) {
  const dias = Math.max(1, Math.min(365, Number(req.query.dias) || 90));

  try {
    const r = await fetch(`${BASE}/api/cliques-dia?dias=${dias}`, {
      headers: { 'user-agent': 'hermes-painel-grupo/1.0' },
      signal: AbortSignal.timeout(12000),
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

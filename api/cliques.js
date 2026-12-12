// Relatório de cliques e painel do grupo, lendo do Neon (ADR-002 rev.2).
//
// Era ponte para a VPS e devolvia 502. Agora lê o banco. Contrato de resposta
// preservado, porque /cliques e /grupo/painel.js já consomem assim:
//
//   GET /api/cliques?dias=7        -> { total_geral, cliques:[{id,nome,total,origem,dias}], grupo:{...} }
//   GET /api/cliques?serie=1&dias=365 -> { serie:[{d,wa,total}] }
//   GET /api/cliques?membros=1     -> { membros:{ 'AAAA-MM-DD': n } }
//   POST /api/cliques?membros=1&dia=...&n=... -> { ok, dia, n }
//
// Entrada no grupo usa o id numérico fixo GRUPO_ID (o contador histórico só
// aceitava número); aqui ele volta a aparecer com nome legível e separado no
// topo, e entra na série como origem 'wa'.
import { lerCliques, lerMembros, gravarMembros } from './_ofertas-db.js';

const GRUPO_ID = process.env.GRUPO_ID || '1000000000001';
const NOME_GRUPO = 'Entradas no grupo (WhatsApp)';

export default async function handler(req, res) {
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');

  try {
    // ── membros do grupo por dia ──
    if (req.query.membros) {
      if (req.method === 'POST') {
        const dia = String(req.query.dia || '').replace(/[^0-9-]/g, '').slice(0, 10);
        const n = Number(req.query.n);
        const ok = /^\d{4}-\d{2}-\d{2}$/.test(dia) && Number.isFinite(n) && n >= 0;
        if (!ok) {
          res.statusCode = 400;
          return res.end(JSON.stringify({ erro: 'dia (AAAA-MM-DD) ou n invalido' }));
        }
        const salvo = await gravarMembros(dia, n);
        return res.end(JSON.stringify(salvo));
      }
      const membros = await lerMembros();
      return res.end(JSON.stringify({ membros }));
    }

    // ── série por dia (painel grupo × cliques) ──
    if (req.query.serie) {
      const diasSerie = Math.max(1, Math.min(365, Number(req.query.dias) || 90));
      const dados = await lerCliques(diasSerie);
      return res.end(JSON.stringify({ serie: dados.serie, total_geral: dados.total_geral }));
    }

    // ── relatório por oferta ──
    const dias = Math.max(1, Math.min(90, Number(req.query.dias) || 7));
    const dados = await lerCliques(dias);

    let grupo = null;
    const cliques = dados.cliques.map((c) => {
      if (String(c.id) === GRUPO_ID) {
        grupo = c;
        return { ...c, nome: NOME_GRUPO, tipo: 'grupo' };
      }
      return { ...c, tipo: 'produto' };
    });

    // Grupo primeiro, depois os produtos por volume — senão ele se perde entre 26 linhas.
    cliques.sort((a, b) => {
      if (a.tipo !== b.tipo) return a.tipo === 'grupo' ? -1 : 1;
      return (b.total || 0) - (a.total || 0);
    });

    return res.end(JSON.stringify({
      total_geral: dados.total_geral,
      cliques,
      grupo: grupo
        ? { total: grupo.total, origem: grupo.origem || {}, dias: grupo.dias || {} }
        : { total: 0, origem: {}, dias: {} },
    }));
  } catch (e) {
    const msg = String((e && e.message) || e);
    res.statusCode = 503;
    return res.end(JSON.stringify({
      erro: /DATABASE_URL/.test(msg) ? 'banco nao configurado' : 'nao consegui ler os cliques agora',
      detalhe: msg.slice(0, 200),
      total_geral: 0,
      cliques: [],
      serie: [],
      membros: {},
    }));
  }
}

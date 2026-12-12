// Curadoria de ofertas: a porta de entrada que faz oferta nova aparecer em
// segundos, sem deploy (ADR-002 rev.2, seção 4 item 3).
//
// Protegido por OFERTAS_ADMIN_TOKEN, no header `x-admin-token` (combinado com o
// DevOps) ou `Authorization: Bearer <token>` como alternativa.
//
//   POST   /api/ofertas-admin                { titulo, preco, imagem, link, categoria, ... }
//          -> insere ou atualiza (upsert por id/item_id). preco em CENTAVOS.
//   POST   /api/ofertas-admin?lote=1         { itens: [ {...}, {...} ] }
//   PATCH  /api/ofertas-admin?id=<id>&status=oculta|ativa|expirada
//   GET    /api/ofertas-admin?lista=1        -> todas as ofertas com status
//
// Regras que esta rota garante: preço > 0, link só da Shopee, categoria
// conhecida, validade padrão 48h, oferta nunca apagada.
//
// NUNCA fazer scraping da Shopee a partir daqui: bloqueia e arrisca a conta de
// afiliado do owner. O que entra aqui é link que a curadoria escolheu.
import { q } from './_db.js';
import {
  garantirTabelas, normalizarOferta, gravarOferta, mudarStatus,
} from './_ofertas-db.js';

function autorizado(req) {
  const token = process.env.OFERTAS_ADMIN_TOKEN;
  if (!token) return { ok: false, motivo: 'OFERTAS_ADMIN_TOKEN ausente no ambiente' };

  const cabecalho = String(req.headers['x-admin-token'] || '');
  if (cabecalho && cabecalho === token) return { ok: true };

  const auth = String(req.headers.authorization || '');
  if (auth && auth === `Bearer ${token}`) return { ok: true };

  return { ok: false, motivo: 'nao autorizado: envie x-admin-token' };
}

async function corpo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const partes = [];
  for await (const pedaco of req) partes.push(pedaco);
  const texto = Buffer.concat(partes).toString('utf8');
  if (!texto) return {};
  return JSON.parse(texto);
}

export default async function handler(req, res) {
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');

  const auth = autorizado(req);
  if (!auth.ok) {
    res.statusCode = 401;
    return res.end(JSON.stringify({ erro: auth.motivo }));
  }

  try {
    await garantirTabelas();

    // ── listagem para conferência da curadoria ──
    if (req.method === 'GET') {
      const r = await q(
        `SELECT id, titulo, preco, preco_original, categoria, status, validade,
                item_id, criada_em, atualizada_em
           FROM ofertas
          ORDER BY criada_em DESC
          LIMIT 200`,
      );
      return res.end(JSON.stringify({ total: r.rowCount, itens: r.rows }));
    }

    // ── ocultar / reabrir ──
    if (req.method === 'PATCH') {
      const id = String(req.query.id || '').trim();
      const status = String(req.query.status || '').trim();
      if (!id || !status) {
        res.statusCode = 400;
        return res.end(JSON.stringify({ erro: 'informe ?id= e ?status=' }));
      }
      const linha = await mudarStatus(id, status);
      if (!linha) {
        res.statusCode = 404;
        return res.end(JSON.stringify({ erro: 'oferta nao encontrada', id }));
      }
      return res.end(JSON.stringify({ ok: true, oferta: linha }));
    }

    if (req.method !== 'POST') {
      res.statusCode = 405;
      res.setHeader('allow', 'GET, POST, PATCH');
      return res.end(JSON.stringify({ erro: 'metodo nao permitido' }));
    }

    const dados = await corpo(req);
    const lote = Array.isArray(dados.itens) ? dados.itens : [dados];
    if (lote.length > 100) {
      res.statusCode = 400;
      return res.end(JSON.stringify({ erro: 'lote maximo de 100 ofertas' }));
    }

    const gravadas = [];
    const recusadas = [];

    for (const bruta of lote) {
      const v = normalizarOferta(bruta, { origem: 'curadoria' });
      if (!v.ok) {
        recusadas.push({ titulo: String((bruta && bruta.titulo) || '').slice(0, 60), erro: v.erro });
        continue;
      }
      const linha = await gravarOferta(v.oferta);
      gravadas.push({ id: linha.id, titulo: linha.titulo, status: linha.status, validade: linha.validade });
    }

    res.statusCode = gravadas.length ? 200 : 400;
    return res.end(JSON.stringify({
      ok: gravadas.length > 0,
      gravadas: gravadas.length,
      recusadas,
      itens: gravadas,
      // a vitrine tem cache de 120s; a oferta entra na próxima leitura
      aviso: gravadas.length ? 'no ar em ate 2 minutos (cache de 120s da vitrine)' : null,
    }));
  } catch (e) {
    const msg = String((e && e.message) || e);
    res.statusCode = 500;
    return res.end(JSON.stringify({
      ok: false,
      erro: /JSON/.test(msg) ? 'corpo nao e JSON valido' : 'nao consegui gravar a oferta',
      detalhe: msg.slice(0, 200),
    }));
  }
}

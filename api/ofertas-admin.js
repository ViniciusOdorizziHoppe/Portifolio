// Porta única das ofertas: curadoria e cron na MESMA função.
//
// Por que junto: o plano Hobby da Vercel permite no máximo 12 Serverless
// Functions por deploy e o repo já batia 12 antes das ofertas. Duas rotas
// novas estouravam o teto e o deploy inteiro falhava com
// `exceeded_serverless_functions_per_deployment`. Uma função com dois modos
// resolve sem aposentar nada que ainda esteja em uso.
//
// Modos, decididos pelo método e pelo header:
//   POST /api/ofertas-admin                curadoria: insere/atualiza (x-admin-token)
//   POST /api/ofertas-admin?lote=1         curadoria: lote de até 100
//   PATCH /api/ofertas-admin?id=&status=   curadoria: oculta / reabre
//   GET  /api/ofertas-admin?lista=1        curadoria: lista para conferência
//   GET  /api/ofertas-admin?cron=1         cron diário (Authorization: Bearer $CRON_SECRET)
//
// O cron usa a MESMA URL com ?cron=1, então o `crons` do vercel.json aponta
// para /api/ofertas-admin?cron=1. A Vercel manda o Bearer sozinha.
//
// Regras garantidas aqui: preço > 0, link só da Shopee, categoria conhecida,
// validade padrão 48h, oferta nunca apagada.
//
// NUNCA fazer scraping da Shopee: bloqueia e arrisca a conta de afiliado do
// owner. O que entra aqui é link que a curadoria escolheu.
import { q } from './_db.js';
import {
  garantirTabelas, normalizarOferta, gravarOferta, mudarStatus,
  expirarVencidasERodar, registrarExecucao, contarAtivas,
} from './_ofertas-db.js';
import { shopeeConfigurada, reconciliarComShopee } from './_shopee-api.js';

// ───────────────────────── auth ─────────────────────────

function autorizadoCuradoria(req) {
  const token = process.env.OFERTAS_ADMIN_TOKEN;
  if (!token) return { ok: false, motivo: 'OFERTAS_ADMIN_TOKEN ausente no ambiente' };

  const cabecalho = String(req.headers['x-admin-token'] || '');
  if (cabecalho && cabecalho === token) return { ok: true };

  const auth = String(req.headers.authorization || '');
  if (auth && auth === `Bearer ${token}`) return { ok: true };

  return { ok: false, motivo: 'nao autorizado: envie x-admin-token' };
}

async function autorizadoCron(req) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) return { ok: false, motivo: 'CRON_SECRET ausente no ambiente' };

  const cabecalho = String(req.headers.authorization || '');
  if (cabecalho && cabecalho === `Bearer ${segredo}`) return { ok: true };

  const query = String(req.query.secret || '');
  if (query && query === segredo) return { ok: true };

  return { ok: false, motivo: 'nao autorizado' };
}

async function corpo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const partes = [];
  for await (const pedaco of req) partes.push(pedaco);
  const texto = Buffer.concat(partes).toString('utf8');
  if (!texto) return {};
  return JSON.parse(texto);
}

// ───────────────────────── cron ─────────────────────────

async function rodarCron(req, res, inicio) {
  try {
    await garantirTabelas();

    // 1) expiração por validade + rotação de 7 dias (não precisa da Shopee)
    const { expiradas, rotacionadas } = await expirarVencidasERodar();

    // 2) ramo da API oficial: só entra se houver credencial
    let resumoApi = { rodou: false };
    if (shopeeConfigurada()) {
      try {
        resumoApi = await reconciliarComShopee();
      } catch (e) {
        resumoApi = { rodou: true, erro: String((e && e.message) || e).slice(0, 160) };
      }
    }

    const ativas = await contarAtivas();

    await registrarExecucao({
      origem: resumoApi.rodou ? 'api' : 'curadoria',
      lidas: resumoApi.lidas || 0,
      atualizadas: resumoApi.atualizadas || 0,
      expiradas: expiradas + rotacionadas,
      descartadas: resumoApi.descartadas || 0,
      motivo: resumoApi.rodou
        ? (resumoApi.erro ? 'modo api com erro: ' + resumoApi.erro : 'modo api')
        : 'modo curadoria: sem AppID/Secret, so validade e rotacao',
      resultado: ativas < 10 ? 'vitrine_seca' : 'ok',
    });

    // 200 mesmo sem a API da Shopee, como manda o ADR
    res.statusCode = 200;
    return res.end(JSON.stringify({
      ok: true,
      modo: resumoApi.rodou ? 'api' : 'curadoria',
      expiradas_por_validade: expiradas,
      expiradas_por_rotacao: rotacionadas,
      ativas_na_vitrine: ativas,
      api: resumoApi,
      alerta: ativas < 10 ? 'vitrine seca: menos de 10 ofertas ativas' : null,
      ms: Date.now() - inicio,
    }));
  } catch (e) {
    const msg = String((e && e.message) || e);
    try {
      await registrarExecucao({ origem: 'curadoria', motivo: msg.slice(0, 200), resultado: 'erro' });
    } catch (e2) { /* o log não pode esconder o erro original */ }

    res.statusCode = 500;
    return res.end(JSON.stringify({
      ok: false,
      erro: 'cron falhou',
      detalhe: msg.slice(0, 200),
      ms: Date.now() - inicio,
    }));
  }
}

// ───────────────────────── handler ─────────────────────────

export default async function handler(req, res) {
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  const inicio = Date.now();

  // ── modo cron: ?cron=1 (ou o cron batendo direto na raiz com Bearer) ──
  const ehCron = String(req.query.cron || '') === '1'
    || (req.method === 'GET' && !req.query.lista && !req.query.id
        && /^Bearer /.test(String(req.headers.authorization || ''))
        && !req.headers['x-admin-token']);

  if (ehCron) {
    const ok = await autorizadoCron(req);
    if (!ok.ok) {
      res.statusCode = 401;
      return res.end(JSON.stringify({ erro: ok.motivo }));
    }
    return rodarCron(req, res, inicio);
  }

  // ── modo curadoria ──
  const auth = autorizadoCuradoria(req);
  if (!auth.ok) {
    res.statusCode = 401;
    return res.end(JSON.stringify({ erro: auth.motivo }));
  }

  // método inválido é recusado antes de tocar no banco
  if (!['GET', 'POST', 'PATCH'].includes(req.method)) {
    res.statusCode = 405;
    res.setHeader('allow', 'GET, POST, PATCH');
    return res.end(JSON.stringify({ erro: 'metodo nao permitido' }));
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

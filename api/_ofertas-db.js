// Contrato de dados das ofertas Shopee (ADR-002 rev.2).
//
// Regra de ouro deste arquivo: a vitrine lê o Neon, e a oferta NUNCA é apagada.
// Só o cron (api/cron-ofertas.js) e a curadoria (api/ofertas-admin.js) escrevem
// em `ofertas`; todo o resto do site é leitura.
//
// Os nomes das colunas são os do ADR (seção 5.1) e ficam em snake_case no banco.
// A tradução para o formato que a página /oferta já espera fica em paraVitrine(),
// porque a página não muda de contrato neste trabalho.
import { q } from './_db.js';

// reexportado para as rotas não importarem dois módulos de banco
export { q };

// ─────────────────────────── consts do domínio ───────────────────────────

export const CATEGORIAS = ['moda', 'cozinha', 'casa', 'infantil', 'outros'];

// Teto de exibição da vitrine. 48 é a faixa em que a página ainda rola bem no
// celular e sempre tem variedade (ADR seção 6). Não é teto de banco.
export const TETO_VITRINE = 48;
export const TETO_CATEGORIA = { moda: 15, cozinha: 15, casa: 10, infantil: 10 };

// Validade padrão: 48h. Oferta de achadinho envelhece rápido e preço vencido é
// o que a política de afiliados da Shopee pune.
export const VALIDADE_HORAS = 48;

// Rotação: oferta ativa sai da vitrine ao completar 7 dias, mesmo com preço bom.
export const ROTACAO_DIAS = 7;

// Oferta sem reconferência há mais de 3 dias perde prioridade na ordenação.
export const DIAS_SEM_PRIORIDADE = 3;

export const STATUS = ['ativa', 'expirada', 'oculta'];
export const ORIGENS = ['curadoria', 'api'];

// ───────────────────────────── tabelas ─────────────────────────────

let _tabelasProntas = false;

/**
 * Cria as tabelas se não existirem. Idempotente, roda dentro das rotas que
 * escrevem (cron/admin) e é barato: CREATE TABLE IF NOT EXISTS + CREATE INDEX
 * IF NOT EXISTS. Não roda na leitura para não somar latência no visitante.
 */
export async function garantirTabelas() {
  if (_tabelasProntas) return;
  await q(`
    CREATE TABLE IF NOT EXISTS ofertas (
      id                  text PRIMARY KEY,
      titulo              text NOT NULL,
      preco               integer NOT NULL CHECK (preco > 0),
      preco_original      integer,
      imagem              text NOT NULL,
      link_afiliado       text NOT NULL,
      item_id             text,
      categoria           text NOT NULL DEFAULT 'outros',
      validade            timestamptz NOT NULL,
      status              text NOT NULL DEFAULT 'ativa'
                            CHECK (status IN ('ativa','expirada','oculta')),
      origem              text NOT NULL DEFAULT 'curadoria'
                            CHECK (origem IN ('curadoria','api')),
      criada_em           timestamptz NOT NULL DEFAULT now(),
      atualizada_em       timestamptz NOT NULL DEFAULT now(),
      ultima_verificacao  timestamptz
    )
  `);
  await q(`CREATE INDEX IF NOT EXISTS ofertas_status_validade
           ON ofertas (status, validade DESC)`);
  await q(`CREATE INDEX IF NOT EXISTS ofertas_item_id
           ON ofertas (item_id)`);
  await q(`CREATE INDEX IF NOT EXISTS ofertas_categoria
           ON ofertas (categoria, status)`);

  await q(`
    CREATE TABLE IF NOT EXISTS ofertas_execucoes (
      id                 bigserial PRIMARY KEY,
      em                 timestamptz NOT NULL DEFAULT now(),
      origem             text NOT NULL,
      lidas              integer NOT NULL DEFAULT 0,
      atualizadas        integer NOT NULL DEFAULT 0,
      expiradas          integer NOT NULL DEFAULT 0,
      descartadas        integer NOT NULL DEFAULT 0,
      motivo             text,
      resultado          text NOT NULL DEFAULT 'ok'
    )
  `);

  // Cliques e membros: o histórico vive aqui agora, não mais na VPS.
  await q(`
    CREATE TABLE IF NOT EXISTS cliques (
      dia    date NOT NULL,
      id     text NOT NULL,
      origem text NOT NULL DEFAULT 'site',
      pagina text,
      total  integer NOT NULL DEFAULT 0,
      PRIMARY KEY (dia, id, origem)
    )
  `);
  await q(`CREATE INDEX IF NOT EXISTS cliques_dia ON cliques (dia DESC)`);

  await q(`
    CREATE TABLE IF NOT EXISTS membros (
      dia date PRIMARY KEY,
      n   integer NOT NULL CHECK (n >= 0)
    )
  `);

  _tabelasProntas = true;
}

// ─────────────────────────── validação ───────────────────────────

/** Link precisa ser da Shopee. Qualquer outro domínio é recusado. */
export function linkDaShopeeValido(link) {
  const s = String(link || '').trim();
  if (!s) return false;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return (
      host === 's.shopee.com.br'
      || host.endsWith('.shopee.com.br')
      || host === 'shopee.com.br'
      || host.endsWith('.shope.ee')
      || host === 'shope.ee'
    );
  } catch {
    return false;
  }
}

/** Tira o item_id de dentro do link quando ele aparece na URL. */
export function itemIdDoLink(link) {
  const s = String(link || '');
  const m = /\/product\/(\d+)\/(\d+)/.exec(s) || /[?&]item_id=(\d+)/.exec(s);
  if (m) return m[2] || m[1];
  return null;
}

function slug(texto) {
  return String(texto || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/**
 * Valida e normaliza uma oferta de entrada. Devolve { ok, erro, oferta }.
 * Regras do ADR 5.1: preço em centavos > 0, link da Shopee, categoria conhecida,
 * id estável = item_id quando conhecido.
 */
export function normalizarOferta(bruta, { origem = 'curadoria' } = {}) {
  const b = bruta || {};

  const titulo = String(b.titulo || '').trim().slice(0, 200);
  if (titulo.length < 8) return { ok: false, erro: 'titulo muito curto (min 8)' };

  const preco = Math.round(Number(b.preco));
  if (!Number.isFinite(preco) || preco <= 0) return { ok: false, erro: 'preco invalido: informe centavos > 0' };

  let precoOriginal = b.preco_original == null ? null : Math.round(Number(b.preco_original));
  if (precoOriginal != null && (!Number.isFinite(precoOriginal) || precoOriginal <= 0)) {
    return { ok: false, erro: 'preco_original invalido' };
  }
  // desconto inventado é pior que desconto nenhum
  if (precoOriginal != null && precoOriginal <= preco) precoOriginal = null;

  const imagem = String(b.imagem || '').trim();
  if (!/^https:\/\//.test(imagem)) return { ok: false, erro: 'imagem precisa ser https' };

  const link = String(b.link_afiliado || b.link || '').trim();
  if (!linkDaShopeeValido(link)) return { ok: false, erro: 'link_afiliado precisa ser da Shopee (s.shopee.com.br)' };

  const categoria = CATEGORIAS.includes(String(b.categoria || '').toLowerCase())
    ? String(b.categoria).toLowerCase()
    : 'outros';

  if (!ORIGENS.includes(origem)) return { ok: false, erro: 'origem invalida' };

  const itemId = String(b.item_id || itemIdDoLink(link) || '').trim() || null;

  // id estável: item_id quando conhecido, senão slug único do título
  const idFornecido = String(b.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  const id = idFornecido || itemId || (slug(titulo) + '-' + (b.sufixo ? slug(b.sufixo) : Math.random().toString(36).slice(2, 7)));

  // validade: a informada, senão 48h a partir de agora
  let validade;
  if (b.validade) {
    const d = new Date(b.validade);
    if (Number.isNaN(d.getTime())) return { ok: false, erro: 'validade invalida' };
    validade = d.toISOString();
  } else {
    validade = new Date(Date.now() + VALIDADE_HORAS * 3600 * 1000).toISOString();
  }

  const status = STATUS.includes(String(b.status || '').toLowerCase())
    ? String(b.status).toLowerCase()
    : 'ativa';

  return {
    ok: true,
    oferta: {
      id,
      titulo,
      preco,
      preco_original: precoOriginal,
      imagem,
      link_afiliado: link,
      item_id: itemId,
      categoria,
      validade,
      status,
      origem,
    },
  };
}

// ─────────────────────────── escrita ───────────────────────────

/**
 * Upsert por `id`. Se a oferta já existe, atualiza preço, link, imagem, título,
 * validade e carimba `atualizada_em`. Nunca apaga (ADR 5.3).
 * Devolve a linha final.
 */
export async function gravarOferta(oferta) {
  const r = await q(
    `INSERT INTO ofertas
       (id, titulo, preco, preco_original, imagem, link_afiliado, item_id,
        categoria, validade, status, origem, criada_em, atualizada_em, ultima_verificacao)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, now(), now(), $12)
     ON CONFLICT (id) DO UPDATE SET
       titulo        = EXCLUDED.titulo,
       preco         = EXCLUDED.preco,
       preco_original= EXCLUDED.preco_original,
       imagem        = EXCLUDED.imagem,
       link_afiliado = EXCLUDED.link_afiliado,
       item_id       = COALESCE(EXCLUDED.item_id, ofertas.item_id),
       categoria     = EXCLUDED.categoria,
       validade      = GREATEST(ofertas.validade, EXCLUDED.validade),
       -- oferta oculta só a curadoria reabre; o resto pode voltar a ativa
       status        = CASE WHEN ofertas.status = 'oculta' AND $13 = false
                            THEN ofertas.status ELSE EXCLUDED.status END,
       origem        = EXCLUDED.origem,
       atualizada_em = now(),
       ultima_verificacao = COALESCE(EXCLUDED.ultima_verificacao, ofertas.ultima_verificacao)
     RETURNING *`,
    [
      oferta.id, oferta.titulo, oferta.preco, oferta.preco_original, oferta.imagem,
      oferta.link_afiliado, oferta.item_id, oferta.categoria, oferta.validade,
      oferta.status, oferta.origem,
      oferta.ultima_verificacao || null,
      oferta.origem === 'curadoria',
    ],
  );
  return r.rows[0];
}

/** Muda só o status (ocultar / reabrir). Feito pela curadoria. */
export async function mudarStatus(id, status) {
  if (!STATUS.includes(status)) throw new Error('status invalido');
  const r = await q(
    `UPDATE ofertas SET status = $2, atualizada_em = now() WHERE id = $1 RETURNING *`,
    [id, status],
  );
  return r.rows[0] || null;
}

/**
 * Reconciliação por validade e rotação. Não precisa da API da Shopee:
 *   - ativa com validade vencida  -> expirada
 *   - ativa com mais de 7 dias    -> expirada (rotação)
 * Devolve quantas foram expiradas por cada regra.
 */
export async function expirarVencidasERodar() {
  const vencidas = await q(
    `UPDATE ofertas SET status='expirada', atualizada_em=now()
      WHERE status='ativa' AND validade < now()
      RETURNING id`,
  );
  const rotadas = await q(
    `UPDATE ofertas SET status='expirada', atualizada_em=now()
      WHERE status='ativa'
        AND criada_em < now() - ($1 || ' days')::interval
      RETURNING id`,
    [String(ROTACAO_DIAS)],
  );
  return { expiradas: vencidas.rowCount || 0, rotacionadas: rotadas.rowCount || 0 };
}

/** Log obrigatório do cron. */
export async function registrarExecucao({ origem, lidas = 0, atualizadas = 0, expiradas = 0, descartadas = 0, motivo = null, resultado = 'ok' }) {
  await q(
    `INSERT INTO ofertas_execucoes (origem, lidas, atualizadas, expiradas, descartadas, motivo, resultado)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [origem, lidas, atualizadas, expiradas, descartadas, motivo, resultado],
  );
}

export async function ultimaExecucao() {
  const r = await q(`SELECT * FROM ofertas_execucoes ORDER BY id DESC LIMIT 1`);
  return r.rows[0] || null;
}

// ─────────────────────────── leitura ───────────────────────────

/**
 * Vitrine: só `ativa`, dentro da validade, respeitando o teto por categoria e o
 * teto total. Ordenação "mais recente com preço confirmado": quem foi
 * reconferido há menos tempo vem antes; sem reconferência há mais de 3 dias
 * perde prioridade. Nunca repete o mesmo item.
 */
export async function lerVitrine() {
  const r = await q(
    `WITH validas AS (
       SELECT *, COALESCE(ultima_verificacao, atualizada_em) AS toque
         FROM ofertas
        WHERE status = 'ativa' AND validade >= now()
          AND criada_em >= now() - ($1 || ' days')::interval
     ), ranqueadas AS (
       --  Colunas nomeadas uma a uma de propósito: com SELECT * a coluna
       --  calculada "toque" vinha duplicada e o ORDER BY pegava a ambígua,
       --  o que fazia o LIMIT cortar linhas válidas (moda saía com 13 de 15).
       SELECT id, titulo, preco, preco_original, imagem, link_afiliado, item_id,
              categoria, validade, status, origem, criada_em, atualizada_em,
              ultima_verificacao, toque,
              ROW_NUMBER() OVER (
                PARTITION BY categoria
                ORDER BY toque DESC, criada_em DESC, id
              ) AS pos,
              ROW_NUMBER() OVER (
                PARTITION BY COALESCE(item_id, id)
                ORDER BY toque DESC, id
              ) AS dup
         FROM validas
     ),
     --  Vaga global para o teto de 48. A chave é (pos, categoria): todas as
     --  primeiras de cada categoria entram antes de qualquer segunda, e assim
     --  por diante. O Postgres não aceita janela dentro de janela, daí a CTE.
     --  Cota por categoria respeitada sempre (teto de exibição).
     dentroCota AS (
       SELECT * FROM ranqueadas
        WHERE dup = 1
          AND pos <= CASE categoria
                WHEN 'moda' THEN $2::int
                WHEN 'cozinha' THEN $3::int
                WHEN 'casa' THEN $4::int
                WHEN 'infantil' THEN $5::int
                ELSE 999
              END
     ),
     --  As 50 que cabem nas cotas podem passar de 48. Este número escolhe quem
     --  fica: intercala as categorias (pos) e, no fim, descarta as últimas da
     --  fila. Antes o corte era por pos fixa e a sobra ia toda para a maior.
     comVaga AS (
       --  Cotas somam 50 e o teto é 48, então 2 sempre ficam de fora. A
       --  intercalação por pos garante que nenhuma categoria perde mais que a
       --  sobra final, e nunca uma categoria inteira.
       SELECT *, ROW_NUMBER() OVER (ORDER BY pos ASC, toque DESC, id) AS vaga
         FROM dentroCota
     )
     SELECT id, titulo, preco, preco_original, imagem, link_afiliado, item_id,
            categoria, validade, status, origem, criada_em, atualizada_em,
            ultima_verificacao, toque, pos
       FROM comVaga
      WHERE vaga <= $7
      --  Ordem de exibição: intercala as categorias (pos) para a vitrine não
      --  abrir com 15 moda seguidas; oferta sem reconferência recente cai.
      ORDER BY (toque < now() - ($6 || ' days')::interval) ASC,
               pos ASC, toque DESC, criada_em DESC, id`,
    [
      String(ROTACAO_DIAS),
      TETO_CATEGORIA.moda, TETO_CATEGORIA.cozinha,
      TETO_CATEGORIA.casa, TETO_CATEGORIA.infantil,
      String(DIAS_SEM_PRIORIDADE),
      TETO_VITRINE,
    ],
  );
  return r.rows;
}

/** Contagem para o rodapé ("x de y na vitrine") e para o alerta de vitrine seca. */
export async function contarAtivas() {
  const r = await q(
    `SELECT COUNT(*)::int AS n FROM ofertas WHERE status='ativa' AND validade >= now()`,
  );
  return r.rows[0] ? r.rows[0].n : 0;
}

/** Uma oferta pelo id (usada por /o/<id>). Não filtra status: quem decide é a rota. */
export async function buscarOferta(id) {
  const r = await q(`SELECT * FROM ofertas WHERE id = $1 OR item_id = $1 LIMIT 1`, [String(id)]);
  return r.rows[0] || null;
}

/**
 * Traduz a linha do banco para o formato que a página /oferta já consome.
 * Mantém os nomes antigos (nome, preco em reais, antes, desconto, com_reais,
 * nicho, extra) para a página não precisar de mudança.
 */
export function paraVitrine(linha) {
  const precoCent = Number(linha.preco) || 0;
  const antesCent = Number(linha.preco_original) || 0;
  const desconto = antesCent > precoCent
    ? Math.round((1 - precoCent / antesCent) * 100)
    : 0;
  return {
    id: linha.id,
    nome: linha.titulo,
    preco: precoCent / 100,
    antes: antesCent / 100,
    desconto,
    imagem: linha.imagem,
    thumb: linha.imagem,
    nicho: linha.categoria,
    extra: false,
    com_reais: 0,
    com_pct: 0,
    vendas: 0,
    validade: linha.validade,
    atualizada: linha.atualizada_em,
  };
}

// ─────────────────────── cliques e membros ───────────────────────

export async function registrarClique({ id, origem = 'site', pagina = null }) {
  const dia = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10); // dia de Brasília
  await q(
    `INSERT INTO cliques (dia, id, origem, pagina, total)
     VALUES ($1,$2,$3,$4,1)
     ON CONFLICT (dia, id, origem) DO UPDATE SET total = cliques.total + 1`,
    [dia, String(id), String(origem).slice(0, 16), pagina ? String(pagina).slice(0, 24) : null],
  );
}

export async function lerCliques(dias = 7) {
  const r = await q(
    `SELECT to_char(dia, 'YYYY-MM-DD') AS dia, id, origem, SUM(total)::int AS total
       FROM cliques
      WHERE dia >= CURRENT_DATE - ($1 || ' days')::interval
      GROUP BY dia, id, origem
      ORDER BY dia DESC`,
    [String(Math.max(1, Math.min(90, dias)))],
  );

  const porId = new Map();
  const porDia = new Map();
  let totalGeral = 0;

  for (const l of r.rows) {
    const dia = l.dia;
    const n = Number(l.total) || 0;
    totalGeral += n;

    if (!porId.has(l.id)) porId.set(l.id, { id: l.id, total: 0, origem: {}, dias: {} });
    const item = porId.get(l.id);
    item.total += n;
    item.origem[l.origem] = (item.origem[l.origem] || 0) + n;
    item.dias[dia] = (item.dias[dia] || 0) + n;

    if (!porDia.has(dia)) porDia.set(dia, { d: dia, wa: 0, total: 0 });
    const d = porDia.get(dia);
    d.total += n;
    if (String(l.origem) === 'wa') d.wa += n;
  }

  return {
    total_geral: totalGeral,
    cliques: [...porId.values()].sort((a, b) => b.total - a.total),
    serie: [...porDia.values()].sort((a, b) => a.d.localeCompare(b.d)),
  };
}

export async function lerMembros() {
  // to_char direto: o driver pode devolver a coluna date como objeto Date, e
  // String(Date).slice(0,10) gerava "Fri Dec 11", que quebrava o painel.
  const r = await q(
    `SELECT to_char(dia, 'YYYY-MM-DD') AS dia, n FROM membros ORDER BY dia DESC LIMIT 400`,
  );
  const mapa = {};
  for (const l of r.rows) mapa[l.dia] = Number(l.n);
  return mapa;
}

export async function gravarMembros(dia, n) {
  const d = String(dia || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error('dia invalido');
  const v = Math.round(Number(n));
  if (!Number.isFinite(v) || v < 0) throw new Error('n invalido');
  await q(
    `INSERT INTO membros (dia, n) VALUES ($1,$2)
     ON CONFLICT (dia) DO UPDATE SET n = EXCLUDED.n`,
    [d, v],
  );
  return { ok: true, dia: d, n: v };
}

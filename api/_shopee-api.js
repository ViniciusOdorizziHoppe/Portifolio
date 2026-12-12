// Integração com a Open API do Shopee Affiliate Program.
//
// ESTADO: pronta e INATIVA por decisão do owner (ADR-002 rev.2, seção 4.1).
// Só roda quando existirem as DUAS variáveis:
//     SHOPEE_AFFILIATE_APP_ID
//     SHOPEE_AFFILIATE_SECRET
// Sem elas, shopeeConfigurada() devolve false e o cron funciona sem esta peça.
//
// O que liga quando a credencial chegar:
//   - reconferência de preço e de "ainda vale"
//   - renovação de link curto
//   - relatório de conversão (conversionReport)
//   - ingestão por categoria (productOfferV2)
//
// O que NÃO se faz aqui, em nenhuma hipótese: scraping da Shopee. Ela bloqueia e
// arrisca a conta de afiliado do owner. Só a API oficial.
//
// Referência das rotas (GraphQL do affiliate, domínio open-api.affiliate.shopee.com.br):
//   POST /graphql  { query: "..." }  com assinatura SHA256(appId + timestamp + payload + secret)
// A assinatura e a montagem do corpo estão isoladas em assinar() para ficar
// documentado num lugar só.
import crypto from 'node:crypto';
import { q } from './_db.js';
import { gravarOferta, registrarExecucao } from './_ofertas-db.js';

const ENDPOINT = 'https://open-api.affiliate.shopee.com.br/graphql';

export function shopeeConfigurada() {
  return !!(process.env.SHOPEE_AFFILIATE_APP_ID && process.env.SHOPEE_AFFILIATE_SECRET);
}

/** Assinatura oficial: SHA256(appId + timestamp + corpoDoPayload + secret). */
function assinar(appId, timestamp, payload, secret) {
  return crypto.createHash('sha256').update(appId + timestamp + payload + secret).digest('hex');
}

async function chamarGraphQL(query, variables) {
  if (!shopeeConfigurada()) throw new Error('Shopee API nao configurada');
  const appId = process.env.SHOPEE_AFFILIATE_APP_ID;
  const secret = process.env.SHOPEE_AFFILIATE_SECRET;
  const timestamp = Math.floor(Date.now() / 1000);

  const corpo = JSON.stringify({ query, variables: variables || {} });
  const assinatura = assinar(appId, timestamp, corpo, secret);

  const r = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Authorization: `SHA256 Credential=${appId}, Timestamp=${timestamp}, Signature=${assinatura}`,
    },
    body: corpo,
    signal: AbortSignal.timeout(20000),
  });

  const texto = await r.text();
  if (!r.ok) throw new Error(`Shopee API HTTP ${r.status}: ${texto.slice(0, 160)}`);
  try {
    return JSON.parse(texto);
  } catch {
    throw new Error('Shopee API devolveu resposta nao-JSON');
  }
}

/**
 * Reconciliação: para cada oferta ativa, consulta o preço atual do item.
 *   - preço diferente  -> atualiza preco e ultima_verificacao
 *   - item sumiu       -> status = expirada
 *   - falhou a consulta -> mantém como está (não derruba oferta por erro de rede)
 *
 * Devolve o resumo que o cron grava em ofertas_execucoes.
 */
export async function reconciliarComShopee() {
  const resumo = { rodou: true, lidas: 0, atualizadas: 0, expiradas: 0, descartadas: 0 };

  const r = await q(
    `SELECT id, item_id, preco FROM ofertas
      WHERE status = 'ativa' AND item_id IS NOT NULL
      ORDER BY atualizada_em ASC
      LIMIT 100`,
  );

  for (const linha of r.rows) {
    resumo.lidas += 1;
    try {
      const dados = await chamarGraphQL(
        `query($itemId: Int64!) {
           productOfferV2(itemId: $itemId) {
             nodes { itemId priceMin priceMax }
           }
         }`,
        { itemId: Number(linha.item_id) },
      );

      const nos = dados && dados.data && dados.data.productOfferV2 && dados.data.productOfferV2.nodes;
      if (!Array.isArray(nos) || !nos.length) {
        await q(`UPDATE ofertas SET status='expirada', atualizada_em=now() WHERE id=$1`, [linha.id]);
        resumo.expiradas += 1;
        continue;
      }

      const no = nos[0];
      const precoCent = Math.round(Number(no.priceMin) * 100);
      if (Number.isFinite(precoCent) && precoCent > 0 && precoCent !== Number(linha.preco)) {
        await q(
          `UPDATE ofertas
              SET preco = $2, ultima_verificacao = now(), atualizada_em = now()
            WHERE id = $1`,
          [linha.id, precoCent],
        );
        resumo.atualizadas += 1;
      } else {
        await q(`UPDATE ofertas SET ultima_verificacao = now() WHERE id = $1`, [linha.id]);
      }
    } catch (e) {
      // Erro de rede ou credencial não pode apagar oferta: registra e segue.
      resumo.descartadas += 1;
      await registrarExecucao({
        origem: 'api',
        motivo: 'falha ao reconciliar ' + String(linha.id) + ': ' + String((e && e.message) || e).slice(0, 120),
        resultado: 'erro_parcial',
      });
    }
  }

  return resumo;
}

/**
 * Ingestão por categoria (escala para 100 membros). NÃO chamada hoje: fica
 * pronta para quando a credencial existir e o owner decidir automatizar.
 * Grava com origem 'api' e validade de 48h.
 */
export async function ingerirPorCategoria(categoria, limite = 20) {
  if (!shopeeConfigurada()) throw new Error('Shopee API nao configurada');

  const dados = await chamarGraphQL(
    `query($page: Int, $limit: Int) {
       productOfferV2(page: $page, limit: $limit, sortType: 5) {
         nodes { itemId productName imageUrl priceMin priceMax offerLink commissionRate }
       }
     }`,
    { page: 1, limit: Math.max(1, Math.min(50, limite)) },
  );

  const nos = (dados && dados.data && dados.data.productOfferV2 && dados.data.productOfferV2.nodes) || [];
  let gravadas = 0;

  for (const no of nos) {
    const precoCent = Math.round(Number(no.priceMin) * 100);
    if (!Number.isFinite(precoCent) || precoCent <= 0) continue;
    if (!no.offerLink || !no.imageUrl) continue;

    await gravarOferta({
      id: String(no.itemId),
      titulo: String(no.productName || '').slice(0, 200),
      preco: precoCent,
      preco_original: null,
      imagem: String(no.imageUrl),
      link_afiliado: String(no.offerLink),
      item_id: String(no.itemId),
      categoria,
      validade: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
      status: 'ativa',
      origem: 'api',
      ultima_verificacao: new Date().toISOString(),
    });
    gravadas += 1;
  }

  return { gravadas };
}

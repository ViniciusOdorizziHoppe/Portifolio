// Cron diário das ofertas (ADR-002 rev.2, seção 8.1).
//
// Protegido por CRON_SECRET. A Vercel injeta sozinha o header
// `Authorization: Bearer <CRON_SECRET>` quando a variável existe; também aceita
// `?secret=` para teste manual.
//
// O que ele faz SEM a API da Shopee (modo curadoria, ADR 4.1):
//   - expira o que passou da validade
//   - aplica a rotação de 7 dias
//   - registra a execução em ofertas_execucoes
//
// O que ele faz QUANDO houver AppID/Secret:
//   - reconfere preço e "ainda vale" via Open API
//   - marca expirada o que sumiu da API
//   - reescreve o link curto quando o antigo expira
//
// A integração com a API da Shopee fica isolada em _shopee-api.js e só roda se
// as duas variáveis existirem. Ela está INATIVA por decisão do owner: enquanto
// não houver credencial, o cron funciona 100% sem ela.
import { garantirTabelas, expirarVencidasERodar, registrarExecucao, contarAtivas } from './_ofertas-db.js';
import { shopeeConfigurada, reconciliarComShopee } from './_shopee-api.js';

async function autorizado(req) {
  const segredo = process.env.CRON_SECRET;
  if (!segredo) return { ok: false, motivo: 'CRON_SECRET ausente no ambiente' };

  const cabecalho = String(req.headers.authorization || '');
  if (cabecalho && cabecalho === `Bearer ${segredo}`) return { ok: true };

  const query = String(req.query.secret || '');
  if (query && query === segredo) return { ok: true };

  return { ok: false, motivo: 'nao autorizado' };
}

export default async function handler(req, res) {
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');

  const auth = await autorizado(req);
  if (!auth.ok) {
    res.statusCode = 401;
    return res.end(JSON.stringify({ erro: auth.motivo }));
  }

  const inicio = Date.now();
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

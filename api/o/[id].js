// Redireciona /o/<id> para a Shopee já com o sub_id.
//
// Mudou a ORIGEM do destino, não o comportamento (ADR-002 rev.2, seção 8.1):
//   antes: mapa embutido (_links.js) + VPS caída para ids fora do mapa
//   agora: Neon primeiro, _links.js como reserva dos ids antigos do grupo
//
// Duas rotas na mesma função:
//   ?o=wa (link do grupo de WhatsApp) -> página HTML mínima, registra a visita
//      no Himetrica e então redireciona. Sem JS o Himetrica não veria nada.
//   resto (card do site, /achadinho) -> 302 imediato, porque ali cada 100 ms
//      a mais custa entrega.
//
// Regras de destino vindas do banco (ADR 5.3):
//   ativa    -> link da Shopee
//   expirada -> /achadinho (nunca 404: quem já recebeu o link continua caindo
//               numa página viva, e sem comissão)
//   oculta   -> /achadinho
import { waitUntil } from '@vercel/functions';
import LINKS from './_links.js';
import { buscarOferta, registrarClique } from '../_ofertas-db.js';

const CHAVE_HIMETRICA = 'hm_3fa8f337266e3d922366cc93fd23d99697ead02d10bb4517';

// Só conta batida de navegador de gente. Crawler, preview de WhatsApp/Telegram,
// curl, teste automatizado e as minhas próprias medições (hermes-test) inflavam
// o número e nunca apareciam na Shopee.
const NAO_E_GENTE = /(bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|discord|slack|twitterbot|linkedinbot|embedly|quora|pinterest|vkshare|curl|wget|python-|python\/|requests|axios|node-fetch|go-http|java\/|okhttp|headless|lighthouse|preview|scrapy|uptime|monitor|pingdom|gtmetrix|semrush|ahrefs|hermes)/i;

// Teto da consulta ao banco no caminho do clique. O grupo não espera.
const TETO_DB_MS = 1500;

const API_HIMETRICA = 'https://app.himetrica.com/api/t';

function idDoVisitante(req) {
  const cookie = String(req.headers.cookie || '');
  const achado = /(?:^|;\s*)hm_vid=([^;]+)/.exec(cookie);
  if (achado && achado[1]) return decodeURIComponent(achado[1]).slice(0, 80);
  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0] || req.headers['x-real-ip'] || '').trim();
  const ua = String(req.headers['user-agent'] || '');
  let h = 0;
  const base = ip + '|' + ua;
  for (let i = 0; i < base.length; i += 1) h = (Math.imul(h, 31) + base.charCodeAt(i)) | 0;
  return 'srv_' + (h >>> 0).toString(36);
}

async function postHimetrica(caminho, corpo) {
  try {
    const r = await fetch(API_HIMETRICA + caminho, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': CHAVE_HIMETRICA,
        origin: 'https://www.viniciusodorizzi.com',
      },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(5000),
    });
    const texto = (await r.text()).slice(0, 120).replace(/\s+/g, ' ');
    return { status: r.status, corpo: texto };
  } catch (e) {
    return { status: 0, corpo: String((e && e.message) || e).slice(0, 120) };
  }
}

async function mandaCliqueHimetrica(req, dados) {
  const visitante = idDoVisitante(req);
  const dia = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
  const sessao = visitante + '-' + dia;
  const base = {
    visitorId: visitante,
    sessionId: sessao,
    path: '/o/' + dados.id,
    hostname: String(req.headers.host || 'www.viniciusodorizzi.com'),
    title: 'Clique no link da oferta',
    queryString: '?o=' + dados.origem,
    referrer: String(req.headers.referer || ''),
  };

  await postHimetrica('/e', Object.assign({}, base, {
    pageViewId: 'pv' + Date.now().toString(36),
    screenWidth: 390,
    screenHeight: 844,
  }));

  await postHimetrica('/ce', Object.assign({}, base, {
    eventName: 'clique_no_link',
    properties: { id: dados.id, origem: dados.origem, pagina: dados.pag },
  }));
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function paginaDeSaida(destino) {
  const alvo = JSON.stringify(destino).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Abrindo a oferta…</title>
<style>
 html,body{margin:0;height:100%;background:#fbfbfa;color:#1d1d22;
   font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif}
 .w{height:100%;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px}
 .b{max-width:320px}
 .faixa{height:5px;background:#0a84ff;border-radius:3px;overflow:hidden;margin:0 0 18px}
 .faixa i{display:block;height:100%;width:40%;background:#111114;animation:corre 1s linear infinite}
 @keyframes corre{from{transform:translateX(-100%)}to{transform:translateX(340%)}}
 p{margin:0;font-weight:700;letter-spacing:-.2px}
 small{display:block;margin-top:8px;color:#6b6b76;font-size:12.5px}
 a{color:#111114}
</style>
<script>
(function(){
  var DESTINO = ${alvo};
  function vai(){ if (!DESTINO || DESTINO.indexOf('http') !== 0) return; location.replace(DESTINO); }
  document.addEventListener('click', vai);
  setTimeout(vai, 60);
})();
</script>
</head><body>
<div class="w"><div class="b">
  <div class="faixa"><i></i></div>
  <p>Abrindo a oferta na Shopee…</p>
  <small>Se não abrir sozinho, <a href="${esc(destino)}">toque aqui</a>.</small>
</div></div>
</body></html>`;
}

/** Consulta o banco sem deixar o clique esperar mais que TETO_DB_MS. */
async function ofertaNoBanco(id) {
  try {
    return await Promise.race([
      buscarOferta(id),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), TETO_DB_MS)),
    ]);
  } catch (e) {
    return null;
  }
}

export default async function handler(req, res) {
  // O ADR permite id que nao seja numerico (slug quando o item_id nao existe),
  // entao so os caracteres perigosos saem. Filtrar \D apagava o id inteiro.
  const id = String(req.query.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
  const origem = (String(req.query.o || 'site').replace(/[^a-zA-Z0-9]/g, '') || 'site').slice(0, 12);
  const pag = (String(req.query.p || 'achadinho').replace(/[^a-zA-Z0-9_-]/g, '') || 'achadinho').slice(0, 24);
  const doGrupo = origem === 'wa';

  if (!id) {
    res.writeHead(302, { location: '/achadinho', 'cache-control': 'no-store' });
    return res.end();
  }

  // 1) Neon: fonte de verdade, com status e validade
  const noBanco = await ofertaNoBanco(id);

  let destino = null;
  if (noBanco) {
    // oferta oculta ou expirada (inclusive validade vencida) cai no achadinho
    const venceu = new Date(noBanco.validade).getTime() < Date.now();
    if (noBanco.status === 'ativa' && !venceu) destino = noBanco.link_afiliado;
    else {
      res.writeHead(302, { location: '/achadinho', 'cache-control': 'no-store' });
      return res.end();
    }
  } else {
    // 2) ids antigos do grupo: o mapa embutido continua valendo como reserva
    destino = LINKS[id] || null;
  }

  if (!destino) {
    res.writeHead(302, { location: '/achadinho', 'cache-control': 'no-store' });
    return res.end();
  }

  // A Shopee lê o sub_id dentro de utm_content, no formato sub1-sub2-sub3-sub4-sub5.
  // Sem isso o relatório mostra "----" e não dá para saber qual produto pagou.
  const sub = `${id}-${origem}---`;
  if (/s\.shopee\.com\.br/.test(destino)) {
    if (!/[?&]sub_id=/.test(destino)) {
      destino = destino + (destino.includes('?') ? '&' : '?') + `sub_id=${encodeURIComponent(sub)}`;
    }
  } else if (/shopee\.com\.br/.test(destino)) {
    destino = /([?&])utm_content=[^&]*/.test(destino)
      ? destino.replace(/([?&])utm_content=[^&]*/, `$1utm_content=${sub}`)
      : destino + (destino.includes('?') ? '&' : '?') + `utm_content=${sub}`;
  }

  // Contar DEPOIS de responder, em background.
  const ua = String(req.headers['user-agent'] || '');
  const referer = String(req.headers.referer || req.headers.referrer || '');
  const veioDaPagina = /viniciusodorizzi\.com|localhost|127\.0\.0\.1/.test(referer);
  const humano = req.method === 'GET' && ua.length > 20 && !NAO_E_GENTE.test(ua);
  const pareceGente = doGrupo ? humano : humano && veioDaPagina;

  if (pareceGente) {
    const contaNoBanco = () => registrarClique({ id, origem, pagina: pag }).catch(() => {});
    const mandaEvento = () => mandaCliqueHimetrica(req, { id, origem, pag });
    try {
      waitUntil(contaNoBanco());
      waitUntil(mandaEvento());
    } catch (e) {
      contaNoBanco();
      mandaEvento();
    }
  }

  // Link do grupo: manda a página que registra no Himetrica.
  if (doGrupo && req.method === 'GET' && !NAO_E_GENTE.test(ua)) {
    const html = paginaDeSaida(destino);
    res.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: https:; base-uri 'none'; form-action 'none'",
    });
    return res.end(html);
  }

  res.writeHead(302, {
    location: destino,
    'cache-control': 'no-store',
  });
  return res.end();
}

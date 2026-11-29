// Redireciona /o/<item_id> para a Shopee já com o sub_id.
//
// Duas rotas na mesma função:
//   ?o=wa (link que vai pro grupo de WhatsApp) -> devolve uma pagina HTML minima,
//      registra a visita no Himetrica e só então redireciona. Sem navegador nao
//      existe JS, e sem JS o Himetrica nao ve nada — era o buraco.
//   resto (card do site, /achadinho) -> 302 imediato, como sempre foi, porque
//      ali cada 100 ms a mais custa entrega.
//
// O destino sai do mapa embutido (_links.js); a VPS só é consultada se o id
// nao estiver no mapa.
import { waitUntil } from '@vercel/functions';
import LINKS from './_links.js';

const BASE = process.env.OFERTAS_API || 'http://185.115.161.188:8184';

const CHAVE_HIMETRICA = 'hm_3fa8f337266e3d922366cc93fd23d99697ead02d10bb4517';

// Só conta batida de navegador de gente. Crawler, preview de WhatsApp/Telegram,
// curl, teste automatizado e as minhas próprias medições (hermes-test) inflavam
// o número e nunca apareciam na Shopee.
const NAO_E_GENTE = /(bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|discord|slack|twitterbot|linkedinbot|embedly|quora|pinterest|vkshare|curl|wget|python-|python\/|requests|axios|node-fetch|go-http|java\/|okhttp|headless|lighthouse|preview|scrapy|uptime|monitor|pingdom|gtmetrix|semrush|ahrefs|hermes)/i;

const TETO_LINK_MS = 3500;

// Manda o clique pro Himetrica pelo SERVIDOR, não pelo navegador.
// Motivo: o tracker manda o pageview 300 ms depois de carregar e só então libera
// a fila de eventos — o redirecionamento pra Shopee matava o clique_no_link na
// maioria das vezes. Server-side sai 1 evento por clique, sempre.
const API_HIMETRICA = 'https://app.himetrica.com/api/t';

function idDoVisitante(req) {
  const cookie = String(req.headers.cookie || '');
  const achado = /(?:^|;\s*)hm_vid=([^;]+)/.exec(cookie);
  if (achado && achado[1]) return decodeURIComponent(achado[1]).slice(0, 80);
  // sem cookie (quem nunca visitou o site): id estável por ip + navegador,
  // pra "pessoas diferentes" continuar fazendo sentido sem guardar o IP.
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

// Manda visita + evento pelo servidor, com o MESMO visitante/sessao nos dois,
// senao o Himetrica recebe um evento orfao (sem sessao) e nao mostra no painel.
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

  const pv = await postHimetrica('/e', Object.assign({}, base, {
    pageViewId: 'pv' + Date.now().toString(36),
    screenWidth: 390,
    screenHeight: 844,
  }));

  const ev = await postHimetrica('/ce', Object.assign({}, base, {
    eventName: 'clique_no_link',
    properties: { id: dados.id, origem: dados.origem, pagina: dados.pag },
  }));

  // deixa o resultado no VPS pra dar pra conferir o que o Himetrica respondeu
  try {
    await fetch(`${BASE}/api/hm-log?pv=${pv.status}&ev=${ev.status}`
      + `&v=${encodeURIComponent(visitante)}`
      + `&b=${encodeURIComponent('pv:' + pv.corpo + ' | ev:' + ev.corpo)}`, {
      signal: AbortSignal.timeout(4000),
    });
  } catch (e) { /* diagnostico nao pode quebrar o clique */ }
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function paginaDeSaida(destino, id, origem, extra) {
  // A visita e o evento saem do servidor (mandaCliqueHimetrica), entao esta
  // pagina nao carrega mais tracker: abre e ja manda pra Shopee.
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
 .faixa{height:5px;background:#f5c518;border-radius:3px;overflow:hidden;margin:0 0 18px}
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

export default async function handler(req, res) {
  const id = String(req.query.id || '').replace(/\D/g, '');
  const origem = (String(req.query.o || 'site').replace(/[^a-zA-Z0-9]/g, '') || 'site').slice(0, 12);
  const pag = (String(req.query.p || 'achadinho').replace(/[^a-zA-Z0-9_-]/g, '') || 'achadinho').slice(0, 24);
  const doGrupo = origem === 'wa';

  if (!id) {
    res.writeHead(302, { location: '/achadinho', 'cache-control': 'no-store' });
    return res.end();
  }

  let destino = LINKS[id] || null;

  // Reserva: só consulta a VPS quando o id não está no mapa embutido.
  // Na rota do grupo NÃO consultamos de propósito: o mapa já tem o destino e
  // cada volta a mais aqui atrasa o clique de quem está no celular.
  if (!destino) {
    try {
      const r = await fetch(`${BASE}/api/link?id=${id}&o=${origem}`, { signal: AbortSignal.timeout(TETO_LINK_MS) });
      const d = await r.json();
      if (d && d.link) destino = d.link;
    } catch (e) { /* segue para o descarte abaixo */ }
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
  // Card da página: exige Referer nosso, senão é acesso solto.
  // Link do grupo (?o=wa): o WhatsApp NUNCA manda Referer — antes disso o
  // clique do grupo caía num buraco e só existia no Himetrica. Aqui ele passa
  // a ser contado no nosso próprio log, que é o que dá histórico por dia.
  const ua = String(req.headers['user-agent'] || '');
  const referer = String(req.headers.referer || req.headers.referrer || '');
  const veioDaPagina = /viniciusodorizzi\.com|localhost|127\.0\.0\.1/.test(referer);
  const humano = req.method === 'GET' && ua.length > 20 && !NAO_E_GENTE.test(ua);
  const pareceGente = doGrupo ? humano : humano && veioDaPagina;

  if (pareceGente) {
    const contaNoServidor = () => fetch(`${BASE}/api/clique?id=${id}&o=${origem}&p=${pag}`, {
      signal: AbortSignal.timeout(4000),
    }).catch(() => {});
    const mandaEvento = () => mandaCliqueHimetrica(req, { id, origem, pag });
    try {
      waitUntil(contaNoServidor());
      waitUntil(mandaEvento());
    } catch (e) {
      contaNoServidor();
      mandaEvento();
    }
  }

  // Link do grupo: manda a página que registra no Himetrica.
  if (doGrupo && req.method === 'GET' && !NAO_E_GENTE.test(ua)) {
    const html = paginaDeSaida(destino, id, origem, null);
    res.writeHead(200, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.himetrica.com; connect-src 'self' https:; style-src 'unsafe-inline'; img-src 'self' data: https:; base-uri 'none'; form-action 'none'",
    });
    return res.end(html);
  }

  res.writeHead(302, {
    location: destino,
    'cache-control': 'no-store',
  });
  return res.end();
}

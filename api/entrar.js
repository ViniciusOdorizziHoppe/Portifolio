// Entrada do grupo de ofertas: /entrar?o=<origem>
//
// Este é o destino que o anúncio pago deve usar. A lógica vem das fontes de
// mercado: o anúncio direto no produto cobra um clique novo para cada venda; a
// entrada no grupo é paga UMA vez por pessoa e rende comissão enquanto ela fica.
//
// Mudou só a ORIGEM do registro (ADR-002 rev.2, seção 8.1): antes era um fetch
// para a VPS 185.115.161.188 e o registro se perdia quando ela caiu; agora grava
// no Neon. A rota, o caminho e o comportamento para o visitante são os mesmos,
// para os rewrites /entrar e /entrar/ do vercel.json continuarem válidos.
//
// Responde 302 imediatamente e conta em background: cada 100 ms aqui é gente
// que desiste no caminho.
import { waitUntil } from '@vercel/functions';
import { registrarClique } from './_ofertas-db.js';

const GRUPO = 'https://chat.whatsapp.com/IXJEbgKnQeXFE18fbGiX6I';

// O link muda de grupo quando o primeiro lote (1.024 pessoas): trocar aqui, ou
// apontar via env GRUPO_INVITE, sem mexer em criativo nenhum.
const DESTINO = process.env.GRUPO_INVITE || GRUPO;

// Id fixo que identifica entrada no grupo, separado dos cliques de produto.
// É traduzido de volta para "Entradas no grupo" em /api/cliques.
const GRUPO_ID = process.env.GRUPO_ID || '1000000000001';

const NAO_E_GENTE = /(bot|crawl|spider|slurp|facebookexternalhit|telegram|discord|slack|twitterbot|linkedinbot|embedly|quora|pinterest|vkshare|curl|wget|python-|python\/|requests|axios|node-fetch|go-http|java\/|okhttp|headless|lighthouse|preview|scrapy|uptime|monitor|pingdom|gtmetrix|semrush|ahrefs|hermes)/i;

export default async function handler(req, res) {
  const origem = (String(req.query.o || 'site').replace(/[^a-zA-Z0-9_-]/g, '') || 'site').slice(0, 16);
  const pag = (String(req.query.p || 'entrar').replace(/[^a-zA-Z0-9_-]/g, '') || 'entrar').slice(0, 24);

  const ua = String(req.headers['user-agent'] || '');
  const pareceGente = req.method === 'GET' && ua.length > 20 && !NAO_E_GENTE.test(ua);

  if (pareceGente) {
    // origem 'wa' é o que a série do painel usa para cliques do grupo
    const registro = registrarClique({ id: GRUPO_ID, origem: 'wa', pagina: pag }).catch(() => {});
    try {
      waitUntil(registro);
    } catch (e) {
      // teste local: segue sem segurar a resposta
    }
  }

  res.writeHead(302, {
    location: DESTINO,
    'cache-control': 'no-store',
    'referrer-policy': 'no-referrer-when-downgrade',
  });
  return res.end();
}

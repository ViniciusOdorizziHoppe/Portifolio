// Vitrine de ofertas, servida pelo Neon (ADR-002 rev.2).
//
// Antes esta rota era uma ponte HTTP para a VPS 185.115.161.188, que está
// desligada: cada visita esperava ~11s e recebia 502. Agora a fonte de verdade
// é o banco.
//
// Contrato de resposta preservado, porque a página /oferta já consome assim:
//   { itens: [...], total: n }
// A tradução da linha do banco para o formato da página fica em _ofertas-db.
//
// Cache curto na borda: 120s, com stale-while-revalidate. É o que faz a vitrine
// parecer 24/7 sem cron minuto a minuto (ADR seção 2).
import { lerVitrine, contarAtivas, paraVitrine, buscarOferta } from './_ofertas-db.js';
import servirImagem from './_img.js';

export default async function handler(req, res) {
  // ?img=<src> serve a foto do produto pela nossa origem (mesma função para
  // caber no limite de 12 funções do plano Hobby). /api/img continua igual.
  // O rewrite /api/img?src=... cai aqui (a imagem do produto saiu de um arquivo
  // próprio para caber no teto de 12 funções do plano Hobby).
  if (req.query && (req.query.img || req.query.src)) return servirImagem(req, res);

  const linkId = String(req.query.link || '').trim();
  const fonte = String(req.query.fonte || '').trim();
  const n = Math.max(1, Math.min(400, Number(req.query.n) || 60));

  res.setHeader('content-type', 'application/json; charset=utf-8');

  try {
    // ?link=<id>: a página pede uma oferta específica pelo id
    if (linkId) {
      const linha = await buscarOferta(linkId);
      res.setHeader('cache-control', 'no-store');
      if (!linha) {
        res.statusCode = 404;
        return res.end(JSON.stringify({ erro: 'oferta nao encontrada', id: linkId }));
      }
      return res.end(JSON.stringify({ item: paraVitrine(linha), link: linha.link_afiliado }));
    }

    const linhas = await lerVitrine();
    let itens = linhas.map(paraVitrine);

    // ?n= limitava o catálogo do bot antigo; continua valendo como teto
    if (itens.length > n) itens = itens.slice(0, n);

    const total = await contarAtivas();

    res.statusCode = 200;
    res.setHeader(
      'cache-control',
      fonte === 'vitrine'
        ? 'public, s-maxage=120, stale-while-revalidate=600'
        : 'public, s-maxage=120, stale-while-revalidate=600',
    );
    return res.end(JSON.stringify({ itens, total, atualizado_em: new Date().toISOString() }));
  } catch (e) {
    const msg = String((e && e.message) || e);
    // Banco vazio ou fora do ar NÃO pode travar a página (ADR seção 10, critério do QA).
    // Devolve lista vazia com o erro explícito; a página mostra "sem ofertas hoje".
    res.statusCode = 200;
    res.setHeader('cache-control', 'no-store');
    return res.end(JSON.stringify({
      itens: [],
      total: 0,
      erro: /DATABASE_URL/.test(msg) ? 'vitrine sem banco configurado' : 'vitrine indisponivel agora',
      detalhe: msg.slice(0, 200),
    }));
  }
}

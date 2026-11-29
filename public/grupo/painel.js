/* Painel grupo × cliques.
 *
 * Roda em dois lugares: /grupo (página cheia) e dentro de /oferta (bloco
 * recolhido). Os dois usam os mesmos ids, então é o mesmo código.
 *
 * Cliques vêm de /api/cliques-dia (servidor). Membros ficam no localStorage
 * do aparelho, uma entrada por dia: { "2026-11-29": 39, ... }
 */
(function () {
  var CHAVE = 'gr_membros_v1';
  var DIAS_TABELA = 14;
  var raiz = document.getElementById('pg-painel');
  if (!raiz) return;

  function hojeBR() {
    // UTC-3: o log do servidor grava em UTC, e sem isso "hoje" vira amanhã depois das 21h
    return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
  }
  function carrega() {
    try { return JSON.parse(localStorage.getItem(CHAVE) || '{}'); } catch (e) { return {}; }
  }
  function salva(m) {
    try { localStorage.setItem(CHAVE, JSON.stringify(m)); } catch (e) {}
  }
  function curto(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
  function membroData(mapa, dia) {
    if (mapa[dia] != null) return { v: mapa[dia], estimado: false };
    var dias = Object.keys(mapa).filter(function (d) { return d <= dia; }).sort();
    if (!dias.length) return { v: null, estimado: false };
    return { v: mapa[dias[dias.length - 1]], estimado: true };
  }
  function media(a) { return a.reduce(function (s, x) { return s + x; }, 0) / (a.length || 1); }

  var mapaMembros = carrega();
  var hoje = hojeBR();
  var dados = null;
  var porDia = {};

  function taxaDe(mapa, d) {
    var m = membroData(mapa, d);
    if (!m.v) return null;
    var x = porDia[d] || { wa: 0 };
    return { taxa: x.wa / m.v, membros: m.v, cliques: x.wa };
  }

  function render() {
    if (!dados) return;

    var hj = porDia[hoje] || { wa: 0, total: 0 };
    var mh = membroData(mapaMembros, hoje);
    raiz.querySelector('#pg-membros').textContent = mh.v == null ? '–' : mh.v;
    raiz.querySelector('#pg-cliques').textContent = hj.wa;
    raiz.querySelector('#pg-taxa').textContent = mh.v ? Math.round(hj.wa / mh.v * 100) + '%' : '–';

    var dias = (dados.serie || []).map(function (x) { return x.d; });
    if (dias.indexOf(hoje) < 0) dias.push(hoje);
    dias.sort();

    var ultimos = dias.slice(-10);
    var max = Math.max.apply(null, ultimos.map(function (d) { return (porDia[d] || {}).wa || 0; }).concat([1]));
    var g = raiz.querySelector('#pg-grafico');
    var nenhum = !ultimos.some(function (d) { return ((porDia[d] || {}).wa || 0) > 0; });
    g.innerHTML = nenhum
      ? '<div class="pg-vazio">Nenhum clique do grupo ainda. Assim que alguém abrir um link do grupo, a barra do dia aparece aqui.</div>'
      : ultimos.map(function (d) {
      var v = (porDia[d] || {}).wa || 0;
      var alt = Math.round(v / max * 100);
      return '<div class="pg-col" title="' + curto(d) + ': ' + v + '">'
        + '<b>' + (v || '') + '</b>'
        + '<div class="pg-barra' + (v ? '' : ' zero') + '" style="height:' + Math.max(alt, 2) + '%"></div>'
        + '<em>' + curto(d) + '</em></div>';
    }).join('');

    // a tabela mostra todo dia que tenha clique OU numero de membros,
    // senao o crescimento do grupo some nos dias sem clique
    var diasTabela = Object.keys(porDia).concat(Object.keys(mapaMembros)).concat([hoje])
      .filter(function (d, i, a) { return a.indexOf(d) === i; })
      .sort();
    var linhas = diasTabela.slice(-DIAS_TABELA).reverse();
    var anterior = null;
    var html = linhas.map(function (d) {
      var x = porDia[d] || { wa: 0, total: 0 };
      var m = membroData(mapaMembros, d);
      var taxa = m.v ? (x.wa / m.v * 100) : null;
      var variacao;
      if (anterior == null) variacao = '<td class="mudo">–</td>';
      else if (x.wa === anterior) variacao = '<td class="mudo">=</td>';
      else variacao = '<td class="' + (x.wa > anterior ? 'pos' : 'neg') + '">' + (x.wa > anterior ? '+' : '') + (x.wa - anterior) + '</td>';
      anterior = x.wa;
      return '<tr><td>' + curto(d) + (d === hoje ? ' <b>hoje</b>' : '') + '</td>'
        + '<td>' + (m.v == null ? '<span style="color:#c3c3bd">–</span>' : m.v + (m.estimado ? '*' : '')) + '</td>'
        + '<td>' + x.wa + '</td>'
        + '<td>' + (taxa == null ? '<span style="color:#c3c3bd">–</span>' : taxa.toFixed(1) + '%') + '</td>'
        + variacao + '</tr>';
    }).join('');
    raiz.querySelector('#pg-corpo').innerHTML = html
      || '<tr><td colspan="5" style="text-align:center;color:#c3c3bd">sem clique registrado ainda</td></tr>';

    // veredito: cliques/membro dos últimos 3 dias com dado contra os 3 anteriores
    var serie = dias.map(function (d) { return taxaDe(mapaMembros, d); }).filter(Boolean);
    var box = raiz.querySelector('#pg-veredito');
    if (serie.length < 4) {
      box.innerHTML = '<b>Ainda cedo pra dizer</b>Preciso de uns 4 dias com clique e membro anotados. '
        + 'Hoje: ' + hj.wa + ' clique(s) para ' + (mh.v == null ? '?' : mh.v) + ' membro(s).';
      return;
    }
    var ult = media(serie.slice(-3).map(function (s) { return s.taxa; }));
    var ant = media(serie.slice(-6, -3).map(function (s) { return s.taxa; }));
    var dif = ult - ant;
    var pct = ant ? (dif / ant * 100) : 0;
    var titulo = 'Estável';
    if (dif > ant * 0.2 && dif > 0.002) titulo = 'Crescendo';
    else if (dif < -ant * 0.2 && dif < -0.002) titulo = 'Caindo';
    box.innerHTML = '<b>' + titulo + '</b>'
      + 'Últimos 3 dias: ' + (ult * 100).toFixed(1) + '% dos membros clicaram. '
      + 'Nos 3 anteriores: ' + (ant * 100).toFixed(1) + '%. '
      + (ant ? 'Variação de ' + (pct > 0 ? '+' : '') + pct.toFixed(0) + '%.' : '');
  }

  // membros ficam no servidor (membros.json na VPS), com copia local de reserva:
  // assim o numero digitado no celular aparece tambem no computador.
  function puxaMembros() {
    return fetch('/api/cliques?membros=1', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || !j.membros) return;
        Object.keys(j.membros).forEach(function (d) { mapaMembros[d] = j.membros[d]; });
        salva(mapaMembros);
        if (!document.activeElement || document.activeElement.id !== 'pg-in-membros') {
          campo.value = mapaMembros[hoje] != null ? mapaMembros[hoje] : '';
        }
        render();
      })
      .catch(function () { /* sem servidor, vale o que esta no aparelho */ });
  }

  var campo = raiz.querySelector('#pg-in-membros');
  campo.value = mapaMembros[hoje] != null ? mapaMembros[hoje] : '';
  campo.addEventListener('input', function () {
    var v = parseInt(campo.value, 10);
    var valido = isFinite(v) && v >= 0;
    if (valido) mapaMembros[hoje] = v;
    else delete mapaMembros[hoje];
    salva(mapaMembros);
    render();
    if (valido) {
      fetch('/api/cliques?membros=1&dia=' + hoje + '&n=' + v, { method: 'POST' }).catch(function () {});
    }
  });
  raiz.querySelector('#pg-dica-membros').textContent = 'salvo no servidor · ' + curto(hoje);

  puxaMembros();

  fetch('/api/cliques?serie=1&dias=365', { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (j) {
      dados = j;
      porDia = {};
      (j.serie || []).forEach(function (x) { porDia[x.d] = x; });
      render();
    })
    .catch(function (e) {
      raiz.querySelector('#pg-veredito').outerHTML =
        '<div class="pg-erro">Não consegui ler os cliques do servidor (' + e.message + ').</div>';
    });
})();

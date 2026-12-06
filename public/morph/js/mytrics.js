// MyTrics Analytics — tracking para Morph AI
// site_1u121uphx6y1781501503934
(function() {
  var SITE_ID = 'site_1u121uphx6y1781501503934';

  // Carregar script do MyTrics
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://analytics.mytrics.com.br/t.js';
  s.setAttribute('data-site-id', SITE_ID);
  document.head.appendChild(s);

  // Helper: track event (com fallback se script ainda nao carregou)
  window.trackMorph = function(eventName, props) {
    props = props || {};
    if (window.mytrics && window.mytrics.track) {
      window.mytrics.track(eventName, props);
    }
    // Tambem envia pro analytics interno como fallback
    try {
      var API = 'https://morph-h9kp.onrender.com';
      fetch(API + '/api/stats/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: eventName, path: location.pathname, props: props })
      }).catch(function() {});
    } catch(e) {}
  };

  // Rastrear erros JS automaticamente
  window.addEventListener('error', function(e) {
    trackMorph('js_error', {
      message: e.message,
      file: e.filename,
      line: e.lineno,
      page: location.pathname
    });
  });

  // Rastrear erros de Promise nao capturados
  window.addEventListener('unhandledrejection', function(e) {
    trackMorph('promise_error', {
      message: e.reason ? (e.reason.message || String(e.reason)) : 'unknown',
      page: location.pathname
    });
  });
})();

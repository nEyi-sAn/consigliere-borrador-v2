/* Sección de impacto: animación de entrada una sola vez.
   Sin JS (o con movimiento reducido) la sección se ve quieta con las cifras finales. */
(function () {
  var sec = document.querySelector('[data-impacto]');
  if (!sec || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var cifras = Array.prototype.slice.call(sec.querySelectorAll('[data-cuenta]'));
  // Si la sección ya está a la vista al cargar, no se esconde (evita un parpadeo).
  var r = sec.getBoundingClientRect();
  if (r.top < window.innerHeight && r.bottom > 0) return;

  sec.classList.add('preparado');
  cifras.forEach(function (el) { el.textContent = '0'; });

  function contar() {
    // Fija el ancho de cada cifra final para que el conteo no mueva el texto.
    cifras.forEach(function (el) {
      el.textContent = el.getAttribute('data-cuenta');
      el.style.minWidth = (el.getBoundingClientRect().width / (el.currentCSSZoom || 1)) + 'px';
      el.textContent = '0';
    });
    var inicio = performance.now() + 600, dura = 1600;
    function paso(ahora) {
      var x = Math.max(0, Math.min(1, (ahora - inicio) / dura));
      var t = 1 - Math.pow(1 - x, 4);
      cifras.forEach(function (el) {
        el.textContent = String(Math.round((parseInt(el.getAttribute('data-cuenta'), 10) || 0) * t));
      });
      if (x < 1) requestAnimationFrame(paso);
      else cifras.forEach(function (el) { el.style.minWidth = ''; });
    }
    requestAnimationFrame(paso);
  }

  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (!e.isIntersecting) return;
      obs.disconnect();
      void sec.offsetWidth;
      sec.classList.add('en-marcha');
      contar();
    });
  }, { threshold: 0.25 });
  obs.observe(sec);
})();

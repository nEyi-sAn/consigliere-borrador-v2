/* Inversionistas: anima la línea de tiempo (01, 02, 03) al entrar en pantalla.
   Sin JavaScript (o con movimiento reducido) la línea se ve completa desde el inicio. */
(function () {
  'use strict';
  var linea = document.querySelector('[data-inv-linea]');
  if (!linea || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  linea.classList.add('il-anima');
  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { linea.classList.add('il-visible'); obs.disconnect(); }
    });
  }, { threshold: 0.35 });
  obs.observe(linea);
})();

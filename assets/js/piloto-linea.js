/* Piloto de 60 días: enciende la línea de tiempo al entrar en pantalla.
   Sin JavaScript (o con movimiento reducido) la línea se ve completa desde el inicio. */
(function () {
  'use strict';
  var sec = document.querySelector('[data-piloto]');
  if (!sec || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  sec.classList.add('pl-anima');
  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { sec.classList.add('pl-visible'); obs.disconnect(); }
    });
  }, { threshold: 0.35 });
  obs.observe(sec);
})();

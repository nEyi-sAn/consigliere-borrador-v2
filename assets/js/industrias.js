/*
  Consigliere MRO — sección Industrias.
  Al pasar el mouse por una industria, cambia la foto y la tarjeta; al hacer clic
  en su nombre se abre su página. En pantallas táctiles el primer toque muestra la
  tarjeta y el segundo abre la página.
  Con teclado: flechas arriba/abajo, Inicio y Fin; Enter abre la página.
*/
(function () {
  'use strict';

  function iniciar() {
    var caja = document.querySelector('[data-industrias]');
    if (!caja) return;
    var tabs = Array.prototype.slice.call(caja.querySelectorAll('[role="tab"]'));
    var fotos = Array.prototype.slice.call(caja.querySelectorAll('.ind-visor > img'));
    var paneles = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var actual = 0;

    function elegir(i, enfocar) {
      if (i === actual) { if (enfocar) tabs[i].focus(); return; }
      tabs[actual].setAttribute('aria-selected', 'false');
      tabs[actual].tabIndex = -1;
      paneles[actual].hidden = true;
      if (fotos[actual]) fotos[actual].classList.remove('activa');
      actual = i;
      tabs[i].setAttribute('aria-selected', 'true');
      tabs[i].tabIndex = 0;
      paneles[i].hidden = false;
      if (fotos[i]) fotos[i].classList.add('activa');
      if (enfocar) tabs[i].focus();
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        var destino = t.getAttribute('data-href');
        var conMouse = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        if (destino && (conMouse || i === actual)) { window.location.href = destino; return; }
        elegir(i, false);
      });
      t.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') elegir(i, false); });
      t.addEventListener('keydown', function (ev) {
        var n = tabs.length, destino = null;
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') destino = (actual + 1) % n;
        else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') destino = (actual - 1 + n) % n;
        else if (ev.key === 'Home') destino = 0;
        else if (ev.key === 'End') destino = n - 1;
        if (destino === null) return;
        ev.preventDefault();
        elegir(destino, true);
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();

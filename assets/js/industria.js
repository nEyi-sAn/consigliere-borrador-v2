/*
  Consigliere MRO — páginas por industria.
  Familias desplegables: solo una abierta a la vez en la lista principal, y el visor muestra su foto.
*/
(function () {
  'use strict';
  function iniciar() {
    var caja = document.querySelector('[data-familias]');
    if (!caja) return;
    var filas = Array.prototype.slice.call(caja.querySelectorAll('details.fam'));
    var vistas = Array.prototype.slice.call(caja.querySelectorAll('[data-vista]'));
    function mostrar(clave) {
      vistas.forEach(function (v) { v.classList.toggle('activa', v.getAttribute('data-vista') === clave); });
    }
    filas.forEach(function (f) {
      f.addEventListener('toggle', function () {
        if (!f.open) return;
        filas.forEach(function (o) { if (o !== f) o.open = false; });
        mostrar(f.getAttribute('data-familia'));
      });
      f.querySelector('summary').addEventListener('mouseenter', function () { mostrar(f.getAttribute('data-familia')); });
    });
    caja.addEventListener('mouseleave', function () {
      var abierta = filas.filter(function (f) { return f.open; })[0];
      if (abierta) mostrar(abierta.getAttribute('data-familia'));
    });
    // Enlace directo a una familia: industrias/acero.html#soldadura
    var h = location.hash.slice(1);
    var destino = h && document.getElementById(h);
    if (destino && destino.tagName === 'DETAILS') destino.open = true;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();

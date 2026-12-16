/* Cómo funciona: enciende los tres pasos por turno, en loop, mientras la sección está a la vista,
   y la consola de la IA cuenta un caso concreto (pedido, búsqueda, comparación, recomendación y orden).
   Sin JS se ve el mapa quieto y la consola con el caso resuelto. Con movimiento reducido no avanza solo:
   se cambia de paso tocando cada uno. */
(function () {
  var sec = document.querySelector('[data-flujo]');
  if (!sec) return;
  var pasos = Array.prototype.slice.call(sec.querySelectorAll('[data-paso]'));
  var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var actual = 0, reloj = null, visible = false, tareas = [];

  var titulo = sec.querySelector('.ia-titulo'), escribe = sec.querySelector('.ia-escribe'), estado = sec.querySelector('.ia-estado');
  var filas = Array.prototype.slice.call(sec.querySelectorAll('.ia-lista li'));
  var oc = Array.prototype.slice.call(sec.querySelectorAll('.ia-oc li'));
  var pedido = escribe ? escribe.textContent : '';
  // Orden en que llegan las respuestas y orden final del ranking (el primero es el recomendado)
  var llegada = ['Linares', 'Coronel', 'Chillán', 'Angol', 'Valdivia'];
  var ranking = ['Chillán', 'Coronel', 'Linares', 'Angol', 'Valdivia'];

  function luego(ms, fn) { tareas.push(setTimeout(fn, ms)); }
  function limpiar() { tareas.forEach(clearTimeout); tareas = []; }
  function fila(c) { return filas.filter(function (li) { return li.getAttribute('data-ciudad') === c; })[0]; }
  function punto(c) { return sec.querySelector('.flujo-prov [data-ciudad="' + c + '"]'); }
  function decir(t) { if (estado) estado.textContent = t; }
  function ordenar(lista) { lista.forEach(function (c, i) { var li = fila(c); if (li) li.style.setProperty('--pos', i); }); }
  function destella(c) { var p = punto(c); if (!p) return; p.classList.remove('toca'); void p.getBBox(); p.classList.add('toca'); }

  function consola(n) {
    if (!titulo) return;
    filas.forEach(function (li) { li.classList.remove('gana'); });
    if (n === 1) {
      sec.setAttribute('data-ia', 'pedido');
      titulo.textContent = 'Solicitud de planta';
      filas.forEach(function (li) { li.classList.remove('visto'); });
      oc.forEach(function (li) { li.classList.remove('listo'); });
      ordenar(llegada); decir('');
      if (quieto) { escribe.textContent = pedido; decir('Enviada a Consigliere'); return; }
      escribe.textContent = '';
      var i = 0;
      luego(2600, function teclea() {
        escribe.textContent = pedido.slice(0, ++i);
        if (i < pedido.length) luego(55, teclea); else luego(500, function () { decir('Enviada a Consigliere'); });
      });
    } else if (n === 2) {
      sec.setAttribute('data-ia', 'busca');
      titulo.textContent = 'Asistente IA de sourcing';
      escribe.textContent = pedido; ordenar(llegada);
      decir('Buscando proveedores locales…');
      llegada.forEach(function (c, i) {
        if (quieto) { fila(c).classList.add('visto'); return; }
        luego(600 + i * 650, function () { fila(c).classList.add('visto'); destella(c); });
      });
      var compara = function () {
        decir('Comparando precio, stock y plazo…');
        luego(quieto ? 0 : 1300, function () {
          sec.setAttribute('data-ia', 'compara');
          fila(ranking[0]).classList.add('gana');
          ordenar(ranking);
          decir('Recomendación lista');
        });
      };
      if (quieto) compara(); else luego(600 + llegada.length * 650 + 500, compara);
    } else {
      sec.setAttribute('data-ia', 'oc');
      titulo.textContent = 'Orden y despacho';
      escribe.textContent = pedido; ordenar(ranking);
      filas.forEach(function (li) { li.classList.add('visto'); });
      fila(ranking[0]).classList.add('gana');
      decir('Proveedor recomendado · ' + ranking[0]);
      oc.forEach(function (li, i) {
        li.classList.remove('listo');
        if (quieto) li.classList.add('listo'); else luego(500 + i * 1300, function () { li.classList.add('listo'); });
      });
    }
  }

  function ir(n) {
    actual = n;
    limpiar();
    if (!quieto && n === 1) {
      // Una vez por vuelta: la cámara se acerca a Concepción y luego se abre al sur completo mientras se trazan los pedidos
      sec.setAttribute('data-camara', 'cerca');
      sec.removeAttribute('data-estado');
      luego(2300, function () { sec.setAttribute('data-camara', 'lejos'); sec.setAttribute('data-estado', '1'); });
    } else { sec.setAttribute('data-camara', 'lejos'); sec.setAttribute('data-estado', String(n)); }
    pasos.forEach(function (li) { li.classList.toggle('activo', li.getAttribute('data-paso') === String(n)); });
    consola(n);
  }
  function programar() { reloj = setTimeout(function () { ir(actual % 3 + 1); programar(); }, actual === 1 ? 6500 : actual === 2 ? 9000 : 6000); }
  function arrancar() { if (quieto || reloj || !visible) return; programar(); }
  function parar() { clearTimeout(reloj); reloj = null; }

  sec.classList.add('anima');
  ir(1);
  pasos.forEach(function (li) {
    li.addEventListener('click', function () { parar(); ir(parseInt(li.getAttribute('data-paso'), 10)); arrancar(); });
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible) { if (!reloj) ir(1); arrancar(); } else { parar(); }
    }, { threshold: 0.3 }).observe(sec);
  } else { visible = true; arrancar(); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) parar(); else arrancar(); });
})();

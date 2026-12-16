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
  var internac = ['EE.UU.', 'Alemania'], locales = ['Linares', 'Coronel', 'Chillán'];
  var llegada = internac.concat(locales);
  var ranking = ['Chillán', 'Alemania', 'Coronel', 'EE.UU.', 'Linares'];


  // Zoom mundo ↔ sur. Las dos capas comparten Concepción; la escala avanza en logaritmo para que el acercamiento se sienta parejo
  var mundo = sec.querySelector('.flujo-mundo'), cam = sec.querySelector('.flujo-camara'), cuadro = 0;
  var K = 41.1, C = [176.9, 603.4], H = [140.9, 284.0];
  var VM = { z: 1, p: C }, VC = { z: 6.4, p: [145.7, 543.5] }, VS = { z: K, p: H };
  function suave(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function curva(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function pintar(z, p) {
    var u = Math.log(z) / Math.log(K), t = function (s, q) { return 'translate(' + p[0] + 'px,' + p[1] + 'px) scale(' + s + ') translate(' + (-q[0]) + 'px,' + (-q[1]) + 'px)'; };
    mundo.style.transform = t(z, C); cam.style.transform = t(z / K, H);
    cam.style.opacity = suave(.7, .95, u); mundo.style.opacity = 1 - suave(.86, 1, u);
  }
  function vista(e) {
    if (cuadro) { cancelAnimationFrame(cuadro); cuadro = 0; }
    if (!mundo || !cam) return;
    if (e === 'mundo') { cam.style.transition = 'none'; pintar(VM.z, VM.p); }
    else { mundo.style.transform = mundo.style.opacity = ''; cam.style.transform = cam.style.opacity = cam.style.transition = ''; }
  }
  function viaje(tramos, fin) {
    if (!mundo || !cam) { if (fin) fin(); return; }
    if (cuadro) cancelAnimationFrame(cuadro);
    cam.style.transition = 'none';
    var i = 0, t0 = performance.now();
    (function paso(ahora) {
      var tr = tramos[i], f = Math.min(1, (ahora - t0) / tr[2]), e = curva(f), a = tr[0], b = tr[1];
      var la = Math.log(a.z), lb = Math.log(b.z), z = Math.exp(la + (lb - la) * e), w = lb === la ? e : (Math.log(z) - la) / (lb - la);
      pintar(z, [a.p[0] + (b.p[0] - a.p[0]) * w, a.p[1] + (b.p[1] - a.p[1]) * w]);
      if (f >= 1) { i++; t0 = ahora; if (i >= tramos.length) { cuadro = 0; if (fin) fin(); return; } }
      cuadro = requestAnimationFrame(paso);
    })(t0);
  }

  function luego(ms, fn) { tareas.push(setTimeout(fn, ms)); }
  function limpiar() { tareas.forEach(clearTimeout); tareas = []; if (cuadro) { cancelAnimationFrame(cuadro); cuadro = 0; } }
  function fila(c) { return filas.filter(function (li) { return li.getAttribute('data-ciudad') === c; })[0]; }
  function punto(c) { return sec.querySelector('circle[data-ciudad="' + c + '"]'); }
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
      decir('Buscando en Chile y el extranjero…');
      var t = quieto ? 0 : 2600;
      internac.forEach(function (c, i) {
        if (quieto) { fila(c).classList.add('visto'); return; }
        luego(t + i * 650, function () { fila(c).classList.add('visto'); destella(c); });
      });
      if (!quieto) {
        // Vuelve al sur: se suman los proveedores locales
        luego(4400, function () {
          decir('Sumando proveedores locales…');
          sec.setAttribute('data-escala', 'sur');
          viaje([[VM, VS, 3300]], function () { vista('sur'); sec.setAttribute('data-estado', '2'); });
        });
        t = 7500;
      }
      locales.forEach(function (c, i) {
        if (quieto) { fila(c).classList.add('visto'); return; }
        luego(t + i * 650, function () { fila(c).classList.add('visto'); destella(c); });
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
      if (quieto) compara(); else luego(t + locales.length * 650 + 400, compara);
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
    } else if (!quieto && n === 2) {
      // Paso 2, dos escalas: primero el mundo (proveedores internacionales llegan a Chile), luego el sur
      sec.setAttribute('data-camara', 'lejos'); sec.setAttribute('data-estado', '1'); sec.setAttribute('data-escala', 'mundo');
      viaje([[VS, VM, 2400]]);
    } else { sec.setAttribute('data-camara', 'lejos'); sec.setAttribute('data-estado', String(n)); }
    if (quieto || n !== 2) { vista('sur'); sec.setAttribute('data-escala', 'sur'); }
    pasos.forEach(function (li) { li.classList.toggle('activo', li.getAttribute('data-paso') === String(n)); });
    consola(n);
  }
  function programar() { reloj = setTimeout(function () { ir(actual % 3 + 1); programar(); }, actual === 1 ? 6500 : actual === 2 ? 12400 : 6000); }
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

/* Consigliere MRO: menú para celular.
   En pantallas de hasta 720 px el menú se esconde; este script agrega un botón
   que abre un panel con los mismos enlaces y el botón del piloto. */
(function () {
  var navs = document.querySelectorAll('nav.menu');
  if (!navs.length) return;

  var nav = navs[0];
  var piloto = nav.parentNode.querySelector('.boton-chico');

  // Panel (uno solo para toda la página)
  var panel = document.createElement('div');
  panel.className = 'mm-panel';
  panel.id = 'menu-movil';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', 'Menú');
  panel.hidden = true;

  var cabeza = document.createElement('div');
  cabeza.className = 'mm-cabeza';
  var titulo = document.createElement('span');
  titulo.className = 'mm-titulo';
  titulo.textContent = 'Menú';
  var cerrar = document.createElement('button');
  cerrar.type = 'button';
  cerrar.className = 'mm-cerrar';
  cerrar.setAttribute('aria-label', 'Cerrar menú');
  cerrar.innerHTML = '<span aria-hidden="true"></span>';
  cabeza.appendChild(titulo);
  cabeza.appendChild(cerrar);
  panel.appendChild(cabeza);

  var lista = document.createElement('nav');
  lista.className = 'mm-enlaces';
  lista.setAttribute('aria-label', 'Principal');
  Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a, i) {
    var e = document.createElement('a');
    e.href = a.getAttribute('href');
    if (a.hasAttribute('aria-current')) e.setAttribute('aria-current', a.getAttribute('aria-current'));
    var n = document.createElement('span');
    n.className = 'mm-num';
    n.textContent = (i < 9 ? '0' : '') + (i + 1);
    var t = document.createElement('span');
    t.className = 'mm-texto';
    t.textContent = a.textContent.trim();
    var f = document.createElement('span');
    f.className = 'mm-flecha';
    f.setAttribute('aria-hidden', 'true');
    f.textContent = '→';
    e.appendChild(n); e.appendChild(t); e.appendChild(f);
    lista.appendChild(e);
  });
  panel.appendChild(lista);

  if (piloto) {
    var pie = document.createElement('div');
    pie.className = 'mm-pie';
    var b = piloto.cloneNode(true);
    b.className = 'boton mm-piloto';
    b.setAttribute('data-cta', (piloto.getAttribute('data-cta') || 'piloto') + '-movil');
    b.innerHTML = 'Solicita tu piloto de 60 días <span aria-hidden="true">→</span>';
    pie.appendChild(b);
    panel.appendChild(pie);
  }

  var velo = document.createElement('div');
  velo.className = 'mm-velo';
  velo.hidden = true;
  document.body.appendChild(velo);
  document.body.appendChild(panel);

  var botones = [];
  var ultimo = null;

  function abrir(btn) {
    ultimo = btn;
    panel.hidden = false; velo.hidden = false;
    requestAnimationFrame(function () { document.documentElement.classList.add('mm-abierto'); });
    botones.forEach(function (x) { x.setAttribute('aria-expanded', 'true'); });
    cerrar.focus();
  }
  function cerrarPanel(devolver) {
    document.documentElement.classList.remove('mm-abierto');
    botones.forEach(function (x) { x.setAttribute('aria-expanded', 'false'); });
    setTimeout(function () { panel.hidden = true; velo.hidden = true; }, 320);
    if (devolver && ultimo) ultimo.focus();
  }

  // Un botón al lado de cada menú (portada, barra fija o barra de página)
  Array.prototype.forEach.call(navs, function (n) {
    var cont = n.parentNode;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mm-boton';
    btn.setAttribute('aria-controls', 'menu-movil');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Abrir menú');
    btn.innerHTML = '<span class="mm-lineas" aria-hidden="true"><span></span><span></span><span></span></span>';
    btn.addEventListener('click', function () { abrir(btn); });
    var ref = cont.querySelector(':scope > .boton-chico');
    if (ref && ref.nextSibling) cont.insertBefore(btn, ref.nextSibling); else cont.appendChild(btn);
    cont.classList.add('tiene-menu-movil');
    botones.push(btn);
  });

  cerrar.addEventListener('click', function () { cerrarPanel(true); });
  velo.addEventListener('click', function () { cerrarPanel(true); });
  panel.addEventListener('click', function (ev) { if (ev.target.closest('a')) cerrarPanel(false); });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && document.documentElement.classList.contains('mm-abierto')) cerrarPanel(true);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 720 && document.documentElement.classList.contains('mm-abierto')) cerrarPanel(false);
  });
})();

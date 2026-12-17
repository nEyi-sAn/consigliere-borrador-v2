/*
  Consigliere MRO — ventanas con formulario: "Pedir piloto" y "Pedir cotización".
  Cada ventana se abre SOLO cuando el visitante presiona un elemento marcado
  (data-abrir-piloto o data-abrir-cotizacion) o llega con el enlace directo
  (#pedir-piloto o #pedir-cotizacion).
  Ambos formularios se envían a /enviar-formulario.php (PHP del hosting), que los
  reenvía a contacto@consiglieremro.cl.
*/
(function () {
  'use strict';

  var ENDPOINT = '/enviar-formulario.php';
  // Fuera de consiglieremro.cl (por ejemplo en la vista previa de GitHub Pages, que no corre PHP)
  // los formularios no envían nada: solo simulan un envío correcto.
  var DEMO = !/(^|\.)consiglieremro\.cl$/.test(location.hostname);

  var FORMULARIOS = [
    {
      id: 'pedir-piloto',
      abrir: 'data-abrir-piloto',
      tipo: 'piloto',
      medir: function (origen) {
        if (window.gtag) window.gtag('event', 'solicitud_piloto', { origen: origen });
        if (window.fbq) window.fbq('track', 'Lead', { content_name: 'piloto-60-dias' });
        if (window.lintrk && window.CMRO_LINKEDIN_LEAD) window.lintrk('track', { conversion_id: window.CMRO_LINKEDIN_LEAD });
      }
    },
    {
      id: 'pedir-cotizacion',
      abrir: 'data-abrir-cotizacion',
      tipo: 'cotizacion',
      medir: function (origen) {
        if (window.gtag) window.gtag('event', 'solicitud_cotizacion', { origen: origen });
        if (window.fbq) window.fbq('track', 'Lead', { content_name: 'primera-cotizacion' });
        if (window.lintrk && window.CMRO_LINKEDIN_COTIZACION) window.lintrk('track', { conversion_id: window.CMRO_LINKEDIN_COTIZACION });
      }
    }
  ];

  function configurar(cfg) {
    var dlg = document.getElementById(cfg.id);
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var form = dlg.querySelector('form');
    var estado = dlg.querySelector('.form-estado');
    var enviar = form.querySelector('button[type="submit"]');
    var origen = '';
    var ultimoFoco = null;

    function abrir(desde) {
      origen = desde || '';
      ultimoFoco = document.activeElement;
      dlg.classList.remove('enviado');
      estado.textContent = '';
      dlg.showModal();
      var primero = form.querySelector('input:not([type="hidden"]):not([tabindex="-1"])');
      if (primero) primero.focus();
    }
    function cerrar() {
      dlg.close();
    }
    dlg.addEventListener('close', function () {
      if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
    });

    // Abrir desde cualquier botón o enlace marcado.
    document.addEventListener('click', function (ev) {
      var t = ev.target.closest && ev.target.closest('[' + cfg.abrir + ']');
      if (!t) return;
      ev.preventDefault();
      abrir(t.getAttribute('data-cta') || 'sin-origen');
      // Páginas por industria: el botón deja escrita la familia en "¿Qué necesitas cotizar?"
      var detalle = t.getAttribute('data-detalle');
      var caja = form.querySelector('textarea[name="detalle"]');
      if (detalle && caja && (!caja.value || /: $/.test(caja.value))) caja.value = detalle;
    });
    // Enlace directo: consiglieremro.cl/#pedir-piloto o /#pedir-cotizacion abre su ventana.
    if (location.hash === '#' + cfg.id) abrir('enlace-directo');

    // Cerrar: botón X, Esc (nativo del <dialog>) o clic fuera de la caja.
    dlg.querySelectorAll('[data-cerrar]').forEach(function (b) { b.addEventListener('click', cerrar); });
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) cerrar(); });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!form.reportValidity()) return;
      var datos = new FormData(form);
      datos.append('tipo', cfg.tipo);
      datos.append('origen', origen);
      enviar.disabled = true;
      estado.textContent = 'Enviando…';

      (DEMO ? Promise.resolve({ ok: true }) : fetch(ENDPOINT, { method: 'POST', body: datos, headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); }))
        .then(function (res) {
          if (!res || !res.ok) throw new Error((res && res.error) || 'error');
          dlg.classList.add('enviado');
          form.reset();
          cfg.medir(origen);
        })
        .catch(function () {
          estado.textContent = 'No pudimos enviar el formulario. Escríbenos por WhatsApp o a contacto@consiglieremro.cl.';
        })
        .then(function () { enviar.disabled = false; });
    });
  }

  function iniciar() {
    FORMULARIOS.forEach(configurar);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();

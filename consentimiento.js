/*
  Consigliere MRO — aviso de cookies, etiquetas de medición y eventos de clic.

  Las etiquetas (GA4, LinkedIn Insight Tag, Meta Pixel) se cargan SOLO si el
  visitante acepta en el aviso. Si un ID está vacío, esa etiqueta no se carga.
  Para activar una herramienta basta con completar su ID aquí abajo.
*/
(function () {
  'use strict';

  var CONFIG = {
    ga4: 'G-QS58QHVVYR', // ID de medición GA4, formato "G-XXXXXXXXXX"
    linkedin: '',       // Partner ID de LinkedIn (solo números)
    linkedinConversiones: {
      // ID de conversión de Campaign Manager por tipo de clic (opcional)
      whatsapp: '', correo: '', telefono: '', piloto: ''
    },
    meta: ''            // ID del Meta Pixel (solo números)
  };

  window.CMRO_LINKEDIN_LEAD = Number(CONFIG.linkedinConversiones.piloto) || 0;

  // Clave propia del v2: los dos borradores comparten dominio (neyi-san.github.io) y, con la misma clave,
  // aceptar o rechazar en uno escondía el aviso en el otro.
  var CLAVE = 'cmro_consentimiento_v2';   // valor guardado: "aceptado" | "rechazado"
  var VERSION = '1';                   // subir si cambia la política y hay que volver a preguntar
  var cargado = false;

  function leer() {
    try {
      var v = JSON.parse(localStorage.getItem(CLAVE) || 'null');
      return v && v.version === VERSION ? v.estado : null;
    } catch (e) { return null; }
  }
  function guardar(estado) {
    try { localStorage.setItem(CLAVE, JSON.stringify({ estado: estado, version: VERSION, fecha: new Date().toISOString() })); } catch (e) {}
  }
  function script(src) {
    var s = document.createElement('script'); s.async = true; s.src = src;
    document.head.appendChild(s);
  }

  /* ---------- Carga de etiquetas (solo con consentimiento) ---------- */
  function cargarEtiquetas() {
    if (cargado) return;
    cargado = true;

    if (CONFIG.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', CONFIG.ga4, { anonymize_ip: true });
      script('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.ga4));
    }

    if (CONFIG.linkedin) {
      window._linkedin_partner_id = CONFIG.linkedin;
      window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
      window._linkedin_data_partner_ids.push(CONFIG.linkedin);
      if (!window.lintrk) {
        window.lintrk = function (a, b) { window.lintrk.q.push([a, b]); };
        window.lintrk.q = [];
      }
      script('https://snap.licdn.com/li.lms-analytics/insight.min.js');
    }

    if (CONFIG.meta) {
      (function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', CONFIG.meta);
      window.fbq('track', 'PageView');
    }
  }

  /* ---------- Eventos de clic en contacto y CTA ---------- */
  function tipoDeEnlace(href) {
    if (/^https:\/\/wa\.me\//i.test(href)) return 'whatsapp';
    if (/^mailto:/i.test(href)) return 'correo';
    if (/^tel:/i.test(href)) return 'telefono';
    return null;
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a');
    if (!a || !cargado) return;
    var href = a.getAttribute('href') || '';
    var metodo = tipoDeEnlace(href);
    var cta = a.getAttribute('data-cta') || '';           // p. ej. "diagnostico-hero", "piloto-hero"
    var seccion = a.getAttribute('data-seccion') || (a.closest('[id]') || {}).id || '';      // sección de la página donde se hizo clic
    if (!metodo && !cta) return;

    var datos = { metodo: metodo || 'interno', cta: cta || metodo, seccion: seccion, texto: (a.textContent || '').trim().slice(0, 60) };

    if (window.gtag) {
      window.gtag('event', metodo ? 'clic_contacto' : 'clic_cta', datos);
    }
    if (window.fbq && metodo) {
      window.fbq('track', 'Contact', { content_name: datos.cta });
    }
    if (window.lintrk && metodo && CONFIG.linkedinConversiones[metodo]) {
      window.lintrk('track', { conversion_id: Number(CONFIG.linkedinConversiones[metodo]) });
    }
  }, true);

  /* ---------- Aviso de cookies ---------- */
  function aviso() { return document.getElementById('aviso-cookies'); }
  function medir() {
    var el = aviso();
    if (el && !el.hidden) document.documentElement.style.setProperty('--aviso-alto', el.offsetHeight + 'px');
  }
  function mostrar() {
    var el = aviso(); if (!el) return;
    el.hidden = false;
    document.documentElement.classList.add('aviso-visible');
    medir();
  }
  function ocultar() {
    var el = aviso(); if (el) { el.hidden = true; }
    document.documentElement.classList.remove('aviso-visible');
  }
  window.addEventListener('resize', medir);

  /* En el inicio, el aviso espera a que la persona baje de la portada (o 8 s) para no tapar la franja de logos. */
  function mostrarCuandoCorresponda() {
    var portada = document.querySelector('.portada');
    if (!portada) { mostrar(); return; }
    var listo = false;
    function ya() {
      if (listo) return; listo = true;
      window.removeEventListener('scroll', alBajar);
      clearTimeout(reloj);
      if (leer() === null) mostrar();
    }
    function alBajar() { if (window.scrollY > portada.offsetHeight * 0.35) ya(); }
    var reloj = setTimeout(ya, 8000);
    window.addEventListener('scroll', alBajar, { passive: true });
  }

  function decidir(estado) {
    var anterior = leer();
    guardar(estado);
    ocultar();
    if (estado === 'aceptado') {
      cargarEtiquetas();
    } else if (anterior === 'aceptado') {
      // Retiró el consentimiento: se recarga para descargar las etiquetas ya activas.
      location.reload();
    }
  }

  function iniciar() {
    var el = aviso();
    if (el) {
      el.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-consentimiento]');
        if (b) decidir(b.getAttribute('data-consentimiento'));
      });
    }
    document.addEventListener('click', function (ev) {
      var link = ev.target.closest && ev.target.closest('[data-configurar-cookies]');
      if (link) { ev.preventDefault(); mostrar(); }
    });

    var estado = leer();
    if (estado === 'aceptado') cargarEtiquetas();
    else if (estado === null) mostrarCuandoCorresponda();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();

/*
  Consigliere MRO — WhatsApp: número único, botón flotante y mensajes según sección.

  Para cambiar el número en todo el sitio basta con editar NUMERO
  (formato internacional, solo dígitos, sin + ni espacios).
*/
(function () {
  'use strict';

  var NUMERO = '56968475291';

  // Mensaje prellenado del botón flotante según la sección visible.
  var MENSAJES = {
    inicio:   'Hola Consigliere MRO, quiero conocer cómo funciona su servicio de compras MRO.',
    problema: 'Hola Consigliere MRO, quiero revisar cuánto tiempo se nos va en compras MRO menores.',
    solucion: 'Hola Consigliere MRO, quiero saber cómo funciona su decisión de compra multicriterio.',
    impacto:  'Hola Consigliere MRO, quiero estimar el ahorro y el tiempo que podríamos liberar.',
    equipo:   'Hola Consigliere MRO, quiero conversar con el equipo.',
    caso:     'Hola Consigliere MRO, tenemos compras urgentes como las del ejemplo y quiero revisarlas.',
    modelos:  'Hola Consigliere MRO, quiero saber qué modelo de trabajo nos conviene.',
    piloto:   'Hola Consigliere MRO, quiero evaluar un piloto de 60 días.',
    industrias: 'Hola Consigliere MRO, quiero saber cómo trabajan con empresas de mi industria.',
    contacto: 'Hola Consigliere MRO, quiero evaluar un piloto de 60 días.'
  };

  function enlace(texto) {
    return 'https://wa.me/' + NUMERO + '?text=' + encodeURIComponent(texto);
  }

  function iniciar() {
    // 1) Todos los enlaces de WhatsApp del sitio usan NUMERO (conservan su mensaje).
    var enlaces = document.querySelectorAll('a[href^="https://wa.me/"]');
    for (var i = 0; i < enlaces.length; i++) {
      enlaces[i].href = enlaces[i].href.replace(/^https:\/\/wa\.me\/\d+/, 'https://wa.me/' + NUMERO);
    }

    // 2) Botón flotante.
    var b = document.createElement('a');
    b.className = 'wa-float';
    b.target = '_blank';
    b.rel = 'noopener';
    b.setAttribute('data-cta', 'whatsapp-flotante');
    b.setAttribute('aria-label', 'Escríbenos por WhatsApp');
    b.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8C29 8.7 23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.8-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.9-3.9-1.9-6 0-5.9 4.9-10.7 11-10.7s11 4.8 11 10.7-4.9 10.9-11 10.9zm6-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.8 5 2.9 1.1 3.4.9 4.1.8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg><span>WhatsApp</span>';
    document.body.appendChild(b);

    function fijar(seccion) {
      var s = MENSAJES[seccion] ? seccion : 'inicio';
      b.href = enlace(MENSAJES[s]);
      b.setAttribute('data-seccion', s);
    }
    fijar('inicio');

    // 3) Cambia el mensaje según la sección que está en el centro de la pantalla.
    var secciones = document.querySelectorAll('main section');
    var pendiente = false;
    function actualizar() {
      pendiente = false;
      var centro = window.innerHeight / 2, actual = 'inicio';
      for (var j = 0; j < secciones.length; j++) {
        var r = secciones[j].getBoundingClientRect();
        if (r.top <= centro && r.bottom > centro) { actual = secciones[j].id || 'inicio'; break; }
      }
      fijar(actual);
    }
    window.addEventListener('scroll', function () {
      if (!pendiente) { pendiente = true; window.requestAnimationFrame(actualizar); }
    }, { passive: true });
    window.addEventListener('resize', actualizar);
    actualizar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();

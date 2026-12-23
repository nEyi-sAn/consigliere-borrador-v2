/* Consigliere MRO: barra fija con el logo.
   Aparece cuando la cabecera de arriba sale de la pantalla y se esconde al volver. */
(function () {
  var barra = document.querySelector('[data-barra-fija]');
  var cabecera = document.querySelector('[data-cabecera]');
  if (!barra || !cabecera) return;
  barra.hidden = false;

  function mostrar(si) {
    barra.classList.toggle('visible', si);
    // Mientras está escondida no se puede llegar a sus enlaces con el teclado
    if ('inert' in barra) barra.inert = !si;
    barra.setAttribute('aria-hidden', si ? 'false' : 'true');
  }
  mostrar(false);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entradas) {
      mostrar(!entradas[0].isIntersecting);
    }).observe(cabecera);
  } else {
    var revisar = function () { mostrar(cabecera.getBoundingClientRect().bottom < 0); };
    window.addEventListener('scroll', revisar, { passive: true });
    revisar();
  }
})();

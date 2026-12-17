// Botón del chat, en todas las páginas. Es lo único del chat que se carga al entrar: la ventana y las respuestas
// (ventana.js, buscar.js, teclado.js y preguntas.js) solo se piden cuando alguien va a abrirlo, para no hacer más lenta la web.
// Al cambiar algo del chat, subir la fecha ?v= de esta línea en todas las páginas: vale también para los demás archivos.
(() => {
  const version = new URL(document.currentScript.src).search;
  const estilos = document.createElement('link');
  estilos.rel = 'stylesheet';
  estilos.href = new URL('chat.css' + version, document.currentScript.src).href;

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'chat-boton';
  boton.setAttribute('aria-haspopup', 'dialog');
  boton.setAttribute('aria-expanded', 'false');
  // La estrella del logo y otra pequeña, como los brillos de la portada. El viewBox es cuadrado y tiene la estrella justo en el centro
  const ESTRELLA = '<svg viewBox="416.2 -3.7 133.4 133.4"><path fill="currentColor" d="M482.893 0L489.493 56.79L549.559 63.0297L489.493 69.2693L482.893 126.059L476.293 69.2693L416.227 63.0297L476.293 56.79L482.893 0Z"/></svg>';
  boton.innerHTML = `
    <span class="chat-boton-txt">¿Tienes dudas?</span>
    <span class="chat-boton-ico" aria-hidden="true">${ESTRELLA}${ESTRELLA}</span>
    <span class="sr-only">Abrir el chat</span>`;

  const trae = () => import('./ventana.js' + version);
  boton.addEventListener('pointerenter', () => { trae().catch(() => {}); }, { once: true });
  boton.addEventListener('click', () => {
    trae().then(v => v.abre(boton)).catch(() => { location.href = '/#faq'; });   // sin conexión: a las preguntas de la web
  });

  // Siempre a la vista. Si al parar la página quedaría encima de un botón o un enlace, sube lo justo para dejarlo libre.
  // No cuentan las filas anchas ni las tarjetas que son un enlace entero: tapa solo un trozo y se pueden pulsar por cualquier otro sitio
  const tapa = (q, r) => {
    const ancho = Math.min(q.right, r.right) - Math.max(q.left, r.left);
    const alto = Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top);
    return ancho > 0 && alto > 0 && ancho * alto > q.width * q.height * 0.2;
  };
  const mira = () => {
    const ahora = boton.getBoundingClientRect();
    if (!ahora.width) return;
    const subido = parseFloat(boton.style.getPropertyValue('--sube')) || 0;
    const sitio = { left: ahora.left, right: ahora.right, top: ahora.top + subido, bottom: ahora.bottom + subido };   // donde va sin subir
    const controles = [...document.querySelectorAll('a, button, input, select, textarea, label')]
      .filter(e => e !== boton && !e.closest('dialog') && (!e.checkVisibility || e.checkVisibility()))
      .map(e => e.getBoundingClientRect()).filter(q => q.width && q.height);
    let sube = 0;
    for (let vuelta = 0; vuelta < 4; vuelta++) {
      const r = { left: sitio.left, right: sitio.right, top: sitio.top - sube, bottom: sitio.bottom - sube };
      const debajo = controles.filter(q => tapa(q, r));
      if (!debajo.length) break;
      sube = Math.max(sube, ...debajo.map(q => sitio.bottom - q.top + 12));
    }
    if (sube > innerHeight * 0.4) sube = 0;   // tendría que subir demasiado: se queda en su sitio
    boton.style.setProperty('--sube', Math.round(sube) + 'px');
  };
  let espera;
  const luego = () => { clearTimeout(espera); espera = setTimeout(mira, 140); };
  for (const suceso of ['scroll', 'resize', 'load', 'click']) addEventListener(suceso, luego, { passive: true });

  estilos.addEventListener('load', () => { document.body.append(boton); luego(); });
  document.head.append(estilos);
})();

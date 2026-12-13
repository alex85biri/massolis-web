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

  // No tapa otros botones: si al parar de moverse la página queda encima de un enlace o un botón, se aparta hasta que deja de estarlo.
  // Las tarjetas grandes que son un enlace entero no cuentan: se pueden pulsar por cualquier otro sitio
  const mira = () => {
    const r = boton.getBoundingClientRect();
    if (!r.width) return;
    const tapa = [...document.querySelectorAll('a, button, input, select, textarea, label')].some(e => {
      if (e === boton || e.closest('dialog')) return false;
      const q = e.getBoundingClientRect();
      return q.width && q.height < 140 && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top && (!e.checkVisibility || e.checkVisibility());
    });
    boton.classList.toggle('aparta', tapa);
  };
  let espera;
  const luego = () => { clearTimeout(espera); espera = setTimeout(mira, 140); };
  for (const suceso of ['scroll', 'resize', 'load', 'click']) addEventListener(suceso, luego, { passive: true });

  estilos.addEventListener('load', () => { document.body.append(boton); luego(); });
  document.head.append(estilos);
})();

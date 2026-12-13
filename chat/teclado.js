// El teclado del móvil no encoge la página: tapa la parte de abajo y, en el iPhone, además la empuja hacia arriba.
// Aquí se apunta qué trozo queda a la vista (dónde empieza y cuánto mide) y chat.css coloca la ventana justo ahí.
const HUECO_TECLADO = 120   // lo que como poco ocupa un teclado; menos que eso es la barra del navegador

export function sigueTeclado(chat, vista = globalThis.visualViewport, altoPagina = () => document.documentElement.clientHeight) {
  if (!vista) return () => {}
  const limpia = () => {
    chat.style.removeProperty('--chat-arriba')
    chat.style.removeProperty('--chat-alto')
    chat.classList.remove('con-teclado', 'con-poco-sitio')
  }
  const coloca = () => {
    if (Math.abs(vista.scale - 1) > .01) return limpia()   // quien amplía con los dedos se mueve por la ventana entera
    const teclado = altoPagina() - vista.height > HUECO_TECLADO
    chat.style.setProperty('--chat-arriba', vista.offsetTop + 'px')
    chat.style.setProperty('--chat-alto', vista.height + 'px')
    chat.classList.toggle('con-teclado', teclado)
    chat.classList.toggle('con-poco-sitio', teclado && vista.height < 300)
  }
  vista.addEventListener('resize', coloca)
  vista.addEventListener('scroll', coloca)
  coloca()
  return () => {
    vista.removeEventListener('resize', coloca)
    vista.removeEventListener('scroll', coloca)
    limpia()
  }
}

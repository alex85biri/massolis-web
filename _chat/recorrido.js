// Recorre la portada en ordenador y en móvil y comprueba el botón del chat en cada parada. Ver recorrido.html.
const TAMANOS = [
  { nombre: 'ordenador grande', ancho: 1920, alto: 960 },
  { nombre: 'portátil', ancho: 1366, alto: 768 },
  { nombre: 'móvil', ancho: 375, alto: 812 },
]
const PAGINA = new URLSearchParams(location.search).get('pagina') || '/'
const PASO = 120          // píxeles entre parada y parada
const ESPERA = 450        // lo que tarda el botón en decidir (140 ms) y en moverse (250 ms)
const duerme = ms => new Promise(r => setTimeout(r, ms))

// La misma cuenta que boton.js: tapa un control si le cubre más de la quinta parte
const cubre = (q, r) => {
  const ancho = Math.min(q.right, r.right) - Math.max(q.left, r.left)
  const alto = Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top)
  return ancho > 0 && alto > 0 && ancho * alto > q.width * q.height * 0.2
}

function carga({ ancho, alto }) {
  return new Promise(listo => {
    const marco = document.createElement('iframe')
    marco.width = ancho; marco.height = alto
    marco.style.transform = `scale(${Math.min(1, (innerWidth - 60) / ancho)})`
    marco.style.marginBottom = `${-alto * (1 - Math.min(1, (innerWidth - 60) / ancho)) + 24}px`
    marco.src = PAGINA
    marco.onload = () => listo(marco)
    document.body.append(marco)
  })
}

async function recorre(tamano) {
  const marco = await carga(tamano)
  const w = marco.contentWindow, d = marco.contentDocument
  d.documentElement.style.scrollBehavior = 'auto'
  for (let i = 0; i < 40 && !d.querySelector('.chat-boton'); i++) await duerme(100)
  const fallos = [], secciones = new Set()
  const fondo = d.documentElement.scrollHeight - tamano.alto
  for (let y = 0; y <= fondo + PASO; y += PASO) {
    w.scrollTo(0, Math.min(y, fondo))
    await duerme(ESPERA)
    const b = d.querySelector('.chat-boton')
    const r = b?.getBoundingClientRect()
    const seccion = [...d.querySelectorAll('main > section, footer, main > div')].find(s => { const q = s.getBoundingClientRect(); return r && q.top <= r.bottom && q.bottom >= r.top })
    const donde = `${tamano.nombre}, bajando ${Math.min(y, fondo)} px (${seccion?.id || seccion?.tagName.toLowerCase() || '?'})`
    secciones.add(seccion?.id || seccion?.tagName.toLowerCase() || '?')
    if (!b || b.hidden) { fallos.push(`${donde}: no está el botón`); continue }
    const estilo = w.getComputedStyle(b)
    if (estilo.visibility !== 'visible' || +estilo.opacity < 1 || estilo.display === 'none') { fallos.push(`${donde}: el botón está escondido`); continue }
    if (r.top < 0 || r.left < 0 || r.bottom > tamano.alto || r.right > tamano.ancho) { fallos.push(`${donde}: el botón se sale de la pantalla`); continue }
    const encima = d.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    if (!b.contains(encima)) { fallos.push(`${donde}: lo tapa ${encima?.tagName.toLowerCase()}.${encima?.className}`); continue }
    const tapados = [...d.querySelectorAll('a, button, input, select, textarea, label')]
      .filter(e => e !== b && !e.closest('dialog') && (!e.checkVisibility || e.checkVisibility()) && cubre(e.getBoundingClientRect(), r))
    if (tapados.length) fallos.push(`${donde}: tapa «${tapados.map(e => (e.textContent.trim() || e.getAttribute('aria-label') || '').slice(0, 40)).join('», «')}»`)
  }
  marco.remove()
  return { tamano: tamano.nombre, paradas: Math.ceil((fondo + PASO) / PASO), secciones: [...secciones], fallos }
}

;(async () => {
  const resultados = []
  for (const t of TAMANOS) {
    document.getElementById('estado').textContent = `Recorriendo en ${t.nombre}…`
    resultados.push(await recorre(t))
  }
  window.resultado = resultados
  const fallos = resultados.flatMap(r => r.fallos)
  const estado = document.getElementById('estado')
  estado.className = fallos.length ? 'mal' : 'bien'
  estado.textContent = fallos.length ? `✗ ${fallos.length} paradas con problemas` : '✓ El botón se ve en todas las paradas y no tapa nada'
  document.getElementById('detalle').textContent = resultados.map(r => `${r.tamano}: ${r.paradas} paradas, secciones ${r.secciones.join(', ')}\n${r.fallos.map(f => '  ✗ ' + f).join('\n')}`).join('\n\n')
})()

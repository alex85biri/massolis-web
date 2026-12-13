// Ventana del chat. Las respuestas están en preguntas.js y la búsqueda en buscar.js.
// Todo ocurre en el navegador: no se guarda ni se envía nada de lo que se escribe.
import { CORREO, saludo, habituales, temas, preguntas, textos } from './preguntas.js'
import { busca } from './buscar.js'
import { sigueTeclado } from './teclado.js'

const ESTRELLA = '<svg class="chat-estrella" viewBox="416 0 134 127" aria-hidden="true"><path fill="currentColor" d="M482.893 0L489.493 56.79L549.559 63.0297L489.493 69.2693L482.893 126.059L476.293 69.2693L416.227 63.0297L476.293 56.79L482.893 0Z"/></svg>'
const porId = Object.fromEntries(preguntas.map(p => [p.id, p]))
// Los mismos tamaños que en chat.css: móvil de pie o tumbado
const movil = matchMedia('(max-width: 640px), (max-width: 950px) and (max-height: 500px) and (pointer: coarse)')
const tactil = matchMedia('(pointer: coarse)')
const quieto = matchMedia('(prefers-reduced-motion: reduce)')

document.body.insertAdjacentHTML('beforeend', `
<dialog class="chat" id="chat" aria-labelledby="chat-t">
  <div class="chat-cabecera on-dark">
    <span class="chat-sello" aria-hidden="true">${ESTRELLA}</span>
    <div>
      <h2 id="chat-t" tabindex="-1">¿Te <em>ayudamos</em>?</h2>
      <p>Respuestas automáticas</p>
    </div>
    <button type="button" class="btn-icon btn-icon--on-dark chat-cerrar" aria-label="Cerrar el chat">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
    </button>
  </div>
  <div class="chat-cuerpo" role="region" aria-label="Conversación" tabindex="0">
    <div class="chat-mensajes" role="log"></div>
    <div class="chat-opciones" role="group" aria-label="Preguntas que puedes elegir"></div>
  </div>
  <form class="chat-pie" autocomplete="off">
    <label class="sr-only" for="chat-texto">Escribe tu pregunta</label>
    <input class="field" id="chat-texto" type="text" maxlength="200" enterkeyhint="send" placeholder="Escribe tu pregunta…">
    <button class="btn-icon chat-enviar" aria-label="Enviar">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>
    </button>
    <p>No guardamos lo que escribes.</p>
  </form>
</dialog>`)

const chat = document.getElementById('chat')
const cuerpo = chat.querySelector('.chat-cuerpo')
const mensajes = chat.querySelector('.chat-mensajes')
const opciones = chat.querySelector('.chat-opciones')
const campo = chat.querySelector('#chat-texto')
const formulario = chat.querySelector('form')
let boton            // el que abrió el chat: recupera el foco al cerrar

// ── Piezas ───────────────────────────────────────────────────────────────────
const crea = (etiqueta, clase, texto) => {
  const e = document.createElement(etiqueta)
  if (clase) e.className = clase
  if (texto) e.textContent = texto
  return e
}
// **así** sale en negrita; lo demás va siempre como texto, nunca como código
const conNegritas = (e, texto) => {
  texto.split('**').forEach((t, i) => { if (t) e.append(i % 2 ? crea('b', '', t) : t) })
  return e
}
const parrafos = lineas => lineas.map(l => {
  if (!Array.isArray(l)) return conNegritas(crea('p'), l)
  const ul = crea('ul')
  ul.append(...l.map(x => conNegritas(crea('li'), x)))
  return ul
})

// En la propia portada, «/#metodo» baja hasta la sección sin volver a cargar la página
const enPortada = /^\/(index\.html)?$/.test(location.pathname)
const direccion = a => (a.startsWith('/#') ? (enPortada ? a.slice(1) : a) : a.startsWith('http') ? a : '/' + a)

function acciones({ espera, correo, ver = [] }) {
  const caja = crea('div', 'chat-acciones')
  if (espera) {
    // Donde está la ventana de la lista de espera la abre comun.js; en las demás páginas lleva a la portada, que la abre al llegar
    const plan = espera === true ? '' : espera
    const a = crea('a', 'btn btn-sm', 'Apuntarme a la lista de espera')
    a.href = '/#presupuesto' + (plan && '-' + plan)
    if (document.getElementById('presu-dialogo')) { a.dataset.abrirPresu = ''; if (plan) a.dataset.plan = plan; a.setAttribute('role', 'button') }
    caja.append(a)
  }
  if (correo) {
    const a = crea('a', 'btn btn-sm btn-ghost', 'Escribir un correo')
    a.href = 'mailto:' + CORREO
    caja.append(a)
  }
  for (const { texto, a: destino } of ver) {
    const a = crea('a', 'chat-enlace', texto)
    a.href = direccion(destino)
    if (destino.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener'; a.append(crea('span', 'sr-only', ' (se abre en otra pestaña)')) }
    caja.append(a)
  }
  return caja.childElementCount ? [caja] : []
}

const botonPregunta = p => {
  const b = crea('button', 'chip-btn', p.pregunta)
  b.type = 'button'
  b.addEventListener('click', () => pregunta(p.pregunta, () => responde(p), true))
  return b
}
const botonTodas = () => {
  const b = crea('button', 'chip-btn chat-todas', 'Ver todas las preguntas')
  b.type = 'button'
  b.addEventListener('click', () => pregunta('Ver todas las preguntas', muestraTodas, true))
  return b
}
const propone = (ids, conTodas = true) => opciones.replaceChildren(...ids.map(id => botonPregunta(porId[id])), ...(conTodas ? [botonTodas()] : []))

// ── Conversación ─────────────────────────────────────────────────────────────
const dice = (...contenido) => {
  const m = crea('div', 'chat-msg')
  m.append(...contenido)
  mensajes.append(m)
  return m
}

function responde(p, otras) {
  dice(...parrafos(p.respuesta), ...acciones(p))
  // Si lo escrito también podía ser otra cosa, esas preguntas van primero
  propone([...new Set([...(otras || []), ...(p.siguientes || [])])].filter(id => id !== p.id).slice(0, 3))
}

function muestraTodas() {
  dice(...parrafos(textos.todas))
  opciones.replaceChildren(...temas.flatMap(t => [crea('p', 'chat-tema', t.nombre), ...preguntas.filter(p => p.tema === t.id).map(botonPregunta)]))
}

function contesta(texto) {
  const r = busca(texto)
  if (r.tipo === 'respuesta') return responde(porId[r.id], r.otras)
  if (r.tipo === 'sinRespuesta') { dice(...parrafos(textos.noLoSe), ...acciones({ correo: true })); return propone(habituales.slice(0, 3)) }
  if (r.tipo === 'nada') { dice(...parrafos(textos.noEntiendo), ...acciones({ correo: true })); return propone(habituales) }
  dice(...parrafos(textos[r.tipo]))
  propone(habituales)
}

// Pone la pregunta, «escribe» un momento con el destello del logo y contesta
let pendiente
function pregunta(texto, respuesta, mueveFoco) {
  if (pendiente) { clearTimeout(pendiente.reloj); pendiente.acaba() }   // pregunta nueva sin esperar a la anterior
  const mia = crea('div', 'chat-msg chat-mia')
  mia.tabIndex = -1
  mia.append(crea('span', 'sr-only', 'Tu pregunta: '), texto)
  mensajes.append(mia)
  opciones.replaceChildren()
  // El botón pulsado desaparece: el foco pasa a la pregunta, y el tabulador sigue desde ahí por la respuesta
  if (mueveFoco || tactil.matches) mia.focus({ preventScroll: true })

  const escribiendo = crea('div', 'chat-msg chat-escribe')
  escribiendo.setAttribute('aria-hidden', 'true')
  escribiendo.innerHTML = ESTRELLA.repeat(3)
  if (!quieto.matches) mensajes.append(escribiendo)
  cuerpo.scrollTop = cuerpo.scrollHeight

  const acaba = () => {
    pendiente = null
    escribiendo.remove()
    respuesta()
    // Se lee desde la pregunta: si la respuesta es larga, no se salta el principio
    cuerpo.scrollTop = mia.offsetTop - 16
  }
  pendiente = { acaba, reloj: setTimeout(acaba, quieto.matches ? 0 : 700) }
}

formulario.addEventListener('submit', e => {
  e.preventDefault()
  const texto = campo.value.trim()
  if (!texto) return campo.focus()
  campo.value = ''
  pregunta(texto, () => contesta(texto))
})

// ── Abrir y cerrar ───────────────────────────────────────────────────────────
// En el ordenador queda en la esquina y la página se puede seguir usando; en el móvil ocupa toda la pantalla
const raiz = document.documentElement
let sueltaTeclado, alturaPagina
function muestra() {
  alturaPagina = scrollY
  if (movil.matches) { raiz.classList.add('dlg-abierto', 'chat-entero'); chat.showModal() } else chat.show()
  sueltaTeclado = sigueTeclado(chat)
}
function oculta() {
  sueltaTeclado()
  const entero = raiz.classList.contains('chat-entero')
  raiz.classList.remove('dlg-abierto', 'chat-entero')
  chat.close()
  if (entero) recolocaPagina()
}
// Para enseñar el campo, el iPhone puede mover la página de detrás: se deja donde estaba
function recolocaPagina() {
  if (scrollY !== alturaPagina) scrollTo({ top: alturaPagina, behavior: 'instant' })
}
function cierra() {
  if (!chat.open) return
  oculta()
  boton.hidden = false
  boton.setAttribute('aria-expanded', 'false')
  boton.focus({ preventScroll: true })
}

export function abre(desde) {
  boton = desde
  if (chat.open) return
  if (!mensajes.childElementCount) { dice(...parrafos(saludo)); propone(habituales) }
  muestra()
  boton.hidden = true
  boton.setAttribute('aria-expanded', 'true')
  // Con ratón y teclado se puede escribir ya; con el dedo no, para que el teclado no tape las preguntas
  ;(tactil.matches ? chat.querySelector('#chat-t') : campo).focus({ preventScroll: true })
}

chat.querySelector('.chat-cerrar').addEventListener('click', cierra)
chat.addEventListener('cancel', e => { e.preventDefault(); cierra() })                     // Escape en el móvil
chat.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); cierra() } })
campo.addEventListener('blur', () => { if (raiz.classList.contains('chat-entero')) recolocaPagina() })
// En el móvil solo se desliza la conversación: ni la página de detrás ni la ventana entera. Con dos dedos se puede ampliar
chat.addEventListener('touchmove', e => {
  if (!raiz.classList.contains('chat-entero') || e.touches.length > 1 || visualViewport?.scale > 1.01 || e.target === campo) return
  if (!cuerpo.contains(e.target) || cuerpo.scrollHeight <= cuerpo.clientHeight) e.preventDefault()
}, { passive: false })
movil.addEventListener('change', () => {                                                   // al girar la pantalla o ampliar
  if (!chat.open) return
  const foco = chat.contains(document.activeElement) ? document.activeElement : null
  oculta(); muestra(); foco?.focus({ preventScroll: true })
})
// Al abrir la lista de espera, o ir a una sección desde el móvil, el chat se quita de en medio
chat.addEventListener('click', e => {
  const a = e.target.closest('a')
  if (a && ('abrirPresu' in a.dataset || (movil.matches && a.getAttribute('href').startsWith('#')))) cierra()
})

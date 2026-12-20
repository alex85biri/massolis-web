// Prueba del chat sin navegador: node _chat/prueba.mjs
// Comprueba que entiende lo que se le pregunta (con faltas incluidas) y que no cuenta nada que no deba.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { preguntas, sinRespuesta, habituales, temas, textos, saludo } from '../chat/preguntas.js'
import { busca, normaliza, distancia } from '../chat/buscar.js'
import { sigueTeclado } from '../chat/teclado.js'

const raiz = new URL('../', import.meta.url)
const lee = f => readFileSync(new URL(f, raiz), 'utf8')
const paginas = readdirSync(raiz).filter(f => f.endsWith('.html') && f !== 'design-system.html')
const ids = new Set(preguntas.map(p => p.id))

let fallos = 0
const prueba = (nombre, fn) => {
  try { fn(); console.log('✓ ' + nombre) } catch (e) { fallos++; console.log('✗ ' + nombre + ' · ' + String(e.message).split('\n').slice(0, 40).join('\n    ')) }
}
// Junta todos los fallos de una lista, para verlos de una vez
const todos = (casos, fn) => {
  const mal = casos.map(fn).filter(Boolean)
  assert.ok(!mal.length, '\n' + mal.join('\n'))
}

prueba('cada pregunta está completa y las que propone después existen', () => {
  assert.equal(ids.size, preguntas.length, 'hay un id repetido')
  const grupos = new Set(temas.map(t => t.id))
  for (const p of preguntas) {
    assert.ok(p.pregunta && p.respuesta?.length && p.claves?.length, p.id)
    assert.ok(grupos.has(p.tema), `${p.id}: tema desconocido`)
    for (const s of p.siguientes || []) assert.ok(ids.has(s) && s !== p.id, `${p.id}: «${s}» no existe`)
    assert.ok([undefined, true, '01M', '02MA', '03MAS', '04MASS', 'LG', 'DES'].includes(p.espera), p.id)
  }
  for (const h of habituales) assert.ok(ids.has(h), h)
})

prueba('los enlaces de las respuestas llevan a páginas y secciones que existen', () => {
  for (const { a } of preguntas.flatMap(p => p.ver || [])) {
    if (a.startsWith('https://')) { assert.equal(a, 'https://www.instagram.com/massolis.sevilla/'); continue }
    const [pagina, seccion] = a.split('#')
    const archivo = pagina === '/' ? 'index.html' : pagina
    assert.ok(existsSync(new URL(archivo, raiz)), a)
    if (seccion) assert.ok(lee(archivo).includes(`id="${seccion}"`), a)
  }
})

prueba('no da precios, teléfonos, la calle ni el NIF', () => {
  const dicho = JSON.stringify([preguntas.map(p => [p.pregunta, p.respuesta, p.ver]), textos, saludo])
  assert.ok(!/\d\s*(€|euros)/i.test(dicho), 'hay un precio')
  assert.ok(!/[6789]\d{2}[\s.]?\d{2,3}[\s.]?\d{2,3}/.test(dicho), 'hay un teléfono')
  assert.ok(!/rico cejudo|41005|29546822/i.test(dicho), 'hay un dato privado')
})

prueba('el texto de cada botón encuentra su propia respuesta', () => {
  todos(preguntas, p => { const r = busca(p.pregunta); return r.id !== p.id && `«${p.pregunta}» → ${r.tipo} ${r.id || ''}` })
})

prueba('contesta a todas las preguntas frecuentes que salen en la web', () => {
  const deLaWeb = [...new Set(paginas.flatMap(f => [...lee(f).matchAll(/<summary>(.*?)<\/summary>/gs)].map(m => m[1].replace(/<span class="cat">.*?<\/span>/g, '').replace(/<[^>]+>/g, '').trim())).filter(t => t.includes('¿')))]
  assert.ok(deLaWeb.length >= 15, `solo ha encontrado ${deLaWeb.length}`)
  todos(deLaWeb, t => busca(t).tipo !== 'respuesta' && `«${t}» → ${busca(t).tipo}`)
  if (process.argv.includes('--lista')) for (const t of deLaWeb) console.log(`    ${t} → ${busca(t).id}`)
})

const ENTIENDE = {
  precio: ['cuanto cuesta', '¿Cuánto vale la hora?', 'presio', 'qué precios tenéis', 'tarifas', 'cuanto cobrais', 'es muy caro?', 'kuanto cuesta', 'el precio lleva iva?', 'cuanto me saldria un piso de 90 metros, precio aproximado'],
  presupuesto: ['quiero un presupuesto', 'presupuesto', 'prespuesto', 'cómo contrato', 'quiero reservar', 'necesito una limpieza', 'qué es eso de la lista de espera', 'como me apunto a la lista de espera'],
  'cuanto-espero': ['cuánto hay que esperar', 'tenéis hueco esta semana', 'podeis venir mañana', 'es urgente', 'cuando me llamais', 'disponiblidad'],
  planes: ['que planes hay', 'qué servicios ofrecéis', 'que incluye', 'qué hacéis', 'plan mass', 'mantenimiento'],
  'elegir-plan': ['qué plan me recomendáis', 'no sé qué plan elegir', 'cual me conviene'],
  duracion: ['cuánto tardáis', 'cuantas horas son', 'cuanto dura la limpieza', 'duracion del plan mas'],
  frecuencia: ['venís cada semana?', 'limpieza quincenal', 'solo una vez', 'una limpieza puntual', 'dos veces al mes'],
  'limpieza-general': ['limpieza a fondo', 'limpieza general', 'es la primera vez'],
  'fin-de-obra': ['fin de obra', 'acabo de hacer reforma', 'me mudo el mes que viene', 'limpieza despues de obras', 'mudansa', 'fin de ovra'],
  ozono: ['ozono', 'ozno', 'desinfección', 'desinfectais la casa', 'que es la friccion'],
  'ozono-fuera': ['el ozono es peligroso', 'tengo que salir de casa con el ozono', 'ozono y mascotas', 'puede estar mi perro con el ozono'],
  'ozono-limpiar-antes': ['hay que limpiar antes?', 'solo quiero ozono sin limpieza'],
  'colada-plancha': ['planchais', 'planxa', 'ponéis lavadoras', 'fregáis los platos'],
  orden: ['ordenáis armarios', 'marie kondo', 'organizar la ropa'],
  'patio-plantas': ['limpiáis terrazas', 'el patio', 'regar las plantas'],
  electrodomesticos: ['limpiais el horno', 'el orno', 'la nevera por dentro', 'electrodomesticos'],
  colchones: ['colchones', 'limpiais colchon', 'ácaros'],
  productos: ['lleváis los productos', 'usais lejia', 'productos ecologicos', 'tengo que comprar algo', 'traeis aspiradora'],
  materiales: ['tengo muebles de madera', 'suelo de mármol delicado', 'sofá'],
  suelos: ['cómo fregáis el suelo', 'parquet'],
  ventanas: ['limpiais cristales', 'persianas', 'bentanas'],
  zona: ['trabajáis en triana', 'venís a dos hermanas', 'donde estais', 'en que zonas', 'vais a Mairena del Aljarafe', 'vais a pueblos de sevilla'],
  contacto: ['teléfono', 'tenéis whatsapp', 'quiero hablar con una persona', 'cual es vuestro correo', 'telefno'],
  personal: ['busco limpiadora por horas', 'asistenta', 'quién viene a mi casa'],
  'quienes-somos': ['quiénes sois', 'quien es la dueña'],
  opiniones: ['opiniones de clientes', 'reseñas', 'sois de confianza'],
  horario: ['trabajáis los sábados', 'qué horario tenéis', 'venís los festivos', 'podéis venir por la tarde'],
  pago: ['puedo pagar con tarjeta', 'aceptáis bizum', 'necesito factura', 'se puede pagar en efectivo'],
  cambios: ['cómo cancelo', 'cambiar el dia de la limpieza', 'tenéis permanencia'],
  'minimo-horas': ['me hacéis descuento', 'hay mínimo de horas'],
  'ozono-dura': ['cuánto dura el ozono', 'cuántas horas tarda el ozono'],
  'otros-espacios': ['limpiáis oficinas', 'precio para un local', 'comunidades de vecinos', 'tengo un airbnb', 'limpiáis pisos turísticos'],
  'camas-alfombras': ['hacéis las camas', 'laváis alfombras'],
  mascotas: ['tengo dos perros', 'tengo un gato'],
  llaves: ['os dejo las llaves', 'tengo que estar en casa'],
  'misma-persona': ['viene siempre la misma persona'],
  seguro: ['y si rompéis algo', 'tenéis seguro', 'tienen seguro las chicas'],
  empleo: ['queréis mi curriculum', 'buscáis personal', 'busco trabajo'],
  privacidad: ['guardáis mis datos', 'cookies', 'eres un robot'],
}
prueba('entiende las preguntas como las escribe la gente, con faltas y sin tildes', () => {
  todos(Object.entries(ENTIENDE).flatMap(([id, ts]) => ts.map(t => [id, t])), ([id, t]) => {
    const r = busca(t)
    return r.id !== id && `«${t}» → ${r.tipo} ${r.id || ''} (debía ser ${id})`
  })
})

const NO_SABE = ['cuál es el sueldo', 'limpiáis piscinas', 'quitáis cucarachas', 'habláis inglés', 'limpiáis una clínica', 'trabajáis de noche', 'quiero poner una reclamación', 'cuántas personas vienen']
prueba('cuando la web no lo cuenta, dice que no lo sabe en vez de contestar otra cosa', () => {
  todos(NO_SABE, t => { const r = busca(t); return r.tipo !== 'sinRespuesta' && `«${t}» → ${r.tipo} ${r.id || ''}` })
  assert.ok(sinRespuesta.every(s => !ids.has(s.id)))
})

prueba('lo que no tiene que ver no se contesta, y saluda y se despide', () => {
  todos(['asdfgh', 'quién ganó el partido', 'xxxxx', '', '   ', '¿?', '🙂', 'constitución española', '<script>alert(1)</script>'], t => busca(t).tipo !== 'nada' && `«${t}» → ${busca(t).tipo} ${busca(t).id || ''}`)
  assert.equal(busca('Hola').tipo, 'hola')
  assert.equal(busca('buenos días').tipo, 'hola')
  assert.equal(busca('muchas gracias!').tipo, 'gracias')
  assert.equal(busca('hola, cuánto cuesta').id, 'precio')
})

prueba('todas las páginas cargan el chat una vez, y el chat no guarda ni envía nada', () => {
  for (const f of paginas) assert.equal((lee(f).match(/<script src="chat\/boton\.js\?v=[\d-]+" defer><\/script>/g) || []).length, 1, f)
  const codigo = ['boton.js', 'ventana.js', 'buscar.js', 'teclado.js'].map(f => lee('chat/' + f)).join('\n')
  assert.ok(!/localStorage|sessionStorage|document\.cookie|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(codigo))
})

prueba('compara bien las palabras', () => {
  assert.equal(normaliza('¿CUÁNTO, cuesta?'), 'cuanto cuesta')
  assert.equal(distancia('ozno', 'ozon'), 1)
  assert.equal(distancia('presi', 'preci'), 1)
})

// Un iPhone de mentira: la zona visible cambia de alto (height) y de sitio (offsetTop), como cuando sale el teclado
function iphone(alto) {
  const estilo = new Map(), clases = new Set()
  const chat = {
    style: { setProperty: (n, v) => estilo.set(n, v), removeProperty: n => estilo.delete(n) },
    classList: { toggle: (c, si) => (si ? clases.add(c) : clases.delete(c)), remove: (...cs) => cs.forEach(c => clases.delete(c)) },
  }
  const vista = Object.assign(new EventTarget(), { offsetTop: 0, height: alto, scale: 1 })
  const suelta = sigueTeclado(chat, vista, () => alto)
  return {
    suelta,
    pasa: (evento, cambios) => { Object.assign(vista, cambios); vista.dispatchEvent(new Event(evento)) },
    get ventana() { return [estilo.get('--chat-arriba'), estilo.get('--chat-alto'), [...clases].join(' ')] },
  }
}
prueba('con el teclado abierto la ventana ocupa justo lo que queda a la vista, y al cerrarlo vuelve a su sitio', () => {
  const t = iphone(660)
  assert.deepEqual(t.ventana, ['0px', '660px', ''])
  t.pasa('resize', { height: 386 })                       // sale el teclado
  t.pasa('scroll', { offsetTop: 274 })                    // y el iPhone empuja la página: la cabecera no puede irse con ella
  assert.deepEqual(t.ventana, ['274px', '386px', 'con-teclado'])
  t.pasa('scroll', { offsetTop: 120 })
  assert.deepEqual(t.ventana, ['120px', '386px', 'con-teclado'])
  t.pasa('resize', { height: 660, offsetTop: 0 })         // se cierra
  assert.deepEqual(t.ventana, ['0px', '660px', ''])
  t.pasa('resize', { height: 600 })                       // la barra del navegador no es un teclado
  assert.deepEqual(t.ventana, ['0px', '600px', ''])
})
prueba('con el móvil tumbado se queda en lo imprescindible, y al ampliar con los dedos o cerrar el chat no deja restos', () => {
  const t = iphone(340)
  t.pasa('resize', { height: 140, offsetTop: 200 })
  assert.deepEqual(t.ventana, ['200px', '140px', 'con-teclado con-poco-sitio'])
  t.pasa('resize', { height: 70, scale: 2 })
  assert.deepEqual(t.ventana, [undefined, undefined, ''])
  t.pasa('resize', { height: 140, scale: 1 })
  t.suelta()
  assert.deepEqual(t.ventana, [undefined, undefined, ''])
  t.pasa('resize', { height: 100 })
  assert.deepEqual(t.ventana, [undefined, undefined, ''])
})
prueba('la ventana usa esas medidas y esconde la página de detrás', () => {
  const css = lee('chat/chat.css')
  assert.match(css, /\.chat \{ inset: var\(--chat-arriba, 0px\) 0 auto;[^}]*height: var\(--chat-alto, 100dvh\)/)
  assert.match(css, /\.chat-entero body > :not\(\.chat\) \{ visibility: hidden; \}/)
  assert.match(lee('chat/ventana.js'), /sueltaTeclado = sigueTeclado\(chat\)/)
  // El tamaño «móvil» es el mismo en el código y en los estilos
  const movil = lee('chat/ventana.js').match(/const movil = matchMedia\('(.+?)'\)/)[1]
  assert.ok(css.includes(`@media ${movil} {`), movil)
})

if (fallos) { console.log(`${fallos} pruebas han fallado.`); process.exit(1) }
console.log(`Todo bien. ${preguntas.length} preguntas.`)

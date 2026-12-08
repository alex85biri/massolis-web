// Prueba del servicio de formularios sin Google ni correos: node _servicio-presupuesto/prueba.mjs
// Simula lo que usa de Apps Script (caché que caduca, propiedades, candado, reloj y correo) y comprueba los topes.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import vm from 'node:vm'
import assert from 'node:assert/strict'

const codigo = readFileSync(new URL('./Codigo.gs', import.meta.url), 'utf8')

const MINUTO = 60_000
const HORA = 60 * MINUTO

function servicio({ empieza = '2026-11-29T10:00:00Z', falla = false } = {}) {
  const cache = new Map()
  const props = new Map()
  const estado = { correos: [], candado: false, fallaCorreo: falla, ahora: Date.parse(empieza), fallaCache: false, fallaLeerProps: false, fallaEscribirProps: false, props }
  const conCandado = () => { if (!estado.candado) throw new assert.AssertionError({ message: 'contador tocado sin candado' }) }
  const ctx = {
    console: { error() {} },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ t, setMimeType() { return this } }) },
    CacheService: { getScriptCache: () => {
      if (estado.fallaCache) throw new Error('caché no disponible')
      return {
        get(k) { conCandado(); const x = cache.get(k); return x && x.hasta > estado.ahora ? x.v : null },
        put(k, v, dura) {
          conCandado()
          // Lo mismo que Apps Script: como mucho 6 horas.
          assert.ok(dura >= 1 && dura <= 21600, 'caducidad fuera de lo que admite CacheService')
          cache.set(k, { v, hasta: estado.ahora + dura * 1000 })
        },
        remove: (k) => cache.delete(k),
      }
    } },
    PropertiesService: { getScriptProperties: () => ({
      getProperty(k) { conCandado(); if (estado.fallaLeerProps) throw new Error('propiedades no disponibles'); return props.get(k) ?? null },
      setProperty(k, v) { conCandado(); if (estado.fallaEscribirProps) throw new Error('propiedades no disponibles'); assert.equal(typeof v, 'string'); props.set(k, v) },
    }) },
    LockService: { getScriptLock: () => ({ tryLock() { if (estado.candado) return false; estado.candado = true; return true }, releaseLock() { estado.candado = false } }) },
    Utilities: {
      formatDate: (_d, _z, f) => { const t = new Date(estado.ahora).toISOString().replace(/[-T]/g, ''); return f === 'yyyyMMdd' ? t.slice(0, 8) : t.slice(0, 10) },
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (_a, s) => [...createHash('sha256').update(s).digest()].map((b) => (b > 127 ? b - 256 : b)),
    },
    MailApp: { sendEmail(c) { if (estado.fallaCorreo) throw new Error('sin correo'); estado.correos.push(c) } },
  }
  vm.createContext(ctx)
  vm.runInContext(codigo, ctx)
  const crudo = (contents) => JSON.parse(ctx.doPost({ postData: { contents } }).t)
  return { estado, crudo, enviar: (d) => crudo(JSON.stringify(d)), pasan: (ms) => (estado.ahora += ms) }
}

const presupuesto = (n, extra = {}) => ({ plan: '01M', nombre: 'Persona ' + n, email: `p${n}@ejemplo.test`, telefono: '', direccion: 'Calle Inventada 1, 41000', mensaje: '', privacidad: true, ...extra })
const opinion = (n, extra = {}) => ({ tipo: 'opinion', nombre: 'Persona ' + n, email: `o${n}@ejemplo.test`, texto: 'Todo muy limpio, gracias', estrellas: 5, privacidad: true, ...extra })
let fallos = 0
const prueba = (nombre, fn) => {
  try { fn(); console.log('✓ ' + nombre) } catch (e) { fallos++; console.log('✗ ' + nombre + ' · ' + String(e.message).split('\n')[0]) }
}

prueba('agotar las opiniones no bloquea los presupuestos, ni al revés', () => {
  const s = servicio()
  const r = Array.from({ length: 40 }, (_, i) => s.enviar(opinion(i)))
  assert.equal(r.filter((x) => x.ok).length, 10)
  assert.deepEqual(r[39], { ok: false, error: 'limite' })
  assert.equal(s.enviar(presupuesto(1)).ok, true)
  const p = Array.from({ length: 60 }, (_, i) => s.enviar(presupuesto(100 + i)))
  assert.equal(p.filter((x) => x.ok).length, 29)
})
prueba('los contadores solo se tocan con el candado, y se suelta siempre', () => {
  const s = servicio()
  s.enviar(presupuesto(1))
  assert.equal(s.estado.candado, false)
  s.estado.candado = true // otro envío lo tiene: no se cuela
  assert.deepEqual(s.enviar(presupuesto(2)), { ok: false, error: 'limite' })
  assert.equal(s.estado.correos.length, 1)
})
prueba('el mismo formulario dos veces llega una sola vez', () => {
  const s = servicio()
  assert.equal(s.enviar(presupuesto(1)).ok, true)
  assert.equal(s.enviar(presupuesto(1)).ok, true)
  assert.equal(s.enviar(opinion(1)).ok, true)
  assert.equal(s.enviar(opinion(1)).ok, true)
  assert.equal(s.estado.correos.length, 2)
})
prueba('una sola persona no gasta el cupo de todas', () => {
  const s = servicio()
  const r = Array.from({ length: 10 }, (_, i) => s.enviar(presupuesto(1, { mensaje: 'n' + i })))
  assert.equal(r.filter((x) => x.ok).length, 4)
  const t = Array.from({ length: 10 }, (_, i) => s.enviar(presupuesto(i + 50, { email: '', telefono: i % 2 ? '600 000 000' : '600000000', mensaje: 't' + i })))
  assert.equal(t.filter((x) => x.ok).length, 4)
  assert.equal(s.enviar(presupuesto(99)).ok, true)
})
prueba('a la hora siguiente se vuelve a poder', () => {
  const s = servicio()
  for (let i = 0; i < 12; i++) s.enviar(opinion(i))
  s.pasan(HORA)
  assert.equal(s.enviar(opinion(50)).ok, true)
})
prueba('si el correo falla, el mismo envío se puede repetir', () => {
  const s = servicio({ falla: true })
  assert.deepEqual(s.enviar(presupuesto(1)), { ok: false, error: 'envio' })
  s.estado.fallaCorreo = false
  assert.equal(s.enviar(presupuesto(1)).ok, true)
  assert.equal(s.estado.correos.length, 1)
})
prueba('lo que no es un formulario se rechaza sin fallar', () => {
  const s = servicio()
  for (const c of ['null', '3', '"hola"', '[]', '[{"nombre":"x"}]', 'no es json', '', JSON.stringify(presupuesto(1, { mensaje: 'x'.repeat(30000) }))]) assert.deepEqual(s.crudo(c), { ok: false, error: 'datos' })
  assert.equal(s.enviar(presupuesto(1, { privacidad: 'true' })).error, 'faltan')
  assert.equal(s.estado.correos.length, 0)
})
prueba('el asunto va en una línea y el contenido escapado', () => {
  const s = servicio()
  s.enviar(presupuesto(1, { nombre: 'Ana\r\nBcc: otra@ejemplo.test', mensaje: '<script>x</script>' }))
  assert.ok(!/[\r\n]/.test(s.estado.correos[0].subject))
  assert.ok(!s.estado.correos[0].htmlBody.includes('<script>'))
})
prueba('la solicitud llega como lista de espera, con la letra de la marca', () => {
  const s = servicio()
  s.enviar(presupuesto(1))
  const c = s.estado.correos[0]
  assert.ok(c.subject.startsWith('Lista de espera · '))
  assert.ok(c.body.includes('lista de espera') && c.htmlBody.includes('lista de espera'))
  assert.ok(c.htmlBody.includes('Plus Jakarta Sans') && !c.htmlBody.includes('#DCE3F0'))
})
prueba('el campo trampa sigue descartando sin avisar', () => {
  const s = servicio()
  assert.deepEqual(s.enviar(presupuesto(1, { web: 'x' })), { ok: true })
  assert.equal(s.estado.correos.length, 0)
})

// ── Tope diario: dura todo el día UTC, con la caché caducando y el reloj avanzando.
const DIA = [['presupuestos', presupuesto, 150], ['opiniones', opinion, 40]]
for (const [nombre, hacer, tope] of DIA) {
  prueba(`${nombre}: un envío por minuto durante 24 horas no pasa de ${tope}`, () => {
    const s = servicio({ empieza: '2026-11-29T00:00:00Z' })
    for (let i = 0; i < 24 * 60; i++) { s.enviar(hacer(i)); s.pasan(MINUTO) }
    assert.equal(s.estado.correos.length, tope)
  })
  prueba(`${nombre}: un rato largo sin envíos no pone el contador a cero`, () => {
    const s = servicio({ empieza: '2026-11-29T00:00:00Z' })
    let n = 0
    // Tandas de 3 horas separadas por 7 sin nadie: más que lo que dura la caché.
    for (const _ of [1, 2, 3]) { for (let i = 0; i < 180; i++) { s.enviar(hacer(n++)); s.pasan(MINUTO) } s.pasan(4 * HORA) }
    const deLaPrimeraTanda = s.estado.correos.length
    assert.ok(deLaPrimeraTanda <= tope, `${deLaPrimeraTanda} envíos`)
  })
  prueba(`${nombre}: agotado el día, al siguiente se puede volver a enviar, y otra vez hasta ${tope}`, () => {
    const s = servicio({ empieza: '2026-11-29T00:00:00Z' })
    for (let i = 0; i < 24 * 60; i++) { s.enviar(hacer(i)); s.pasan(MINUTO) }
    assert.equal(s.estado.correos.length, tope)
    for (let i = 0; i < 24 * 60; i++) { if (i === 0) assert.equal(s.enviar(hacer(5000)).ok, true); else s.enviar(hacer(5000 + i)); s.pasan(MINUTO) }
    assert.equal(s.estado.correos.length, 2 * tope)
  })
}
prueba('el tope diario de opiniones no gasta el de presupuestos', () => {
  const s = servicio({ empieza: '2026-11-29T00:00:00Z' })
  for (let i = 0; i < 12 * 60; i++) { s.enviar(opinion(i)); s.pasan(MINUTO) }
  assert.deepEqual(s.enviar(opinion(9999)), { ok: false, error: 'limite' })
  assert.equal(s.enviar(presupuesto(1)).ok, true)
})
prueba('lo que se guarda del día son solo una fecha y dos números, y no crece', () => {
  const s = servicio({ empieza: '2026-11-20T10:00:00Z' })
  for (let i = 0; i < 10; i++) { s.enviar(presupuesto(i)); s.enviar(opinion(i)); s.pasan(24 * HORA) }
  assert.equal(s.estado.props.size, 1)
  assert.deepEqual(Object.values(JSON.parse([...s.estado.props.values()][0])), ['20261129', 1, 1])
})

// ── Si falla un contador: no se pierde un presupuesto, y el otro sigue poniendo límite.
prueba('sin poder leer o escribir el contador del día, se acepta y manda el tope por hora', () => {
  for (const fallo of ['fallaLeerProps', 'fallaEscribirProps']) {
    const s = servicio()
    s.estado[fallo] = true
    const r = Array.from({ length: 60 }, (_, i) => s.enviar(presupuesto(i)))
    assert.equal(r[0].ok, true)
    assert.equal(r.filter((x) => x.ok).length, 30)
  }
})
prueba('un fallo suelto al leer el contador del día no lo pone a cero', () => {
  const s = servicio({ empieza: '2026-11-29T00:00:00Z' })
  for (let i = 0; i < 24 * 60; i++) { s.estado.fallaLeerProps = i % 97 === 0; s.enviar(presupuesto(i)); s.pasan(MINUTO) }
  // Los 15 momentos en que no se pudo leer se aceptan sin contar (los limita el tope por hora); el resto sigue en 150.
  assert.ok(s.estado.correos.length >= 150 && s.estado.correos.length <= 165, `${s.estado.correos.length} envíos`)
})
prueba('con el contador del día estropeado, empieza de nuevo y se arregla solo', () => {
  for (const malo of ['no es json', 'null', '[]', '7', '{"fecha":"20261129","presupuesto":"muchos"}', '{"fecha":"20261129","presupuesto":-5}']) {
    const s = servicio({ empieza: '2026-11-29T10:00:00Z' })
    s.enviar(presupuesto(1))
    const clave = [...s.estado.props.keys()][0]
    s.estado.props.set(clave, malo)
    assert.equal(s.enviar(presupuesto(2)).ok, true, malo)
    assert.deepEqual(JSON.parse(s.estado.props.get(clave)).presupuesto, 1, malo)
  }
})
prueba('sin caché, se acepta y manda el tope del día', () => {
  const s = servicio({ empieza: '2026-11-29T00:00:00Z' })
  s.estado.fallaCache = true
  for (let i = 0; i < 400; i++) { s.enviar(presupuesto(i)); s.pasan(MINUTO) }
  assert.equal(s.estado.correos.length, 150)
})
prueba('si no se puede apuntar en ningún contador, no se deja la puerta abierta', () => {
  for (const fallo of ['fallaLeerProps', 'fallaEscribirProps']) {
    const s = servicio()
    s.estado.fallaCache = true
    s.estado[fallo] = true
    assert.deepEqual(s.enviar(presupuesto(1)), { ok: false, error: 'limite' })
    assert.equal(s.estado.candado, false)
    // En cuanto vuelve uno, se puede enviar.
    s.estado[fallo] = false
    assert.equal(s.enviar(presupuesto(1)).ok, true)
  }
})
prueba('si falla el correo y también la caché, responde con el error de siempre', () => {
  const s = servicio({ falla: true })
  s.estado.fallaCache = true
  assert.deepEqual(s.enviar(presupuesto(1)), { ok: false, error: 'envio' })
  assert.deepEqual(s.enviar(opinion(1)), { ok: false, error: 'envio' })
})

if (fallos) { console.log(`${fallos} pruebas han fallado.`); process.exit(1) }
console.log('Todo bien.')

// Prueba del servicio de formularios sin Google ni correos: node _servicio-presupuesto/prueba.mjs
// Simula lo que usa de Apps Script (caché, candado y correo) y comprueba los topes.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import vm from 'node:vm'
import assert from 'node:assert/strict'

const codigo = readFileSync(new URL('./Codigo.gs', import.meta.url), 'utf8')

function servicio({ hora = '2026112910', falla = false } = {}) {
  const cache = new Map()
  const estado = { correos: [], candado: false, fallaCorreo: falla, hora }
  const ctx = {
    console: { error() {} },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ t, setMimeType() { return this } }) },
    CacheService: { getScriptCache: () => ({
      get(k) { if (!estado.candado && !k.startsWith('r-')) throw new Error('contador leído sin candado'); return cache.get(k) ?? null },
      put(k, v) { if (!estado.candado) throw new Error('contador escrito sin candado'); cache.set(k, v) },
      remove: (k) => cache.delete(k),
    }) },
    LockService: { getScriptLock: () => ({ tryLock() { if (estado.candado) return false; estado.candado = true; return true }, releaseLock() { estado.candado = false } }) },
    Utilities: {
      formatDate: (_d, _z, f) => (f === 'yyyyMMdd' ? estado.hora.slice(0, 8) : estado.hora),
      DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (_a, s) => [...createHash('sha256').update(s).digest()].map((b) => (b > 127 ? b - 256 : b)),
    },
    MailApp: { sendEmail(c) { if (estado.fallaCorreo) throw new Error('sin correo'); estado.correos.push(c) } },
  }
  vm.createContext(ctx)
  vm.runInContext(codigo, ctx)
  const crudo = (contents) => JSON.parse(ctx.doPost({ postData: { contents } }).t)
  return { estado, crudo, enviar: (d) => crudo(JSON.stringify(d)) }
}

const presupuesto = (n, extra = {}) => ({ plan: '01M', nombre: 'Persona ' + n, email: `p${n}@ejemplo.test`, telefono: '', direccion: 'Calle Inventada 1, 41000', mensaje: '', privacidad: true, ...extra })
const opinion = (n, extra = {}) => ({ tipo: 'opinion', nombre: 'Persona ' + n, email: `o${n}@ejemplo.test`, texto: 'Todo muy limpio, gracias', estrellas: 5, privacidad: true, ...extra })
const prueba = (nombre, fn) => { fn(); console.log('✓ ' + nombre) }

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
  s.estado.hora = '2026112911'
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
prueba('el campo trampa sigue descartando sin avisar', () => {
  const s = servicio()
  assert.deepEqual(s.enviar(presupuesto(1, { web: 'x' })), { ok: true })
  assert.equal(s.estado.correos.length, 0)
})

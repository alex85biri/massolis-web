// Busca la respuesta que mejor encaja con lo que alguien escribe: sin tildes, con plurales y tolerando faltas.
// No usa inteligencia artificial ni se conecta con nadie: compara palabras con las «claves» de preguntas.js.
import { preguntas, sinRespuesta } from './preguntas.js'

// Palabras que no distinguen una pregunta de otra
const VACIAS = new Set(('a al ante algo alguna algun asi aun bien como con cosa cual cuales cuando cuanta cuantas cuanto cuantos de del desde donde e el ella en entre era eres es esa ese eso esta estan este esto estoy ' +
  'favor fue ha haceis hacer haces hacen hago han hasta hay haya he hola la las le les lo los mas me mi mis mucho muy nada ni no nos nosotros o os otra otro para pero poco por porque ' +
  'podeis poder podria puede pueden puedo pues que queria quiero quisiera se sea ser si sin sobre solo sois son soy su sus tambien te teneis tener tengo ti tiene tienen todo todos tu tus ' +
  'un una unas uno unos usted ustedes va vais vale venir venis ver vosotros voy y ya yo buenas buenos dias tardes noches necesito saber gustaria ' +
  'limpia limpiais limpiar limpieza limpiezas limpio casa casas piso pisos hogar vivienda').split(' '))

const FINALES = ['aciones', 'acion', 'mente', 'iendo', 'ando', 'ais', 'eis', 'ar', 'er', 'ir', 'an', 'en', 'as', 'es', 'os', 'a', 'e', 'o', 's']

export const normaliza = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9@]+/g, ' ').trim()

// «planchas», «planchar» y «plancháis» se quedan en «planch»
const raiz = p => {
  for (const f of FINALES) if (p.endsWith(f) && p.length - f.length >= 4) return p.slice(0, -f.length)
  return p
}
const VACIAS_RAIZ = new Set([...VACIAS].map(raiz))
const palabras = t => normaliza(t).split(' ').filter(Boolean)

// Letras de diferencia entre dos palabras; cambiar dos de sitio («ozno») cuenta como una
export function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 0; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}

// Las claves se comparan ya reducidas a su raíz y sin repetir; el propio texto de la pregunta cuenta como una más
const prepara = lista => lista.map(x => {
  const claves = new Map()
  for (const c of [...x.claves, x.pregunta || []].flat()) {
    const trozos = palabras(c).map(raiz)
    claves.set(trozos.join(' '), { trozos, floja: c.startsWith('~') })
  }
  return { id: x.id, claves: [...claves.values()] }
})
const CON = prepara(preguntas)
const SIN = prepara(sinRespuesta)
const VOCABULARIO = [...new Set([...CON, ...SIN].flatMap(x => x.claves.flatMap(c => c.trozos)))]
const CONOCIDAS = new Set([...VOCABULARIO, ...VACIAS_RAIZ])

// Faltas que suenan igual: «ovra», «orno», «planxa», «kuanto»
const suena = p => p.replace(/h/g, '').replace(/v/g, 'b').replace(/z/g, 's').replace(/qu|k/g, 'c').replace(/ll/g, 'y').replace(/x/g, 'c').replace(/ch/g, 'c').replace(/[aeo]s?$/, '')

// Una palabra mal escrita se cambia por la más parecida de las que conocemos, si se parece mucho
function corrige(p) {
  if (CONOCIDAS.has(p) || p.length < 4 || /\d/.test(p)) return p
  const margen = p.length >= 8 ? 2 : 1
  let mejor = p, menos = margen + 1
  for (const v of VOCABULARIO) {
    if (v.length < 4 || Math.abs(v.length - p.length) > margen || (p.length < 5 && suena(p) !== suena(v) && [...p].sort().join() !== [...v].sort().join())) continue
    const n = suena(p) === suena(v) ? 0 : distancia(p, v)
    if (n < menos) { menos = n; mejor = v }
  }
  return mejor
}

const contiene = (frase, trozo) => frase.some((_, i) => trozo.every((p, j) => frase[i + j] === p))

// Una frase entera pesa más que una palabra suelta: «fin de obra» gana a «obra».
// Si todas sus palabras son corrientes («cómo limpiáis»), pesa menos que una palabra concreta («suelos»).
// Una frase con varias palabras importantes («ozono mascotas») vale aunque vayan separadas, pero menos.
function puntos(dicho, claves) {
  let total = 0
  for (const { trozos: c, floja } of claves) {
    if (c.length === 1) { if (dicho.includes(c[0])) total += floja ? 1 : 2; continue }
    const fuertes = c.filter(p => !VACIAS_RAIZ.has(p))
    if (contiene(dicho, c)) { total += fuertes.length ? 2 + c.length : 1 + c.length / 4; continue }
    if (fuertes.length > 1 && fuertes.every(p => dicho.includes(p))) total += 1 + fuertes.length
  }
  return total
}

const ordena = (dicho, lista) => lista.map(x => ({ id: x.id, n: puntos(dicho, x.claves) })).filter(x => x.n > 0).sort((a, b) => b.n - a.n)

/**
 * Devuelve { tipo, id?, otras? }:
 *   respuesta     hay una pregunta que encaja; «otras» son las que también podrían ser
 *   sinRespuesta  sabemos de qué habla, pero la web no lo cuenta
 *   hola · gracias · adios
 *   nada          no encaja nada
 */
export function busca(texto) {
  const limpio = normaliza(texto)
  const dicho = palabras(texto).map(raiz).map(corrige)
  const si = ordena(dicho, CON)
  const no = ordena(dicho, SIN)
  // Ante la duda, mejor decir que no lo sabemos que contestar otra cosa
  if (no.length && (!si.length || no[0].n >= si[0].n)) return { tipo: 'sinRespuesta', id: no[0].id }
  if (si.length) return { tipo: 'respuesta', id: si[0].id, otras: si.slice(1).filter(x => x.n >= si[0].n * 0.6).slice(0, 2).map(x => x.id) }
  if (/\b(gracias|genial|perfecto|estupendo)\b/.test(limpio)) return { tipo: 'gracias' }
  if (/\b(adios|hasta luego|hasta pronto|chao)\b/.test(limpio)) return { tipo: 'adios' }
  if (/^(hola|buenas|buenos dias|buen dia|hey|ola)\b/.test(limpio)) return { tipo: 'hola' }
  return { tipo: 'nada' }
}

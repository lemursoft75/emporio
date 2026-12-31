// Modo de clase: el docente arma una actividad, la comparte como código y compara los resultados del grupo.
import * as D from './datos'
import * as M from './motor'
import { oeeTotal } from './industrial'
import type { Estado } from './motor'
import { MODOS, type Modo } from './asesor'

export interface Actividad { /** semilla: mismo mapa y mismos eventos para todos */ s: number; ci: string; /** parte del capital que es propia */ propio: number; meses: number; modo: Modo; titulo: string; nota: string; /** primer negocio; sin él, una tienda */ negocio?: 'taller' }
export interface EnClase extends Omit<Actividad, 'ci' | 'propio' | 'modo'> { /** identifica la actividad */ id: string; /** identifica esta partida entre las del grupo */ alumno: string; intento: number; /** dinero propio al empezar */ puso: number; fin?: 'tiempo' | 'quiebra' }
export interface Resultado { id: string; nombre: string; empresa: string; /** de la partida */ clave: string; intento: number; mes: number; quebro: boolean; patrimonio: number; utilidad: number; ventas: number; deuda: number; ahorro: number; tiendas: number; gente: number; puso: number; /** solo si tiene actividad industrial; `oee` es la eficiencia del último año, en % */ talleres?: number; fabricas?: number; oee?: number }
export const DURACIONES = [6, 12, 24, 36, 60, 96]
export const LARGO = { titulo: 60, nota: 300, nombre: 80 }

// ---------- Códigos ----------
const huella = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36).toUpperCase().padStart(7, '0') }
const empaca = (m: string, x: unknown) => { const t = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(x)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `${m}.${t}.${huella(t).slice(-4)}` }
function abre(m: string, c: string): unknown[] | null {
  const [a, t, h] = c.split('.'); if (a !== m || !t || huella(t).slice(-4) !== h) return null
  try { const x = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), k => k.charCodeAt(0)))); return Array.isArray(x) ? x : null } catch { return null }
}
/** Encuentra códigos dentro de un mensaje, aunque venga cortado en renglones. */
const busca = (m: string, t: string) => t.match(new RegExp(`${m}\\.[\\w-]+\\.[0-9A-Z]{4}`, 'g')) ?? t.replace(/\s+/g, '').match(new RegExp(`${m}\\.[\\w-]+\\.[0-9A-Z]{4}`, 'g')) ?? []
const texto = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '')
const cifra = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)

export const codigo = (a: Actividad) => empaca('EMPC', [a.s, a.ci, a.propio, a.meses, a.modo, texto(a.titulo, LARGO.titulo), texto(a.nota, LARGO.nota), ...(a.negocio ? [a.negocio] : [])])
export function leer(t: string): Actividad | null {
  for (const c of busca('EMPC', t)) {
    const x = abre('EMPC', c); if (!x) continue
    const [s, ci, propio, meses, modo, titulo, nota, negocio] = x
    if (!Number.isInteger(s) || !D.CIUDADES.some(q => q.id === ci) || !D.ORIGEN.some(q => q.propio === propio) || !DURACIONES.includes(meses as number) || !MODOS.some(q => q.id === modo) || (negocio !== undefined && negocio !== 'taller')) continue
    return { s: s as number, ci: ci as string, propio: propio as number, meses: meses as number, modo: modo as Modo, titulo: texto(titulo, LARGO.titulo) || 'Actividad', nota: texto(nota, LARGO.nota), ...(negocio ? { negocio: 'taller' as const } : {}) }
  }
  return null
}
export const idDe = (a: Actividad) => huella(codigo(a))
/** La misma plaza con el otro negocio: para que medio grupo lleve una tienda y medio un taller. */
export const gemela = (a: Actividad): Actividad => { const { negocio, ...b } = a; return negocio ? b : { ...b, negocio: 'taller' } }
export const duracion = (m: number) => (m < 12 ? `${m} meses` : m === 12 ? '1 año' : `${m / 12} años`)

// ---------- Partida ----------
export function empezar(a: Actividad, nombre: string, director: string, foto: number, intento: number, alumno: string): Estado {
  const g = M.nuevaPartida(a.ci, nombre, a.s, director, foto, a.propio); g.modo = a.modo; if (a.negocio) M.empezarTaller(g)
  g.clase = { id: idDe(a), s: a.s, titulo: a.titulo, nota: a.nota, meses: a.meses, alumno, intento, puso: g.co[0].capital, ...(a.negocio ? { negocio: a.negocio } : {}) }; return g
}
/** Inflación, clima y sucesos del mes salen de la actividad y no de lo que hizo cada quien. */
export function comun<T>(g: Estado, k: number, f: () => T): T {
  if (!g.clase) return f()
  const antes = g.semilla; g.semilla = Math.imul(g.clase.s ^ Math.imul(Math.floor(g.dia / 30) + 1, 0x9e3779b1), 0x85ebca6b) ^ Math.imul(k + 1, 0xc2b2ae35)
  try { return f() } finally { g.semilla = antes }
}
export function revisar(g: Estado) { const c = g.clase; if (c && !c.fin) { if (g.fin) c.fin = 'quiebra'; else if (g.dia >= c.meses * 30) c.fin = 'tiempo' } }
export const claveAlumno = (g: Estado) => huella(g.clase!.id + g.clase!.alumno)

// ---------- Resultados ----------
export function resultado(g: Estado, nombre: string): Resultado {
  const c = g.co[0], b = M.balance(g, 0), r = Math.round, n = (t: D.Tipo) => g.emp.filter(e => e.co === 0 && e.tipo === t).length, talleres = n('taller'), fabricas = n('fabrica')
  return { id: g.clase!.id, nombre: texto(nombre, LARGO.nombre) || g.rh.dir.nombre, empresa: c.nombre, clave: claveAlumno(g), intento: g.clase!.intento, mes: Math.floor(g.dia / 30), quebro: !!g.fin, patrimonio: r(b.patrimonio), utilidad: r(c.hist.reduce((a, m) => a + m.neta, 0) + M.neta(c.l)), ventas: r(c.hist.reduce((a, m) => a + m.l.ventas, 0) + c.l.ventas), deuda: r(b.deuda), ahorro: r(g.rh.dir.ahorro), tiendas: M.tiendasDe(g, 0).length, gente: g.rh.gente.length, puso: r(g.clase!.puso), ...(talleres + fabricas ? { talleres, fabricas, oee: r(oeeTotal(g) * 100) } : {}) }
}
const CAMPOS = ['id', 'nombre', 'empresa', 'clave', 'intento', 'mes', 'quebro', 'patrimonio', 'utilidad', 'ventas', 'deuda', 'ahorro', 'tiendas', 'gente', 'puso'] as const, INDUSTRIA = ['talleres', 'fabricas', 'oee'] as const
export const codigoResultado = (r: Resultado) => empaca('EMPR', [...CAMPOS.map(k => (k === 'quebro' ? +r.quebro : r[k])), ...(r.talleres === undefined ? [] : INDUSTRIA.map(k => r[k] ?? 0))])
/** Lee todos los códigos de resultado que haya en un texto pegado. */
export function leerResultados(t: string): { bien: Resultado[]; mal: number } {
  const bien: Resultado[] = []; let mal = 0
  for (const c of busca('EMPR', t)) {
    const x = abre('EMPR', c), n = x?.slice(4).map(cifra)
    if (!x || (x.length !== CAMPOS.length && x.length !== CAMPOS.length + INDUSTRIA.length) || n!.includes(null) || !/^[0-9A-Z]{7}$/.test(String(x[0])) || !/^[0-9A-Z]{7}$/.test(String(x[3])) || !texto(x[1], 1)) { mal++; continue }
    const [intento, mes, quebro, patrimonio, utilidad, ventas, deuda, ahorro, tiendas, gente, puso, talleres, fabricas, oee] = n as number[]
    bien.push({ id: x[0] as string, nombre: texto(x[1], LARGO.nombre), empresa: texto(x[2], 40), clave: x[3] as string, intento, mes, quebro: !!quebro, patrimonio, utilidad, ventas, deuda, ahorro, tiendas, gente, puso, ...(talleres === undefined ? {} : { talleres, fabricas, oee }) })
  }
  return { bien, mal }
}
/** Junta resultados: de la misma persona y partida queda el más avanzado. */
export function juntar(a: Resultado[], b: Resultado[]) {
  const m = new Map<string, Resultado>(); for (const r of [...a, ...b]) { const k = `${r.id}·${r.clave}·${r.nombre.toLowerCase()}`, v = m.get(k); if (!v || r.mes >= v.mes) m.set(k, r) } return [...m.values()]
}
/** Otra persona que entregó la misma partida. */
export const repetida = (r: Resultado, l: Resultado[]) => l.find(q => q !== r && q.clave === r.clave && q.id === r.id)
export const margen = (r: Resultado) => (r.ventas > 0 ? r.utilidad / r.ventas : 0)
export const ORDEN = { patrimonio: 'Patrimonio', utilidad: 'Utilidad acumulada', margen: 'Margen neto', ventas: 'Ventas' } as const
export type Orden = keyof typeof ORDEN
export const valorDe = (r: Resultado, o: Orden) => (o === 'margen' ? margen(r) : r[o])
export const mediana = (v: number[]) => { const s = [...v].sort((a, b) => a - b), n = s.length; return n ? (s[(n - 1) >> 1] + s[n >> 1]) / 2 : 0 }
/** Tabla para hoja de cálculo. Un nombre que parezca fórmula queda como texto. */
export function tabla(l: Resultado[], sep: string) {
  const c = (v: string | number) => { if (typeof v === 'number') return String(v); const s = (/^[=+\-@\t]/.test(v) ? "'" : '') + v.replace(/[\t\r\n]+/g, ' '); return sep === ',' && /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  return [['Nombre', 'Empresa', 'Intento', 'Meses', 'Quebró', 'Patrimonio', 'Utilidad acumulada', 'Ventas', 'Margen neto %', 'Deuda', 'Ahorros personales', 'Tiendas', 'Talleres', 'Fábricas', 'OEE del último año %', 'Personal', 'Capital propio inicial', 'Clave de partida', 'Actividad', 'Observación'],
    ...l.map(r => [r.nombre, r.empresa, r.intento, r.mes, r.quebro ? 'Sí' : 'No', r.patrimonio, r.utilidad, r.ventas, Math.round(margen(r) * 1000) / 10, r.deuda, r.ahorro, r.tiendas, r.talleres ?? 0, r.fabricas ?? 0, r.oee || '', r.gente, r.puso, r.clave, r.id, repetida(r, l) ? 'Misma partida que otra persona' : ''])].map(f => f.map(c).join(sep)).join('\r\n')
}

// ---------- Actividades listas ----------
export type Plan = Omit<Actividad, 's'>
/** `sigue`, `una` y `crece`: patrimonio final, en miles, de 8 partidas simuladas por estilo de juego. */
export interface Lista extends Plan { concepto: string; preguntas: string[]; sigue: [number, number]; una: [number, number]; crece?: [number, number]; /** con las mejoras de ingeniería aplicadas */ mejora?: [number, number] }
export const LISTAS: Lista[] = [
  { titulo: 'Práctica 1: ¿cuánto vender para no perder?', ci: 'merida', propio: 1, meses: 12, modo: 'aprendiz', concepto: 'Punto de equilibrio', nota: 'Abre una tienda y mantenla con ganancias un año. En Finanzas, Análisis, sigue tu punto de equilibrio cada mes. Entrega tu resultado y tu reporte en PDF.',
    preguntas: ['¿Cuál fue tu punto de equilibrio, y cuánto vendiste arriba o abajo de él?', '¿Qué gasto fijo lo movió más?', 'Si subes tus precios 5 %, ¿qué pasa con el punto de equilibrio y con tus ventas?'], sigue: [600, 680], una: [790, 870] },
  { titulo: 'Práctica 2: crecer con dinero prestado', ci: 'merida', propio: 0.5, meses: 36, modo: 'intermedio', concepto: 'Endeudamiento y liquidez', nota: 'Empiezas con la mitad del dinero prestado. Decide si pagas pronto, ahorras o abres otra tienda. Vigila tu liquidez y tu endeudamiento. Entrega tu resultado y tu reporte en PDF.',
    preguntas: ['¿Cuánto pagaste de intereses, y qué ganaste con ese dinero?', '¿En qué mes estuvo más baja tu caja, y por qué?', '¿Tu retorno sobre el capital superó la tasa del crédito?'], sigue: [440, 690], una: [1020, 1290], crece: [1240, 1970] },
  { titulo: 'Práctica 3: de tendero a director', ci: 'campeche', propio: 0.5, meses: 60, modo: 'avanzado', concepto: 'Personal, delegación y crecimiento', nota: 'Forma una cadena rentable en cinco años. Cuida el clima laboral, la rotación y tu estrés: decide a quién contratar y qué delegar. Entrega tu resultado y tu reporte en PDF.',
    preguntas: ['¿Cuánto te costaron las salidas de personal?', '¿Qué delegaste, cuándo, y qué cambió después?', '¿Cada tienda nueva mejoró tu margen o solo tus ventas?'], sigue: [650, 870], una: [920, 1350], crece: [1570, 2840] },
  { titulo: 'Industrial 1: diagnóstico de un taller', ci: 'merida', propio: 1, meses: 12, modo: 'aprendiz', negocio: 'taller', concepto: 'OEE, takt y cuello de botella', nota: 'Abre un taller y opéralo un año. Toca tu taller y abre «Ingeniería de la planta» cada tres meses: anota OEE, takt y cuello de botella. Guarda los datos para Excel. Entrega tu resultado y tu reporte en PDF.',
    preguntas: ['¿Cuál fue el cuello de botella de tu taller y qué dato lo demuestra?', 'Descompón tu OEE: ¿qué factor lo baja más, y cómo lo subirías?', '¿Cuánto cuesta hacer una unidad, y conviene más hacerla o comprarla?'], sigue: [540, 750], una: [530, 730], mejora: [590, 770] },
  { titulo: 'Industrial 2: mejora continua', ci: 'campeche', propio: 1, meses: 24, modo: 'intermedio', negocio: 'taller', concepto: 'Ciclo PHVA y costo-beneficio', nota: 'Opera seis meses y registra tus indicadores. Elige una mejora, calcula en cuánto se paga, aplícala y mide otra vez a los cuatro meses. Después decide la siguiente. Entrega tu resultado y tu reporte en PDF.',
    preguntas: ['¿Qué mejora elegiste primero, y por qué esa y no otra?', '¿Cuánto cambió el indicador? ¿Pudo deberse a otra causa?', '¿En cuántos meses se pagó, comparado con lo que calculaste?'], sigue: [750, 970], una: [760, 1030], mejora: [820, 1160] },
  { titulo: 'Industrial 3: ¿conviene una fábrica?', ci: 'merida', propio: 0.5, meses: 60, modo: 'avanzado', negocio: 'taller', concepto: 'Economías de escala, VPN y TIR', nota: 'Haz crecer tu taller cinco años. Antes de terminar, toca un terreno industrial, elige Fábrica y estudia el proyecto con tres niveles de venta. No tienes que construirla: justifica si conviene. Entrega tu resultado y tu reporte en PDF.',
    preguntas: ['¿Qué parte de su capacidad debe vender la fábrica para no perder, y es alcanzable en esa ciudad?', '¿Con qué ventas el VPN pasa de negativo a positivo?', '¿Cómo cambia el costo unitario al producir más, y por qué?'], sigue: [940, 2240], una: [860, 1450], mejora: [1100, 1870] },
]

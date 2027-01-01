// Expediente de cada persona: datos personales e historial de reportes.
// La edad, el estado civil y los hijos son informativos. Los estudios sí cuentan: cambian qué tan rápido se aprende,
// cuánto se pide de sueldo y qué tan bien se llega a un ascenso.
// Los datos salen siempre iguales a partir de quién es la persona; solo se guardan los estudios con los que se contrató.
import type { Caso } from './conflictos'
import type { Estado } from './motor'
import type { Ejecutivo, Empleado, Puesto } from './rh'

export interface Perfil { edad: number; civil: string; hijos: number; educacion: string }
export interface Reporte { dia: number; tit: string; /** qué pasó */ txt: string; /** cómo se resolvió */ res: string; quien: string; /** se levantó un acta */ acta?: boolean; /** además hubo suspensión */ susp?: boolean }
/** Reportes que se conservan por persona. */
export const TOPE = 20

export function serie(clave: string) {
  let h = 2166136261; for (let i = 0; i < clave.length; i++) h = Math.imul(h ^ clave.charCodeAt(i), 16777619)
  return () => { let t = (h = (h + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const elige = (z: number, l: [string, number][]) => { let s = 0; return (l.find(x => z < (s += x[1])) ?? l[l.length - 1])[0] }
const ESTUDIOS: [string, number][] = [['Primaria', 0.06], ['Secundaria', 0.3], ['Preparatoria', 0.36], ['Carrera técnica', 0.16], ['Licenciatura trunca', 0.06], ['Licenciatura', 0.06]]
const ESTUDIOS_DIR: [string, number][] = [['Carrera técnica', 0.12], ['Licenciatura', 0.5], ['Ingeniería', 0.2], ['Maestría', 0.18]]
interface Estudio { /** velocidad para aprender */ ritmo: number; /** sueldo que pide */ pide: number; /** habilidad extra al ascender */ asc: number; /** habilidad que suma un curso de dirección */ curso: number }
const EFECTO: Record<string, Estudio> = {
  Primaria: { ritmo: 0.7, pide: 0.98, asc: 0, curso: 4 }, Secundaria: { ritmo: 0.85, pide: 0.99, asc: 0, curso: 4 }, Preparatoria: { ritmo: 1, pide: 1, asc: 0, curso: 5 },
  'Carrera técnica': { ritmo: 1.2, pide: 1.02, asc: 3, curso: 5 }, 'Licenciatura trunca': { ritmo: 1.2, pide: 1.02, asc: 3, curso: 5 }, Licenciatura: { ritmo: 1.4, pide: 1.04, asc: 6, curso: 6 },
  Ingeniería: { ritmo: 1.4, pide: 1.04, asc: 6, curso: 7 }, Maestría: { ritmo: 1.5, pide: 1.07, asc: 8, curso: 8 },
}
export const efecto = (edu: string) => EFECTO[edu] ?? EFECTO.Preparatoria
/** Estudios de quien pide trabajo. No gasta números al azar de la partida. */
export const estudios = (clave: string, dir = false) => elige(serie(clave)(), dir ? ESTUDIOS_DIR : ESTUDIOS)
/** `p`: puesto, si es de dirección, gerencia o jefatura. */
export function perfil(g: Estado, q: Empleado | Ejecutivo, p?: Puesto): Perfil {
  const z = serie(p ? `${p}·${q.desde}` : `${(q as Empleado).id}·${(q as Empleado).orig ?? q.nombre}`)
  let alta = p ? 30 + z() * 26 : 18 + z() ** 1.6 * 38, educacion = elige(z(), p ? ESTUDIOS_DIR : ESTUDIOS)
  if (q.edu) { educacion = q.edu; if (alta < 23 && educacion.startsWith('Licenciatura')) alta = 23 + (alta - 18) / 2 } else if (alta < 23 && educacion.startsWith('Licenciatura')) educacion = 'Preparatoria'
  const edad = Math.floor(alta + (g.dia - q.desde) / 360)
  const civil = elige(z(), alta < 24 ? [['Soltero(a)', 0.8], ['Unión libre', 0.15], ['Casado(a)', 0.05]] : alta < 35 ? [['Soltero(a)', 0.4], ['Unión libre', 0.25], ['Casado(a)', 0.3], ['Divorciado(a)', 0.05]] : [['Soltero(a)', 0.16], ['Unión libre', 0.17], ['Casado(a)', 0.47], ['Divorciado(a)', 0.15], ['Viudo(a)', 0.05]])
  const solo = civil === 'Soltero(a)', hijos = Math.min(Math.max(0, Math.floor((alta - 18) / 3)), z() < (solo ? 0.8 : 0.25) ? 0 : 1 + Math.floor(z() ** 1.5 * 4))
  return { edad, civil, hijos, educacion }
}

/** Deja el caso en el expediente de quienes participaron. Un simple rumor no se registra. */
export function registrar(g: Estado, c: Caso, tit: string, res: string, quien: string, id: string) {
  if (c.tipo === 'romance' && !c.evid) return
  const susp = id === 'suspender', x: Reporte = { dia: g.dia, tit, txt: c.txt, res, quien, ...(susp || id === 'acta' ? { acta: true } : {}), ...(susp ? { susp } : {}) }
  const j = c.pu && g.rh.ej[c.pu], k = c.pu2 && g.rh.ej[c.pu2]
  for (const q of [...[...g.rh.gente, ...Object.values(g.rh.aux ?? {}).flatMap(l => l ?? [])].filter(q => q.id === c.a || q.id === c.b), ...(j && j.nombre === c.nombre ? [j] : []), ...(k && k.nombre === c.nombre2 ? [k] : [])]) q.hist = [x, ...(q.hist ?? [])].slice(0, TOPE)
}
/** Reportes de la persona, del más nuevo al más viejo. Incluye las actas anteriores a que existiera el expediente. */
export function historial(q: Empleado | Ejecutivo): Reporte[] {
  const l = q.hist ?? [], viejas = ('actas' in q ? q.actas ?? [] : []).filter(d => !l.some(x => x.acta && x.dia === d))
  return [...l, ...viejas.map(dia => ({ dia, tit: 'Acta levantada', txt: '', res: '', quien: '', acta: true }))].sort((a, b) => b.dia - a.dia)
}
/** Partidas anteriores: recupera del historial general lo que mencione a cada persona. */
export function recuperar(g: Estado) {
  for (const q of g.rh.gente) if (!q.hist) {
    const l = g.rh.resueltos.filter(r => r.dia >= q.desde && ['pleito', 'insubordinacion', 'retardo', 'falta', 'romance'].includes(r.tipo) && !r.tit?.startsWith('Rumor') && r.txt.includes(q.nombre))
    q.hist = l.slice(0, TOPE).map(r => ({ dia: r.dia, tit: r.tit ?? 'Reporte', txt: '', res: r.txt, quien: r.quien, ...(q.actas?.includes(r.dia) ? { acta: true } : {}) }))
  }
}

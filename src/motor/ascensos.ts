// Ascensos dentro de un área: quién puede ocupar un puesto de mando sin contratar a alguien de fuera.
import type { Estado } from './motor'
import * as R from './rh'
import type { Puesto } from './rh'
import { cargo, libre, suPuesto, type Persona } from './amor'
import { animo } from './conflictos'
import { anotar, pesos } from './bitacora'

/** Ascender a alguien de casa anima al equipo. */
export const ANIMO = 4
/** Gerencias que dependen de otro departamento. */
const DE: Partial<Record<Puesto, Puesto>> = { auditoria: 'control', mantenimiento: 'finanzas' }
const sueldoEn = (g: Estado, q: Persona, p: Puesto) => Math.max(q.sueldo, R.sueldoMercado(g, p, q.hab))
function alcanza(g: Estado, q: Persona, p: Puesto) {
  const o = suPuesto(g, q), b = R.base(p), n = R.nivel(p)
  if (o) {
    if (o === 'dg' || o === p) return false
    if (p === 'dg') return R.nivel(o) === 0
    if (R.base(o) === b) return n < R.nivel(o)
    return (DE[b] === R.base(o) && n < R.nivel(o)) || (DE[R.base(o)] === b && n === 0)
  }
  if (!('id' in q) || !n) return false
  const ger = R.gerenciaDe(g, q); if (ger) return R.base(ger) === b
  const e = g.emp.find(x => x.id === q.emp); return !!e && q.oficio === 'encargado' && R.areas(e).includes(b)
}
const vacante = (g: Estado, p: Puesto) => !g.rh.ej[p] && (R.disponible(g, p) || R.puedeCrear(g, p))
export const puede = (g: Estado, q: Persona, p: Puesto) => vacante(g, p) && alcanza(g, q, p) && libre(g, q)
export interface Opcion { q: Persona; p: Puesto; cargo: string; sueldo: number; /** el puesto todavía no existe: se crea al ascender */ crea: boolean }
const opcion = (g: Estado, q: Persona, p: Puesto): Opcion => ({ q, p, cargo: cargo(g, q), sueldo: sueldoEn(g, q, p), crea: !R.disponible(g, p) })
/** Gente de casa para un puesto: primero los mandos del área y luego los más hábiles. */
export function paraPuesto(g: Estado, p: Puesto): Opcion[] {
  const mando = (q: Persona) => ('id' in q ? 0 : 1)
  return [...R.ejes(g), ...R.auxiliares(g), ...g.rh.gente].filter(q => puede(g, q, p)).sort((a, b) => mando(b) - mando(a) || b.hab - a.hab).map(q => opcion(g, q, p))
}
/** A qué puestos puede subir esta persona, del más cercano al más alto. */
export function paraPersona(g: Estado, q: Persona): Opcion[] {
  const areas = [...new Set(R.PUESTOS.map(d => d.id).concat(['auditoria', 'mantenimiento'] as Puesto[], g.rh.abiertos.map(R.base)))]
  return [...new Set([...areas.map(a => `jef:${a}` as Puesto), ...areas.map(a => `ger:${a}` as Puesto), ...areas, 'dg' as Puesto])].filter(p => puede(g, q, p)).map(p => opcion(g, q, p))
}
/** Hace el ascenso. Devuelve la ficha nueva de la persona. */
export function subir(g: Estado, q: Persona, p: Puesto) {
  if (!puede(g, q, p) || (!R.disponible(g, p) && !R.crearPuesto(g, p))) return null
  const e = R.promover(g, q, p); if (!e) return null
  animo(g, ANIMO); anotar(g, 'Personal', `ascenso:${p}`, 0, () => `${e.nombre} asciende a ${R.datosPuesto(p).nombre}, ${pesos(e.sueldo)} al mes`)
  return e
}

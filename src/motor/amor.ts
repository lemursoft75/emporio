// Las relaciones del dueño con su personal. Lo que pesa es el conflicto de interés: entre más cerca trabaja
// la persona de quien manda, más daño; y cada relación a la vez empeora las demás.
import { avisar, type Estado } from './motor'
import * as R from './rh'
import { nombreOficio } from './datos'
import type { Ejecutivo, Empleado, Puesto } from './rh'
import { aumento } from './estres'
import { quiza } from './romances'

export type Persona = Empleado | Ejecutivo
export const AMOR = { si: 0.8, golpe: 12, /** cada relación que ya haya agrava el golpe */ otra: 0.5, rechazo: 5, /** se va tras decir que no */ seVa: 0.25, /** se va al terminar */ rompe: 0.4, /** cada favor */ favor: 0.05, tope: 0.95, /** lo que cae el clima por el favoritismo */ trato: 8, aumento: 0.1, /** cada insistencia hace más probable que se vaya */ harto: 0.15 }
// Aquí el golpe no se diluye con el tamaño: es quien dirige, y lo sabe toda la compañía.
const baja = (g: Estado, v: number) => { g.rh.clima = Math.max(0, g.rh.clima - v) }
const esEmpleado = (q: Persona): q is Empleado => 'id' in q
const puestoDe = (g: Estado, q: Persona) => (Object.keys(g.rh.ej) as Puesto[]).find(p => g.rh.ej[p] === q)
export const golpe = (g: Estado) => AMOR.golpe * (1 + AMOR.otra * R.conDueno(g).length)
export const libre = (g: Estado, q: Persona) => { const p = puestoDe(g, q); return !(esEmpleado(q) && q.amor) && !g.rh.casos.some(c => (esEmpleado(q) && (c.a === q.id || c.b === q.id)) || (!!p && c.pu === p && c.nombre === q.nombre)) }
export const puede = (g: Estado, q: Persona) => !q.dueno && libre(g, q)
export const puedeInsistir = (g: Estado, q: Persona) => q.dueno === 'no' && libre(g, q)
/** Probabilidad de que acepte si se le da un favor más. */
export const probFavor = (q: Persona) => Math.min(AMOR.tope, AMOR.si + AMOR.favor * ((q.favores?.n ?? 0) + 1))
export const riesgoFavor = (q: Persona) => Math.min(0.85, AMOR.seVa + AMOR.harto * ((q.favores?.n ?? 0) + 1))
/** La persona como está hoy en la empresa: si subió a una jefatura, su nuevo puesto. Nada si ya no trabaja aquí. */
export const vigente = (g: Estado, q: Persona): Persona | undefined => {
  const mandan = Object.values(g.rh.ej).filter(Boolean) as Ejecutivo[], l: Persona[] = [...mandan, ...g.rh.gente, ...R.auxiliares(g)]
  return l.includes(q) ? q : mandan.find(e => e.nombre === q.nombre && e.desde === q.desde)
}
export const suPuesto = puestoDe
/** Puesto de la persona, en palabras. */
export function cargo(g: Estado, q: Persona) {
  const p = puestoDe(g, q); if (p) return R.datosPuesto(p).nombre
  if (!esEmpleado(q)) return ''
  const ger = (Object.keys(g.rh.aux ?? {}) as Puesto[]).find(x => R.auxDe(g, x).includes(q)); if (ger) return `Auxiliar, ${R.datosPuesto(ger).nombre}`
  const e = g.emp.find(x => x.id === q.emp); return e ? `${nombreOficio(q.oficio, e.tipo)}, ${e.nombre}` : ''
}
/** Apunta en el registro lo que acaba de pasar. Va antes de que la persona se vaya, para guardar su puesto. */
function apuntar(g: Estado, q: Persona) {
  const l = (g.rh.lazos ??= []); let z = l.find(x => x.id === q.lazo)
  if (!z) { z = { id: 1 + Math.max(0, ...l.map(x => x.id)), nombre: q.nombre, puesto: '', estado: 'no', dia: q.dueno === 'fin' ? -1 : g.dia }; q.lazo = z.id; l.push(z) }
  if (q.dueno === 'fin') z.fin = g.dia; else z.dia = g.dia
  z.nombre = q.nombre; z.puesto = cargo(g, q); z.estado = q.dueno!; if (q.favores) z.n = q.favores.n
}
export interface Renglon { k: string; nombre: string; puesto: string; estado: 'si' | 'no' | 'fin'; /** -1: la partida es anterior al registro */ dia: number; fin?: number; n: number; /** sigue en la empresa */ q?: Persona }
/** Todas las relaciones del dueño: activas primero. Quien se fue teniendo una relación cuenta como terminada. */
export function registro(g: Estado): Renglon[] {
  const aqui = [...(Object.values(g.rh.ej).filter(Boolean) as Persona[]), ...g.rh.gente, ...R.auxiliares(g)].filter(q => q.dueno), l = g.rh.lazos ?? []
  const r: Renglon[] = l.map(z => {
    const q = aqui.find(x => x.lazo === z.id); if (q) return { k: `z${z.id}`, nombre: q.nombre, puesto: cargo(g, q), estado: q.dueno!, dia: z.dia, fin: z.fin, n: q.favores?.n ?? 0, q }
    const baja = g.rh.bajas.find(b => b.nombre === z.nombre && b.dia >= z.dia)
    return { k: `z${z.id}`, nombre: z.nombre, puesto: z.puesto, estado: z.estado === 'si' ? 'fin' : z.estado, dia: z.dia, fin: z.fin ?? (z.estado === 'si' ? baja?.dia : undefined), n: z.n ?? 0 }
  })
  aqui.forEach((q, i) => { if (!l.some(z => z.id === q.lazo)) r.push({ k: `a${i}`, nombre: q.nombre, puesto: cargo(g, q), estado: q.dueno!, dia: -1, n: q.favores?.n ?? 0, q }) })
  const o = { si: 0, no: 1, fin: 2 }; return r.sort((a, b) => o[a.estado] - o[b.estado] || (b.fin ?? b.dia) - (a.fin ?? a.dia))
}
export interface Respuesta { si: boolean; /** ya no trabaja aquí */ fue: boolean; t: string }
function seVa(g: Estado, q: Persona, seguro = false) {
  if (esEmpleado(q)) { const emp = q.emp; quiza(g, emp, q, seguro); return R.salir(g, q, 'renuncia') }
  const p = puestoDe(g, q); if (!p) return
  quiza(g, g.emp.find(e => e.co === 0 && e.tipo === 'oficina')?.id ?? g.emp.find(e => e.co === 0)?.id ?? -1, q, seguro); R.salirDireccion(g, p)
}
const molesta = (g: Estado, q: Persona, dias: number) => { if (esEmpleado(q)) q.tenso = g.dia + dias; else q.estres = Math.min(100, (q.estres ?? 30) + dias / 5) }
export function declararse(g: Estado, q: Persona): Respuesta | null {
  if (!puede(g, q)) return null
  if (R.dado(g) < AMOR.si) {
    baja(g, golpe(g)); q.dueno = 'si'; apuntar(g, q); const n = R.conDueno(g).length
    avisar(g, n > 1 ? `Toda la empresa habla de tus ${n} relaciones con el personal. El clima laboral cae todavía más.` : `Toda la empresa ya sabe de tu relación con ${q.nombre}. El equipo teme favoritismos y el clima laboral cae.`, 'mal')
    return { si: true, fue: false, t: `${q.nombre} te dijo que sí. Empiezan una relación.` }
  }
  q.dueno = 'no'; apuntar(g, q); molesta(g, q, 90); baja(g, AMOR.rechazo); const fue = R.dado(g) < AMOR.seVa; if (fue) seVa(g, q)
  return { si: false, fue, t: `${q.nombre} te dijo que no. ${fue ? 'Le incomodó tanto que renunció, y podría demandarte.' : 'Prefiere que su trato sea solo de trabajo. El ambiente queda tenso.'}` }
}
export function terminar(g: Estado, q: Persona): Respuesta | null {
  if (q.dueno !== 'si') return null
  q.dueno = 'fin'; apuntar(g, q); molesta(g, q, 60); const fue = R.dado(g) < AMOR.rompe; if (fue) seVa(g, q)
  return { si: false, fue, t: `Terminaste tu relación con ${q.nombre}. ${fue ? 'Renunció, y podría demandarte.' : 'Sigue en su puesto, con incomodidad unas semanas.'} ${R.conDueno(g).length ? 'El clima mejora un poco, pero siguen tus otras relaciones.' : 'El clima laboral se irá recuperando.'}` }
}
/** Tras un no, darle un aumento o un ascenso y volver a preguntar. Es hostigamiento: si se va, siempre demanda. */
export function insistir(g: Estado, q: Persona, con: 'sueldo' | 'puesto'): Respuesta | null {
  if (!puedeInsistir(g, q) || (con === 'puesto' && !R.ascensoDe(g, q))) return null
  const prob = probFavor(q), riesgo = riesgoFavor(q)
  if (con === 'sueldo') aumento(g, q, AMOR.aumento); else q = R.promover(g, q)!
  q.favores = { n: (q.favores?.n ?? 0) + 1, dia: g.dia }; baja(g, AMOR.trato)
  const que = con === 'sueldo' ? `${q.nombre} ya gana ${'$' + q.sueldo.toLocaleString('es-MX')}` : `${q.nombre} ya tiene su ascenso`
  if (R.dado(g) < prob) {
    baja(g, golpe(g)); q.dueno = 'si'; apuntar(g, q); avisar(g, `El equipo se enteró de que favoreciste a ${q.nombre} y ahora tienen una relación. El clima laboral cae.`, 'mal')
    return { si: true, fue: false, t: `${que} y te dijo que sí. El equipo lo ve como favoritismo.` }
  }
  apuntar(g, q); molesta(g, q, 90); baja(g, AMOR.rechazo); avisar(g, `El equipo se enteró de que favoreciste a ${q.nombre} para insistirle. El clima laboral cae.`, 'mal')
  const fue = R.dado(g) < riesgo; if (fue) seVa(g, q, true)
  return { si: false, fue, t: `${que}, pero te volvió a decir que no. ${fue ? 'Renunció y te va a demandar por hostigamiento.' : 'El equipo lo ve como favoritismo.'}` }
}

// Las relaciones del dueño con su personal. Lo que pesa es el conflicto de interés: entre más cerca trabaja
// la persona de quien manda, más daño; y cada relación a la vez empeora las demás.
import { avisar, type Estado } from './motor'
import * as R from './rh'
import type { Ejecutivo, Empleado, Puesto } from './rh'
import { quiza } from './romances'

export type Persona = Empleado | Ejecutivo
export const AMOR = { si: 0.8, golpe: 12, /** cada relación que ya haya agrava el golpe */ otra: 0.5, rechazo: 5, /** se va tras decir que no */ seVa: 0.25, /** se va al terminar */ rompe: 0.4 }
// Aquí el golpe no se diluye con el tamaño: es quien dirige, y lo sabe toda la compañía.
const baja = (g: Estado, v: number) => { g.rh.clima = Math.max(0, g.rh.clima - v) }
const esEmpleado = (q: Persona): q is Empleado => 'id' in q
const puestoDe = (g: Estado, q: Persona) => (Object.keys(g.rh.ej) as Puesto[]).find(p => g.rh.ej[p] === q)
export const golpe = (g: Estado) => AMOR.golpe * (1 + AMOR.otra * R.conDueno(g).length)
export const puede = (g: Estado, q: Persona) => { const p = puestoDe(g, q); return !q.dueno && !(esEmpleado(q) && q.amor) && !g.rh.casos.some(c => (esEmpleado(q) && (c.a === q.id || c.b === q.id)) || (!!p && c.pu === p && c.nombre === q.nombre)) }
export interface Respuesta { si: boolean; /** ya no trabaja aquí */ fue: boolean; t: string }
function seVa(g: Estado, q: Persona) {
  if (esEmpleado(q)) { const emp = q.emp; quiza(g, emp, q); return R.salir(g, q, 'renuncia') }
  const p = puestoDe(g, q); if (!p) return
  quiza(g, g.emp.find(e => e.co === 0 && e.tipo === 'oficina')?.id ?? g.emp.find(e => e.co === 0)?.id ?? -1, q); R.salirDireccion(g, p)
}
const molesta = (g: Estado, q: Persona, dias: number) => { if (esEmpleado(q)) q.tenso = g.dia + dias; else q.estres = Math.min(100, (q.estres ?? 30) + dias / 5) }
export function declararse(g: Estado, q: Persona): Respuesta | null {
  if (!puede(g, q)) return null
  if (R.dado(g) < AMOR.si) {
    baja(g, golpe(g)); q.dueno = 'si'; const n = R.conDueno(g).length
    avisar(g, n > 1 ? `Toda la empresa habla de tus ${n} relaciones con el personal. El clima laboral cae todavía más.` : `Toda la empresa ya sabe de tu relación con ${q.nombre}. El equipo teme favoritismos y el clima laboral cae.`, 'mal')
    return { si: true, fue: false, t: `${q.nombre} te dijo que sí. Empiezan una relación.` }
  }
  q.dueno = 'no'; molesta(g, q, 90); baja(g, AMOR.rechazo); const fue = R.dado(g) < AMOR.seVa; if (fue) seVa(g, q)
  return { si: false, fue, t: `${q.nombre} te dijo que no. ${fue ? 'Le incomodó tanto que renunció, y podría demandarte.' : 'Prefiere que su trato sea solo de trabajo. El ambiente queda tenso.'}` }
}
export function terminar(g: Estado, q: Persona): Respuesta | null {
  if (q.dueno !== 'si') return null
  q.dueno = 'fin'; molesta(g, q, 60); const fue = R.dado(g) < AMOR.rompe; if (fue) seVa(g, q)
  return { si: false, fue, t: `Terminaste tu relación con ${q.nombre}. ${fue ? 'Renunció, y podría demandarte.' : 'Sigue en su puesto, con incomodidad unas semanas.'} ${R.conDueno(g).length ? 'El clima mejora un poco, pero siguen tus otras relaciones.' : 'El clima laboral se irá recuperando.'}` }
}

// La relación del dueño con su asistente. Lo que pesa es el conflicto de interés: la asistencia depende
// directamente de quien manda, y toda la empresa lo ve. Cambiar a la persona de puesto reduce el daño.
import { avisar, type Estado } from './motor'
import * as R from './rh'
import type { Empleado } from './rh'
import { quiza } from './romances'

export const AMOR = { si: 0.8, golpe: 12, rechazo: 5, /** se va tras decir que no */ seVa: 0.25, /** se va al terminar */ rompe: 0.4 }
// Aquí el golpe no se diluye con el tamaño: es quien dirige, y lo sabe toda la compañía.
const baja = (g: Estado, v: number) => { g.rh.clima = Math.max(0, g.rh.clima - v) }
export const puede = (g: Estado, q: Empleado) => q.oficio === 'asistente' && !R.conDueno(g) && !q.dueno && !q.amor && !g.rh.casos.some(c => c.a === q.id || c.b === q.id)
export interface Respuesta { si: boolean; /** ya no trabaja aquí */ fue: boolean; t: string }
const seVa = (g: Estado, q: Empleado) => { const emp = q.emp; quiza(g, emp, q); R.salir(g, q, 'renuncia') }
export function declararse(g: Estado, q: Empleado): Respuesta | null {
  if (!puede(g, q)) return null
  if (R.dado(g) < AMOR.si) {
    g.rh.amor = { id: q.id, desde: g.dia }; baja(g, AMOR.golpe)
    avisar(g, `Toda la empresa ya sabe de tu relación con ${q.nombre}. El equipo teme favoritismos y el clima laboral cae.`, 'mal')
    return { si: true, fue: false, t: `${q.nombre} te dijo que sí. Empiezan una relación.` }
  }
  q.dueno = 'no'; q.tenso = g.dia + 90; baja(g, AMOR.rechazo); const fue = R.dado(g) < AMOR.seVa; if (fue) seVa(g, q)
  return { si: false, fue, t: `${q.nombre} te dijo que no. ${fue ? 'Le incomodó tanto que renunció, y podría demandarte.' : 'Prefiere que su trato sea solo de trabajo. El ambiente queda tenso.'}` }
}
export function terminar(g: Estado): Respuesta | null {
  const q = R.conDueno(g); if (!q) return null
  delete g.rh.amor; q.dueno = 'fin'; q.tenso = g.dia + 60; const fue = R.dado(g) < AMOR.rompe; if (fue) seVa(g, q)
  return { si: false, fue, t: `Terminaste tu relación con ${q.nombre}. ${fue ? 'Renunció, y podría demandarte.' : 'Sigue en su puesto, con incomodidad unas semanas.'} El clima laboral se irá recuperando.` }
}

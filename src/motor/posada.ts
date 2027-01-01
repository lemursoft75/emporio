// Fin de año: posada con rifa, un bono o nada. El clima laboral lo resiente o lo agradece.
import type { Estado } from './motor'
import { avisar } from './motor'
import * as R from './rh'
import { anotar, pesos } from './bitacora'

export type Festejo = 'posada' | 'bono' | 'nada'
/** Sin `hecho`, todavía espera tu decisión. */
export interface Posada { ano: number; hecho?: Festejo }
const DIA = 331, LIMITE = 355, CLIMA: Record<Festejo, number> = { posada: 9, bono: 4, nada: -6 }
/** Cena, música y lugar; por persona incluye un regalo para rifar. */
const BASE = 3000, PERSONA = 1500, DIAS_BONO = 3
export const invitados = (g: Estado) => R.plantillaTotal(g) - 1
export const pendiente = (g: Estado) => !!g.posada && !g.posada.hecho
export function costo(g: Estado, f: Festejo) {
  const n = invitados(g); if (f === 'nada') return 0
  if (f === 'posada') return Math.round(((BASE + PERSONA * n) * g.pl) / 100) * 100
  const s = [...g.rh.gente, ...R.auxiliares(g), ...Object.values(g.rh.ej)].reduce((a, q) => a + (q?.sueldo ?? 0), 0); return Math.round(((s / 30) * DIAS_BONO) / 100) * 100
}
/** Una relación del dueño con su gente no se tapa con fiestas: lo bueno no cuenta. */
export const cambioClima = (g: Estado, f: Festejo) => (CLIMA[f] > 0 && R.pesoDueno(g) > 0 ? 0 : CLIMA[f])
export function festejar(g: Estado, f: Festejo): string | null {
  const k = costo(g, f); if (!pendiente(g) || (k > 0 && g.co[0].caja < k)) return null
  const n = invitados(g), d = cambioClima(g, f); g.posada!.hecho = f
  if (k) R.gasto(g, k)
  g.rh.clima = Math.max(0, Math.min(100, g.rh.clima + d))
  if (f !== 'nada') anotar(g, 'Personal', 'finDeAno', k, (_, t) => `${f === 'posada' ? 'Posada con rifa' : 'Bono de fin de año'} para ${n} personas, ${pesos(t)}`)
  const sube = d > 0 ? 'El clima laboral mejora.' : 'Pero el clima no mejora: tu gente sigue hablando de tus relaciones en la empresa.'
  return f === 'posada' ? `Hubo cena, música y rifa de regalos. ${sube}` : f === 'bono' ? `Tu gente recibió el bono junto con su aguinaldo. ${sube}` : 'No hubo posada ni bono. Tu gente lo comenta y el clima laboral baja.'
}
export function dia(g: Estado) {
  const d = g.dia % 360
  if (d === DIA && invitados(g) >= 2) g.posada = { ano: Math.floor(g.dia / 360) }
  else if (d >= LIMITE && pendiente(g)) avisar(g, festejar(g, 'nada')!, 'mal')
}
/** Lo que haría una persona sensata; para simulaciones. */
export function sensata(g: Estado) { if (pendiente(g)) festejar(g, (['posada', 'bono'] as const).find(f => g.co[0].caja > costo(g, f) * 4) ?? 'nada') }
/** Con menos de 10 empleados, un brindis en el patio; desde 10, la fiesta en el salón. */
export const video = (n: number) => (n < 10 ? { archivo: './posada-chica.mp4', texto: 'Cuatro empleados brindan con el dueño en un patio con luces de Navidad' } : { archivo: './posada-grande.mp4', texto: 'Muchos empleados brindan con el dueño en un salón con árbol de Navidad' })

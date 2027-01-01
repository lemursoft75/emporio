// Deseos personales del dueño: se pagan con sus ahorros y, si no alcanzan, retirando utilidades de la compañía.
import type { Estado } from './motor'
import { balance } from './motor'
import * as R from './rh'
import * as E from './estres'
import * as B from './bolsa'
import { anotar, pesos } from './bitacora'

export type Gusto = 'viaje' | 'hogar' | 'vehiculo' | 'mansion'
/** Algo que conserva valor y se puede vender. */
export interface Bien { k: Gusto; dia: number; costo: number; valor: number }
export interface Gastos { bienes: Bien[]; /** última compra de cada uno */ ult: Partial<Record<Gusto, number>>; /** último aviso de cada uno */ dicho: Partial<Record<Gusto, number>>; total: number }
export const GUSTOS: Record<Gusto, { nombre: string; un: string; texto: string; costo: number; espera: number; estres: number; energia: number; /** al mes, por poseerlo */ mes: number; /** cambio de valor al año; sin él, no se recupera nada */ ano?: number; alVender?: number }> = {
  viaje: { nombre: 'Viaje de placer', un: 'un viaje de placer', texto: 'Una semana de descanso. Es lo que más baja tu estrés, pero el dinero no vuelve.', costo: 45_000, espera: 180, estres: 30, energia: 15, mes: 0 },
  hogar: { nombre: 'Mejoras a tu hogar', un: 'mejoras para tu hogar', texto: 'Cocina, clima y muebles nuevos. Vives mejor, pero no recuperas lo gastado.', costo: 120_000, espera: 720, estres: 12, energia: 5, mes: 0 },
  vehiculo: { nombre: 'Vehículo nuevo', un: 'un vehículo nuevo', texto: 'Pierde 10 % de su valor al salir de la agencia y cerca de 18 % cada año. Además paga seguro, servicio y gasolina.', costo: 420_000, espera: 1080, estres: 8, energia: 0, mes: 4500, ano: -0.18, alVender: 0.9 },
  mansion: { nombre: 'Mansión', un: 'una mansión', texto: 'Sube de valor con los años, pero mantenerla cuesta cada mes y no produce ingresos.', costo: 12_000_000, espera: 1800, estres: 15, energia: 5, mes: 45_000, ano: 0.05, alVender: 0.94 },
}
export const TODOS = Object.keys(GUSTOS) as Gusto[]
const ISR = 0.1, PARTE = 0.4, CALMA = 90, REPITE = 1080
const mios = (g: Estado): Gastos => (g.rh.dir.gustos ??= { bienes: [], ult: {}, dicho: {}, total: 0 })
export const bienes = (g: Estado) => g.rh.dir.gustos?.bienes ?? []
export const valorBienes = (g: Estado) => bienes(g).reduce((a, b) => a + b.valor, 0)
export const mantener = (g: Estado) => bienes(g).reduce((a, b) => a + GUSTOS[b.k].mes, 0) * g.pl
export const precio = (g: Estado, k: Gusto) => Math.round((GUSTOS[k].costo * g.pl) / 1000) * 1000
export const espera = (g: Estado, k: Gusto) => { const u = g.rh.dir.gustos?.ult[k]; return u === undefined ? 0 : Math.max(0, u + GUSTOS[k].espera - g.dia) }
/** Tu parte de la compañía, sin la del socio ni la del público. */
const mia = (g: Estado) => B.parteTuya(g)
/** Utilidades que puedes retirar sin tocar dos meses de gastos fijos. */
export function retirable(g: Estado) {
  const c = g.co[0], h = c.hist.slice(-3); if (!h.length) return 0
  const fijo = h.reduce((a, m) => a + m.l.nomina + m.l.renta + m.l.operacion + m.l.central + m.l.ejecutivos, 0) / h.length
  return Math.max(0, Math.min(c.caja - 2 * fijo, balance(g, 0).retenidas))
}
/** Todo lo que podrías gastar hoy, ya sin impuestos. */
export const recursos = (g: Estado) => g.rh.dir.ahorro + retirable(g) * mia(g) * (1 - ISR)
/** De dónde sale el dinero: primero tus ahorros; lo demás se retira como dividendo. */
export function pago(g: Estado, k: Gusto) {
  const p = precio(g, k), ahorro = Math.min(p, Math.max(0, g.rh.dir.ahorro)), retiro = (p - ahorro) / (mia(g) * (1 - ISR))
  return { precio: p, ahorro, retiro, isr: retiro * mia(g) * ISR, otros: retiro * (1 - mia(g)) }
}
export const alcanza = (g: Estado, k: Gusto) => precio(g, k) <= recursos(g) + 0.5
/** Tu gente lo toma a mal si gana poco o si no hubo nada a fin de año. */
export const ofende = (g: Estado) => g.rh.gente.length > 0 && (R.pagoRelativo(g) < 0.95 || (g.posada?.hecho === 'nada' && g.dia - g.posada.ano * 360 < 690))
/** Lo que ese dinero dejaría en un año dentro de la compañía, al ritmo del último. */
export function oportunidad(g: Estado, k: Gusto) {
  const h = g.co[0].hist.slice(-12), v = balance(g, 0).patrimonio; if (h.length < 6 || v <= 0) return 0
  return precio(g, k) * Math.max(0, Math.min(0.6, ((h.reduce((a, m) => a + m.neta, 0) / h.length) * 12) / v))
}
export function darse(g: Estado, k: Gusto): string | null {
  if (espera(g, k) || !alcanza(g, k)) return null
  const p = pago(g, k), x = GUSTOS[k], d = g.rh.dir, c = g.co[0], m = mios(g), mal = ofende(g)
  d.ahorro -= p.ahorro
  if (p.retiro > 0) {
    c.caja -= p.retiro; c.retenidas -= p.retiro; c.socioMes -= p.retiro
    const s = g.soc.socio, aSocio = s ? p.retiro * s.pct : 0; if (s) s.recibido += aSocio
    const b = g.bolsa?.cotiza; if (b) b.pagado += p.otros - aSocio
  }
  m.ult[k] = m.dicho[k] = g.dia; m.total += p.precio
  if (x.ano !== undefined) m.bienes.push({ k, dia: g.dia, costo: p.precio, valor: p.precio * (k === 'vehiculo' ? 0.9 : 1) })
  E.sumar(d, -x.estres); d.energia = Math.min(100, d.energia + x.energia)
  if (mal) g.rh.clima = Math.max(0, g.rh.clima - 5)
  anotar(g, 'Finanzas', `gusto:${k}`, p.precio, (_, t) => `Gasto personal: ${x.nombre.toLowerCase()}, ${pesos(t)}${p.retiro > 0 ? `, con ${pesos(p.retiro)} retirados de la compañía` : ''}`)
  return `${x.nombre}: listo. Tu estrés baja.${mal ? ' Tu gente lo tomó a mal y el clima laboral baja.' : ''}`
}
export const alVender = (b: Bien) => b.valor * (GUSTOS[b.k].alVender ?? 0)
export function vender(g: Estado, b: Bien) {
  const l = mios(g).bienes, i = l.indexOf(b); if (i < 0) return 0
  const v = alVender(b); l.splice(i, 1); g.rh.dir.ahorro += v
  anotar(g, 'Finanzas', `vende:${b.k}`, v, (_, t) => `Venta de tu ${GUSTOS[b.k].nombre.toLowerCase()}, ${pesos(t)}`); return v
}
/** El siguiente deseo que ya cabe en tus recursos sin comprometerlos; no insiste ni aparece el primer año. */
export function aviso(g: Estado): Gusto | null {
  const d = g.rh.dir.gustos?.dicho ?? {}, r = recursos(g); if (g.co[0].hist.length < 12 || Object.values(d).some(x => g.dia - x < CALMA)) return null
  return TODOS.find(k => precio(g, k) <= r * PARTE && !espera(g, k) && (d[k] === undefined || g.dia - d[k] >= REPITE)) ?? null
}
export const visto = (g: Estado, k: Gusto) => { mios(g).dicho[k] = g.dia }
export function cerrarMes(g: Estado) {
  const m = g.rh.dir.gustos; if (!m?.bienes.length) return
  g.rh.dir.ahorro = Math.max(0, g.rh.dir.ahorro - mantener(g))
  for (const b of m.bienes) b.valor *= 1 + (GUSTOS[b.k].ano ?? 0) / 12
}

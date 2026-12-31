// Lo que llega con las diez tiendas: oficina corporativa y centro de distribución con reparto propio.
import * as D from './datos'
import { cuantas, tiendasDe, type Empresa, type Estado } from './motor'
import * as R from './rh'

const mias = (g: Estado, t: D.Tipo) => g.emp.filter(e => e.co === 0 && e.tipo === t)
export const oficina = (g: Estado) => g.emp.find(e => e.co === 0 && e.tipo === 'oficina')
export const esApoyo = (e: { tipo: D.Tipo }) => e.tipo === 'cedis' || e.tipo === 'oficina'
/** Personal: el corporativo es fijo; el centro crece con las tiendas que surte. */
export const gente = (g: Estado, t: D.Tipo) => {
  if (t === 'oficina') return D.OFICINA.gente
  const n = cuantas(g, 0) / Math.max(1, mias(g, 'cedis').length); return 3 + Math.ceil(Math.min(D.CEDIS.tiendas, n) / 5)
}
/** De 0 a 1: qué parte del surtido de esa tienda pasa por tus centros. En otra ciudad ayuda menos. */
export function reparto(g: Estado, e: Empresa) {
  if (e.co !== 0 || e.tipo !== 'tienda') return 0
  const cs = mias(g, 'cedis'); if (!cs.length) return 0
  const cap = cs.reduce((a, c) => a + D.CEDIS.tiendas * R.rendimiento(g, c), 0)
  return Math.min(1, cap / cuantas(g, 0)) * (cs.some(c => c.ci === e.ci) ? 1 : D.CEDIS.lejos)
}
/** Cuánto trabaja hoy el corporativo, de 0 a 1. */
export const apoyo = (g: Estado) => { const o = oficina(g); return o ? R.rendimiento(g, o) : 0 }
/** Ahorro y gasto mensual aproximados de abrir el primer centro en esa ciudad, con las compras de los últimos tres meses. */
export function cuentasCedis(g: Estado, ci: string) {
  const h = g.co[0].hist.slice(-3), compras = h.reduce((a, m) => a + m.l.costo, 0) / Math.max(1, h.length), ts = tiendasDe(g, 0), n = Math.max(1, cuantas(g, 0))
  const parte = ts.reduce((a, e) => a + (e.ci === ci ? 1 : D.CEDIS.lejos) * (e.sup ? D.SUPER.tiendas : 1), 0) / n * Math.min(1, D.CEDIS.tiendas / n)
  const k = 3 + Math.ceil(Math.min(D.CEDIS.tiendas, n) / 5)
  return { ahorro: compras * D.CEDIS.precio * D.CEDIS.queda * parte, gasto: k * R.sueldoOficio(g, 'almacen', ci) * (1 + D.CARGA) + D.TIPOS.cedis.diario * 30 * g.pl }
}

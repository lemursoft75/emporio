// Socios inversionistas: ponen capital a cambio de una parte de la compañía.
import { MESES_SOCIO } from './datos'
import { avisar, azar, balance, type Estado } from './motor'
import { anotar, pesos } from './bitacora'

export interface Oferta { nombre: string; pct: number; pone: number; texto: string }
export interface Sociedad { socio: null | { nombre: string; pct: number; puso: number; desde: number; recibido: number }; ofertas: Oferta[] | null }
/** Los contactos del socio consiguen mejor precio con mayoristas. */
export const DESCUENTO = 0.04
export const sociedadNueva = (): Sociedad => ({ socio: null, ofertas: null })

const ult = (g: Estado, n: number, salta = 0) => { const h = g.co[0].hist.filter(m => m.l.ventas > 0); return h.slice(Math.max(0, h.length - n - salta), h.length - salta) }
const suma = (h: { neta: number }[]) => h.reduce((a, m) => a + m.neta, 0)
/** Lo que revisa un socio antes de entrar. */
export function requisitos(g: Estado): { txt: string; ok: boolean }[] {
  const meses = ult(g, 999).length, h = ult(g, 12), b = balance(g, 0), v = (k: typeof h) => k.reduce((a, m) => a + m.l.ventas, 0), antes = ult(g, 12, 12)
  return [
    { txt: `Al menos 3 años operando (llevas ${Math.floor(meses / 12)} años y ${meses % 12} meses)`, ok: meses >= MESES_SOCIO },
    { txt: `Ganancia en 9 de los últimos 12 meses (llevas ${h.filter(m => m.neta > 0).length})`, ok: h.filter(m => m.neta > 0).length >= 9 },
    { txt: `Ganancia anual de al menos 10 % del patrimonio (hoy ${b.patrimonio > 0 ? Math.round((suma(h) / b.patrimonio) * 100) : 0} %)`, ok: b.patrimonio > 0 && suma(h) / b.patrimonio >= 0.1 },
    { txt: 'Ventas del último año mayores que las del anterior', ok: antes.length === 12 && v(h) > v(antes) },
    { txt: 'Deuda menor a la mitad del patrimonio', ok: b.deuda < b.patrimonio * 0.5 },
  ]
}
export const listo = (g: Estado) => !g.soc.socio && !g.bolsa?.cotiza && requisitos(g).every(r => r.ok)
/** Valor de la compañía para un inversionista. */
export const valor = (g: Estado) => Math.max(balance(g, 0).patrimonio * 1.7, suma(ult(g, 12)) * 7)
export const costoAsesoria = (g: Estado) => Math.round(15_000 * g.pl)
export function buscarSocio(g: Estado) {
  const k = costoAsesoria(g), c = g.co[0]; if (!listo(g) || c.caja < k) return false
  c.caja -= k; c.l.otros -= k
  const gente = ['Familia Peniche', 'Fondo Ceiba', 'Inversiones Góngora', 'Grupo Henequén', 'Fondo Flamenco'].sort(() => azar(g) - 0.5)
  g.soc.ofertas = [0.25, 0.35, 0.45].map((pct, i) => ({ nombre: gente[i], pct, pone: Math.round((valor(g) * (0.92 + azar(g) * 0.16) * pct) / (1 - pct) / 10_000) * 10_000, texto: ['Participación pequeña, inversión prudente.', 'Punto medio entre control y capital.', 'Mucho capital, pero casi la mitad es suya.'][i] }))
  return true
}
export function aceptar(g: Estado, i: number) {
  const o = g.soc.ofertas?.[i]; if (!o || g.soc.socio) return
  const c = g.co[0]; c.caja += o.pone; c.capital += o.pone; c.socioMes += o.pone
  g.soc = { socio: { nombre: o.nombre, pct: o.pct, puso: o.pone, desde: g.dia, recibido: 0 }, ofertas: null }
  anotar(g, 'Finanzas', 'socio', o.pone, (_, t) => `Entrada de ${o.nombre} como socio: ${pesos(t)} por ${Math.round(o.pct * 100)} %`)
  avisar(g, `${o.nombre} entra como socio con ${Math.round(o.pct * 100)} % de la compañía.`, 'bien')
}
/** Una vez al año, el socio recibe su parte del 40 % de las ganancias. */
export function repartir(g: Estado) {
  const s = g.soc.socio; if (!s) return
  const c = g.co[0], pago = Math.max(0, Math.min(suma(ult(g, 12)) * 0.4 * s.pct, c.caja * 0.5)); if (pago < 1) return
  c.caja -= pago; c.retenidas -= pago; c.socioMes -= pago; s.recibido += pago
  avisar(g, `Reparto anual: ${s.nombre} recibe ${Math.round(pago).toLocaleString('es-MX')} pesos de utilidades.`, 'info')
}
export const costoRecompra = (g: Estado) => (g.soc.socio ? Math.max(g.soc.socio.puso, Math.round(valor(g) * g.soc.socio.pct)) : 0)
export function recomprar(g: Estado) {
  const k = costoRecompra(g), c = g.co[0]; if (!g.soc.socio || c.caja < k) return false
  c.caja -= k; c.retenidas -= k; c.socioMes -= k; anotar(g, 'Finanzas', 'recompra', k, (_, t) => `Compra de la parte del socio, ${pesos(t)}`); avisar(g, `Compraste la parte de ${g.soc.socio.nombre}. La compañía vuelve a ser toda tuya.`, 'bien'); g.soc.socio = null; return true
}

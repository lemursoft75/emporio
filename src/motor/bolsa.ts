// Cotizar en Bolsa: transformar la sociedad, gobierno corporativo, oferta de acciones y vida de emisora.
// Umbrales legales tomados de la Ley del Mercado de Valores y del reglamento de la Bolsa; costos y plazos son del juego.
import * as D from './datos'
import { avisar, balance, gastar, rentable, tiendasDe, type Estado } from './motor'
import { oficina } from './corporativo'
import * as R from './rh'
import * as SOC from './socios'
import { anotar } from './bitacora'

export type Ruta = 'simple' | 'clasica'
export interface Cotiza { ruta: Ruta; dia: number; acciones: number; publico: number; precio: number; hist: number[]; levantado: number; pagado: number; ultima: number; suspendida?: boolean }
export interface Bolsa {
  /** qué sociedad se está preparando */ ruta: Ruta | null
  /** meses auditados con esa sociedad */ meses: number
  gobierno: boolean
  /** trimestres seguidos con reporte limpio, y con observaciones */ limpios: number; obs: number
  /** ánimo de los inversionistas */ confianza: number
  cotiza: Cotiza | null
}
const nueva = (): Bolsa => ({ ruta: null, meses: 0, gobierno: false, limpios: 0, obs: 0, confianza: 1, cotiza: null })
export const de = (g: Estado): Bolsa => (g.bolsa ??= nueva())
export const RUTAS = D.BOLSA
const pesos = (v: number) => '$' + Math.round(v).toLocaleString('es-MX')
const mill = (v: number) => (v / 1e6).toLocaleString('es-MX', { maximumFractionDigits: 1 }) + ' millones'
export const udi = (g: Estado) => D.UDI * g.pl
export interface Requisito { txt: string; ok: boolean }

// ---------- Gobierno corporativo ----------
/** Consejo, auditor externo y cumplimiento, al mes. La vía clásica pide más consejeros y comités. */
export const costoGobierno = (g: Estado) => Math.round((D.BOLSA[g.bolsa?.ruta ?? 'simple'].gobierno * g.pl) / 100) * 100
/** Cuánta merma y robo interno dejan pasar los controles. */
export const vigila = (g: Estado) => (g.bolsa?.gobierno ? D.BOLSA[g.bolsa.ruta ?? 'simple'].merma : 1)
export function gobernar(g: Estado, si: boolean) {
  const b = de(g); if (si ? !oficina(g) : !!b.cotiza) return false
  if (si !== b.gobierno) anotar(g, 'Finanzas', 'gobierno', 0, () => si ? 'Inicio del gobierno corporativo' : 'Fin del gobierno corporativo')
  b.gobierno = si; if (!si) b.limpios = b.obs = 0; return true
}
/** Lo que revisa el auditor cada trimestre. */
export function revision(g: Estado): Requisito[] {
  const h = g.co[0].hist.slice(-3), v = h.reduce((a, m) => a + m.l.ventas, 0), k = v > 0 ? h.reduce((a, m) => a + (m.merma ?? 0), 0) / v : 0
  return [
    { txt: 'Alguien a cargo de Finanzas o de Control Interno', ok: R.cubierto(g, 'finanzas') || R.cubierto(g, 'control') },
    { txt: 'La caja no está en negativo', ok: g.co[0].caja >= 0 },
    { txt: `Merma menor a 3 % de la venta (hoy ${(k * 100).toFixed(1)} %)`, ok: k < 0.03 },
    { txt: 'Oficina corporativa abierta', ok: !!oficina(g) },
  ]
}

// ---------- Transformar la sociedad ----------
export const costoTransformar = (g: Estado, r: Ruta) => Math.round((D.BOLSA[r].legal * g.pl) / 1000) * 1000
export function paraTransformar(g: Estado): Requisito[] {
  const n = tiendasDe(g, 0).filter(rentable).length
  return [{ txt: `Tener ${D.GRANDE} tiendas con ganancias (llevas ${n})`, ok: n >= D.GRANDE }, { txt: 'Tener oficina corporativa', ok: !!oficina(g) }]
}
export function transformar(g: Estado, r: Ruta) {
  const b = de(g), k = costoTransformar(g, r), c = g.co[0]
  if (b.ruta === r || c.caja < k || paraTransformar(g).some(q => !q.ok) || (b.cotiza && r === 'simple')) return false
  c.caja -= k; c.l.otros -= k; b.ruta = r; b.meses = 0; anotar(g, 'Finanzas', 'transforma', k, (_, t) => `Transformación a ${D.BOLSA[r].figura}, ${pesos(t)}`)
  avisar(g, `Empieza la transformación a ${D.BOLSA[r].figura}. Faltan ${D.BOLSA[r].meses} meses de auditoría.`, 'info'); return true
}

// ---------- Oferta ----------
/** Lo que el mercado paga por toda la compañía. */
export const valorMercado = (g: Estado, r: Ruta) => SOC.valor(g) * D.BOLSA[r].multiplo * de(g).confianza
export const parteSocio = (g: Estado) => g.soc.socio?.pct ?? 0
export const partePublico = (g: Estado) => { const c = g.bolsa?.cotiza; return c ? c.publico / c.acciones : 0 }
export const parteTuya = (g: Estado) => 1 - parteSocio(g) - partePublico(g)
/** Requisitos para salir a Bolsa con la sociedad que se preparó, o para la siguiente oferta. */
export function paraOfrecer(g: Estado): Requisito[] {
  const b = de(g), r = b.ruta ?? 'simple', x = D.BOLSA[r], h = g.co[0].hist.filter(m => m.l.ventas > 0), cap = balance(g, 0).patrimonio, pide = x.udis * udi(g), otra = b.cotiza?.ruta === r
  const l: Requisito[] = [
    { txt: `Ser ${x.figura}, con ${x.meses} meses auditados (llevas ${Math.min(b.meses, x.meses)})`, ok: !!b.ruta && b.meses >= x.meses },
    { txt: 'Gobierno corporativo funcionando', ok: b.gobierno },
    { txt: `${x.limpios} reportes trimestrales limpios seguidos (llevas ${b.limpios})`, ok: b.limpios >= x.limpios },
    { txt: 'Ganancia en los últimos 12 meses', ok: h.length >= 12 && h.slice(-12).reduce((a, m) => a + m.neta, 0) > 0 },
  ]
  if (r === 'clasica') l.push({ txt: `Tres años de historia (llevas ${Math.floor(h.length / 12)})`, ok: h.length >= 36 }, { txt: `Capital contable de 20 millones de UDIS, unos ${mill(pide)} de pesos (tienes ${mill(cap)})`, ok: cap >= pide })
  if (otra) l.push({ txt: 'Un año desde tu última oferta', ok: g.dia - b.cotiza!.ultima >= 360 })
  return l
}
/** Oferta de acciones nuevas: `pct` es la parte de la compañía que se vende. */
export function oferta(g: Estado, pct: number) {
  const b = de(g), r = b.ruta ?? 'simple', x = D.BOLSA[r], antes = partePublico(g), bruto = Math.round((valorMercado(g, r) * pct) / (1 - pct) / 1000) * 1000
  const costo = Math.round((x.fijo * g.pl + bruto * x.comision) / 1000) * 1000, publico = antes * (1 - pct) + pct, tuya = parteTuya(g) * (1 - pct)
  const no = publico > x.tope + 1e-9 ? `Con esta figura el público puede tener hasta ${Math.round(x.tope * 100)} %.` : publico < x.minimo - 1e-9 ? `La Bolsa pide al menos ${Math.round(x.minimo * 100)} % en manos del público.` : tuya <= 0.5 ? 'Perderías el control: te quedarías con la mitad o menos.' : bruto > D.TOPE_SIMPLE * udi(g) && r === 'simple' ? 'Rebasa el máximo legal de 1,250 millones de UDIS.' : costo >= bruto ? 'Costaría más que lo que juntas.' : undefined
  return { bruto, costo, neto: bruto - costo, publico, tuya, no }
}
export function ofrecer(g: Estado, pct: number) {
  const o = oferta(g, pct); if (o.no || paraOfrecer(g).some(q => !q.ok)) return false
  const b = de(g), c = g.co[0], r = b.ruta!, valor = valorMercado(g, r), hoy = b.cotiza
  const total = hoy?.acciones ?? D.ACCIONES, precio = valor / total, n = (total * pct) / (1 - pct)
  c.caja += o.neto; c.capital += o.bruto; c.socioMes += o.bruto; c.l.otros -= o.costo
  if (g.soc.socio) g.soc.socio.pct *= 1 - pct
  g.soc.ofertas = null
  b.cotiza = { ruta: r, dia: hoy?.dia ?? g.dia, acciones: total + n, publico: (hoy?.publico ?? 0) + n, precio, hist: [...(hoy?.hist ?? []), precio], levantado: (hoy?.levantado ?? 0) + o.bruto, pagado: hoy?.pagado ?? 0, ultima: g.dia }
  anotar(g, 'Finanzas', 'oferta', o.neto, (_, t) => `Oferta de acciones en la Bolsa: ${pesos(t)} netos por ${Math.round(pct * 100)} %`)
  avisar(g, `${hoy ? 'Nueva oferta de acciones' : `${c.nombre} ya cotiza en Bolsa`}: juntaste ${pesos(o.neto)} después de gastos. El público tiene ${Math.round(o.publico * 100)} %.`, 'bien'); return true
}

// ---------- Vida de emisora ----------
export function dia(g: Estado) { if (g.bolsa?.gobierno) gastar(g, 0, 'central', costoGobierno(g) / 30) }
/** Se llama al cerrar cada mes. */
export function cierre(g: Estado) {
  const b = g.bolsa; if (!b) return
  if (b.gobierno && !oficina(g) && !b.cotiza) { b.gobierno = false; b.limpios = b.obs = 0; avisar(g, 'Sin oficina corporativa se detuvo tu gobierno corporativo.', 'mal') }
  if (b.gobierno && b.ruta && b.meses < D.BOLSA[b.ruta].meses && ++b.meses === D.BOLSA[b.ruta].meses) avisar(g, `Terminó la auditoría: ya eres ${D.BOLSA[b.ruta].figura}. Revisa en Finanzas qué falta para salir a Bolsa.`, 'bien')
  if (b.gobierno && g.dia % 90 === 0) trimestre(g, b)
  const c = b.cotiza; if (!c) return
  const justo = valorMercado(g, c.ruta) / c.acciones; c.precio += (justo - c.precio) * 0.35; c.precio *= 0.97 + R.dado(g) * 0.06
  c.hist.push(c.precio); if (c.hist.length > 60) c.hist.shift()
  if (g.dia % 360 === 0) dividendo(g, c)
}
function trimestre(g: Estado, b: Bolsa) {
  const mal = revision(g).filter(q => !q.ok), c = b.cotiza
  if (!mal.length) {
    b.limpios++; b.obs = 0; b.confianza = Math.min(1.15, b.confianza + 0.03)
    if (c?.suspendida) { delete c.suspendida; avisar(g, 'Reporte trimestral limpio: tus acciones vuelven a operar.', 'bien') }
    return
  }
  b.limpios = 0; b.obs++; b.confianza = Math.max(0.6, b.confianza - 0.12)
  let t = 'El auditor puso observaciones en tu reporte trimestral. Ve en Finanzas qué falta corregir.'
  if (c) {
    const k = Math.round(D.MULTA * g.pl); g.co[0].caja -= k; g.co[0].l.otros -= k; t = `Reporte trimestral con observaciones: multa de ${pesos(k)} y tu acción baja.`
    if (b.obs >= D.BOLSA[c.ruta].aguanta && !c.suspendida) { c.suspendida = true; t += ' La Bolsa suspendió tus acciones hasta que entregues un reporte limpio.' }
  }
  avisar(g, t, 'mal')
}
/** Una vez al año el público recibe su parte del 40 % de las ganancias. */
function dividendo(g: Estado, c: Cotiza) {
  const co = g.co[0], gana = co.hist.slice(-12).reduce((a, m) => a + m.neta, 0), pago = Math.max(0, Math.min(gana * 0.4 * partePublico(g), co.caja * 0.5)); if (pago < 1) return
  co.caja -= pago; co.retenidas -= pago; co.socioMes -= pago; c.pagado += pago
  avisar(g, `Dividendo anual: tus accionistas de la Bolsa reciben ${pesos(pago)}.`, 'info')
}

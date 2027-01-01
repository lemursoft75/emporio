// Lo que llega con las diez tiendas: oficina corporativa y centro de distribución con reparto propio.
import * as D from './datos'
import { avisar, cuantas, invertir, reservaBanco, tiendasDe, type Empresa, type Estado } from './motor'
import * as R from './rh'

const mias = (g: Estado, t: D.Tipo) => g.emp.filter(e => e.co === 0 && e.tipo === t)
export const oficina = (g: Estado) => g.emp.find(e => e.co === 0 && e.tipo === 'oficina')
/** Recepción, asistente, limpieza y seguridad; en la oficina pequeña, solo recepción y limpieza. */
export const plazas = (e: { chica?: boolean }): Partial<Record<D.Oficio, number>> => (e.chica ? D.OFICINA_CHICA : D.OFICINA).gente
export const genteOficina = (chica: boolean) => Object.values(plazas({ chica })).reduce((a, n) => a + n, 0)
/** Con pocas gerencias y sin direcciones alcanza una oficina pequeña. */
export function cabeChica(g: Estado) { const p = Object.keys(g.rh.ej) as R.Puesto[]; return p.every(x => R.nivel(x)) && p.filter(x => R.nivel(x) === 1).length <= D.OFICINA_CHICA.gerencias && R.auxTotal(g) <= D.OFICINA_CHICA.aux }
/** Ya no caben en la oficina pequeña: hay que ampliarla para que vuelva a ayudar completo. */
export const faltaEspacio = (g: Estado) => !!oficina(g)?.chica && !cabeChica(g)
export const costoAmpliar = (g: Estado) => Math.round(D.OFICINA_CHICA.ampliar * g.pl)
export function ampliar(g: Estado) {
  const o = oficina(g), k = costoAmpliar(g); if (!o?.chica || g.co[0].caja < k + reservaBanco(g)) return false
  invertir(g, o, k); delete o.chica; delete o.apretada; o.nombre = o.nombre.replace(/^Oficina/, 'Corporativo'); return true
}
/** Avisa una vez cuando ya no caben. */
export function dia(g: Estado) {
  const o = oficina(g); if (!o?.chica) return
  const no = faltaEspacio(g); if (no && !o.apretada) avisar(g, 'Ya no caben en tu oficina pequeña y ahora ayuda la mitad. Entra a tu oficina para ampliarla.', 'mal')
  if (no) o.apretada = true; else delete o.apretada
}
export const esApoyo = (e: { tipo: D.Tipo }) => e.tipo === 'cedis' || e.tipo === 'oficina'
/** Personal: el corporativo es fijo; el centro crece con las tiendas que surte. */
export const gente = (g: Estado, e: { tipo: D.Tipo; chica?: boolean }) => {
  if (e.tipo === 'oficina') return genteOficina(!!e.chica)
  const n = cuantas(g, 0) / Math.max(1, mias(g, 'cedis').length); return 3 + Math.ceil(Math.min(D.CEDIS.tiendas, n) / 5)
}
/** De 0 a 1: qué parte del surtido de esa tienda pasa por tus centros. En otra ciudad ayuda menos. */
export function reparto(g: Estado, e: Empresa) {
  if (e.co !== 0 || e.tipo !== 'tienda') return 0
  const cs = mias(g, 'cedis'); if (!cs.length) return 0
  const cap = cs.reduce((a, c) => a + D.CEDIS.tiendas * R.rendimiento(g, c), 0)
  return Math.min(1, cap / cuantas(g, 0)) * (cs.some(c => c.ci === e.ci) ? 1 : D.CEDIS.lejos)
}
/** Con corporativo, el dueño trabaja ahí y deja de atender la tienda o el taller donde estaba. */
export function mudarDueno(g: Estado) {
  const o = oficina(g); if (!o || g.rh.dueno === o.id) return
  const e = g.emp.find(q => q.id === g.rh.dueno && q.co === 0); g.rh.dueno = o.id; if (!e) return
  const n = Math.max(0, R.necesita(g, e) - R.enEmpresa(g, e).length), sin = !R.conMando(g, e)
  avisar(g, `Ya trabajas en ${o.nombre} y dejaste de atender ${e.nombre}.${n || sin ? ` Ahí te falta ${[n && (n === 1 ? 'contratar a 1 persona' : `contratar a ${n} personas`), sin && 'ascender a alguien a supervisor'].filter(Boolean).join(' y ')}.` : ''}`, n || sin ? 'mal' : 'info')
}
/** Cuánto trabaja hoy el corporativo, de 0 a 1. */
export const apoyo = (g: Estado) => { const o = oficina(g); return o ? R.rendimiento(g, o) * (o.chica ? D.OFICINA_CHICA.ayuda * (cabeChica(g) ? 1 : D.OFICINA_CHICA.apretada) : 1) : 0 }
/** Ahorro y gasto mensual aproximados de abrir el primer centro en esa ciudad, con las compras de los últimos tres meses. */
export function cuentasCedis(g: Estado, ci: string) {
  const h = g.co[0].hist.slice(-3), compras = h.reduce((a, m) => a + m.l.costo, 0) / Math.max(1, h.length), ts = tiendasDe(g, 0), n = Math.max(1, cuantas(g, 0))
  const parte = ts.reduce((a, e) => a + (e.ci === ci ? 1 : D.CEDIS.lejos) * (e.sup ? D.SUPER.tiendas : 1), 0) / n * Math.min(1, D.CEDIS.tiendas / n)
  const k = 3 + Math.ceil(Math.min(D.CEDIS.tiendas, n) / 5)
  return { ahorro: compras * D.CEDIS.precio * D.CEDIS.queda * parte, gasto: k * R.sueldoOficio(g, 'almacen', ci) * (1 + D.CARGA) + D.TIPOS.cedis.diario * 30 * g.pl }
}

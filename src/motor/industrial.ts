// Ingeniería industrial: qué limita a cada planta, sus indicadores y los proyectos de mejora.
import * as D from './datos'
import * as M from './motor'
import type { Empresa, Estado } from './motor'
import * as R from './rh'
import { anotar, pesos } from './bitacora'
import type { Razon, Termino } from './estudio'

/** Lo que dejó de producirse, por causa. */
export type Causa = 'demanda' | 'maquina' | 'gente' | 'materia' | 'caja'
/** Producción de un periodo, en pesos de referencia para sumar productos distintos. */
export interface Planta { dias: number; /** capacidad instalada */ cap: number; /** piezas buenas */ q: number; /** piezas malas */ malas: number; /** lo que costaron, en pesos */ valor?: number; horas: number; perdida: Record<Causa, number> }
/** Un mes cerrado: producción, cuentas y existencias al costo. */
export interface MesPlanta extends Planta { mes: number; rev: number; cogs: number; ops: number; mp: number; pt: number }
export type Mejora = keyof typeof D.MEJORAS
const K = D.INGENIERIA, CAUSAS: Causa[] = ['demanda', 'maquina', 'gente', 'materia', 'caja']
export const NOMBRE_CAUSA: Record<Causa, string> = { demanda: 'Falta de ventas', maquina: 'Máquina descompuesta', gente: 'Falta de personal o bajo ritmo', materia: 'Falta de materia prima', caja: 'Falta de dinero en caja' }
export const planta0 = (): Planta => ({ dias: 0, cap: 0, q: 0, malas: 0, horas: 0, perdida: { demanda: 0, maquina: 0, gente: 0, materia: 0, caja: 0 } })
export const esPlanta = (e: Empresa) => e.co === 0 && (e.tipo === 'taller' || e.tipo === 'fabrica' || e.tipo === 'granja')
export const plantas = (g: Estado) => g.emp.filter(esPlanta)

// ---------- Efectos en la operación ----------
/** Parte de las piezas que sale mal. Baja con gente hábil, buen clima y control de calidad. */
export function defectos(g: Estado, e: Empresa) {
  if (e.co !== 0 || (e.tipo !== 'taller' && e.tipo !== 'fabrica')) return K.defecto
  const l = R.enEmpresa(g, e), hab = l.length ? l.reduce((a, q) => a + q.hab, 0) / l.length : 50
  return Math.max(0.008, Math.min(0.12, K.defecto * (1 + (50 - hab) / 60 + (60 - g.rh.clima) / 100))) * (e.mej?.calidad !== undefined ? K.calidad : 1) * (1 - 0.25 * R.alMando(g, 'produccion'))
}
/** Materia prima y proceso de más, o de menos, frente a una planta normal. La receta ya incluye el desperdicio típico. */
export const desperdicio = (d: number) => (1 - K.defecto) / (1 - d)
/** Cuánto baja la frecuencia de fallas. */
export const previene = (g: Estado, e: Empresa) => (e.mej?.preventivo !== undefined ? K.previene : 1) * (esPlanta(e) ? 1 - 0.3 * R.alMando(g, 'produccion') : 1)
/** Anota el día de un departamento de producción. `tope` es lo que hacía falta; `queda` lo que se alcanzaba tras cada límite. */
export function registrar(e: Empresa, ref: number, cap: number, queda: { demanda: number; maquina: number; gente: number; materia: number; caja: number }, d: number) {
  const p = (e.ind ??= planta0()); let antes = cap; p.cap += cap * ref
  for (const c of CAUSAS) { const v = Math.max(0, Math.min(antes, queda[c])); p.perdida[c] += (antes - v) * ref; antes = v }
  p.q += antes * ref; p.malas += (antes * d) / (1 - d) * ref
}
export function pasarDia(g: Estado, e: Empresa) {
  const p = (e.ind ??= planta0()); p.dias++
  p.horas += 8 * (R.enEmpresa(g, e).filter(q => !R.ausente(g, q)).length + (e.tipo === 'taller' && g.rh.dueno === e.id ? 1 : 0))
}
const existencias = (e: Empresa, t: 'compra' | 'resto') => e.u.reduce((a, u) => a + (u?.p && (u.t === 'compra') === (t === 'compra') ? u.s.q * u.s.b : 0), 0)
/** Antes de cerrar el mes de la empresa. */
export function cerrarMes(g: Estado, e: Empresa) {
  if (!esPlanta(e) || !e.ind) return
  const h = (e.indH ??= []); h.push({ ...e.ind, mes: g.dia / 30, rev: e.mes.rev, cogs: e.mes.cogs, ops: e.mes.ops, mp: existencias(e, 'compra'), pt: existencias(e, 'resto') }); if (h.length > 24) h.shift(); e.ind = planta0()
}

// ---------- Indicadores ----------
export interface Lectura extends Planta { meses: number; producto: string; ref: number; rev: number; cogs: number; ops: number; mp: number; pt: number; plan: number; uso: number; disp: number; rend: number; cal: number; oee: number; limite: Causa | null }
function leer(e: Empresa, l: MesPlanta[]): Lectura | null {
  const u = e.u.find(v => v?.t === 'produccion' && v.p); if (!u || !l.length) return null
  const s = { ...planta0(), rev: 0, cogs: 0, ops: 0 }
  for (const m of l) { for (const k of ['dias', 'cap', 'q', 'malas', 'horas', 'rev', 'cogs', 'ops'] as const) s[k] += m[k]; s.valor = (s.valor ?? 0) + (m.valor ?? 0); for (const c of CAUSAS) s.perdida[c] += m.perdida[c] }
  if (s.cap <= 0) return null
  const plan = s.cap - s.perdida.demanda, corre = plan - s.perdida.maquina - s.perdida.materia - s.perdida.caja, disp = plan > 0 ? corre / plan : 0, rend = corre > 0 ? s.q / corre : 0, cal = s.q > 0 ? s.q / (s.q + s.malas) : 0
  const mayor = [...CAUSAS].sort((a, b) => s.perdida[b] - s.perdida[a])[0], f = l[l.length - 1]
  return { ...s, meses: l.length, producto: u.p!, ref: D.P[u.p!].ref, mp: f.mp, pt: f.pt, plan, uso: s.q / s.cap, disp, rend, cal, oee: disp * rend * cal, limite: s.perdida[mayor] > s.cap * 0.03 ? mayor : null }
}
/** Los últimos meses cerrados de una planta. */
export const lectura = (e: Empresa, meses = 3) => leer(e, (e.indH ?? []).slice(-meses))
/** OEE de todas las plantas en el último año, ponderado por lo que debían producir. */
export function oeeTotal(g: Estado) { let a = 0, b = 0; for (const e of plantas(g)) { const x = lectura(e, 12); if (x) { a += x.oee * x.plan; b += x.plan } } return b > 0 ? a / b : 0 }

const nu = (v: number, d = 1) => v.toLocaleString('es-MX', { maximumFractionDigits: d }), pc = (v: number) => nu(v * 100) + ' %'
const tiempo = (min: number) => (min >= 60 ? `${nu(min / 60)} h` : min >= 2 ? `${nu(min)} min` : `${nu(min * 60, 0)} s`)
const TURNO = 480
/** Punto de equilibrio con las cuentas de la planta. */
function equilibrio(x: Lectura) { if (x.rev <= 0) return null; const variable = x.cogs / x.rev, fijo = x.ops / x.meses; return variable < 1 ? { variable, fijo, ventas: fijo / (1 - variable) } : null }
export function indicadores(e: Empresa, meses = 3): Razon[] {
  const x = lectura(e, meses); if (!x) return []
  const r: Razon[] = [], pz = x.q / x.ref, cap = x.cap / x.ref / x.dias, dia = pz / x.dias, fab = e.tipo !== 'granja'
  const pon = (id: Termino, n: number, valor: string, bien: boolean, regular: boolean, t: [string, string, string], formula: string, cuenta: string) => { const i = bien ? 0 : regular ? 1 : 2; r.push({ id, n, valor, nivel: (['bien', 'regular', 'mal'] as const)[i], lectura: t[i], formula, cuenta }) }
  pon('capacidad', x.uso, pc(x.uso), x.uso >= 0.75, x.uso >= 0.5, ['Aprovechas bien lo que invertiste en equipo.', 'Hay equipo parado buena parte del día.', 'Pagas una planta que casi no usas.'], 'Producción real ÷ capacidad instalada', `${nu(dia, 0)} ÷ ${nu(cap, 0)} unidades al día`)
  if (x.plan > 0 && x.q > 0) {
    pon('oee', x.oee, pc(x.oee), x.oee >= 0.85, x.oee >= 0.65, ['Nivel de clase mundial: casi todo lo programado sale bien y a tiempo.', 'Es aceptable, pero hay producción que se pierde.', 'Se pierde mucho de lo que programaste.'], 'Disponibilidad × rendimiento × calidad. No cuenta lo que no hacía falta producir', `${pc(x.disp)} × ${pc(x.rend)} × ${pc(x.cal)}`)
    const ciclo = TURNO / cap, takt = TURNO / dia
    pon('takt', takt, `${tiempo(takt)} por unidad`, ciclo <= takt * 0.95, true, [`Tu ciclo es de ${tiempo(ciclo)}: vas más rápido de lo que pide el mercado.`, `Tu ciclo es de ${tiempo(ciclo)}: trabajas casi al límite. Si crece la demanda, no alcanzas.`, ''], 'Tiempo disponible ÷ unidades que salen. El ciclo usa la capacidad instalada', `Turno de ${TURNO} min: takt ${TURNO} ÷ ${nu(dia, 0)}, ciclo ${TURNO} ÷ ${nu(cap, 0)}`)
  }
  if (x.horas > 0) { const v = pz / x.horas, ideal = cap * x.dias / x.horas; pon('productividad', v, `${nu(v)} unidades por hora-hombre`, v >= ideal * 0.75, v >= ideal * 0.5, ['Tu gente produce cerca de lo que permite el equipo.', 'Con el mismo personal podría salir más.', 'Hay mucho personal para lo que se produce.'], 'Unidades producidas ÷ horas trabajadas', `${nu(pz, 0)} ÷ ${nu(x.horas, 0)} horas`) }
  if (fab && x.q > 0) { const d = 1 - x.cal; pon('defectos', d, pc(d), d <= 0.025, d <= 0.05, ['Pocas piezas malas: el proceso está bajo control.', 'Es lo normal en un taller, pero cuesta dinero.', 'Demasiadas piezas malas. Capacita, mejora el clima o controla la calidad.'], 'Piezas malas ÷ piezas producidas', `${nu(x.malas / x.ref, 0)} ÷ ${nu(pz + x.malas / x.ref, 0)}${x.valor ? `. Esas piezas costaron ${pesos(x.valor / x.meses)} al mes` : ''}`) }
  if (x.cogs > 0) { const t = x.cogs / x.dias, v = (x.mp + x.pt) / t; pon('flujoPlanta', v, `${nu(v)} días`, v <= 12, v <= 20, ['El dinero pasa rápido por la planta.', 'La mercancía espera más de lo que se trabaja.', 'Hay mucho dinero detenido en almacén.'], 'Inventario ÷ salida diaria, los dos al costo', `(${pesos(x.mp)} de materia prima + ${pesos(x.pt)} de producto) ÷ ${pesos(t)}`) }
  const c = equilibrio(x); if (c) { const v = x.rev / x.meses, k = v / c.ventas; pon('equilibrio', c.ventas, `${pesos(c.ventas)} al mes`, k >= 1.15, k >= 1, [`Esta planta vende ${pesos(v)}: cubre sus costos con holgura.`, `Esta planta vende ${pesos(v)}: apenas cubre sus costos.`, `Esta planta vende ${pesos(v)}: no cubre sus costos.`], 'Gastos fijos de la planta ÷ margen de contribución', `${pesos(c.fijo)} ÷ ${pc(1 - c.variable)}`) }
  return r
}
/** Qué detiene a la planta, en una frase. */
export function cuello(e: Empresa, x: Lectura): string {
  if (!x.limite) return 'Produce casi a su tope: la capacidad instalada es tu cuello de botella. Para sacar más necesitas mejorar métodos, subir de nivel o crecer.'
  const v = pc(x.perdida[x.limite] / x.cap)
  return { demanda: `Tu cuello de botella está afuera: no se vende más. Por eso deja de producir ${v} de su capacidad. Aquí no sirve acelerar la planta, sino abrir tiendas, revisar el precio o buscar otros clientes.`,
    maquina: `Las descomposturas te quitan ${v} de la capacidad. Conviene el mantenimiento preventivo.`, gente: `Tu cuello de botella es el personal: ${v} de la capacidad se pierde por falta de manos, habilidad o ánimo.`,
    materia: `Tu cuello de botella es el abasto: ${v} de la capacidad se pierde esperando materia prima${e.tipo === 'granja' ? '' : '. Revisa la casilla de Compras y su proveedor'}.`, caja: `Falta dinero para producir: ${v} de la capacidad se pierde por no poder pagar el proceso.` }[x.limite]
}
/** Diagrama de Pareto: causas de mayor a menor, con su porcentaje acumulado. */
export function pareto(x: Lectura): { causa: Causa; parte: number; acumulado: number }[] {
  const t = CAUSAS.reduce((a, c) => a + x.perdida[c], 0); if (t <= 0) return []; let s = 0
  return CAUSAS.filter(c => x.perdida[c] / t > 0.001).sort((a, b) => x.perdida[b] - x.perdida[a]).map(c => { const parte = x.perdida[c] / t; s += parte; return { causa: c, parte, acumulado: s } })
}

export interface Unitario { materia: number; proceso: number; fijo: number; total: number; /** lo que cobra un mayorista, con flete */ comprar: number }
/** Cuánto cuesta hacer una unidad hoy y cuánto costaría comprarla hecha. */
export const unitario = (g: Estado, e: Empresa): Unitario | null => M.en(g, e.ci, () => {
  const x = lectura(e), p = x && D.P[x.producto]; if (!x || !p || x.q <= 0) return null
  const granja = e.tipo === 'granja', mas = granja ? 1 : desperdicio(defectos(g, e)), precio = (o: M.Oferta) => o.precio + o.flete
  const materia = granja ? 0 : Object.entries(p.receta!).reduce((a, [m, n]) => { const u = e.u.find(v => v?.t === 'compra' && v.p === m); return a + n * mas * (u && u.s.q > 0 ? u.s.c : precio(M.proveedores(g, e, m)[0])) }, 0)
  const proceso = granja ? p.ref * (1 - p.margen) * g.pl * D.COSTO_CULTIVO * M.ciudad(g).salarios : D.proceso(p, e.tipo === 'taller' ? D.COSTO_TALLER : D.COSTO_PRODUCIR) * g.pl * M.ciudad(g).salarios * mas
  const fijo = x.ops / (x.q / x.ref), o = M.proveedores(g, e, x.producto).find(q => q.e === null)!
  return { materia, proceso, fijo, total: materia + proceso + fijo, comprar: precio(o) }
})
export interface Material { p: string; receta: number; diario: number; hay: number; dias: number }
/** Explosión de materiales para el ritmo de los últimos tres meses. */
export function materiales(g: Estado, e: Empresa): Material[] {
  const x = lectura(e), r = x && D.P[x.producto].receta; if (!x || !r || e.tipo === 'granja' || x.q <= 0) return []
  const mas = desperdicio(defectos(g, e)), dia = x.q / x.ref / x.dias
  return Object.entries(r).map(([p, n]) => { const diario = dia * n * mas, hay = e.u.reduce((a, u) => a + (u?.t === 'compra' && u.p === p ? u.s.q : 0), 0); return { p, receta: n, diario, hay, dias: hay / diario } })
}
/** Bitácora de producción mes a mes, para hoja de cálculo. */
export function tabla(e: Empresa, sep: string) {
  const r = (v: number) => Math.round(v * 10) / 10
  return [['Mes', 'Días', 'Horas-hombre', 'Capacidad (unidades)', 'Unidades buenas', 'Unidades malas', ...CAUSAS.map(c => `Perdidas: ${NOMBRE_CAUSA[c].toLowerCase()}`), 'Ventas $', 'Costo de lo vendido $', 'Gastos fijos $', 'Materia prima $', 'Producto terminado $'],
    ...(e.indH ?? []).map(m => { const f = D.P[e.u.find(v => v?.t === 'produccion' && v.p)?.p ?? 'pan'].ref; return [m.mes, m.dias, m.horas, r(m.cap / f), r(m.q / f), r(m.malas / f), ...CAUSAS.map(c => r(m.perdida[c] / f)), r(m.rev), r(m.cogs), r(m.ops), r(m.mp), r(m.pt)] })].map(l => l.join(sep)).join('\r\n')
}

// ---------- Mejora continua ----------
const de = (m: Mejora, e: Empresa) => (D.MEJORAS[m].costo as Partial<Record<D.Tipo, number>>)[e.tipo]
export const mejorasDe = (e: Empresa) => (Object.keys(D.MEJORAS) as Mejora[]).filter(m => de(m, e) !== undefined)
export const costoMejora = (g: Estado, e: Empresa, m: Mejora) => Math.round((de(m, e) ?? 0) * g.pl / 10) * 10
/** Gasto diario de las mejoras que se pagan cada mes. */
export const gastoMejoras = (g: Estado, e: Empresa) => mejorasDe(e).reduce((a, m) => a + (D.MEJORAS[m].mensual && e.mej?.[m] !== undefined ? costoMejora(g, e, m) / 30 : 0), 0)
/** Cuánto dejaría al mes, sin restar lo que cuesta. */
export function beneficio(g: Estado, e: Empresa, m: Mejora): number | null {
  const x = lectura(e); if (!x) return null
  const contrib = (x.rev - x.cogs) / x.meses
  if (m === 'calidad') { const d = e.mej?.calidad !== undefined ? defectos(g, e) / K.calidad : defectos(g, e); return (x.cogs / x.meses) * (1 - desperdicio(d * K.calidad) / desperdicio(d)) }
  if (m === 'preventivo') return K.falla * (1 - K.previene) * (e.tipo === 'granja' ? 15_000 * g.pl + contrib / 30 * 4 * 0.5 : 6500 * (e.tipo === 'fabrica' ? 7 : 1) * g.pl + contrib / 30 * 4 * 0.6)
  // Más capacidad solo sirve si la capacidad es lo que falta.
  return x.perdida.demanda > x.cap * 0.05 ? 0 : Math.max(0, contrib) * K.metodos
}
export function mejorar(g: Estado, e: Empresa, m: Mejora) {
  const k = costoMejora(g, e, m), q = D.MEJORAS[m]; if (!esPlanta(e) || de(m, e) === undefined || e.mej?.[m] !== undefined || g.co[0].caja < k) return false
  if (!q.mensual) M.invertir(g, e, k); (e.mej ??= {})[m] = g.dia
  anotar(g, 'Operación', `mejora:${m}:${e.id}`, k, (_, v) => `${q.nombre} en ${e.nombre}: ${pesos(v)}${q.mensual ? ' al mes' : ''}`); return true
}
export function dejar(g: Estado, e: Empresa, m: Mejora) { if (e.mej?.[m] === undefined || !D.MEJORAS[m].mensual) return false; delete e.mej[m]; anotar(g, 'Operación', `sinmejora:${m}:${e.id}`, 0, () => `Se quitó ${D.MEJORAS[m].nombre.toLowerCase()} en ${e.nombre}`); return true }
/** Verificar: el indicador de la mejora, tres meses antes y después de aplicarla. */
export function comparar(e: Empresa, m: Mejora): { que: string; antes: string; despues: string } | null {
  const d = e.mej?.[m], h = e.indH ?? []; if (d === undefined) return null
  const mes = Math.floor(d / 30), a = leer(e, h.filter(q => q.mes <= mes).slice(-3)), b = leer(e, h.filter(q => q.mes > mes + 1).slice(0, 3)); if (!a || !b) return null
  const f = (x: Lectura) => (m === 'calidad' ? pc(1 - x.cal) : m === 'preventivo' ? pc(x.perdida.maquina / x.cap) : `${nu(x.q / x.ref / x.dias, 0)} unidades`)
  return { que: m === 'calidad' ? 'Piezas malas' : m === 'preventivo' ? 'Capacidad perdida por fallas' : 'Producción al día', antes: f(a), despues: f(b) }
}

// ---------- Evaluación del proyecto de fábrica ----------
export interface Evaluacion { inversion: number; flujo: number; vpn: number; tir: number | null; meses: number | null; /** parte de la capacidad que hay que vender para no perder */ equilibrio: number; tasa: number; ventas: number; /** parte de la capacidad que comprarían los mayoristas */ estimado: number }
export const HORIZONTE = 120
/** Con todo el dinero, propio y prestado, para juzgar el proyecto y no cómo se paga. */
export function evaluar(g: Estado, p: string, q: M.CuentaFabrica, parte: number | null): Evaluacion {
  const n = M.plantilla('fabrica', [p]).filter(([, t]) => t === 'produccion').length, f = M.fijosFabrica(g, p), cap = (n * D.CAP.fabrica / D.P[p].ref) * 30
  const c = Object.entries(D.P[p].receta!).reduce((a, [m, k]) => a + (M.precioImportacion(g, m) + M.flete(g, m, 8)) * k, 0) + D.proceso(D.P[p]) * g.pl * M.ciudad(g).salarios, { precio, q: vende } = M.precioMayor(g, p, c, cap / 30), estimado = vende * 30 / cap, uso = parte ?? estimado
  const fijo = f.nomina + f.luz, contrib = cap * (precio - c), flujo = contrib * uso - fijo, inversion = q.total - q.taller + q.arranque, tasa = M.sede(g).interes * R.efectos(g, 0).interes + D.MUDANZA.extra
  const vp = (i: number) => flujo * (i ? (1 - (1 + i) ** -HORIZONTE) / i : HORIZONTE) - inversion
  let tir: number | null = null
  if (vp(0) > 0) { let a = 0, b = 1; for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (vp(m) > 0) a = m; else b = m } tir = (1 + a) ** 12 - 1 }
  return { inversion, flujo, vpn: vp((1 + tasa) ** (1 / 12) - 1), tir, meses: flujo > 0 ? Math.ceil(inversion / flujo) : null, equilibrio: contrib > 0 ? fijo / contrib : Infinity, tasa, ventas: cap * uso * precio, estimado }
}

// Contraloría: inventarios físicos en domingo, tolerancias de faltante y de merma, cobro de excedentes y arqueos de caja chica.
// Las tolerancias son estimaciones del comercio minorista adaptadas al juego.
import { CONTROL } from './datos'
import { avisar, ciudadId, type Empresa, type Estado, type Unidad } from './motor'
import { vigila } from './bolsa'
import * as E from './estres'
import { alcance } from './reinversion'
import * as R from './rh'
import type { Puesto } from './rh'

export type Revision = 'total' | 'rapido' | 'merma' | 'arqueo'
/** Resultado de una revisión. `pct` y `tol`: diferencia y tolerancia sobre la venta; en el arqueo, sobre el fondo. */
export interface Acta { dia: number; tipo: Revision; dif: number; pct: number; tol: number; /** lo que se cobra al personal */ cobro: number; quien: string; /** exactitud del inventario, de 0 a 1 */ eri?: number }
export interface Libreta {
  /** faltante que nadie ha descubierto, al costo */ falta: number
  /** venta desde el último conteo */ base: number
  /** venta y merma conocida del mes */ venta: number; merma: number
  /** cada mes se pierde un poco más o un poco menos */ suerte: number
  actas: Acta[]
}
export interface Contraloria { /** la empresa paga los excedentes en vez del personal */ absorbe?: boolean; /** ya se le explicó al jugador */ dicho?: boolean; /** tiempo extra del último conteo */ extra?: number; sem?: number; /** día del conteo cuyo resultado no ha visto el jugador */ ver?: number; /** lo mismo, para la merma del mes */ verMerma?: number; /** mostrar resultados solo si algo rebasa lo permitido */ solo?: boolean }

const pesos = (v: number) => '$' + Math.round(v).toLocaleString('es-MX')
export const seCuenta = (e: Empresa) => e.co === 0 && (e.tipo === 'tienda' || e.tipo === 'taller' || e.tipo === 'fabrica')
export const grande = (e: Empresa) => !!e.sup || e.tipo === 'fabrica'
export const libreta = (e: Empresa): Libreta => (e.ctl ??= { falta: 0, base: 0, venta: 0, merma: 0, suerte: 1, actas: [] })

/** Azar aparte: contar no cambia los conflictos, los clientes ni el rival de la misma partida. */
function dado(g: Estado) { const c = (g.ctl ??= {}); let t = (c.sem = ((c.sem ?? g.rh.gente.length * 7919 + 40013) + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

// ---------- Calendario ----------
export const domingo = (d: number) => d % 7 === 6
/** El último domingo de cada mes. */
export const tocaContar = (d: number) => domingo(d) && d % 30 >= 23
const mes = (d: number) => Math.floor(d / 30) % 12
export const tocaTotal = (d: number) => (mes(d) + 1) % CONTROL.total === 0
export const tocaArqueo = (d: number) => (mes(d) + 1) % CONTROL.arqueo === 0
export const proximo = (d: number, si: (d: number) => boolean = () => true) => { let k = d + 1; while (!(tocaContar(k) && si(k))) k++; return k }

// ---------- Lo que se pierde ----------
/** Con mal clima se pierde más; con buen clima, menos. */
export const animo = (g: Estado) => Math.max(0.5, Math.min(1.6, 1 + (45 - g.rh.clima) / 60))
const disuade = (g: Estado) => (1 - CONTROL.disuade * R.alMando(g, 'auditoria')) * (1 - 0.15 * R.alMando(g, 'ti')) * (1 - 0.2 * alcance(g, 'tecnologia'))
const robo = (e: Empresa) => Math.max(1, ciudadId(e.ci).robo ** 0.8)
export const tolInventario = (e: Empresa) => CONTROL.inventario * robo(e)
export const tolMerma = (e: Empresa) => CONTROL.merma[e.sup ? 'super' : e.tipo as 'tienda' | 'taller' | 'fabrica'] * (e.tipo === 'tienda' ? robo(e) : 1)
/** Una venta de tienda: devuelve la merma que se ve ese día. El resto falta en el estante y solo aparece al contar. */
export function perder(g: Estado, e: Empresa, venta: number) {
  const t = venta * R.merma(g, e), l = libreta(e), ve = t * (1 - CONTROL.oculto)
  l.falta += t * CONTROL.oculto * animo(g) * disuade(g) * l.suerte; l.base += venta; l.venta += venta; l.merma += ve; return ve
}
function planta(g: Estado, e: Empresa) {
  const v = e.u.reduce((a, u) => a + (u?.t === 'venta' ? u.hoy * u.precio : 0), 0), l = libreta(e)
  l.base += v; l.venta += v
  l.falta += v * CONTROL.planta * (R.conMando(g, e) ? 1 : 1.6) * ciudadId(e.ci).robo ** 0.5 * R.efectos(g, 0).merma * vigila(g) * animo(g) * disuade(g) * l.suerte
}

// ---------- Quién revisa ----------
export interface Revisor { nombre: string; cargo: string; hab: number; quien: { estres?: number }; dueno: boolean }
const delArea = (g: Estado, p: Puesto): Revisor | null => { const q = [p, `ger:${p}` as Puesto, `jef:${p}` as Puesto].filter(x => g.rh.ej[x]).sort((a, b) => g.rh.ej[b]!.hab - g.rh.ej[a]!.hab)[0]; if (!q) return null; const e = g.rh.ej[q]!; return { nombre: e.nombre, cargo: R.datosPuesto(q).nombre, hab: e.hab, quien: e, dueno: false } }
const tu = (g: Estado): Revisor => ({ nombre: g.rh.dir.nombre, cargo: R.cargoDueno(g), hab: 30 + 0.4 * g.rh.dir.energia, quien: g.rh.dir, dueno: true })
export const contralor = (g: Estado) => delArea(g, 'control') ?? tu(g)
export const auditor = (g: Estado) => delArea(g, 'auditoria') ?? tu(g)
/** Hasta 4 personas ayuda la mitad; con más, una de cada cinco. */
export const ayudan = (n: number) => (n <= 4 ? Math.ceil(n / 2) : Math.ceil(n * 0.2))
export const horas = (e: Empresa) => (grande(e) ? CONTROL.horas.grande : CONTROL.horas.chico)
/** Tiempo extra del conteo: horas dobles. */
export function costoExtra(g: Estado, e: Empresa) { const q = R.enEmpresa(g, e); return q.length ? (q.reduce((a, x) => a + x.sueldo, 0) / q.length / 30 / 8) * 2 * horas(e) * ayudan(q.length) : 0 }

// ---------- Cobro ----------
export const responsable = (g: Estado, e: Empresa) => R.enEmpresa(g, e).find(q => q.oficio === 'encargado')
/** Reparte un excedente entre quien responde y los demás. Nadie llega a deber más de un mes de sueldo; lo que no se cobra lo paga la empresa. */
export function cobrar(g: Estado, e: Empresa, exceso: number, parte: number) {
  if (g.ctl?.absorbe || exceso < 1) return 0
  const r = responsable(g, e), otros = R.enEmpresa(g, e).filter(q => q !== r); let t = 0
  const a = (q: R.Empleado, m: number) => { const v = Math.min(m, Math.max(0, q.sueldo - (q.debe ?? 0))); q.debe = (q.debe ?? 0) + v; t += v }
  if (r) a(r, exceso * parte); for (const q of otros) a(q, (exceso * (1 - parte)) / otros.length)
  return t
}
/** Se descuenta poco a poco en la nómina. */
function descontar(g: Estado) {
  for (const q of g.rh.gente) if (q.debe) {
    const v = Math.min(q.debe, q.sueldo * CONTROL.descuento), e = g.emp.find(x => x.id === q.emp), c = g.co[0]
    c.caja += v; c.l.nomina -= v; if (e) e.mes.ops -= v; q.debe -= v; if (q.debe < 0.5) delete q.debe
  }
}
/** Cobrar faltantes molesta al equipo. */
const molesta = (g: Estado, t: number) => { const n = g.rh.gente.reduce((a, q) => a + q.sueldo, 0); if (t > 0 && n > 0) g.rh.clima = Math.max(0, g.rh.clima - Math.min(1.2, (8 * t) / n)) }
const anotaActa = (e: Empresa, a: Acta) => { const l = libreta(e); l.actas.unshift(a); l.actas.length = Math.min(16, l.actas.length) }

// ---------- Inventario ----------
const valor = (u: Unidad) => u.s.q * u.s.c
const lotes = (e: Empresa) => e.u.filter((u): u is Unidad => !!u?.p && u.s.q > 0)
/** Análisis ABC: los productos que juntan la mayor parte del valor. */
export function claseA(e: Empresa) {
  const v: Record<string, number> = {}; for (const u of lotes(e)) v[u.p!] = (v[u.p!] ?? 0) + valor(u)
  const t = Object.values(v).reduce((a, x) => a + x, 0), ps: string[] = []; let s = 0
  for (const [p, x] of Object.entries(v).sort((a, b) => b[1] - a[1])) { if (s >= t * CONTROL.abc) break; ps.push(p); s += x }
  return { ps, parte: t > 0 ? s / t : 0 }
}
/** Cuenta un negocio. El faltante sale del inventario y se registra como gasto. */
export function contar(g: Estado, e: Empresa, quien: Revisor, total: boolean): Acta | null {
  const l = libreta(e), a = claseA(e), us = lotes(e).filter(u => total || a.ps.includes(u.p!)), hay = us.reduce((s, u) => s + valor(u), 0), parte = total ? 1 : a.parte
  if (l.base < 1 || hay < 1) return null
  const base = l.base * parte, v = Math.min(l.falta * parte * (0.7 + 0.3 * (quien.hab / 100)), hay * 0.6), c = g.co[0]
  for (const u of us) u.s.q *= 1 - v / hay
  c.l.operacion += v; e.mes.ops += v; g.merma += v; l.falta -= v; l.base -= base; l.suerte = 0.6 + 0.8 * dado(g)
  const tol = tolInventario(e), cobro = cobrar(g, e, v - base * tol, CONTROL.responsable.inventario)
  const acta: Acta = { dia: g.dia, tipo: total ? 'total' : 'rapido', dif: v, pct: v / base, tol, cobro, quien: quien.nombre, eri: 1 - v / hay }
  anotaActa(e, acta); return acta
}
export const fondo = (g: Estado, e: Empresa) => Math.round((CONTROL.fondo[e.sup ? 'super' : e.tipo as 'tienda' | 'taller' | 'fabrica'] * g.pl) / 100) * 100
/** Arqueo de caja chica: el faltante lo repone quien la tiene a su cargo. */
export function arquear(g: Estado, e: Empresa, quien: Revisor): Acta {
  const f = fondo(g, e), p = Math.max(0.08, Math.min(0.7, (0.2 + (45 - g.rh.clima) / 100) * (R.conMando(g, e) ? 1 : 1.4) * disuade(g))), falta = dado(g) < p ? f * (0.02 + 0.28 * dado(g) * animo(g)) : 0
  const ve = dado(g) < 0.6 + 0.4 * (quien.hab / 100) ? falta : 0, c = g.co[0]
  c.caja -= falta; c.l.operacion += falta; e.mes.ops += falta
  const r = responsable(g, e), m = ve > f * CONTROL.tolArqueo && r && !g.ctl?.absorbe ? Math.min(ve, Math.max(0, r.sueldo - (r.debe ?? 0))) : 0; if (m) r!.debe = (r!.debe ?? 0) + m
  const acta: Acta = { dia: g.dia, tipo: 'arqueo', dif: ve, pct: ve / f, tol: CONTROL.tolArqueo, cobro: m, quien: quien.nombre }; anotaActa(e, acta); return acta
}
export const mal = (a: Acta) => a.pct > a.tol
const resumen = (l: [Empresa, Acta][]) => { const m = l.filter(x => mal(x[1])).sort((a, b) => b[1].dif - a[1].dif); return m.length === 1 ? m[0][0].nombre : `${m[0][0].nombre} y ${m.length - 1} más` }

function conteo(g: Estado) {
  const es = g.emp.filter(seCuenta), q = contralor(g), l: [Empresa, Acta][] = [], arq: [Empresa, Acta][] = []; let extra = 0, pesa = 0
  for (const e of es) {
    const a = contar(g, e, q, !e.sup || tocaTotal(g.dia)); if (!a) continue
    l.push([e, a]); const k = costoExtra(g, e), c = g.co[0]; c.caja -= k; c.l.nomina += k; e.mes.ops += k; extra += k; pesa += grande(e) ? 2 : 1
  }
  if (!l.length) return
  ;(g.ctl ??= {}).extra = extra; E.sumar(q.quien, q.dueno ? Math.min(10, 1.2 * pesa) : Math.min(6, 0.4 * pesa))
  if (tocaArqueo(g.dia)) { const a = auditor(g); for (const [e] of l) arq.push([e, arquear(g, e, a)]); E.sumar(a.quien, Math.min(4, (a.dueno ? 0.5 : 0.2) * l.length)) }
  const cobro = [...l, ...arq].reduce((a, x) => a + x[1].cobro, 0), fuera = l.filter(x => mal(x[1])).length, caja = arq.filter(x => mal(x[1])).length; molesta(g, cobro)
  if (fuera || caja || !g.ctl.solo) g.ctl.ver = g.dia
  if (fuera || caja) avisar(g, `${fuera ? `El inventario salió fuera de tolerancia en ${resumen(l)}.` : 'Los inventarios salieron bien.'}${caja ? ` Faltó dinero en la caja chica de ${resumen(arq)}.` : ''}${cobro >= 1 ? ` Se cobrarán ${pesos(cobro)} al personal.` : ''} Revisa Finanzas, Control.`, 'mal')
  else if (!g.ctl.dicho) avisar(g, `Domingo de inventario: ${q.dueno ? 'contaste' : `${q.nombre} contó`} la mercancía y todo quedó dentro de la tolerancia. Se repite cada mes. Los resultados están en Finanzas, Control.`, 'info')
  g.ctl.dicho = true
}
/** Lo que salió en el conteo que falta por ver. */
export const resultado = (g: Estado) => g.emp.flatMap(e => { const a = e.co === 0 && g.ctl?.ver !== undefined ? e.ctl?.actas.filter(x => x.dia === g.ctl!.ver) ?? [] : [], i = a.find(x => x.tipo === 'total' || x.tipo === 'rapido'); return i ? [{ e, i, q: a.find(x => x.tipo === 'arqueo') }] : [] })
/** La merma del mes que falta por ver. */
export const mermaDelMes = (g: Estado) => g.emp.flatMap(e => { const a = e.co === 0 && g.ctl?.verMerma !== undefined ? e.ctl?.actas.find(x => x.tipo === 'merma' && x.dia === g.ctl!.verMerma) : undefined; return a ? [{ e, a }] : [] })
/** La merma del mes se compara con la venta. En talleres y fábricas son las piezas que salieron mal. */
function mermas(g: Estado) {
  const l: [Empresa, Acta][] = []
  for (const e of g.emp) if (seCuenta(e)) {
    const b = libreta(e), m = e.tipo === 'tienda' ? b.merma : e.ind?.valor ?? 0, v = b.venta; b.merma = b.venta = 0; if (v < 1) continue
    const tol = tolMerma(e), a: Acta = { dia: g.dia, tipo: 'merma', dif: m, pct: m / v, tol, cobro: cobrar(g, e, m - v * tol, CONTROL.responsable.merma), quien: contralor(g).nombre }; anotaActa(e, a); l.push([e, a])
  }
  const t = l.reduce((a, x) => a + x[1].cobro, 0); molesta(g, t); if (l.length && (!g.ctl?.solo || l.some(x => mal(x[1])))) (g.ctl ??= {}).verMerma = g.dia
  if (t >= 1) avisar(g, `La merma del mes rebasó la tolerancia en ${resumen(l)}. Se cobrarán ${pesos(t)} al personal. Revisa Finanzas, Control.`, 'mal')
}
/** Cada día, antes del cierre de mes. */
export function dia(g: Estado) {
  for (const e of g.emp) if (e.co === 0 && (e.tipo === 'taller' || e.tipo === 'fabrica')) planta(g, e)
  if (tocaContar(g.dia)) conteo(g)
  if (g.dia % 30 === 0) { mermas(g); descontar(g) }
}
/** La revisión más reciente de ese tipo. */
export const ultima = (e: Empresa, ...t: Revision[]) => e.ctl?.actas.find(a => t.includes(a.tipo))

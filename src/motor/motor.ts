import * as D from './datos'
import type { Ciudad, Depto, Tipo } from './datos'
import type { Modo } from './asesor'
import * as RH from './rh'
import * as CON from './conflictos'
import * as INC from './incidentes'
import * as IND from './industrial'
import * as EST from './estres'
import * as CAM from './campana'
import * as RAN from './rangos'
import * as CLA from './clase'
import * as SOC from './socios'
import * as COR from './corporativo'
import * as PLA from './planes'
import * as SEL from './seleccion'
import * as BOL from './bolsa'
import * as CTL from './control'
import * as POS from './posada'
import * as GUS from './gustos'
import type { Hecha, Mejora } from './reinversion'
import { anotar, nueva as bitacoraNueva, pesos, type Bitacora } from './bitacora'
const { P } = D

export interface Lote { q: number; /** costo real para la compañía */ c: number; /** costo en libros de la empresa (con precio de transferencia) */ b: number; ql: number }
export type ModoPrecio = 'manual' | 'inflacion' | 'gerente'
export interface Unidad {
  t: Depto; p: string | null; nv: number; s: Lote
  prov: 'auto' | 'imp' | number
  precio: number; modo: ModoPrecio; interno: boolean
  gasto: number
  /** salida diaria suavizada, movimiento de ayer, cuota de mercado */
  sal: number; hoy: number; cuota: number
}
export interface Cuentas { rev: number; cogs: number; ops: number; adv: number }
export interface Empresa {
  /** supermercado: desde cuándo, y cuántas de las tiendas que se entregaron ganaban dinero */ sup?: { desde: number; sanas: number }
  /** oficina pequeña, y si ya se avisó que no caben */ chica?: boolean; apretada?: boolean
  id: number; co: number; tipo: Tipo; nombre: string; /** ciudad donde está */ ci: string; x: number; y: number
  u: (Unidad | null)[]; suelo: number; obra: number; dep: number
  /** local rentado: `suelo` guarda el depósito */ rentado: boolean
  /** faltantes, merma e inventarios físicos */ ctl?: CTL.Libreta
  /** cámaras y control de inventario */ seguro?: boolean
  /** empaca granos y botanas en la trastienda */ empaca?: boolean
  /** venta diaria que se lograría con personal de sobra */ pot: number
  mes: Cuentas; hist: number[]
  /** producción del mes en curso y meses cerrados */ ind?: IND.Planta; indH?: IND.MesPlanta[]; /** mejoras aplicadas y desde qué día */ mej?: Partial<Record<IND.Mejora, number>>
  /** lo que hoy la ayuda o la estorba */ mal?: INC.Efecto[]; /** día en que estrenó equipo */ nuevo?: number
}
export interface Libro { ventas: number; costo: number; nomina: number; renta: number; operacion: number; central: number; ejecutivos: number; personal: number; publicidad: number; depreciacion: number; interes: number; impuesto: number; otros: number }
export interface Mes { mes: number; l: Libro; neta: number; caja: number; inv: number; fijo: number; deuda: number; patrimonio: number; dCaja: number; dInv: number; capex: number; dDeuda: number; dSocio: number; merma?: number; /** costo de las piezas malas de tus plantas; ya va dentro del costo del producto */ desecho?: number }
export interface Compania {
  id: number; nombre: string; color: string; caja: number; deuda: number; capital: number; retenidas: number
  l: Libro; hist: Mes[]; marca: Record<string, number>; perdidas: number; rojo: number
  capexMes: number; deudaMes: number; socioMes: number; cajaIni: number; invIni: number
}
export type Suelo = 'agua' | 'selva' | 'via' | 'lote' | 'edificio' | 'parque' | 'campo' | 'puerto'
export interface Casilla { t: Suelo; h: number; c: number }
export interface Evento { tipo: 'imp' | 'dem' | 'desastre'; p: string; m: number; fin: number }
export interface Aviso { dia: number; txt: string; tono: 'bien' | 'mal' | 'info' }
type Mercados = Record<string, { d: number; v: number[]; pm: number }>
/** Lo que es propio de cada ciudad. */
export interface Plaza { mapa: Casilla[]; ev: Evento[]; mkt: Mercados }
/** Logo de la compañía: uno prediseñado (`n`) o una imagen propia, y el día en que se eligió. */
export interface Logo { n: number; img?: string; dia: number; /** sustituyó a uno anterior */ cambio?: boolean; /** había tiendas suficientes para que renovara la imagen */ impulso?: boolean }
/** Crédito con el que empezó la compañía. `cuota` es el pago fijo mensual al terminar la gracia. */
export interface Credito { monto: number; saldo: number; tasa: number; cuota: number; gracia: number; /** pagos que hay que tener guardados */ reserva?: number }
/** `ciudad` es la plaza en uso: su mapa, eventos y mercado están en `mapa`, `ev` y `mkt`; los de las demás esperan en `plazas`. */
export interface Estado {
  v: 2; /** identifica la partida guardada */ idp?: string; semilla: number; ciudad: string; dia: number; pl: number
  /** donde empezó la compañía: ahí están su banco y sus oficinas */ sede: string
  /** ciudades donde la compañía ya opera */ abiertas: string[]
  plazas: Record<string, Plaza>
  mapa: Casilla[]; emp: Empresa[]; co: Compania[]; sig: number
  ev: Evento[]; avisos: Aviso[]; hechas: string[]
  mkt: Mercados
  credito: Credito | null
  /** con qué quiso empezar; sin valor, una tienda */ inicio?: 'taller'
  /** créditos para construir supermercados y fábricas */ obras?: (Credito & { de: string })[]
  logo: Logo | null
  /** cada cuánto recibe consejos */ modo: Modo
  /** consejos omitidos y el día en que se omitieron */ omitidos: Record<string, number>
  /** decisión de fin de año */ posada?: POS.Posada; /** planes que presentan los directores */ planes?: PLA.Planes; /** reinversiones hechas */ reinv?: Partial<Record<Mejora, Hecha>>
  /** reglas de contraloría */ ctl?: CTL.Contraloria; /** merma del mes en curso, en pesos */ merma: number; /** piezas malas del mes en curso, al costo */ desecho?: number
  fin: null | 'quiebra'; gano: boolean
  /** rango más alto del juego libre */ rango?: number
  /** solo en actividades de clase */ clase?: CLA.EnClase
  /** solo en partidas de la campaña */ mision?: CAM.EnMision
  rh: RH.Equipo
  soc: SOC.Sociedad
  bolsa?: BOL.Bolsa
  /** decisiones del jugador */ bitacora?: Bitacora
}

export const N = 18
export const PUERTO = { x: 15, y: 8 }
export const CENTRO = { x: 7, y: 6 }
export const idx = (x: number, y: number) => y * N + x
export const ciudadId = (id: string): Ciudad => D.CIUDADES.find(c => c.id === id)!
export const ciudad = (g: Estado): Ciudad => ciudadId(g.ciudad)
export const sede = (g: Estado): Ciudad => ciudadId(g.sede)
export const locales = (g: Estado) => g.emp.filter(e => e.ci === g.ciudad)
/** Cambia la ciudad en uso. */
export function ir(g: Estado, id: string) {
  if (id === g.ciudad || !g.plazas[id]) return
  const p = g.plazas[id]; delete g.plazas[id]
  g.plazas[g.ciudad] = { mapa: g.mapa, ev: g.ev, mkt: g.mkt }
  g.ciudad = id; g.mapa = p.mapa; g.ev = p.ev; g.mkt = p.mkt
}
/** Hace algo en otra ciudad y regresa a la que estaba en uso. */
export function en<T>(g: Estado, id: string, f: () => T): T {
  const a = g.ciudad; if (a === id) return f()
  ir(g, id); try { return f() } finally { ir(g, a) }
}
const enTodas = (g: Estado, f: () => void) => { for (const id of g.abiertas) en(g, id, f) }
/** Nombre de la ciudad para los avisos, solo si operas en varias. */
const lugar = (g: Estado) => (g.abiertas.length > 1 ? `${ciudad(g).nombre}: ` : '')
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

export function azar(g: { semilla: number }) {
  let t = (g.semilla = (g.semilla + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const elegir = <T,>(g: Estado, a: T[]) => a[Math.floor(azar(g) * a.length)]
export const libro0 = (): Libro => ({ ventas: 0, costo: 0, nomina: 0, renta: 0, operacion: 0, central: 0, ejecutivos: 0, personal: 0, publicidad: 0, depreciacion: 0, interes: 0, impuesto: 0, otros: 0 })
const cuentas0 = (): Cuentas => ({ rev: 0, cogs: 0, ops: 0, adv: 0 })
export const neta = (l: Libro) => l.ventas - l.costo - l.nomina - l.renta - l.operacion - l.central - l.ejecutivos - l.personal - l.publicidad - l.depreciacion - l.interes - l.impuesto + l.otros
export const resultado = (c: Cuentas) => c.rev - c.cogs - c.ops - c.adv

const cartel = (x: number, y: number) => (x * 7 + y * 13) % 5 < 3
function crearMapa(g: { semilla: number }, borde: Ciudad['borde']): Casilla[] {
  const m: Casilla[] = []
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let t: Suelo; let h = 0; const c = Math.floor(azar(g) * 6), r = azar(g)
    if (x >= 16) t = borde === 'selva' ? 'selva' : 'agua'
    else if (x === PUERTO.x && y === PUERTO.y) t = 'puerto'
    else if (y >= 13) t = x === 8 ? 'via' : 'campo'
    else if (x % 4 === 0 || y % 4 === 0) t = 'via'
    else if (r < 0.09) t = 'parque'
    else if (r < 0.5) { t = 'edificio'; h = Math.max(1, Math.round(5.5 - dist({ x, y }, CENTRO) * 0.5 + azar(g) * 2 - 0.5)) }
    else t = 'lote'
    m.push({ t, h, c })
  }
  // Siempre debe haber locales en renta para llegar a 10 tiendas aunque el rival también crezca.
  const libres = m.map((q, i) => ({ q, i })).filter(({ q, i }) => q.t === 'lote' && cartel(i % N, Math.floor(i / N)))
  for (let n = m.filter((q, i) => q.t === 'edificio' && cartel(i % N, Math.floor(i / N))).length; n < 30 && libres.length; n++) {
    const { q, i } = libres.splice(Math.floor(azar(g) * libres.length), 1)[0]
    q.t = 'edificio'; q.h = Math.max(1, Math.round(5 - dist({ x: i % N, y: Math.floor(i / N) }, CENTRO) * 0.5))
  }
  return m
}

const nuevaCo = (id: number, nombre: string, color: string, capital: number): Compania => ({
  id, nombre, color, caja: capital, deuda: 0, capital, retenidas: 0, l: libro0(), hist: [],
  marca: {}, perdidas: 0, rojo: 0, capexMes: 0, deudaMes: 0, socioMes: 0, cajaIni: capital, invIni: 0,
})

const mercados = (pl: number): Mercados => Object.fromEntries(D.CONSUMO.map(p => [p.id, { d: 0, v: [0, 0], pm: p.ref * pl }]))
/** Prepara los mapas de las ciudades que falten, sin alterar el azar de la partida. */
export function crearPlazas(g: Estado) {
  D.CIUDADES.forEach((c, i) => { if (c.id !== g.ciudad) g.plazas[c.id] ??= { mapa: crearMapa({ semilla: (g.semilla ^ ((i + 1) * 0x9e3779b1)) | 0 }, c.borde), ev: [], mkt: mercados(g.pl) } })
}
/** Condiciones del crédito para emprender según la parte que pone el dueño. */
export function creditoInicial(ci: Ciudad, propio: number): Credito | null {
  const o = D.ORIGEN.find(q => q.propio === propio) ?? D.ORIGEN[0], monto = Math.round(ci.capital * (1 - o.propio)); if (monto <= 0) return null
  const tasa = ci.interes + o.extra, i = tasa / 12, { meses, gracia } = D.CREDITO
  return { monto, saldo: monto, tasa, gracia, reserva: o.reserva, cuota: Math.ceil((monto * i) / (1 - (1 + i) ** (gracia - meses))) }
}
export function nuevaPartida(ciudadId: string, nombre: string, semilla = 1, director = 'Dirección general', foto = 0, propio = 1): Estado {
  const s = { semilla }
  const ci = D.CIUDADES.find(c => c.id === ciudadId)!, mapa = crearMapa(s, ci.borde)
  const g: Estado = {
    v: 2, semilla: s.semilla, ciudad: ciudadId, dia: 0, pl: 1, sede: ciudadId, abiertas: [ciudadId], plazas: {}, mapa, emp: [], sig: 1,
    co: [nuevaCo(0, nombre, '#e5246f', ci.capital), nuevaCo(1, 'Grupo Altamar', '#f08a00', ci.rival.capital)],
    ev: [], avisos: [], hechas: [], mkt: mercados(1), fin: null, gano: false, rh: RH.equipoNuevo(director, foto), soc: SOC.sociedadNueva(), credito: creditoInicial(ci, propio), logo: null, modo: 'aprendiz', omitidos: {}, merma: 0, bitacora: bitacoraNueva(),
  }
  if (g.credito) g.co[0].capital -= g.credito.monto
  crearPlazas(g)
  g.rh.sem = semilla ^ 0x5bd1e995
  avisar(g, `Bienvenido a ${ciudad(g).nombre}. Tienes ${ci.capital / 1000} mil pesos${g.credito ? `, ${g.credito.monto === ci.capital ? 'todos' : g.credito.monto / 1000 + ' mil'} prestados` : ''}: renta un local (edificios con letrero) para abrir tu primera tienda.`, 'info')
  return g
}
export function avisar(g: Estado, txt: string, tono: Aviso['tono']) {
  g.avisos.unshift({ dia: g.dia, txt, tono }); g.avisos.length = Math.min(g.avisos.length, 40)
}

// ---------- Precios y capacidades ----------
export const refHoy = (g: Estado, p: string) => P[p].ref * g.pl
/** Precio normal al público en la ciudad. */
export const refPublico = (g: Estado, p: string) => refHoy(g, p) * ciudad(g).precios
export function precioImportacion(g: Estado, p: string) {
  let m = 1; for (const e of g.ev) if (e.tipo === 'imp' && e.p === p) m *= e.m
  return refHoy(g, p) * (1 - P[p].margen) * m
}
export const flete = (g: Estado, p: string, d: number) => refHoy(g, p) * D.FLETE * d
export const factorNivel = (nv: number) => 1 + 0.6 * (nv - 1)
export function capacidad({ tipo, sup, mej }: { tipo: Tipo; sup?: object; mej?: Empresa['mej'] }, u: Unidad) {
  if (!u.p) return 0
  if (sup) return u.t === 'venta' ? (D.CAP.ventaTienda * D.SUPER.cap / P[u.p].ref) * factorNivel(u.nv) : 0
  const c = u.t === 'compra' ? (P[u.p].receta ? D.CAP.compraConsumo : D.CAP.compraMateria)
    : u.t === 'produccion' ? (tipo === 'granja' ? D.CAP.granja : tipo === 'taller' ? D.CAP.taller : D.CAP.fabrica)
    : u.t === 'venta' ? (tipo === 'tienda' ? D.CAP.ventaTienda : tipo === 'fabrica' || tipo === 'taller' ? D.CAP.ventaMayor : D.CAP.ventaGranja) : 0
  return (c / P[u.p].ref) * factorNivel(u.nv) * (u.t === 'produccion' && mej?.metodos !== undefined ? 1 + D.INGENIERIA.metodos : 1)
}
export const transito = (x: number, y: number) => Math.max(0.45, 1.35 - dist({ x, y }, CENTRO) * 0.075)
export function precioSuelo(g: Estado, x: number, y: number) {
  const t = g.mapa[idx(x, y)].t, c = Math.max(0, 1 - dist({ x, y }, CENTRO) / 14) ** 2
  const base = t === 'campo' ? 700_000 : t === 'edificio' ? 600_000 + 1_400_000 * c : 450_000 + 1_500_000 * c
  return Math.round((base * ciudad(g).suelo * g.pl) / 1000) * 1000
}
export const rentaMes = (g: Estado, x: number, y: number) => Math.round((precioSuelo(g, x, y) * D.RENTA) / 100) * 100
/** Locales disponibles en la planta baja de algunos edificios. */
export const seRenta = (g: Estado, x: number, y: number) => g.mapa[idx(x, y)].t === 'edificio' && cartel(x, y)
/** Algunos locales ya fueron abarrotes o farmacias y casi no hay que adaptarlos. */
export const yaListo = (g: Estado, x: number, y: number) => seRenta(g, x, y) && (x * 5 + y * 3) % 6 === 0
export function costoObra(g: Estado, t: Tipo, x: number, y: number, ps: string[] = []) {
  const k = t === 'taller' ? (D.TALLER[ps[0]]?.inversion ?? D.TIPOS.taller.costo) - plantilla(t, ps).length * D.TIPOS.taller.depto
    : t === 'oficina' && COR.cabeChica(g) ? D.OFICINA_CHICA.costo : t !== 'tienda' ? D.TIPOS[t].costo : !seRenta(g, x, y) ? D.OBRA_TIENDA_PROPIA : yaListo(g, x, y) ? D.OBRA_LISTA : D.TIPOS.tienda.costo
  return Math.round(k * g.pl * (t === 'tienda' || t === 'taller' ? ciudad(g).inversion : 1))
}
export const costoDepto = (g: Estado, t: Tipo, sup = false) => Math.round((sup ? D.SUPER.pasillo : D.TIPOS[t].depto) * g.pl * (t === 'tienda' || t === 'taller' ? ciudad(g).inversion : 1))
export const costoNivel = (g: Estado, t: Tipo, u: Unidad, sup = false) => Math.round((sup ? D.SUPER.nivel : D.TIPOS[t].nivel) * u.nv * g.pl)
export function gastoDiario(g: Estado, e: Empresa) {
  let n = 0; for (const u of e.u) if (u) n += 0.6 + 0.4 * u.nv
  // De abril a septiembre los enfriadores y el aire gastan más luz.
  const mes = Math.floor(g.dia / 30) % 12, calor = e.tipo !== 'tienda' ? 1 : mes >= 3 && mes <= 8 ? 1.3 : 0.75
  const k = e.sup ? D.SUPER : D.TIPOS[e.tipo]
  return ((e.chica ? D.OFICINA_CHICA.diario : k.diario) + n * k.diarioDepto) * calor * ciudadId(e.ci).luz * g.pl * RH.efectos(g, e.co).op
}

// ---------- Balance ----------
export function inventario(g: Estado, co: number) {
  let v = 0; for (const e of g.emp) if (e.co === co) for (const u of e.u) if (u) v += u.s.q * u.s.c
  return v
}
export function balance(g: Estado, co: number) {
  const c = g.co[co], inv = inventario(g, co); let suelo = 0, obra = 0
  for (const e of g.emp) if (e.co === co) { suelo += e.suelo; obra += e.obra - e.dep }
  const activos = c.caja + inv + suelo + obra
  const deuda = c.deuda + (co === 0 ? (g.credito?.saldo ?? 0) + (g.obras ?? []).reduce((a, k) => a + k.saldo, 0) : 0)
  return { caja: c.caja, inv, suelo, obra, activos, deuda, capital: c.capital, retenidas: c.retenidas + neta(c.l), patrimonio: activos - deuda }
}
/** El banco pide un año de ventas; con dos tiendas que ganan presta completo, antes solo una parte. */
export const limiteCredito = (g: Estado, co: number) => g.co[co].hist.filter(h => h.l.ventas > 0).length < 12 ? 0 : Math.max(0, Math.floor(balance(g, co).patrimonio * RH.efectos(g, co).credito * (sanas(g, co) >= 2 ? 1 : 0.4) / 10_000) * 10_000)
/** Lo que el banco todavía te prestaría, descontando todo lo que ya debes. */
export const disponible = (g: Estado, co: number) => Math.max(0, limiteCredito(g, co) - balance(g, co).deuda)
/** Dinero que el banco pide conservar en caja para abrir otra empresa o plaza. */
export const reservaBanco = (g: Estado) => g.credito ? Math.min(g.credito.saldo, g.credito.cuota * (g.credito.reserva ?? 0)) : 0
/** Lo que toca pagar este mes de todos los créditos con plazo: el inicial y los de obra. */
export function pagoCredito(g: Estado, mes = Math.floor(g.dia / 30)) {
  const r = { interes: 0, capital: 0 }; for (const k of [g.credito, ...(g.obras ?? [])]) { const p = pagoDe(k, mes); r.interes += p.interes; r.capital += p.capital } return r
}
export function pagoDe(k: Credito | null, mes: number) {
  if (!k || k.saldo <= 0) return { interes: 0, capital: 0 }
  const interes = (k.saldo * k.tasa) / 12; return { interes, capital: mes <= k.gracia ? 0 : Math.min(k.saldo, k.cuota - interes) }
}
function abonar(g: Estado, m: number) {
  const k = g.credito!, c = g.co[0]; k.saldo -= m; c.caja -= m; c.deudaMes -= m
  if (k.saldo < 0.5) { c.caja -= k.saldo; c.deudaMes -= k.saldo; g.credito = null; avisar(g, 'Terminaste de pagar el crédito con el que empezaste. La compañía ya no le debe a nadie ese dinero.', 'bien') }
}
function abonarObra(g: Estado, k: NonNullable<Estado['obras']>[number], m: number) {
  const c = g.co[0]; k.saldo -= m; if (k.saldo < 0.5) { m += k.saldo; k.saldo = 0 } c.caja -= m; c.deudaMes -= m
  if (!k.saldo) { g.obras = g.obras!.filter(x => x !== k); avisar(g, `Terminaste de pagar el crédito de ${k.de}.`, 'bien') }
}
export function adelantarObra(g: Estado, i: number, monto: number) {
  const k = g.obras?.[i]; if (!k) return 0
  const m = Math.min(monto, k.saldo, Math.max(0, g.co[0].caja)); if (m > 0) { abonarObra(g, k, m); anotar(g, 'Finanzas', 'adelantoObra', m, (_, t) => `Adelanto de ${pesos(t)} al crédito de ${k.de}`) } return m
}
/** Pago adelantado: baja la deuda y el crédito termina antes. */
export function adelantar(g: Estado, monto: number) {
  const m = Math.min(monto, g.credito?.saldo ?? 0, Math.max(0, g.co[0].caja)); if (m > 0) { abonar(g, m); anotar(g, 'Finanzas', 'adelanto', m, (_, t) => `Adelanto de ${pesos(t)} al crédito inicial`) } return Math.max(0, m)
}
export function prestamo(g: Estado, co: number, monto: number) {
  const c = g.co[co]
  const m = monto > 0 ? Math.min(monto, disponible(g, co)) : -Math.min(-monto, c.deuda, Math.max(0, c.caja))
  if (monto > 0 && m <= 0) return 0
  if (m > 0 && co === 0 && g.mision) g.mision.pidio = true
  c.deuda += m; c.caja += m; c.deudaMes += m
  if (co === 0 && Math.abs(m) > 0.5) anotar(g, 'Finanzas', m > 0 ? 'presta' : 'paga', Math.abs(m), (_, t) => m > 0 ? `Préstamo del banco por ${pesos(t)}` : `Pago de ${pesos(t)} al banco`)
  return m
}
export function gastar(g: Estado, co: number, k: 'operacion' | 'publicidad' | 'nomina' | 'renta' | 'central', m: number, e?: Empresa) {
  const c = g.co[co]; c.caja -= m; c.l[k] += m
  if (e) { if (k === 'publicidad') e.mes.adv += m; else e.mes.ops += m }
}
export function invertir(g: Estado, e: Empresa, m: number) { const c = g.co[e.co]; c.caja -= m; c.capexMes += m; e.obra += m }

// ---------- Construcción ----------
export function permitido(g: Estado, tipo: Tipo, x: number, y: number) {
  const t = g.mapa[idx(x, y)]?.t
  if (!t || g.emp.some(e => e.ci === g.ciudad && e.x === x && e.y === y)) return false
  return tipo === 'taller' ? seRenta(g, x, y) : tipo === 'tienda' || tipo === 'oficina' ? t === 'lote' || seRenta(g, x, y) : t === 'campo'
}
export const vecinas = (i: number) => {
  const r: number[] = [], x = i % 3, y = (i / 3) | 0
  for (let j = 0; j < 9; j++) if (j !== i && Math.abs((j % 3) - x) <= 1 && Math.abs(((j / 3) | 0) - y) <= 1) r.push(j)
  return r
}
const VEC = Array.from({ length: 9 }, (_, i) => vecinas(i))

export function precioInicial(g: Estado, tipo: Tipo, p: string) {
  const r = refHoy(g, p), v = tipo === 'tienda' ? refPublico(g, p) : tipo === 'fabrica' || tipo === 'taller' ? r * (1 - P[p].margen) * 0.92 : r * (1 - P[p].margen) * 0.85
  return redondear(v)
}
export const redondear = (v: number) => v >= 100 ? Math.round(v) : v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100
const unidad = (g: Estado, tipo: Tipo, t: Depto, p: string | null): Unidad => ({
  t, p, nv: 1, s: { q: 0, c: 0, b: 0, ql: 0 }, prov: 'auto', precio: p && t === 'venta' ? precioInicial(g, tipo, p) : 0,
  modo: 'inflacion', interno: false, gasto: t === 'publicidad' ? Math.round(60 * g.pl) : 0, sal: 0, hoy: 0, cuota: 0,
})
/** Distribución lista para usar de los 9 departamentos. */
export function plantilla(tipo: Tipo, ps: string[]): [number, Depto, string | null][] {
  const r: [number, Depto, string | null][] = []
  if (tipo === 'tienda') {
    ps.slice(0, 3).forEach((p, k) => r.push([k * 3, 'compra', p], [k * 3 + 1, 'venta', p]))
    if (ps.length) r.push([5, 'publicidad', null])
  } else if (tipo === 'fabrica' && ps[0]) {
    const ins = Object.keys(P[ps[0]].receta!)
    ins.forEach((m, k) => r.push([k, 'compra', m]))
    r.push([4, 'produccion', ps[0]]); if (ins.length < 3) r.push([3, 'produccion', ps[0]])
    r.push([7, 'venta', ps[0]])
  } else if (tipo === 'taller' && ps[0]) {
    Object.keys(P[ps[0]].receta!).forEach((m, k) => r.push([k, 'compra', m])); r.push([4, 'produccion', ps[0]], [7, 'venta', ps[0]])
  } else if (tipo === 'granja') {
    if (ps[0]) r.push([0, 'produccion', ps[0]], [1, 'produccion', ps[0]], [3, 'venta', ps[0]])
    if (ps[1]) r.push([7, 'produccion', ps[1]], [8, 'produccion', ps[1]], [5, 'venta', ps[1]])
  }
  return r
}
export const MAX_PLANTILLA: Record<Tipo, number> = { tienda: 3, taller: 1, fabrica: 1, granja: 2, cedis: 0, oficina: 0 }
export function costoTotal(g: Estado, tipo: Tipo, x: number, y: number, ps: string[]) {
  const r = seRenta(g, x, y)
  return (r ? rentaMes(g, x, y) * D.DEPOSITO : precioSuelo(g, x, y)) + costoObra(g, tipo, x, y, ps) + plantilla(tipo, ps).length * costoDepto(g, tipo)
}
/** Tienda con ganancia promedio en sus últimos 3 meses cerrados. */
export const rentable = (e: Empresa) => e.hist.length >= 3 && e.hist.slice(-3).reduce((a, b) => a + b, 0) > 0
export const tiendasDe = (g: Estado, co: number) => g.emp.filter(e => e.co === co && e.tipo === 'tienda')
/** Un supermercado cuenta como las cinco tiendas que sustituyó. */
export const cuantas = (g: Estado, co: number) => tiendasDe(g, co).reduce((a, e) => a + (e.sup ? D.SUPER.tiendas : 1), 0)
/** Las que ganan dinero. Los primeros tres meses, el supermercado vale por las que ganaban al entregarlas. */
export const sanas = (g: Estado, co: number) => tiendasDe(g, co).reduce((a, e) => a + (e.sup ? (e.hist.length < 3 ? e.sup.sanas : rentable(e) ? D.SUPER.tiendas : 0) : +rentable(e)), 0)
/** Tamaño para el corporativo y la Bolsa: 10 tiendas, 3 supermercados o una fábrica. Para la Bolsa, solo cuentan los que ganan dinero. */
export function tamano(g: Estado, co: number, ganan: boolean) {
  const l = g.emp.filter(e => e.co === co && (!ganan || rentable(e) || (!!e.sup && e.hist.length < 3 && e.sup.sanas >= D.SUPER.tiendas))), t = l.filter(e => e.tipo === 'tienda' && !e.sup).length, s = l.filter(e => e.sup).length, f = l.filter(e => e.tipo === 'fabrica').length, x = D.TAMANO
  const va = [[t, 'tienda'], [s, 'supermercado'], [f, 'fábrica']].filter(([n]) => n).map(([n, q]) => `${n} ${q}${n === 1 ? '' : 's'}`), lleva = va.length > 1 ? `${va.slice(0, -1).join(', ')} y ${va.at(-1)}` : va[0] ?? 'ninguno'
  return { lleva: `llevas ${lleva}`, ok: t / x.tiendas + s / x.supers + f / x.fabricas >= 1 - 1e-9, txt: `Tener ${x.tiendas} tiendas, ${x.supers} supermercados o una fábrica${ganan ? ', con ganancias en los últimos 3 meses' : ''} (llevas ${lleva})` }
}
export function requisitos(g: Estado, co: number, tipo: Tipo, rentado: boolean): { txt: string; ok: boolean }[] {
  const c = g.co[co], mias = g.emp.filter(e => e.co === co)
  if (tipo === 'tienda') return rentado ? [] : [{ txt: 'Tener 1.5 millones de pesos en caja', ok: c.caja >= D.CAJA_COMPRAR }]
  // Quien eligió empezar con un taller abre el primero sin más requisito que el dinero.
  if (tipo === 'taller') return co === 0 && g.inicio === 'taller' && !mias.length ? [] : [{ txt: 'Tener una tienda o un taller con ganancias en los últimos 3 meses', ok: mias.some(e => (e.tipo === 'tienda' || e.tipo === 'taller') && rentable(e)) }]
  if (tipo === 'granja') return [{ txt: 'Tener una tienda o un supermercado con ganancias', ok: sanas(g, co) > 0 }]
  if (tipo === 'cedis' || tipo === 'oficina') {
    const k = cuantas(g, co), z = tamano(g, co, false), l = [tipo === 'oficina' ? { txt: 'Tener a alguien en una gerencia o dirección', ok: co === 0 ? RH.pideOficina(g) : z.ok || k >= D.GRANDE } : { txt: `Tener ${D.GRANDE} tiendas o ${D.GRANDE / D.SUPER.tiendas} supermercados (${z.lleva})`, ok: k >= D.GRANDE }]
    return tipo === 'oficina' && mias.some(e => e.tipo === 'oficina') ? [...l, { txt: 'Solo puedes tener una', ok: false }] : l
  }
  // La tuya depende del producto: ver `requisitosFabrica`.
  if (co === 0 || mias.some(e => e.tipo === 'fabrica')) return []
  const n = sanas(g, co)
  return [{ txt: `Tener ${D.TIENDAS_FABRICA} tiendas con ganancias (llevas ${n})`, ok: n >= D.TIENDAS_FABRICA }, { txt: 'Tener 10 millones de pesos en caja', ok: c.caja >= D.CAJA_FABRICA }]
}

export function construir(g: Estado, co: number, tipo: Tipo, x: number, y: number, ps: string[]): Empresa | null {
  if (!g.abiertas.includes(g.ciudad) || !permitido(g, tipo, x, y)) return null
  if (co === 0 && tipo === 'fabrica') return abrirFabrica(g, x, y, ps[0], 0)
  if (co === 0 && tipo === 'taller' && yaTiene(g, ps[0])) return null
  const rentado = seRenta(g, x, y)
  if (g.co[co].caja < costoTotal(g, tipo, x, y, ps) + (co === 0 ? reservaBanco(g) : 0) || requisitos(g, co, tipo, rentado).some(r => !r.ok)) return null
  const base = tipo === 'taller' ? D.TALLER[ps[0]]?.nombre ?? 'Taller' : tipo === 'cedis' ? 'Distribución' : tipo === 'oficina' ? (co === 0 && COR.cabeChica(g) ? 'Oficina' : 'Corporativo') : tipo === 'fabrica' ? D.FABRICAS[ps[0]] ?? 'Fábrica' : D.TIPOS[tipo].nombre
  const n = Math.max(0, ...g.emp.filter(e => e.co === co && e.tipo === tipo && e.nombre.startsWith(base)).map(e => +(e.nombre.match(/(\d+)$/)?.[1] ?? 0))) + 1, suelo = rentado ? rentaMes(g, x, y) * D.DEPOSITO : precioSuelo(g, x, y)
  const e: Empresa = { id: g.sig++, co, tipo, nombre: `${base}${co ? ' Altamar' : ''} ${n}`, ci: g.ciudad, x, y, u: Array(9).fill(null), suelo, obra: 0, dep: 0, rentado, pot: 0, mes: cuentas0(), hist: [] }
  if (co === 0 && tipo === 'oficina' && COR.cabeChica(g)) e.chica = true
  const c = g.co[co]; c.caja -= suelo; c.capexMes += suelo
  invertir(g, e, costoObra(g, tipo, x, y, ps)); g.emp.push(e)
  for (const [i, t, p] of plantilla(tipo, ps)) ponerDepto(g, e, i, t, p)
  if (tipo === 'granja' && co === 0) for (const u of e.u) if (u?.t === 'venta') u.interno = true
  if (co === 0) anotar(g, 'Crecimiento', `abre:${e.id}`, suelo + e.obra, (_, t) => `Apertura de ${e.nombre} en ${ciudad(g).nombre}, ${pesos(t)}${ps.length ? `: ${ps.slice(0, 4).map(p => D.P[p].nombre.toLowerCase()).join(', ')}` : ''}`)
  if (co === 0) { if (tipo === 'tienda' && [3, 4, 5, 8].includes(tiendasDe(g, 0).length)) avisar(g, tiendasDe(g, 0).length === 4 ? 'Con 4 tiendas ya necesitas reparto y contador: es un gasto central nuevo cada mes.' : `Con ${tiendasDe(g, 0).length} tiendas compras en volumen: los mayoristas te dan ${(D.volumen(tiendasDe(g, 0).length) * 100).toLocaleString('es-MX')} % de descuento.`, 'info'); if (!g.emp.some(f => f.id === g.rh.dueno)) g.rh.dueno = e.id; if (tipo === 'oficina') COR.mudarDueno(g); RH.abrirPuestos(g) }
  return e
}
export const costoPlaza = (g: Estado, id = g.ciudad) => Math.round((D.PLAZA.costo * ciudadId(id).inversion * g.pl) / 1000) * 1000
export function requisitosPlaza(g: Estado, id = g.ciudad): { txt: string; ok: boolean }[] {
  const n = sanas(g, 0), k = costoPlaza(g, id), res = reservaBanco(g)
  return [{ txt: `Tener ${D.PLAZA.tiendas} tiendas con ganancias (llevas ${n})`, ok: n >= D.PLAZA.tiendas }, { txt: `Tener ${Math.round((k + res) / 1000)} mil pesos para trámites, viajes y bodega${res ? ', con la reserva que pide tu banco' : ''}`, ok: g.co[0].caja >= k + res }]
}
/** Empieza a operar en otra ciudad. Ahí el competidor ya tiene ventaja. */
export function abrirPlaza(g: Estado, id = g.ciudad) {
  if (g.abiertas.includes(id) || requisitosPlaza(g, id).some(r => !r.ok)) return false
  anotar(g, 'Crecimiento', `plaza:${id}`, costoPlaza(g, id), (_, t) => `Entrada a ${ciudadId(id).nombre}, ${pesos(t)}`)
  gastar(g, 0, 'central', costoPlaza(g, id)); g.abiertas.push(id)
  en(g, id, () => {
    const ci = ciudad(g), r = g.co[1], k = Math.min(ci.rival.max - 2, 2 + Math.floor(g.dia / 720)), pone = (ci.rival.capital + k * 420_000 * ci.inversion) * g.pl
    for (const p of D.CONSUMO) g.mkt[p.id].pm = p.ref * g.pl
    r.caja += pone; r.capital += pone; r.socioMes += pone
    const antes = g.avisos; g.avisos = []; for (let i = 0; i < k; i++) rival(g, 1); g.avisos = antes
    const n = locales(g).length
    avisar(g, `Ya puedes abrir empresas en ${ci.nombre}.${n ? ` Grupo Altamar llegó antes: tiene ${n}.` : ''}`, 'bien')
  })
  return true
}
/** Cámaras, rejas y conteo de inventario. */
export function asegurar(g: Estado, e: Empresa) {
  const k = D.SEGURIDAD.costo * g.pl; if (e.seguro || e.tipo !== 'tienda' || g.co[e.co].caja < k) return false
  invertir(g, e, k); anotar(g, 'Operación', 'seguro', k, (n, t) => `Cámaras y control de inventario en ${n === 1 ? '1 tienda' : `${n} tiendas`}, ${pesos(t)}`); return (e.seguro = true)
}
/** Selladora, báscula y bolsas en la trastienda: empacar granos y botanas a granel. */
export function empacar(g: Estado, e: Empresa) {
  const k = D.EMPACAR.costo * g.pl; if (e.empaca || e.tipo !== 'tienda' || g.co[e.co].caja < k) return false
  invertir(g, e, k); anotar(g, 'Operación', 'empaca', k, (n, t) => `Empaque propio en ${n === 1 ? '1 tienda' : `${n} tiendas`}, ${pesos(t)}`); return (e.empaca = true)
}
/** Lo que cuesta abrir otra tienda en un local normal, con su primer inventario. */
export const costoSucursal = (g: Estado) => ((D.TIPOS.tienda.costo + 7 * D.TIPOS.tienda.depto + 118_000) * ciudad(g).inversion + 14_000 * ciudad(g).suelo) * g.pl
export function comprarLocal(g: Estado, e: Empresa) {
  const c = g.co[e.co], v = en(g, e.ci, () => precioSuelo(g, e.x, e.y))
  if (!e.rentado || c.caja < D.CAJA_COMPRAR || c.caja < v - e.suelo) return false
  anotar(g, 'Finanzas', `local:${e.id}`, v - e.suelo, (_, t) => `Compra del local de ${e.nombre}, ${pesos(t)}`)
  c.caja -= v - e.suelo; c.capexMes += v - e.suelo; e.suelo = v; e.rentado = false; return true
}
export function ponerDepto(g: Estado, e: Empresa, i: number, t: Depto, p: string | null = null): boolean {
  if (e.ci !== g.ciudad) return en(g, e.ci, () => ponerDepto(g, e, i, t, p))
  if (e.u[i] || g.co[e.co].caja < costoDepto(g, e.tipo, !!e.sup) || !D.TIPOS[e.tipo].deptos.includes(t)) return false
  invertir(g, e, costoDepto(g, e.tipo, !!e.sup)); e.u[i] = unidad(g, e.tipo, t, p); return true
}
// ---------- De taller a fábrica ----------
const mioDe = (g: Estado, tipo: Tipo, giro?: string) => g.emp.filter(e => e.co === 0 && e.tipo === tipo && !!giro && giroDe(e) === giro)
/** Giro industrial de un taller o una fábrica. */
export const giroDe = (e: Empresa) => D.FABRICAS[e.u.find(u => u?.t === 'produccion' && u.p)?.p ?? '']
/** Un taller vende casi lo mismo con una tienda que con cinco: no hace falta repetirlo en la misma ciudad. */
export const yaTiene = (g: Estado, p: string) => [...mioDe(g, 'taller', D.FABRICAS[p]), ...mioDe(g, 'fabrica', D.FABRICAS[p])].find(e => e.ci === g.ciudad)
/** Parte de su tope que vende un taller. */
export const usoTaller = (e: Empresa) => e.u.reduce((a, u) => a + (u?.t === 'venta' && u.p ? u.sal * P[u.p].ref / D.CAP.taller : 0), 0)
/** El taller de esta ciudad que se convertiría en la fábrica. */
export const tallerPara = (g: Estado, p: string) => mioDe(g, 'taller', D.FABRICAS[p]).filter(e => e.ci === g.ciudad).sort((a, b) => b.hist.length - a.hist.length)[0]
export function requisitosFabrica(g: Estado, p: string): { txt: string; ok: boolean }[] {
  const giro = D.FABRICAS[p], t = tallerPara(g, p), k = D.MUDANZA; if (mioDe(g, 'fabrica', giro).length) return []
  const base = D.EN_TALLER.find(q => D.FABRICAS[q.id] === giro)!, uso = t ? usoTaller(t) : 0, gana = t ? t.hist.slice(-k.sanos).reduce((a, v) => a + v, 0) : 0
  return [{ txt: `Tener en ${ciudad(g).nombre} un taller de este giro: ${D.TALLER[base.id].nombre.toLowerCase()}`, ok: !!t },
    { txt: `Que lleve ${k.meses} meses trabajando${t ? ` (lleva ${t.hist.length})` : ''}`, ok: !!t && t.hist.length >= k.meses },
    { txt: `Que venda al menos ${Math.round(k.uso * 100)} % de su tope${t ? ` (va en ${Math.min(100, Math.floor(uso * 100))} %)` : ''}`, ok: uso >= k.uso },
    { txt: `Que haya ganado dinero en los últimos ${k.sanos} meses`, ok: !!t && t.hist.length >= k.sanos && gana > 0 }]
}
/** Lo que gasta la fábrica cada mes, venda o no. */
export function fijosFabrica(g: Estado, p: string) {
  const l = plantilla('fabrica', [p]), gente = l.reduce((a, [, t]) => a + (t === 'produccion' ? 6 : 1), 0), T = D.TIPOS.fabrica
  const nomina = gente * RH.sueldoOficio(g, 'obrero', g.ciudad) * g.rh.politica * (1 + D.CARGA)
  return { gente, nomina, luz: (T.diario + l.length * T.diarioDepto) * 30 * ciudad(g).luz * g.pl, desgaste: (T.costo + l.length * T.depto) * g.pl / T.vida }
}
export interface CuentaFabrica { suelo: number; obra: number; equipo: number; total: number; /** lo que se recupera del taller */ taller: number; credito: number; tasa: number; interes: number; cuota: number; contado: number; /** nómina y materia prima para empezar */ arranque: number; presta: boolean }
export function cotizarFabrica(g: Estado, x: number, y: number, p: string, parte: number): CuentaFabrica {
  const k = D.MUDANZA, t = tallerPara(g, p), suelo = precioSuelo(g, x, y), obra = costoObra(g, 'fabrica', x, y, [p]), equipo = plantilla('fabrica', [p]).length * costoDepto(g, 'fabrica'), total = suelo + obra + equipo
  const credito = Math.floor((total * Math.max(0, Math.min(0.5, parte))) / 1000) * 1000, tasa = sede(g).interes * RH.efectos(g, 0).interes + k.extra, i = tasa / 12, b = balance(g, 0), taller = t ? valorVenta(g, t) : 0
  return { suelo, obra, equipo, total, taller, credito, tasa, interes: credito * i, cuota: Math.ceil((credito * i) / (1 - (1 + i) ** (k.gracia - k.plazo))), contado: total - taller - credito,
    arranque: Math.round((fijosFabrica(g, p).nomina * k.nomina + k.materia * g.pl) / 1000) * 1000, presta: !credito || b.deuda + credito <= (b.activos + credito) * k.tope }
}
export function abrirFabrica(g: Estado, x: number, y: number, p: string, parte: number): Empresa | null {
  if (!g.abiertas.includes(g.ciudad) || !D.FABRICAS[p] || !permitido(g, 'fabrica', x, y) || requisitosFabrica(g, p).some(r => !r.ok)) return null
  const c = g.co[0], q = cotizarFabrica(g, x, y, p, parte), t = tallerPara(g, p); if (!q.presta || c.caja < q.contado + q.arranque + reservaBanco(g)) return null
  const base = D.FABRICAS[p], nombre = `${base} ${Math.max(0, ...g.emp.filter(e => e.co === 0 && e.tipo === 'fabrica' && e.nombre.startsWith(base)).map(e => +(e.nombre.match(/(\d+)$/)?.[1] ?? 0))) + 1}`
  const e: Empresa = { id: g.sig++, co: 0, tipo: 'fabrica', nombre, ci: g.ciudad, x, y, u: Array(9).fill(null), suelo: q.suelo, obra: 0, dep: 0, rentado: false, pot: 0, mes: cuentas0(), hist: [] }
  if (q.credito) {
    c.caja += q.credito; c.deudaMes += q.credito; if (g.mision) g.mision.pidio = true
    ;(g.obras ??= []).push({ de: nombre, monto: q.credito, saldo: q.credito, tasa: q.tasa, cuota: q.cuota, gracia: Math.floor(g.dia / 30) + D.MUDANZA.gracia })
  }
  c.caja -= q.suelo; c.capexMes += q.suelo; invertir(g, e, q.obra); g.emp.push(e)
  for (const [i, d, m] of plantilla('fabrica', [p])) ponerDepto(g, e, i, d, m)
  if (t) {
    for (const u of t.u) if (u?.p && u.s.q > 0) { const v = e.u.find(w => w?.p === u.p && w.t === u.t); if (v) { meter(v.s, u.s.q, u.s.c, u.s.b, u.s.ql); u.s = { q: 0, c: 0, b: 0, ql: 0 } } }
    const de = t.u.find(u => u?.t === 'venta' && u.p), a = e.u.find(u => u?.t === 'venta'); if (de && a) a.modo = de.modo
    RH.pasar(g, t, e); venderEmpresa(g, t)
  }
  anotar(g, 'Crecimiento', `abre:${e.id}`, q.total, (_, v) => `${nombre} en ${ciudad(g).nombre}, inversión de ${pesos(v)}${t ? `: ${t.nombre} se convirtió en fábrica` : ''}`)
  avisar(g, `Abriste ${nombre} en ${ciudad(g).nombre}.${t ? ` El personal de ${t.nombre} ya trabaja ahí; contrata a quienes faltan.` : ''}`, 'bien')
  if (!g.emp.some(f => f.id === g.rh.dueno)) g.rh.dueno = e.id
  RH.abrirPuestos(g); return e
}

// ---------- Supermercado ----------
/** Tiendas de la ciudad en uso que se pueden entregar, de la que menos deja a la que más. */
export const entregables = (g: Estado) => { const v = (e: Empresa) => e.hist.slice(-3).reduce((a, b) => a + b, 0); return tiendasDe(g, 0).filter(e => e.ci === g.ciudad && !e.sup).sort((a, b) => v(a) - v(b)) }
export function requisitosSuper(g: Estado): { txt: string; ok: boolean }[] {
  const n = entregables(g).length, cedis = g.emp.some(e => e.co === 0 && e.tipo === 'cedis' && RH.enEmpresa(g, e).length > 0)
  return [{ txt: 'Tener un centro de distribución con personal', ok: cedis }, { txt: `Entregar ${D.SUPER.tiendas} tiendas de ${ciudad(g).nombre} (tienes ${n})`, ok: n >= D.SUPER.tiendas }]
}
export interface Cotizacion { suelo: number; obra: number; equipo: number; total: number; /** valor de las tiendas entregadas */ tiendas: number; /** lo que falta por cubrir */ resta: number; credito: number; /** pérdida contable por entregar el equipo de las tiendas */ pierde: number; tasa: number; /** pago en la gracia y después */ interes: number; cuota: number; contado: number; /** el banco lo acepta */ presta: boolean }
export function cotizarSuper(g: Estado, x: number, y: number, dan: Empresa[], parte: number): Cotizacion {
  const suelo = precioSuelo(g, x, y), obra = Math.round(D.SUPER.obra * g.pl * ciudad(g).inversion), equipo = (D.EN_SUPER.length + 1) * costoDepto(g, 'tienda', true), total = suelo + obra + equipo
  const tiendas = dan.reduce((a, e) => a + valorVenta(g, e), 0), resta = Math.max(0, total - tiendas), credito = Math.round((resta * parte) / 1000) * 1000
  const tasa = sede(g).interes * RH.efectos(g, 0).interes + D.SUPER.extra, i = tasa / 12, cuota = Math.ceil((credito * i) / (1 - (1 + i) ** (D.SUPER.gracia - D.SUPER.meses))), b = balance(g, 0)
  return { suelo, obra, equipo, total, tiendas, resta, credito, pierde: Math.max(0, dan.reduce((a, e) => a + e.suelo + e.obra - e.dep, 0) - tiendas), tasa, interes: credito * i, cuota, contado: total - tiendas - credito, presta: !credito || (sanas(g, 0) >= D.SUPER.tiendas && b.deuda + credito <= (b.activos + credito) * D.SUPER.tope) }
}
/** Ganancia mensual aproximada del supermercado ya en marcha, antes de intereses, con los precios y la competencia de hoy. */
export function estimarSuper(g: Estado, x: number, y: number, dan: Empresa[]) {
  const e = { id: -1, co: 0, tipo: 'tienda', nombre: '', ci: g.ciudad, x, y, u: D.EN_SUPER.map(p => ({ ...unidad(g, 'tienda', 'venta', p.id), s: { q: 1, c: 0, b: 0, ql: 45 } })), sup: { desde: 0, sanas: 5 } } as unknown as Empresa
  const quedan = locales(g).filter(f => f.tipo === 'tienda' && !dan.includes(f)); let ventas = 0, bruto = 0, quita = 0
  for (const u of e.u) {
    const p = u!.p!, r = refPublico(g, p), o = proveedores(g, e, p)[0], cuesta = o.precio + o.flete; let otros = ciudad(g).comercio
    for (const f of quedan) for (const v of f.u) if (v?.t === 'venta' && v.p === p && v.s.q > 0) otros += atractivo(g, f, p, v.precio, v.s.ql)
    let antes = otros; for (const f of dan) for (const v of f.u) if (v?.t === 'venta' && v.p === p && v.s.q > 0) antes += atractivo(g, f, p, v.precio, v.s.ql)
    // Sin supervisor todavía: se cuenta como si ya lo hubiera.
    const a = atractivo(g, e, p, r, o.ql) / 0.88, q = Math.min((demanda(g, p) / temporada(g) * a) / (a + otros), capacidad(e, u!)); ventas += q * r; bruto += q * (r - cuesta)
    // Tus otras tiendas pierden parte de su clientela, que se va al supermercado.
    for (const f of quedan) if (f.co === 0) for (const v of f.u) if (v?.t === 'venta' && v.p === p && v.s.q > 0) quita += (demanda(g, p) / temporada(g)) * atractivo(g, f, p, v.precio, v.s.ql) * (1 / antes - 1 / (otros + a)) * (v.precio - v.s.c)
  }
  const gente = Math.max(6, ventas / (D.VENTA_PERSONA * D.SUPER.persona * g.pl)), sueldos = gente * RH.sueldoOficio(g, 'ventas', g.ciudad) * (1 + D.CARGA)
  const luz = (D.SUPER.diario + (D.EN_SUPER.length + 1) * D.SUPER.diarioDepto) * ciudad(g).luz * g.pl, obra = (D.SUPER.obra * ciudad(g).inversion + (D.EN_SUPER.length + 1) * D.SUPER.pasillo * ciudad(g).inversion) * g.pl
  return { ventas: ventas * 30, /** lo que dejan de ganar tus demás tiendas de la ciudad */ quita: Math.max(0, quita * 30), deja: (bruto - ventas * 0.015 - luz) * 30 - sueldos - obra / D.TIPOS.tienda.vida - (300 * 30 + D.SEGURIDAD.mes) * g.pl }
}
/** Entrega cinco tiendas y construye el supermercado. La gente y la mercancía pasan al nuevo local. */
export function abrirSuper(g: Estado, x: number, y: number, ids: number[], parte: number): Empresa | null {
  const dan = entregables(g).filter(e => ids.includes(e.id)), c = g.co[0]
  if (dan.length !== D.SUPER.tiendas || g.mapa[idx(x, y)]?.t !== 'lote' || !permitido(g, 'tienda', x, y) || requisitosSuper(g).some(r => !r.ok)) return null
  const q = cotizarSuper(g, x, y, dan, parte); if (!q.presta || c.caja < q.contado + reservaBanco(g)) return null
  const n = tiendasDe(g, 0).filter(e => e.sup).length + 1, nombre = `Supermercado ${n}`
  const s: Empresa = { id: g.sig++, co: 0, tipo: 'tienda', nombre, ci: g.ciudad, x, y, u: D.EN_SUPER.map(p => unidad(g, 'tienda', 'venta', p.id)), suelo: q.suelo, obra: 0, dep: 0, rentado: false, seguro: true, empaca: true, pot: dan.reduce((a, e) => a + e.pot, 0), mes: cuentas0(), hist: [], sup: { desde: g.dia, sanas: dan.filter(rentable).length } }
  s.u.push(unidad(g, 'tienda', 'publicidad', null)); for (const u of s.u) if (u?.t === 'publicidad') u.gasto = Math.round(300 * g.pl)
  if (q.credito) {
    const mes = Math.floor(g.dia / 30); c.caja += q.credito; c.deudaMes += q.credito; if (g.mision) g.mision.pidio = true
    ;(g.obras ??= []).push({ de: nombre, monto: q.credito, saldo: q.credito, tasa: q.tasa, cuota: q.cuota, gracia: mes + D.SUPER.gracia })
  }
  c.caja -= q.suelo; c.capexMes += q.suelo; invertir(g, s, q.obra + q.equipo); g.emp.push(s)
  for (const e of dan) {
    for (const u of e.u) if (u?.p && u.s.q > 0) { const v = s.u.find(w => w?.p === u.p); if (v) { meter(v.s, u.s.q, u.s.c, u.s.b, u.s.ql); u.s = { q: 0, c: 0, b: 0, ql: 0 } } }
    for (const u of e.u) if (u?.t === 'venta' && u.p) { const v = s.u.find(w => w?.p === u.p); if (v) v.sal += u.sal }
    RH.pasar(g, e, s); venderEmpresa(g, e)
  }
  RH.unSoloJefe(g, s)
  anotar(g, 'Crecimiento', `abre:${s.id}`, q.total, (_, t) => `${nombre} en ${ciudad(g).nombre}: cinco tiendas a cambio, e inversión de ${pesos(t)}`)
  avisar(g, `Abriste ${nombre} en ${ciudad(g).nombre}. Todo tu personal de esas cinco tiendas ya trabaja ahí.`, 'bien'); RH.abrirPuestos(g); return s
}
/** Liquida existencias al 50 % de su costo. */
function liquidar(g: Estado, e: Empresa, u: Unidad) {
  const v = u.s.q * u.s.c, c = g.co[e.co]
  c.caja += v * 0.5; c.l.otros -= v * 0.5; u.s = { q: 0, c: 0, b: 0, ql: 0 }
}
export function cambiarProducto(g: Estado, e: Empresa, i: number, p: string | null): void {
  if (e.ci !== g.ciudad) return en(g, e.ci, () => cambiarProducto(g, e, i, p))
  const u = e.u[i]; if (!u || u.p === p) return
  liquidar(g, e, u); u.p = p; u.sal = u.hoy = u.cuota = 0; u.prov = 'auto'
  if (p && u.t === 'venta') u.precio = precioInicial(g, e.tipo, p)
}
export function quitarDepto(g: Estado, e: Empresa, i: number) { const u = e.u[i]; if (u) { liquidar(g, e, u); e.u[i] = null } }
export function mejorar(g: Estado, e: Empresa, i: number): boolean {
  if (e.ci !== g.ciudad) return en(g, e.ci, () => mejorar(g, e, i))
  const u = e.u[i]; if (!u || u.nv >= D.NIVEL_MAX) return false
  const k = costoNivel(g, e.tipo, u, !!e.sup); if (g.co[e.co].caja < k) return false
  invertir(g, e, k); u.nv++; if (e.co === 0) anotar(g, 'Operación', 'nivel', k, (n, t) => `Mejora de ${n === 1 ? '1 departamento' : `${n} departamentos`}, ${pesos(t)}`); return true
}
export const valorVenta = (g: Estado, e: Empresa) => e.rentado ? e.suelo + (e.obra - e.dep) * 0.2 : en(g, e.ci, () => precioSuelo(g, e.x, e.y)) + (e.obra - e.dep) * 0.6
export function venderEmpresa(g: Estado, e: Empresa) {
  if (e.co === 0) { RH.cerrar(g, e); anotar(g, 'Crecimiento', `cierra:${e.id}`, 0, () => `Cierre de ${e.nombre} en ${ciudadId(e.ci).nombre}`) }
  const c = g.co[e.co]; e.u.forEach(u => u && liquidar(g, e, u))
  const v = valorVenta(g, e), libros = e.suelo + e.obra - e.dep
  c.caja += v; c.capexMes -= v; c.l.otros += v - libros
  g.emp.splice(g.emp.indexOf(e), 1)
  for (const f of g.emp) for (const u of f.u) if (u && u.prov === e.id) u.prov = 'auto'
}

// ---------- Existencias ----------
function meter(s: Lote, q: number, c: number, b: number, ql: number) {
  if (q <= 0) return
  const t = s.q + q
  s.c = (s.c * s.q + c * q) / t; s.b = (s.b * s.q + b * q) / t; s.ql = (s.ql * s.q + ql * q) / t; s.q = t
}
const sacar = (s: Lote, q: number) => { s.q -= q; if (s.q < 1e-9) s.q = 0 }
/** Existencias objetivo: siguen a la salida real para no congelar dinero. */
const objetivo = (e: Empresa, u: Unidad) => { const c = capacidad(e, u); return Math.min(c * 8, Math.max(c * 0.8, u.sal * 8)) }
function salida(u: Unidad, q: number) { u.hoy += q }

export interface Oferta { e: Empresa | null; u: Unidad | null; precio: number; flete: number; ql: number; propio: boolean }
/** Distancia de reparto. Entre ciudades suma la carretera a las calles de cada lado. */
export const lejos = (a: Empresa, b: Empresa) => a.ci === b.ci ? dist(a, b) : dist(a, PUERTO) + dist(b, PUERTO) + D.km(a.ci, b.ci) / D.KM_CALLE
export function proveedores(g: Estado, e: Empresa, p: string): Oferta[] {
  if (e.ci !== g.ciudad) return en(g, e.ci, () => proveedores(g, e, p))
  const r: Oferta[] = [], fx = RH.efectos(g, e.co)
  // A otra ciudad solo se manda mercancía propia.
  for (const f of g.emp) if (f !== e && f.tipo !== 'tienda' && (f.ci === e.ci || f.co === e.co)) for (const u of f.u)
    if (u && u.t === 'venta' && u.p === p && (f.co === e.co || !u.interno))
      r.push({ e: f, u, precio: u.precio, flete: flete(g, p, lejos(e, f)) * fx.flete, ql: u.s.ql, propio: f.co === e.co })
  r.push({ e: null, u: null, precio: precioImportacion(g, p) * fx.compras * (e.co === 0 && g.soc.socio ? 1 - SOC.DESCUENTO : 1), flete: flete(g, p, dist(e, PUERTO)) * fx.flete, ql: 45, propio: false })
  const imp = r[r.length - 1]
  if (P[p].receta) imp.precio *= 1 - D.volumen(cuantas(g, e.co))
  imp.precio *= INC.factor(g, e, 'costo', p)
  // Con centro propio, todo proveedor entrega ahí camiones completos y tus camionetas reparten.
  const rep = COR.reparto(g, e); if (rep) for (const o of r) { if (!o.propio) o.precio *= 1 - D.CEDIS.precio * rep; o.flete *= 1 - D.CEDIS.flete * rep }
  if (e.empaca && D.EMPACAR.productos.includes(p)) imp.precio *= 1 - D.EMPACAR.ahorro
  const nota = (o: Oferta) => (o.propio ? -1e9 : 0) + (o.precio + o.flete) / (1 + (o.ql - 45) * 0.006) / refHoy(g, p)
  return r.sort((a, b) => nota(a) - nota(b))
}

function comprar(g: Estado, e: Empresa, u: Unidad) {
  const p = u.p!; let falta = Math.min(capacidad(e, u), objetivo(e, u) - u.s.q)
  if (falta <= 0) return
  const c = g.co[e.co], llega = INC.factor(g, e, 'surtido', p) > 0
  for (const o of proveedores(g, e, p)) {
    if (falta <= 1e-9) break
    if (!llega && !o.propio) continue
    if (u.prov === 'imp' ? o.e !== null : u.prov !== 'auto' && o.e?.id !== u.prov) continue
    const total = o.precio + o.flete, pago = o.propio ? o.flete : total
    let q = Math.min(falta, o.u ? o.u.s.q : Infinity)
    if (pago > 0) q = Math.min(q, Math.max(0, c.caja) / pago)
    if (q <= 1e-9) continue
    if (o.u && o.e) {
      const s = o.u.s
      o.e.mes.rev += q * o.precio; o.e.mes.cogs += q * s.b
      if (!o.propio) { const v = g.co[o.e.co]; v.caja += q * o.precio; v.l.ventas += q * o.precio; v.l.costo += q * s.c }
      meter(u.s, q, o.propio ? s.c + o.flete : total, total, s.ql)
      salida(o.u, q); sacar(s, q)
    } else meter(u.s, q, total, total, o.ql)
    c.caja -= q * pago; falta -= q
  }
}
function producir(g: Estado, e: Empresa, i: number) {
  const u = e.u[i]!, p = P[u.p!]
  const cap = capacidad(e, u), hace = RH.rendimiento(g, e), falta = Math.max(0, Math.min(cap, objetivo(e, u) - u.s.q)), sirve = INC.factor(g, e, 'produccion'), mia = e.co === 0, d = IND.defectos(g, e), mas = IND.desperdicio(d)
  let q = Math.min(cap * hace, falta); const queda = { demanda: falta, maquina: cap * sirve, gente: q, materia: q, caja: q }
  const anota = () => { if (mia) IND.registrar(e, p.ref, cap, queda, e.tipo === 'granja' ? 0 : d) }
  if (q <= 0) { anota(); return }
  const c = g.co[e.co]
  if (e.tipo === 'granja') {
    const k = p.ref * (1 - p.margen) * g.pl * D.COSTO_CULTIVO * ciudad(g).salarios
    q = Math.min(q, Math.max(0, c.caja) / k); queda.caja = q; anota(); if (q <= 0) return
    c.caja -= q * k; meter(u.s, q, k, k, 45 + 7 * u.nv + RH.efectos(g, e.co).calidad + (e.co === 0 ? 6 * RH.alMando(g, 'produccion') : 0)); return
  }
  const rec = Object.entries(p.receta!)
  const fuentes = rec.map(([m]) => VEC[i].map(j => e.u[j]).filter((v): v is Unidad => !!v && v.t === 'compra' && v.p === m && v.s.q > 0))
  rec.forEach(([, n], k) => { q = Math.min(q, fuentes[k].reduce((a, v) => a + v.s.q, 0) / (n * mas)) }); queda.materia = q
  const k = D.proceso(p, e.tipo === 'taller' ? D.COSTO_TALLER : D.COSTO_PRODUCIR) * g.pl * ciudad(g).salarios * mas
  q = Math.min(q, Math.max(0, c.caja) / k); queda.caja = q; anota()
  if (q <= 1e-9) return
  let cc = 0, bb = 0, ql = 0, peso = 0
  rec.forEach(([m, n], j) => {
    let r = q * n * mas
    for (const v of fuentes[j]) {
      const t = Math.min(r, v.s.q); if (t <= 0) continue
      cc += t * v.s.c; bb += t * v.s.b; ql += t * v.s.ql * P[m].ref; peso += t * P[m].ref
      salida(v, t); sacar(v.s, t); r -= t
    }
  })
  c.caja -= q * k; if (mia) { const v = (cc + q * k) * d; g.desecho = (g.desecho ?? 0) + v; e.ind!.valor = (e.ind!.valor ?? 0) + v }
  meter(u.s, q, cc / q + k, bb / q + k, 0.5 * (ql / peso) + 0.5 * (40 + 10 * u.nv) + RH.efectos(g, e.co).calidad + (e.co === 0 ? 6 * RH.alMando(g, 'produccion') : 0) + (e.mej?.calidad !== undefined ? 3 : 0))
}
function surtir(e: Empresa, i: number) {
  if (e.sup) return
  const u = e.u[i]!; let falta = objetivo(e, u) - u.s.q; if (falta <= 0) return
  const fs = VEC[i].map(j => e.u[j]).filter((v): v is Unidad => !!v && v.p === u.p && v.s.q > 0 && (v.t === 'produccion' || (v.t === 'compra' && e.tipo === 'tienda')))
  for (const v of fs) {
    const q = Math.min(falta, v.s.q); if (q <= 0) continue
    meter(u.s, q, v.s.c, v.s.b, v.s.ql); salida(v, q); sacar(v.s, q); falta -= q
  }
}

// ---------- Mercado al público ----------
/** Cuánto se vende este mes respecto a un mes normal. */
export const temporada = (g: Estado, mes = Math.floor(g.dia / 30) % 12) => { const t = ciudad(g).temporada; return (t[mes] * 12) / t.reduce((a, b) => a + b, 0) }
export function demanda(g: Estado, p: string) {
  let m = 1; for (const e of g.ev) if (e.tipo === 'desastre' || (e.tipo === 'dem' && e.p === p)) m *= e.m
  m *= temporada(g)
  const ci = ciudad(g), ciclo = 1 + ci.vaiven * Math.sin((g.dia / ci.periodo) * 2 * Math.PI), crece = 1 + g.dia * 0.00005
  return (P[p].demanda / P[p].ref) * ci.mercado * m * ciclo * crece
}
/** Sensibilidad al precio: los productos de margen bajo son los que la gente más compara. */
export const sensible = (p: string) => Math.min(6, 1 / P[p].margen)
export function atractivo(g: Estado, e: Empresa, p: string, precio: number, ql: number) {
  const d = P[p], marca = marcaDe(g, e.co, p)
  const nivel = e.u.find(u => u?.t === 'venta' && u.p === p)?.nv ?? 1
  return efectoLogo(g, e.co, 'clientes') * INC.factor(g, e, 'venta', p) * RH.efectos(g, e.co).atrae * RH.mando(g, e) * (e.sup ? D.SUPER.atrae : 1) * (1 + 0.12 * (nivel - 1)) * transito(e.x, e.y) * (!d.gancho && e.u.some(u => u?.t === 'venta' && u.p && P[u.p].gancho && u.s.q > 0) ? D.EFECTO_GANCHO : 1) * Math.pow(refPublico(g, p) / Math.max(precio, refPublico(g, p) * 0.05), sensible(p)) * Math.exp(d.calidad * (ql - 45) / 100 + d.marca * marca / 100)
}
function mercado(g: Estado) {
  const aqui = locales(g)
  const ventas: { e: Empresa; u: Unidad; p: string; q: number }[] = []
  for (const p of D.CONSUMO) {
    const of: { e: Empresa; u: Unidad; a: number }[] = []; let suma = ciudad(g).comercio
    for (const e of aqui) if (e.tipo === 'tienda') for (const u of e.u) if (u && u.t === 'venta' && u.p === p.id) {
      if (u.s.q <= 0) { u.cuota *= 0.8; continue }
      const a = atractivo(g, e, p.id, u.precio, u.s.ql); suma += a; of.push({ e, u, a })
    }
    const d = demanda(g, p.id)
    for (const o of of) ventas.push({ ...o, p: p.id, q: Math.min((d * o.a) / suma, capacidad(o.e, o.u), o.u.s.q) })
  }
  // El personal limita cuánto se puede atender en cada tienda.
  const pot = new Map<Empresa, number>(); for (const v of ventas) pot.set(v.e, (pot.get(v.e) ?? 0) + v.q * v.u.precio)
  const sumas: Record<string, { v: number[]; imp: number; tot: number }> = {}
  for (const e of aqui) if (e.tipo === 'tienda') e.pot = e.pot * 0.85 + (pot.get(e) ?? 0) * 0.15
  for (const { e, u, p, q: q0 } of ventas) {
    const q = q0 * Math.min(1, RH.atiende(g, e) / (pot.get(e) || 1)), c = g.co[e.co], d = demanda(g, p), s = (sumas[p] ??= { v: [0, 0], imp: 0, tot: 0 })
    c.caja += q * u.precio; c.l.ventas += q * u.precio; c.l.costo += q * u.s.c
    e.mes.rev += q * u.precio; e.mes.cogs += q * u.s.b
    const pierde = e.co === 0 ? CTL.perder(g, e, q * u.precio) : q * u.precio * RH.merma(g, e); if (e.co === 0) g.merma += pierde
    gastar(g, e.co, 'operacion', pierde, e); salida(u, q); sacar(u.s, q); u.cuota = u.cuota * 0.8 + (q / d) * 0.2; s.v[e.co] += q; s.imp += q * u.precio; s.tot += q
  }
  for (const p of D.CONSUMO) {
    const d = demanda(g, p.id), m = g.mkt[p.id], s = sumas[p.id] ?? { v: [0, 0], imp: 0, tot: 0 }
    m.d = d; m.v = m.v.map((o, k) => o * 0.9 + (s.v[k] / d) * 0.1); m.pm = (s.imp + (d - s.tot) * refPublico(g, p.id)) / d
  }
  mayoreo(g)
}
const demandaMayoreo = (g: Estado, p: string) => P[p].receta ? D.MAYOREO.consumo / (P[p].ref * (1 - P[p].margen)) : D.MAYOREO.materia / P[p].ref
const atractivoMayoreo = (g: Estado, p: string, precio: number, ql: number) => Math.pow(precioImportacion(g, p) / Math.max(precio, 0.01), 5) * Math.exp((ql - 45) / 60)
const demandaVecinos = (g: Estado, p: string) => (D.VECINOS.demanda * (D.TALLER[p]?.zona ?? 1) * ciudad(g).mercado * 40 / ciudad(g).comercio) / (P[p].ref * (1 - P[p].margen))
function vender(g: Estado, e: Empresa, u: Unidad, q: number) {
  const c = g.co[e.co]
  c.caja += q * u.precio; c.l.ventas += q * u.precio; c.l.costo += q * u.s.c; e.mes.rev += q * u.precio; e.mes.cogs += q * u.s.b; salida(u, q); sacar(u.s, q)
}
/** Fábricas y granjas venden también a mayoristas de la región. */
function mayoreo(g: Estado) {
  const of: Record<string, { e: Empresa; u: Unidad; a: number }[]> = {}
  const aqui = locales(g)
  for (const e of aqui) if (e.tipo === 'taller') for (const u of e.u) if (u?.t === 'venta' && u.p && !u.interno && u.s.q > 0) {
    // Un taller no llega a los mayoristas de la región: les vende a los abarrotes de las colonias vecinas.
    const a = atractivoMayoreo(g, u.p, u.precio, u.s.ql), hay = aqui.filter(f => f.tipo === 'taller' && f.u.some(v => v?.t === 'venta' && v.p === u.p && !v.interno)).length
    vender(g, e, u, Math.min((demandaVecinos(g, u.p) * a) / (a * hay + D.VECINOS.otros), u.s.q))
  }
  for (const e of aqui) if (e.tipo !== 'tienda' && e.tipo !== 'taller') for (const u of e.u) if (u?.t === 'venta' && u.p && !u.interno && u.s.q > 0) (of[u.p] ??= []).push({ e, u, a: atractivoMayoreo(g, u.p, u.precio, u.s.ql) })
  for (const p in of) {
    const suma = of[p].reduce((a, o) => a + o.a, D.MAYOREO.otros)
    for (const { e, u, a } of of[p]) {
      vender(g, e, u, Math.min((demandaMayoreo(g, p) * a) / suma, u.s.q))
    }
  }
}
/** Mejor precio de mayoreo, y cuánto vende al día, de una fábrica que puede hacer `cap` unidades al día con costo `c`. */
export function precioMayor(g: Estado, p: string, c: number, cap: number) {
  const imp = precioImportacion(g, p), dem = demandaMayoreo(g, p); let mejor = { precio: imp * 0.9, q: 0 }, gm = -Infinity
  for (let k = 0.5; k <= 0.95; k += 0.01) { const a = atractivoMayoreo(g, p, imp * k, 50), q = Math.min(cap, (dem * a) / (a + D.MAYOREO.otros)), gan = (imp * k - c) * q; if (gan > gm) { gm = gan; mejor = { precio: imp * k, q } } }
  return mejor
}
/** Precio que maximiza la ganancia diaria estimada de un departamento de ventas. */
export function precioSugerido(g: Estado, e: Empresa, u: Unidad): number {
  if (e.ci !== g.ciudad) return en(g, e.ci, () => precioSugerido(g, e, u))
  const p = u.p!, r = refHoy(g, p)
  if (e.tipo !== 'tienda') {
    const imp = precioImportacion(g, p), c = u.s.b > 0 ? u.s.b : r * 0.45, q0 = u.s.q > 0 ? u.s.ql : 50, chico = e.tipo === 'taller', dem = chico ? demandaVecinos(g, p) : demandaMayoreo(g, p), otros = chico ? D.VECINOS.otros : D.MAYOREO.otros; let mejor = imp * 0.9, gm = -Infinity
    for (let k = 0.5; k <= 0.95; k += 0.01) { const a = atractivoMayoreo(g, p, imp * k, q0), gan = (imp * k - c) * Math.min(capacidad(e, u), (dem * a) / (a + otros)); if (gan > gm) { gm = gan; mejor = imp * k } }
    return redondear(mejor)
  }
  const rp = refPublico(g, p), ql = u.s.q > 0 ? u.s.ql : 45, costo = u.s.b > 0 ? u.s.b : precioImportacion(g, p)
  let otros = ciudad(g).comercio
  for (const f of g.emp) if (f.ci === e.ci && f.tipo === 'tienda') for (const v of f.u) if (v && v !== u && v.t === 'venta' && v.p === p && v.s.q > 0) otros += atractivo(g, f, p, v.precio, v.s.ql)
  const d = demanda(g, p), cap = capacidad(e, u); let mejor = rp, gm = -Infinity
  for (let k = 0.5; k <= 1.8; k += 0.02) {
    const a = atractivo(g, e, p, rp * k, ql), gan = (rp * k - costo) * Math.min(cap, (d * a) / (a + otros))
    if (gan > gm) { gm = gan; mejor = rp * k }
  }
  return redondear(mejor)
}

// ---------- Publicidad y gastos ----------
function publicidad(g: Estado) {
  for (const c of g.co) for (const p in c.marca) c.marca[p] *= 0.997
  for (const e of g.emp) e.u.forEach((u, i) => {
    if (!u || u.t !== 'publicidad') return
    const ps = [...new Set((e.sup ? e.u : VEC[i].map(j => e.u[j])).filter(v => v && v.t === 'venta' && v.p && P[v.p].receta).map(v => v!.p!))]
    u.hoy = 0; const c = g.co[e.co], gasto = Math.min(u.gasto, 1500 * factorNivel(u.nv) * g.pl)
    if (!ps.length || c.caja < gasto) return
    gastar(g, e.co, 'publicidad', gasto, e); u.hoy = gasto
    for (const p of ps) { const m = c.marca[p] ?? 0; c.marca[p] = m + (gasto / g.pl / ps.length) * 0.0015 * RH.efectos(g, e.co).anuncios * (1 - m / 100) * (1 + 0.15 * (u.nv - 1)) }
  })
}

// ---------- Un día ----------
export function dia(g: Estado) {
  if (g.fin || g.mision?.fin || g.clase?.fin) return
  g.dia++
  for (const e of g.emp) for (const u of e.u) if (u) u.hoy = 0
  enTodas(g, () => operar(g)); enTodas(g, () => mercado(g)); publicidad(g)
  for (const c of g.co) { const k = D.central(cuantas(g, c.id)); if (k) gastar(g, c.id, 'central', (k * g.pl * sede(g).salarios * RH.efectos(g, c.id).central * (c.id ? 1 : 1 - D.OFICINA.central * COR.apoyo(g))) / 0.9 / 30) }
  BOL.dia(g)
  RH.pagarDireccion(g); CON.dia(g); EST.dia(g)
  for (const e of g.emp) for (const u of e.u) if (u) u.sal = u.sal * 0.8 + u.hoy * 0.2
  if (g.dia % 10 === 0) enTodas(g, () => gerentes(g))
  enTodas(g, () => { g.ev = g.ev.filter(e => e.fin > g.dia) })
  CTL.dia(g); POS.dia(g); COR.dia(g); SEL.dia(g); PLA.dia(g)
  if (g.dia % 30 === 0) { cierreMes(g); GUS.cerrarMes(g) }
  if (g.logo?.impulso && g.dia === g.logo.dia + D.CAMBIO_LOGO.dias) avisar(g, 'La gente ya reconoce tu logo nuevo y le gusta: durante un año tus tiendas atraen más clientes.', 'bien')
  misiones(g); RAN.revisar(g)
  for (const c of g.co) {
    c.rojo = c.caja < 0 ? c.rojo + 1 : 0
    if (c.id === 0) {
      if (c.rojo === 1) avisar(g, 'Tu caja está en negativo. Pide un préstamo, aporta tus ahorros o vende algo: a los 60 días quiebras.', 'mal')
      if (c.rojo >= 60) { g.fin = 'quiebra'; avisar(g, 'Quiebra: 60 días con la caja en negativo.', 'mal') }
    }
  }
  CAM.revisar(g); CLA.revisar(g)
}
/** Producción, compras y gastos del día en la ciudad en uso. */
function operar(g: Estado) {
  const aqui = locales(g), n = aqui.length, ini = n ? g.dia % n : 0
  for (let k = 0; k < n; k++) {
    const e = aqui[(ini + k) % n]
    for (let i = 0; i < 9; i++) { const u = e.u[i]; if (u?.p && u.t === 'produccion') producir(g, e, i) }
    for (let i = 0; i < 9; i++) { const u = e.u[i]; if (u?.p && u.t === 'venta') surtir(e, i) }
    for (const u of e.u) if (u?.p && (u.t === 'compra' || (e.sup && u.t === 'venta'))) comprar(g, e, u)
    gastar(g, e.co, 'operacion', gastoDiario(g, e), e)
    gastar(g, e.co, 'nomina', RH.nominaEmpresa(g, e) / 30, e)
    if (e.seguro) gastar(g, e.co, 'operacion', (D.SEGURIDAD.mes * g.pl) / 30, e)
    if (IND.esPlanta(e)) { IND.pasarDia(g, e); const k = IND.gastoMejoras(g, e); if (k) gastar(g, 0, 'operacion', k, e) }
    if (e.rentado) gastar(g, e.co, 'renta', rentaMes(g, e.x, e.y) / 30, e)
  }
}
function gerentes(g: Estado) {
  for (const e of locales(g)) for (const u of e.u) if (u?.t === 'venta' && u.p && u.modo === 'gerente') u.precio = redondear((u.precio + precioSugerido(g, e, u)) / 2)
}

/** Días que faltan para poder cambiar el logo. */
export const esperaLogo = (g: Estado) => (g.logo ? Math.max(0, g.logo.dia + D.DIAS_LOGO - g.dia) : 0)
export function ponerLogo(g: Estado, n: number, img?: string) {
  const k = costoLogo(g), c = g.co[0]; if (esperaLogo(g) > 0 || (k > 0 && c.caja < k)) return false
  c.caja -= k; c.l.publicidad += k
  g.logo = { n, dia: g.dia, ...(img ? { img } : {}), ...(g.logo ? { cambio: true, ...(cuantas(g, 0) >= D.IMPULSO_LOGO.tiendas ? { impulso: true } : {}) } : {}) }; return true
}
/** El primer logo es gratis; cambiarlo obliga a rehacer letreros y bolsas. */
export const costoLogo = (g: Estado) => !g.logo ? 0 : Math.round((D.CAMBIO_LOGO.diseno + g.emp.reduce((a, e) => a + (e.co ? 0 : e.tipo === 'tienda' ? D.CAMBIO_LOGO.tienda : D.CAMBIO_LOGO.otra), 0)) * g.pl / 100) * 100
/** De 1 a 0: cuánto falta para que la gente reconozca el logo nuevo. */
export const extraneza = (g: Estado, co = 0) => (co === 0 && g.logo?.cambio ? Math.max(0, 1 - (g.dia - g.logo.dia) / D.CAMBIO_LOGO.dias) : 0)
/** Días que le quedan al impulso del logo nuevo; 0 si no hay o todavía no empieza. */
export const impulsoLogo = (g: Estado, co = 0) => {
  if (co !== 0 || !g.logo?.impulso) return 0
  const d = g.dia - g.logo.dia - D.CAMBIO_LOGO.dias; return d < 0 ? 0 : Math.max(0, D.IMPULSO_LOGO.dias - d)
}
/** Cuánto multiplica el logo a la clientela y al peso de la marca. */
const efectoLogo = (g: Estado, co: number, k: 'clientes' | 'marca') => 1 - D.CAMBIO_LOGO[k] * extraneza(g, co) + (impulsoLogo(g, co) > 0 ? D.IMPULSO_LOGO[k] : 0)
/** Marca que de verdad pesa hoy en los clientes. */
export const marcaDe = (g: Estado, co: number, p: string) => Math.min(100, (g.co[co].marca[p] ?? 0) * efectoLogo(g, co, 'marca'))
const impuesto = (g: Estado, base: number) => { const chico = Math.min(base, D.IMPUESTO_CHICO.hasta * g.pl); return chico * D.IMPUESTO_CHICO.tasa + (base - chico) * D.IMPUESTO }
/** Utilidad neta del mes en curso, con la parte de depreciación, intereses e impuestos que se carga al cierre. */
export function netaEstimada(g: Estado) {
  const c = g.co[0], parte = (g.dia % 30) / 30; let dep = 0
  for (const e of g.emp) if (e.co === 0) dep += Math.min(e.obra / D.TIPOS[e.tipo].vida, e.obra - e.dep)
  const n = neta(c.l) - parte * (dep + (c.deuda * sede(g).interes * RH.efectos(g, 0).interes) / 12 + pagoCredito(g).interes)
  return n - impuesto(g, Math.max(0, n - c.perdidas))
}
function cierreMes(g: Estado) {
  const ci = sede(g)
  for (const e of g.emp) {
    const d = Math.min(e.obra / D.TIPOS[e.tipo].vida, e.obra - e.dep); e.dep += d; g.co[e.co].l.depreciacion += d; e.mes.ops += d
    IND.cerrarMes(g, e); e.hist.push(resultado(e.mes)); if (e.hist.length > 24) e.hist.shift(); e.mes = cuentas0()
  }
  for (const c of g.co) {
    const i = (c.deuda * ci.interes * RH.efectos(g, c.id).interes) / 12; c.caja -= i; c.l.interes += i
    if (c.id === 0 && g.credito) {
      const mes = g.dia / 30, k = pagoDe(g.credito, mes); c.caja -= k.interes; c.l.interes += k.interes
      if (mes === g.credito.gracia) avisar(g, `Termina la gracia de tu crédito: desde el próximo mes pagas ${g.credito.cuota.toLocaleString('es-MX')} pesos.`, 'info')
      if (k.capital > 0) abonar(g, k.capital)
    }
    if (c.id === 0) for (const k of [...(g.obras ?? [])]) {
      const mes = g.dia / 30, p = pagoDe(k, mes); c.caja -= p.interes; c.l.interes += p.interes
      if (mes === k.gracia) avisar(g, `Termina la gracia del crédito de ${k.de}: desde el próximo mes pagas ${k.cuota.toLocaleString('es-MX')} pesos.`, 'info')
      if (p.capital > 0) abonarObra(g, k, p.capital)
    }
    let base = neta(c.l)
    if (base > 0) { const usa = Math.min(base, c.perdidas); c.perdidas -= usa; base -= usa; const t = impuesto(g, base); c.caja -= t; c.l.impuesto += t }
    else c.perdidas -= base
    const b = balance(g, c.id), n = neta(c.l)
    c.hist.push({ mes: g.dia / 30, l: c.l, neta: n, caja: b.caja, inv: b.inv, fijo: b.suelo + b.obra, deuda: b.deuda, patrimonio: b.patrimonio, dCaja: b.caja - c.cajaIni, dInv: b.inv - c.invIni, capex: c.capexMes, dDeuda: c.deudaMes, dSocio: c.socioMes, ...(c.id === 0 ? { merma: g.merma, desecho: g.desecho ?? 0 } : {}) })
    if (c.hist.length > 240) c.hist.shift()
    c.retenidas += n; c.l = libro0(); c.capexMes = c.deudaMes = c.socioMes = 0; c.cajaIni = b.caja; c.invIni = b.inv
  }
  g.merma = 0; g.desecho = 0
  const f = Math.max(0.998, 1 + (ci.inflacion / 12) * (0.5 + CLA.comun(g, 0, () => azar(g)))); g.pl *= f
  for (const e of g.emp) for (const u of e.u) if (u) {
    if (u.t === 'venta' && u.modo === 'inflacion') u.precio *= f
    if (u.t === 'publicidad') u.gasto *= f
  }
  RH.abrirPuestos(g); RH.cierre(g, f)
  if (g.dia % 360 === 0) SOC.repartir(g)
  BOL.cierre(g)
  CLA.comun(g, 1, () => { if (azar(g) < 0.22) suceso(g) })
  enTodas(g, () => CLA.comun(g, 2 + D.CIUDADES.findIndex(c => c.id === g.ciudad), () => { clima(g); if (g.dia % 60 === 0) rival(g, 1) }))
}
/** Huracanes e inundaciones, y aviso antes de la temporada baja. */
function clima(g: Estado) {
  const mes = Math.floor(g.dia / 30) % 12, d = D.DESASTRES[g.ciudad]
  const mio = g.ciudad === g.sede || g.emp.some(e => e.co === 0 && e.ci === g.ciudad)
  if (mio && temporada(g, (mes + 1) % 12) < 0.9 && temporada(g, mes) >= 0.9) avisar(g, `${lugar(g)}Viene la temporada baja: el mes que entra se vende cerca de ${Math.round((1 - temporada(g, (mes + 1) % 12)) * 100)} % menos. Guarda reserva.`, 'info')
  if (mio && temporada(g, mes) > 1.15) avisar(g, `${lugar(g)}Temporada alta: este mes se vende cerca de ${Math.round((temporada(g, mes) - 1) * 100)} % más.`, 'bien')
  if (d && g.dia > 60 && d.meses.includes(mes) && azar(g) < d.prob) desastre(g)
}
export function desastre(g: Estado) {
  const d = D.DESASTRES[g.ciudad]; if (!d) return 0
  g.ev.push({ tipo: 'desastre', p: '', m: d.ventas, fin: g.dia + d.dias }); let mio = 0, n = 0
  for (const e of locales(g)) if (azar(g) < d.alcance) {
    const c = g.co[e.co]; let v = 0; for (const u of e.u) if (u && u.s.q > 0) { const q = u.s.q * d.perdida; v += q * u.s.c; e.mes.ops += q * u.s.b; sacar(u.s, q) }
    c.l.otros -= v; if (e.co === 0) { mio += v; n++ }
  }
  avisar(g, `${d.nombre}${g.abiertas.length > 1 ? ` en ${ciudad(g).nombre}` : ''}: casi no habrá ventas por ${d.dias} días.${n ? ` Perdiste ${Math.round(mio).toLocaleString('es-MX')} pesos de mercancía en ${n === 1 ? '1 empresa' : `${n} empresas`}.` : ' Tu mercancía se salvó.'}`, 'mal'); return mio
}
function suceso(g: Estado) {
  const r = azar(g)
  if (r < 0.5) {
    const p = elegir(g, D.MATERIAS.filter(m => m.id !== 'caucho')), sube = azar(g) < 0.65
    enTodas(g, () => g.ev.push({ tipo: 'imp', p: p.id, m: sube ? 1.45 : 0.75, fin: g.dia + 90 }))
    avisar(g, sube ? `Mala cosecha: importar ${p.nombre.toLowerCase()} cuesta 45 % más por 3 meses.` : `Cosecha récord: importar ${p.nombre.toLowerCase()} cuesta 25 % menos por 3 meses.`, 'info')
  } else {
    const p = elegir(g, D.EN_SUPER), sube = azar(g) < 0.6
    const donde = g.abiertas.length > 1 && !g.clase ? elegir(g, g.abiertas) : g.sede, pre = en(g, donde, () => { g.ev.push({ tipo: 'dem', p: p.id, m: sube ? 1.4 : 0.75, fin: g.dia + 90 }); return lugar(g) })
    avisar(g, pre + (sube ? `Está de moda: la demanda de ${p.nombre.toLowerCase()} sube 40 % por 3 meses.` : `Baja la demanda de ${p.nombre.toLowerCase()}: 25 % menos por 3 meses.`), 'info')
  }
}

// ---------- Competidor ----------
export function sitio(g: Estado, tipo: Tipo, rentado = true) {
  let mejor: { x: number; y: number } | null = null, nota = -Infinity
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (permitido(g, tipo, x, y) && seRenta(g, x, y) === rentado) {
    const v = (tipo === 'tienda' ? transito(x, y) * 45_000 - rentaMes(g, x, y) / g.pl + (yaListo(g, x, y) ? 6_000 : 0) : -dist({ x, y }, CENTRO) * 500) + azar(g) * 3000
    if (v > nota) { nota = v; mejor = { x, y } }
  }
  return mejor
}
/** Llena los estantes de las empresas de la ciudad en pantalla, como si ya llevaran tiempo abiertas. */
export function llenar(g: Estado) { for (let k = 0; k < 3; k++) for (const e of locales(g)) { for (const u of e.u) if (u?.p && u.t === 'compra') comprar(g, e, u); for (let i = 0; i < 9; i++) { const u = e.u[i]; if (u?.p && u.t === 'venta') surtir(e, i) } } }
/** Productos con más dinero por ganar según cuántas tiendas ya los venden. */
export const surtido = (g: Estado, n = 3) => D.EN_TIENDA.map(p => ({ p: p.id, v: P[p.id].demanda * p.margen / (12 + g.emp.filter(e => e.ci === g.ciudad && e.tipo === 'tienda' && e.u.some(u => u?.t === 'venta' && u.p === p.id)).length) * (0.85 + azar(g) * 0.3) })).sort((a, b) => b.v - a.v).slice(0, n).map(o => o.p)
export function rival(g: Estado, co: number) {
  const c = g.co[co], mias = locales(g).filter(e => e.co === co)
  for (const e of mias) if (e.hist.length >= 10 && e.hist.slice(-8).every(v => v < 0)) { avisar(g, `${lugar(g)}${c.nombre} cerró su ${e.nombre.toLowerCase()}.`, 'info'); venderEmpresa(g, e); return }
  if (c.caja < 0 && mias.length) { venderEmpresa(g, mias.sort((a, b) => (a.hist.at(-1) ?? 0) - (b.hist.at(-1) ?? 0))[0]); return }
  for (const e of mias) e.u.forEach((u, i) => { if (u?.t === 'venta') { u.modo = 'gerente'; if (u.nv < 3 && c.caja > costoNivel(g, e.tipo, u, !!e.sup) + 250_000 * g.pl && azar(g) < 0.2) mejorar(g, e, i) } })
  const poner = (tipo: Tipo, ps: string[], reserva: number) => {
    const s = sitio(g, tipo, tipo === 'tienda'); if (!s || c.caja < costoTotal(g, tipo, s.x, s.y, ps) + reserva * g.pl) return
    const e = construir(g, co, tipo, s.x, s.y, ps); if (!e) return
    e.u.forEach(u => u?.t === 'venta' && (u.modo = 'gerente'))
    avisar(g, `${lugar(g)}${c.nombre} abrió una ${D.TIPOS[tipo].nombre.toLowerCase()} de ${ps.map(p => P[p].nombre.toLowerCase()).join(', ')}.`, 'info')
  }
  const hace = new Set(mias.filter(e => e.tipo === 'fabrica').map(e => e.u[4]?.p))
  if (requisitos(g, co, 'fabrica', false).every(r => r.ok) && hace.size < 3) poner('fabrica', [D.EN_FABRICA.filter(p => !hace.has(p.id)).sort((a, b) => b.demanda - a.demanda)[0].id], 1_500_000)
  else if (mias.length < (g.mision?.tope ?? ciudad(g).rival.max)) poner('tienda', surtido(g), 200_000)
}

// ---------- Misiones ----------
const tiendas = (g: Estado) => g.emp.filter(e => e.co === 0 && e.tipo === 'tienda')
/** Elige empezar con un taller en vez de una tienda. */
export function empezarTaller(g: Estado) { g.inicio = 'taller'; g.avisos = []; avisar(g, `Bienvenido a ${ciudad(g).nombre}. Vas a empezar con un taller: renta un local (edificios con letrero) y elige qué producir. Tú trabajas en él.`, 'info') }
/** Objetivo que sigue: quien empieza con taller abre primero el taller. */
export const siguiente = (g: Estado) => (g.inicio && !g.hechas.includes('taller') ? { id: 'taller', txt: 'Renta un local y abre tu taller' } : MISIONES.find(m => !g.hechas.includes(m.id)))
export const MISIONES: { id: string; txt: string; ok: (g: Estado) => boolean }[] = [
  { id: 'tienda', txt: 'Renta un local y abre tu primera tienda', ok: g => tiendas(g).length > 0 },
  { id: 'empleado', txt: 'Contrata a tu primer empleado', ok: g => g.rh.gente.length > 0 },
  { id: 'mes', txt: 'Cierra un mes con ganancia', ok: g => g.co[0].hist.some(h => h.neta > 0) },
  { id: 'dos', txt: 'Abre tu segunda tienda', ok: g => cuantas(g, 0) > 1 },
  { id: 'comprar', txt: 'Junta 1.5 millones y compra tu primer local', ok: g => tiendas(g).some(e => !e.rentado) },
  { id: 'cinco', txt: 'Llega a 5 tiendas con ganancias', ok: g => sanas(g, 0) >= 5 },
  { id: 'taller', txt: 'Abre un taller que surta a tus tiendas', ok: g => g.emp.some(e => e.co === 0 && e.tipo === 'taller') },
  { id: 'plaza', txt: 'Abre una tienda en otra ciudad', ok: g => tiendas(g).some(e => e.ci !== g.sede) },
  { id: 'equipo', txt: 'Contrata a tu primera dirección ejecutiva', ok: g => Object.keys(g.rh.ej).length > 0 },
  { id: 'diez', txt: 'Llega a 10 tiendas con ganancias', ok: g => sanas(g, 0) >= 10 },
  { id: 'cuatro', txt: 'Ten tiendas en las cuatro ciudades', ok: g => new Set(tiendas(g).map(e => e.ci)).size === D.CIUDADES.length },
  { id: 'cedis', txt: 'Abre un centro de distribución para tus tiendas', ok: g => g.emp.some(e => e.co === 0 && e.tipo === 'cedis') },
  { id: 'super', txt: 'Cambia cinco tiendas por tu primer supermercado', ok: g => tiendas(g).some(e => !!e.sup) },
  { id: 'oficina', txt: 'Abre tu oficina corporativa', ok: g => !!COR.oficina(g) },
  { id: 'fabrica', txt: 'Muda tu taller a una fábrica', ok: g => g.emp.some(e => e.co === 0 && e.tipo === 'fabrica') },
  { id: 'granja', txt: 'Abre una granja que surta a tus negocios', ok: g => g.emp.some(e => e.co === 0 && e.tipo === 'granja' && e.u.some(u => u?.t === 'venta' && u.sal > 0)) },
  { id: 'bolsa', txt: 'Cotiza en la Bolsa', ok: g => !!g.bolsa?.cotiza },
  { id: 'cien', txt: 'Llega a 100 millones de patrimonio (descontando inflación)', ok: g => balance(g, 0).patrimonio / g.pl >= D.META },
]
function misiones(g: Estado) {
  for (const m of MISIONES) if (!g.hechas.includes(m.id) && m.ok(g)) {
    g.hechas.push(m.id); avisar(g, `Objetivo cumplido: ${m.txt.toLowerCase()}.`, 'bien'); if (m.id === 'cien') g.gano = true
  }
}

// ---------- Diagnóstico para la interfaz ----------
export function enlaces(e: Empresa): [number, number][] {
  if (e.sup) return []
  const r: [number, number][] = []
  e.u.forEach((u, i) => { if (!u) return; for (const j of VEC[i]) { const v = e.u[j]; if (!v) continue
    if (u.t === 'compra' && v.t === 'produccion' && u.p && v.p && P[v.p].receta?.[u.p]) r.push([i, j])
    if (u.t === 'compra' && v.t === 'venta' && u.p && u.p === v.p && e.tipo === 'tienda') r.push([i, j])
    if (u.t === 'produccion' && v.t === 'venta' && u.p && u.p === v.p) r.push([i, j])
    if (u.t === 'publicidad' && v.t === 'venta' && v.p && P[v.p].receta) r.push([i, j])
  } })
  return r
}
export function problema(e: Empresa, i: number): string | null {
  const u = e.u[i]; if (!u) return null
  if (e.sup) return u.t === 'publicidad' || u.p ? null : 'Elige un producto.'
  const ls = enlaces(e)
  if (u.t === 'publicidad') return ls.some(l => l[0] === i) ? null : 'Ponla junto a un departamento de Ventas.'
  if (!u.p) return 'Elige un producto.'
  if (u.t === 'produccion' && e.tipo !== 'granja') {
    const falta = Object.keys(P[u.p].receta!).filter(m => !ls.some(l => l[1] === i && e.u[l[0]]!.p === m))
    if (falta.length) return `Falta comprar ${falta.map(m => P[m].nombre.toLowerCase()).join(' y ')} en una casilla vecina.`
  }
  if (u.t === 'venta' && !ls.some(l => l[1] === i && e.u[l[0]]!.t !== 'publicidad')) return e.tipo === 'tienda' ? `Falta comprar ${P[u.p].nombre.toLowerCase()} en una casilla vecina.` : `Falta producir ${P[u.p].nombre.toLowerCase()} en una casilla vecina.`
  if (u.t !== 'venta' && !ls.some(l => l[0] === i)) return 'Ninguna casilla vecina usa esto.'
  return null
}
export const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const fecha = (d: number) => `${(d % 30) + 1} ${MESES[Math.floor(d / 30) % 12]}, año ${Math.floor(d / 360) + 1}`

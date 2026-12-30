import * as D from './datos'
import type { Ciudad, Depto, Tipo } from './datos'
import * as RH from './rh'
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
  id: number; co: number; tipo: Tipo; nombre: string; x: number; y: number
  u: (Unidad | null)[]; suelo: number; obra: number; dep: number
  mes: Cuentas; hist: number[]
}
export interface Libro { ventas: number; costo: number; operacion: number; ejecutivos: number; publicidad: number; depreciacion: number; interes: number; impuesto: number; otros: number }
export interface Mes { mes: number; l: Libro; neta: number; caja: number; inv: number; fijo: number; deuda: number; patrimonio: number; dCaja: number; dInv: number; capex: number; dDeuda: number }
export interface Compania {
  id: number; nombre: string; color: string; caja: number; deuda: number; capital: number; retenidas: number
  l: Libro; hist: Mes[]; marca: Record<string, number>; perdidas: number; rojo: number
  capexMes: number; deudaMes: number; cajaIni: number; invIni: number
}
export type Suelo = 'agua' | 'selva' | 'via' | 'lote' | 'edificio' | 'parque' | 'campo' | 'puerto'
export interface Casilla { t: Suelo; h: number; c: number }
export interface Evento { tipo: 'imp' | 'dem'; p: string; m: number; fin: number }
export interface Aviso { dia: number; txt: string; tono: 'bien' | 'mal' | 'info' }
export interface Estado {
  v: 1; semilla: number; ciudad: string; dia: number; pl: number
  mapa: Casilla[]; emp: Empresa[]; co: Compania[]; sig: number
  ev: Evento[]; avisos: Aviso[]; hechas: string[]
  mkt: Record<string, { d: number; v: number[]; pm: number }>
  fin: null | 'quiebra'; gano: boolean
  rh: RH.Equipo
}

export const N = 18
export const PUERTO = { x: 15, y: 8 }
export const CENTRO = { x: 7, y: 6 }
export const idx = (x: number, y: number) => y * N + x
export const ciudad = (g: Estado): Ciudad => D.CIUDADES.find(c => c.id === g.ciudad)!
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)

export function azar(g: { semilla: number }) {
  let t = (g.semilla = (g.semilla + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const elegir = <T,>(g: Estado, a: T[]) => a[Math.floor(azar(g) * a.length)]
const libro0 = (): Libro => ({ ventas: 0, costo: 0, operacion: 0, ejecutivos: 0, publicidad: 0, depreciacion: 0, interes: 0, impuesto: 0, otros: 0 })
const cuentas0 = (): Cuentas => ({ rev: 0, cogs: 0, ops: 0, adv: 0 })
export const neta = (l: Libro) => l.ventas - l.costo - l.operacion - l.ejecutivos - l.publicidad - l.depreciacion - l.interes - l.impuesto + l.otros
export const resultado = (c: Cuentas) => c.rev - c.cogs - c.ops - c.adv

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
  return m
}

const nuevaCo = (id: number, nombre: string, color: string, capital: number): Compania => ({
  id, nombre, color, caja: capital, deuda: 0, capital, retenidas: 0, l: libro0(), hist: [],
  marca: {}, perdidas: 0, rojo: 0, capexMes: 0, deudaMes: 0, cajaIni: capital, invIni: 0,
})

export function nuevaPartida(ciudadId: string, nombre: string, semilla = 1, director = 'Dirección general', foto = 0): Estado {
  const s = { semilla }
  const mapa = crearMapa(s, D.CIUDADES.find(c => c.id === ciudadId)!.borde)
  const g: Estado = {
    v: 1, semilla: s.semilla, ciudad: ciudadId, dia: 0, pl: 1, mapa, emp: [], sig: 1,
    co: [nuevaCo(0, nombre, '#e5246f', D.CAPITAL_INICIAL), nuevaCo(1, 'Grupo Altamar', '#f08a00', D.CAPITAL_INICIAL)],
    ev: [], avisos: [], hechas: [], mkt: {}, fin: null, gano: false, rh: RH.equipoNuevo(director, foto),
  }
  for (const p of D.CONSUMO) g.mkt[p.id] = { d: 0, v: [0, 0], pm: p.ref }
  avisar(g, `Bienvenido a ${ciudad(g).nombre}. Toca un terreno libre para abrir tu primera tienda.`, 'info')
  return g
}
export function avisar(g: Estado, txt: string, tono: Aviso['tono']) {
  g.avisos.unshift({ dia: g.dia, txt, tono }); g.avisos.length = Math.min(g.avisos.length, 40)
}

// ---------- Precios y capacidades ----------
export const refHoy = (g: Estado, p: string) => P[p].ref * g.pl
export function precioImportacion(g: Estado, p: string) {
  let m = 1; for (const e of g.ev) if (e.tipo === 'imp' && e.p === p) m *= e.m
  return refHoy(g, p) * (P[p].receta ? D.IMPORT_CONSUMO : 1) * m
}
export const flete = (g: Estado, p: string, d: number) => refHoy(g, p) * D.FLETE * d
export const factorNivel = (nv: number) => 1 + 0.6 * (nv - 1)
export function capacidad(tipo: Tipo, u: Unidad) {
  if (!u.p) return 0
  const c = u.t === 'compra' ? (P[u.p].receta ? D.CAP.compraConsumo : D.CAP.compraMateria)
    : u.t === 'produccion' ? (tipo === 'granja' ? D.CAP.granja : D.CAP.fabrica)
    : u.t === 'venta' ? (tipo === 'tienda' ? D.CAP.ventaTienda : tipo === 'fabrica' ? D.CAP.ventaMayor : D.CAP.ventaGranja) : 0
  return (c / P[u.p].ref) * factorNivel(u.nv)
}
export const transito = (x: number, y: number) => Math.max(0.45, 1.35 - dist({ x, y }, CENTRO) * 0.075)
export function precioSuelo(g: Estado, x: number, y: number) {
  const base = g.mapa[idx(x, y)].t === 'campo' ? 70_000 : 60_000 + 340_000 * Math.max(0, 1 - dist({ x, y }, CENTRO) / 14) ** 2
  return Math.round((base * ciudad(g).suelo * g.pl) / 1000) * 1000
}
export const costoObra = (g: Estado, t: Tipo) => Math.round(D.TIPOS[t].costo * g.pl)
export const costoDepto = (g: Estado) => Math.round(D.COSTO_DEPTO * g.pl)
export const costoNivel = (g: Estado, u: Unidad) => Math.round(D.COSTO_NIVEL * u.nv * g.pl)
export function gastoDiario(g: Estado, e: Empresa) {
  let n = 0; for (const u of e.u) if (u) n += 0.6 + 0.4 * u.nv
  return (D.TIPOS[e.tipo].diario + n * D.DIARIO_DEPTO) * ciudad(g).salarios * g.pl * RH.efectos(g, e.co).op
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
  return { caja: c.caja, inv, suelo, obra, activos, deuda: c.deuda, capital: c.capital, retenidas: c.retenidas + neta(c.l), patrimonio: activos - c.deuda }
}
export const limiteCredito = (g: Estado, co: number) => Math.max(0, Math.floor(balance(g, co).patrimonio * RH.efectos(g, co).credito / 10_000) * 10_000)
export function prestamo(g: Estado, co: number, monto: number) {
  const c = g.co[co]
  const m = monto > 0 ? Math.min(monto, limiteCredito(g, co) - c.deuda) : -Math.min(-monto, c.deuda, Math.max(0, c.caja))
  if (monto > 0 && m <= 0) return 0
  c.deuda += m; c.caja += m; c.deudaMes += m; return m
}
function gastar(g: Estado, co: number, k: 'operacion' | 'publicidad', m: number, e?: Empresa) {
  const c = g.co[co]; c.caja -= m; c.l[k] += m
  if (e) { if (k === 'operacion') e.mes.ops += m; else e.mes.adv += m }
}
function invertir(g: Estado, e: Empresa, m: number) { const c = g.co[e.co]; c.caja -= m; c.capexMes += m; e.obra += m }

// ---------- Construcción ----------
export function permitido(g: Estado, tipo: Tipo, x: number, y: number) {
  const t = g.mapa[idx(x, y)]?.t
  if (!t || g.emp.some(e => e.x === x && e.y === y)) return false
  return tipo === 'granja' ? t === 'campo' : tipo === 'tienda' ? t === 'lote' : t === 'lote' || t === 'campo'
}
export const vecinas = (i: number) => {
  const r: number[] = [], x = i % 3, y = (i / 3) | 0
  for (let j = 0; j < 9; j++) if (j !== i && Math.abs((j % 3) - x) <= 1 && Math.abs(((j / 3) | 0) - y) <= 1) r.push(j)
  return r
}
const VEC = Array.from({ length: 9 }, (_, i) => vecinas(i))

export function precioInicial(g: Estado, tipo: Tipo, p: string) {
  const r = refHoy(g, p), v = tipo === 'tienda' ? r : tipo === 'fabrica' ? r * 0.58 : r * 0.85
  return redondear(v)
}
export const redondear = (v: number) => v >= 100 ? Math.round(v) : v >= 10 ? Math.round(v * 10) / 10 : Math.round(v * 100) / 100
const unidad = (g: Estado, tipo: Tipo, t: Depto, p: string | null): Unidad => ({
  t, p, nv: 1, s: { q: 0, c: 0, b: 0, ql: 0 }, prov: 'auto', precio: p && t === 'venta' ? precioInicial(g, tipo, p) : 0,
  modo: 'inflacion', interno: false, gasto: t === 'publicidad' ? Math.round(500 * g.pl) : 0, sal: 0, hoy: 0, cuota: 0,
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
  } else if (tipo === 'granja') {
    if (ps[0]) r.push([0, 'produccion', ps[0]], [1, 'produccion', ps[0]], [3, 'venta', ps[0]])
    if (ps[1]) r.push([7, 'produccion', ps[1]], [8, 'produccion', ps[1]], [5, 'venta', ps[1]])
  }
  return r
}
export const MAX_PLANTILLA: Record<Tipo, number> = { tienda: 3, fabrica: 1, granja: 2 }
export const costoTotal = (g: Estado, tipo: Tipo, x: number, y: number, ps: string[]) =>
  precioSuelo(g, x, y) + costoObra(g, tipo) + plantilla(tipo, ps).length * costoDepto(g)

export function construir(g: Estado, co: number, tipo: Tipo, x: number, y: number, ps: string[]): Empresa | null {
  if (!permitido(g, tipo, x, y) || g.co[co].caja < costoTotal(g, tipo, x, y, ps)) return null
  const n = g.emp.filter(e => e.co === co && e.tipo === tipo).length + 1, suelo = precioSuelo(g, x, y)
  const e: Empresa = { id: g.sig++, co, tipo, nombre: `${D.TIPOS[tipo].nombre}${co ? ' Altamar' : ''} ${n}`, x, y, u: Array(9).fill(null), suelo, obra: 0, dep: 0, mes: cuentas0(), hist: [] }
  const c = g.co[co]; c.caja -= suelo; c.capexMes += suelo
  invertir(g, e, costoObra(g, tipo)); g.emp.push(e)
  for (const [i, t, p] of plantilla(tipo, ps)) ponerDepto(g, e, i, t, p)
  if (co === 0) RH.abrirPuestos(g)
  return e
}
export function ponerDepto(g: Estado, e: Empresa, i: number, t: Depto, p: string | null = null) {
  if (e.u[i] || g.co[e.co].caja < costoDepto(g) || !D.TIPOS[e.tipo].deptos.includes(t)) return false
  invertir(g, e, costoDepto(g)); e.u[i] = unidad(g, e.tipo, t, p); return true
}
/** Liquida existencias al 50 % de su costo. */
function liquidar(g: Estado, e: Empresa, u: Unidad) {
  const v = u.s.q * u.s.c, c = g.co[e.co]
  c.caja += v * 0.5; c.l.otros -= v * 0.5; u.s = { q: 0, c: 0, b: 0, ql: 0 }
}
export function cambiarProducto(g: Estado, e: Empresa, i: number, p: string | null) {
  const u = e.u[i]; if (!u || u.p === p) return
  liquidar(g, e, u); u.p = p; u.sal = u.hoy = u.cuota = 0; u.prov = 'auto'
  if (p && u.t === 'venta') u.precio = precioInicial(g, e.tipo, p)
}
export function quitarDepto(g: Estado, e: Empresa, i: number) { const u = e.u[i]; if (u) { liquidar(g, e, u); e.u[i] = null } }
export function mejorar(g: Estado, e: Empresa, i: number) {
  const u = e.u[i]; if (!u || u.nv >= D.NIVEL_MAX) return false
  const k = costoNivel(g, u); if (g.co[e.co].caja < k) return false
  invertir(g, e, k); u.nv++; return true
}
export const valorVenta = (g: Estado, e: Empresa) => precioSuelo(g, e.x, e.y) + (e.obra - e.dep) * 0.6
export function venderEmpresa(g: Estado, e: Empresa) {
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
const objetivo = (tipo: Tipo, u: Unidad) => { const c = capacidad(tipo, u); return Math.min(c * 5, Math.max(c * 0.35, u.sal * 6)) }
function salida(u: Unidad, q: number) { u.hoy += q }

export interface Oferta { e: Empresa | null; u: Unidad | null; precio: number; flete: number; ql: number; propio: boolean }
export function proveedores(g: Estado, e: Empresa, p: string): Oferta[] {
  const r: Oferta[] = []
  for (const f of g.emp) if (f !== e && f.tipo !== 'tienda') for (const u of f.u)
    if (u && u.t === 'venta' && u.p === p && (f.co === e.co || !u.interno))
      r.push({ e: f, u, precio: u.precio, flete: flete(g, p, dist(e, f)), ql: u.s.ql, propio: f.co === e.co })
  r.push({ e: null, u: null, precio: precioImportacion(g, p), flete: flete(g, p, dist(e, PUERTO)), ql: 45, propio: false })
  const nota = (o: Oferta) => (o.propio ? -1e9 : 0) + (o.precio + o.flete) / (1 + (o.ql - 45) * 0.006) / refHoy(g, p)
  return r.sort((a, b) => nota(a) - nota(b))
}

function comprar(g: Estado, e: Empresa, u: Unidad) {
  const p = u.p!; let falta = Math.min(capacidad(e.tipo, u), objetivo(e.tipo, u) - u.s.q)
  if (falta <= 0) return
  const c = g.co[e.co]
  for (const o of proveedores(g, e, p)) {
    if (falta <= 1e-9) break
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
  let q = Math.min(capacidad(e.tipo, u), objetivo(e.tipo, u) - u.s.q); if (q <= 0) return
  const c = g.co[e.co]
  if (e.tipo === 'granja') {
    const k = p.ref * g.pl * D.COSTO_CULTIVO * ciudad(g).salarios
    q = Math.min(q, Math.max(0, c.caja) / k); if (q <= 0) return
    c.caja -= q * k; meter(u.s, q, k, k, 45 + 7 * u.nv + RH.efectos(g, e.co).calidad); return
  }
  const rec = Object.entries(p.receta!)
  const fuentes = rec.map(([m]) => VEC[i].map(j => e.u[j]).filter((v): v is Unidad => !!v && v.t === 'compra' && v.p === m && v.s.q > 0))
  rec.forEach(([, n], k) => { q = Math.min(q, fuentes[k].reduce((a, v) => a + v.s.q, 0) / n) })
  const k = p.ref * g.pl * D.COSTO_PROCESO * ciudad(g).salarios
  q = Math.min(q, Math.max(0, c.caja) / k)
  if (q <= 1e-9) return
  let cc = 0, bb = 0, ql = 0, peso = 0
  rec.forEach(([m, n], j) => {
    let r = q * n
    for (const v of fuentes[j]) {
      const t = Math.min(r, v.s.q); if (t <= 0) continue
      cc += t * v.s.c; bb += t * v.s.b; ql += t * v.s.ql * P[m].ref; peso += t * P[m].ref
      salida(v, t); sacar(v.s, t); r -= t
    }
  })
  c.caja -= q * k
  meter(u.s, q, cc / q + k, bb / q + k, 0.5 * (ql / peso) + 0.5 * (40 + 10 * u.nv) + RH.efectos(g, e.co).calidad)
}
function surtir(e: Empresa, i: number) {
  const u = e.u[i]!; let falta = objetivo(e.tipo, u) - u.s.q; if (falta <= 0) return
  const fs = VEC[i].map(j => e.u[j]).filter((v): v is Unidad => !!v && v.p === u.p && v.s.q > 0 && (v.t === 'produccion' || (v.t === 'compra' && e.tipo === 'tienda')))
  for (const v of fs) {
    const q = Math.min(falta, v.s.q); if (q <= 0) continue
    meter(u.s, q, v.s.c, v.s.b, v.s.ql); salida(v, q); sacar(v.s, q); falta -= q
  }
}

// ---------- Mercado al público ----------
export const COMERCIO_LOCAL = 6
export function demanda(g: Estado, p: string) {
  let m = 1; for (const e of g.ev) if (e.tipo === 'dem' && e.p === p) m *= e.m
  const ci = ciudad(g), ciclo = 1 + ci.vaiven * Math.sin((g.dia / ci.periodo) * 2 * Math.PI), crece = 1 + g.dia * 0.00005
  return (P[p].demanda / P[p].ref) * ci.mercado * m * ciclo * crece
}
export function atractivo(g: Estado, e: Empresa, p: string, precio: number, ql: number) {
  const d = P[p], marca = g.co[e.co].marca[p] ?? 0
  return RH.efectos(g, e.co).atrae * transito(e.x, e.y) * Math.pow(refHoy(g, p) / Math.max(precio, refHoy(g, p) * 0.05), 3) * Math.exp(d.calidad * (ql - 45) / 100 + d.marca * marca / 100)
}
function mercado(g: Estado) {
  for (const p of D.CONSUMO) {
    const of: { e: Empresa; u: Unidad; a: number }[] = []; let suma = COMERCIO_LOCAL
    for (const e of g.emp) if (e.tipo === 'tienda') for (const u of e.u) if (u && u.t === 'venta' && u.p === p.id) {
      if (u.s.q <= 0) { u.cuota *= 0.8; continue }
      const a = atractivo(g, e, p.id, u.precio, u.s.ql); suma += a; of.push({ e, u, a })
    }
    const d = demanda(g, p.id), m = g.mkt[p.id]; const v = [0, 0]; let imp = 0, tot = 0
    for (const { e, u, a } of of) {
      const q = Math.min((d * a) / suma, capacidad(e.tipo, u), u.s.q), c = g.co[e.co]
      c.caja += q * u.precio; c.l.ventas += q * u.precio; c.l.costo += q * u.s.c
      e.mes.rev += q * u.precio; e.mes.cogs += q * u.s.b
      salida(u, q); sacar(u.s, q); u.cuota = u.cuota * 0.8 + (q / d) * 0.2; v[e.co] += q; imp += q * u.precio; tot += q
    }
    const resto = d - tot
    m.d = d; m.v = m.v.map((o, k) => o * 0.9 + (v[k] / d) * 0.1); m.pm = (imp + resto * refHoy(g, p.id)) / d
  }
}
/** Precio que maximiza la ganancia diaria estimada de un departamento de ventas. */
export function precioSugerido(g: Estado, e: Empresa, u: Unidad) {
  const p = u.p!, r = refHoy(g, p)
  if (e.tipo !== 'tienda') {
    const techo = precioImportacion(g, p) * (e.tipo === 'fabrica' ? 0.88 : 0.9)
    return redondear(Math.max(u.s.b * 1.08, techo))
  }
  const ql = u.s.q > 0 ? u.s.ql : 45, costo = u.s.b > 0 ? u.s.b : precioImportacion(g, p)
  let otros = COMERCIO_LOCAL
  for (const f of g.emp) if (f.tipo === 'tienda') for (const v of f.u) if (v && v !== u && v.t === 'venta' && v.p === p && v.s.q > 0) otros += atractivo(g, f, p, v.precio, v.s.ql)
  const d = demanda(g, p), cap = capacidad(e.tipo, u); let mejor = r, gm = -Infinity
  for (let k = 0.5; k <= 1.8; k += 0.02) {
    const a = atractivo(g, e, p, r * k, ql), gan = (r * k - costo) * Math.min(cap, (d * a) / (a + otros))
    if (gan > gm) { gm = gan; mejor = r * k }
  }
  return redondear(mejor)
}

// ---------- Publicidad y gastos ----------
function publicidad(g: Estado) {
  for (const c of g.co) for (const p in c.marca) c.marca[p] *= 0.997
  for (const e of g.emp) e.u.forEach((u, i) => {
    if (!u || u.t !== 'publicidad') return
    const ps = [...new Set(VEC[i].map(j => e.u[j]).filter(v => v && v.t === 'venta' && v.p && P[v.p].receta).map(v => v!.p!))]
    u.hoy = 0; const c = g.co[e.co], gasto = Math.min(u.gasto, 3000 * factorNivel(u.nv) * g.pl)
    if (!ps.length || c.caja < gasto) return
    gastar(g, e.co, 'publicidad', gasto, e); u.hoy = gasto
    for (const p of ps) { const m = c.marca[p] ?? 0; c.marca[p] = m + (gasto / g.pl / ps.length) * 0.00045 * RH.efectos(g, e.co).anuncios * (1 - m / 100) * (1 + 0.15 * (u.nv - 1)) }
  })
}

// ---------- Un día ----------
export function dia(g: Estado) {
  if (g.fin) return
  g.dia++
  const n = g.emp.length, ini = n ? g.dia % n : 0
  for (const e of g.emp) for (const u of e.u) if (u) u.hoy = 0
  for (let k = 0; k < n; k++) {
    const e = g.emp[(ini + k) % n]
    for (let i = 0; i < 9; i++) { const u = e.u[i]; if (u?.p && u.t === 'produccion') producir(g, e, i) }
    for (let i = 0; i < 9; i++) { const u = e.u[i]; if (u?.p && u.t === 'venta') surtir(e, i) }
    for (const u of e.u) if (u?.p && u.t === 'compra') comprar(g, e, u)
    gastar(g, e.co, 'operacion', gastoDiario(g, e), e)
  }
  mercado(g); publicidad(g)
  const sueldos = RH.nominaDireccion(g) / 30; g.co[0].caja -= sueldos; g.co[0].l.ejecutivos += sueldos
  for (const e of g.emp) for (const u of e.u) if (u) u.sal = u.sal * 0.8 + u.hoy * 0.2
  if (g.dia % 10 === 0) gerentes(g)
  g.ev = g.ev.filter(e => e.fin > g.dia)
  if (g.dia % 30 === 0) cierreMes(g)
  misiones(g)
  for (const c of g.co) {
    c.rojo = c.caja < 0 ? c.rojo + 1 : 0
    if (c.id === 0) {
      if (c.rojo === 1) avisar(g, 'Tu caja está en negativo. Pide un préstamo o vende algo: a los 60 días quiebras.', 'mal')
      if (c.rojo >= 60) { g.fin = 'quiebra'; avisar(g, 'Quiebra: 60 días con la caja en negativo.', 'mal') }
    }
  }
}
function gerentes(g: Estado) {
  for (const e of g.emp) for (const u of e.u) if (u?.t === 'venta' && u.p && u.modo === 'gerente') u.precio = redondear((u.precio + precioSugerido(g, e, u)) / 2)
}

function cierreMes(g: Estado) {
  const ci = ciudad(g)
  for (const e of g.emp) {
    const d = Math.min(e.obra / 240, e.obra - e.dep); e.dep += d; g.co[e.co].l.depreciacion += d; e.mes.ops += d
    e.hist.push(resultado(e.mes)); if (e.hist.length > 24) e.hist.shift(); e.mes = cuentas0()
  }
  for (const c of g.co) {
    const i = (c.deuda * ci.interes * RH.efectos(g, c.id).interes) / 12; c.caja -= i; c.l.interes += i
    let base = neta(c.l)
    if (base > 0) { const usa = Math.min(base, c.perdidas); c.perdidas -= usa; base -= usa; const t = base * D.IMPUESTO; c.caja -= t; c.l.impuesto += t }
    else c.perdidas -= base
    const b = balance(g, c.id), n = neta(c.l)
    c.hist.push({ mes: g.dia / 30, l: c.l, neta: n, caja: b.caja, inv: b.inv, fijo: b.suelo + b.obra, deuda: b.deuda, patrimonio: b.patrimonio, dCaja: b.caja - c.cajaIni, dInv: b.inv - c.invIni, capex: c.capexMes, dDeuda: c.deudaMes })
    if (c.hist.length > 240) c.hist.shift()
    c.retenidas += n; c.l = libro0(); c.capexMes = c.deudaMes = 0; c.cajaIni = b.caja; c.invIni = b.inv
  }
  const f = Math.max(0.998, 1 + (ci.inflacion / 12) * (0.5 + azar(g))); g.pl *= f
  for (const e of g.emp) for (const u of e.u) if (u) {
    if (u.t === 'venta' && u.modo === 'inflacion') u.precio *= f
    if (u.t === 'publicidad') u.gasto *= f
  }
  RH.abrirPuestos(g); RH.cierre(g)
  if (azar(g) < 0.22) suceso(g)
  if (g.dia % 60 === 0) rival(g, 1)
}
function suceso(g: Estado) {
  const r = azar(g)
  if (r < 0.5) {
    const p = elegir(g, D.MATERIAS), sube = azar(g) < 0.65
    g.ev.push({ tipo: 'imp', p: p.id, m: sube ? 1.45 : 0.75, fin: g.dia + 90 })
    avisar(g, sube ? `Mala cosecha: importar ${p.nombre.toLowerCase()} cuesta 45 % más por 3 meses.` : `Cosecha récord: importar ${p.nombre.toLowerCase()} cuesta 25 % menos por 3 meses.`, 'info')
  } else {
    const p = elegir(g, D.CONSUMO), sube = azar(g) < 0.6
    g.ev.push({ tipo: 'dem', p: p.id, m: sube ? 1.4 : 0.75, fin: g.dia + 90 })
    avisar(g, sube ? `Está de moda: la demanda de ${p.nombre.toLowerCase()} sube 40 % por 3 meses.` : `Baja la demanda de ${p.nombre.toLowerCase()}: 25 % menos por 3 meses.`, 'info')
  }
}

// ---------- Competidor ----------
function sitio(g: Estado, tipo: Tipo) {
  let mejor: { x: number; y: number } | null = null, nota = -Infinity
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (permitido(g, tipo, x, y)) {
    const s = precioSuelo(g, x, y) / g.pl
    const v = (tipo === 'tienda' ? transito(x, y) * 700_000 - s : -s * 2 - dist({ x, y }, CENTRO) * 4000) + azar(g) * 60_000
    if (v > nota) { nota = v; mejor = { x, y } }
  }
  return mejor
}
/** Decide como jugador automático; se usa para el rival y para probar el equilibrio. */
export function rival(g: Estado, co: number) {
  const c = g.co[co], mias = () => g.emp.filter(e => e.co === co)
  for (const e of mias()) {
    for (const u of e.u) if (u?.t === 'venta') u.modo = 'gerente'
    const h = e.hist.slice(-8)
    if (h.length === 8 && h.every(v => v < 0)) { avisar(g, `${c.nombre} cerró su ${e.nombre.toLowerCase()}.`, 'info'); venderEmpresa(g, e) }
  }
  if (c.caja < 0 && mias().length) { venderEmpresa(g, mias().sort((a, b) => (a.hist.at(-1) ?? 0) - (b.hist.at(-1) ?? 0))[0]); return }
  for (const e of mias()) e.u.forEach((u, i) => {
    if (u && u.p && u.nv < 4 && u.sal > capacidad(e.tipo, u) * 0.85 && c.caja > costoNivel(g, u) + 250_000 * g.pl) mejorar(g, e, i)
  })
  if (c.caja < 750_000 * g.pl) return
  const es = mias(), con = (t: Tipo, d: Depto) => new Set(es.filter(e => e.tipo === t).flatMap(e => e.u.filter(u => u?.t === d && u.p).map(u => u!.p!)))
  const vende = con('tienda', 'venta'), hace = con('fabrica', 'produccion'), cultiva = con('granja', 'produccion'), usa = con('fabrica', 'compra')
  const tiendas = es.filter(e => e.tipo === 'tienda').length, fabricas = es.filter(e => e.tipo === 'fabrica').length, granjas = es.filter(e => e.tipo === 'granja').length
  let tipo: Tipo, ps: string[]
  const porHacer = [...vende].filter(p => !hace.has(p)).sort((a, b) => P[b].demanda - P[a].demanda)
  const porCultivar = [...usa].filter(p => !cultiva.has(p))
  if (tiendas > fabricas && porHacer.length) { tipo = 'fabrica'; ps = [porHacer[0]] }
  else if (fabricas > granjas * 2 + 1 && porCultivar.length) { tipo = 'granja'; ps = porCultivar.slice(0, 2) }
  else if (tiendas < 8) {
    tipo = 'tienda'
    const cuenta = (p: string) => g.emp.filter(e => e.tipo === 'tienda' && e.u.some(u => u?.t === 'venta' && u.p === p)).length
    ps = D.CONSUMO.map(p => ({ p: p.id, v: (P[p.id].demanda * (hace.has(p.id) ? 2 : 1)) / (1 + cuenta(p.id)) * (0.8 + azar(g) * 0.4) })).sort((a, b) => b.v - a.v).slice(0, 3).map(o => o.p)
  } else return
  const s = sitio(g, tipo); if (!s) return
  const e = construir(g, co, tipo, s.x, s.y, ps)
  if (e) { e.u.forEach(u => u?.t === 'venta' && (u.modo = 'gerente')); avisar(g, `${c.nombre} abrió una ${D.TIPOS[tipo].nombre.toLowerCase()} de ${ps.map(p => P[p].nombre.toLowerCase()).join(', ')}.`, 'info') }
}

// ---------- Misiones ----------
export const MISIONES: { id: string; txt: string; ok: (g: Estado) => boolean }[] = [
  { id: 'tienda', txt: 'Abre una tienda en un terreno céntrico', ok: g => g.emp.some(e => e.co === 0 && e.tipo === 'tienda') },
  { id: 'mes', txt: 'Cierra un mes con ganancia', ok: g => g.co[0].hist.some(h => h.neta > 0) },
  { id: 'fabrica', txt: 'Construye una fábrica de algo que ya vendes', ok: g => g.emp.some(e => e.co === 0 && e.tipo === 'fabrica') },
  { id: 'propio', txt: 'Vende al público un producto hecho por ti', ok: g => g.emp.some(e => e.co === 0 && e.tipo === 'fabrica' && e.u.some(u => u?.t === 'venta' && u.p && u.sal > 0 && g.mkt[u.p].v[0] > 0)) },
  { id: 'granja', txt: 'Abre una granja que surta a tu fábrica', ok: g => g.emp.some(e => e.co === 0 && e.tipo === 'granja' && e.u.some(u => u?.t === 'venta' && u.sal > 0)) },
  { id: 'equipo', txt: 'Contrata a tu primera dirección ejecutiva', ok: g => Object.keys(g.rh.ej).length > 0 },
  { id: 'cuota', txt: 'Alcanza el 30 % del mercado de un producto', ok: g => Object.values(g.mkt).some(m => m.v[0] >= 0.3) },
  { id: 'meta', txt: 'Llega a 10 millones de patrimonio (descontando inflación)', ok: g => balance(g, 0).patrimonio / g.pl >= D.META },
]
function misiones(g: Estado) {
  for (const m of MISIONES) if (!g.hechas.includes(m.id) && m.ok(g)) {
    g.hechas.push(m.id); avisar(g, `Objetivo cumplido: ${m.txt.toLowerCase()}.`, 'bien'); if (m.id === 'meta') g.gano = true
  }
}

// ---------- Diagnóstico para la interfaz ----------
export function enlaces(e: Empresa): [number, number][] {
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
  const ls = enlaces(e)
  if (u.t === 'publicidad') return ls.some(l => l[0] === i) ? null : 'Ponla junto a un departamento de Ventas.'
  if (!u.p) return 'Elige un producto.'
  if (u.t === 'produccion' && e.tipo === 'fabrica') {
    const falta = Object.keys(P[u.p].receta!).filter(m => !ls.some(l => l[1] === i && e.u[l[0]]!.p === m))
    if (falta.length) return `Falta comprar ${falta.map(m => P[m].nombre.toLowerCase()).join(' y ')} en una casilla vecina.`
  }
  if (u.t === 'venta' && !ls.some(l => l[1] === i && e.u[l[0]]!.t !== 'publicidad')) return e.tipo === 'tienda' ? `Falta comprar ${P[u.p].nombre.toLowerCase()} en una casilla vecina.` : `Falta producir ${P[u.p].nombre.toLowerCase()} en una casilla vecina.`
  if (u.t !== 'venta' && !ls.some(l => l[0] === i)) return 'Ninguna casilla vecina usa esto.'
  return null
}
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export const fecha = (d: number) => `${(d % 30) + 1} ${MESES[Math.floor(d / 30) % 12]}, año ${Math.floor(d / 360) + 1}`

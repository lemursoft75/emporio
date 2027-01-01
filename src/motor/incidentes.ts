// Problemas del día a día que no son del personal: proveedores, equipo descompuesto y clientes.
import { reparto } from './corporativo'
import { CEDIS } from './datos'
import * as M from './motor'
import { P } from './datos'
import type { Empresa, Estado } from './motor'
import type { Caso, Jefe, Opcion } from './conflictos'
import * as R from './rh'

/** Algo que ayuda o estorba a una empresa hasta cierto día. */
export interface Efecto {
  /** venta: clientela; personal: cuánto se puede atender; produccion; surtido: 0 si el mayorista no entrega; costo: precio del mayorista */
  k: 'venta' | 'personal' | 'produccion' | 'surtido' | 'costo'
  /** solo este producto */ p?: string; m: number; hasta: number; /** asunto pendiente que lo causa */ caso?: number; txt: string
}
export const factor = (g: Estado, e: Empresa, k: Efecto['k'], p?: string) => (e.mal ? e.mal.reduce((a, x) => (x.k === k && x.hasta >= g.dia && (!x.p || x.p === p) ? a * x.m : a), 1) : 1)
const pon = (g: Estado, e: Empresa, x: Omit<Efecto, 'hasta'>, dias: number) => { (e.mal ??= []).push({ ...x, hasta: g.dia + dias }) }
const quitaEfectos = (e: Empresa, c: Caso) => { e.mal = (e.mal ?? []).filter(x => x.caso !== c.id) }

const FRIOS = ['refresco', 'embutidos', 'queso', 'helado'], PERECE = ['embutidos', 'queso', 'helado']
type Falla = { tit: string; costo: number; txt: string; k: 'venta' | 'personal' | 'produccion'; m: number; ahora: string }
const FALLA: Record<string, Falla> = {
  frio: { tit: 'Enfriador descompuesto', costo: 1700, txt: 'El enfriador dejó de enfriar', k: 'venta', m: 0.6, ahora: 'enfriador descompuesto' },
  caja: { tit: 'Caja registradora descompuesta', costo: 800, txt: 'La caja registradora se trabó con gente formada', k: 'personal', m: 0.85, ahora: 'caja registradora descompuesta' },
  compu: { tit: 'Falla la computadora', costo: 1000, txt: 'La computadora no enciende y están cobrando con libreta', k: 'personal', m: 0.92, ahora: 'cobran con libreta' },
  mueble: { tit: 'Se venció un anaquel', costo: 500, txt: 'Se venció un anaquel y la mercancía quedó en el piso', k: 'venta', m: 0.96, ahora: 'anaquel roto' },
  maquina: { tit: 'Máquina descompuesta', costo: 6500, txt: 'La máquina principal se paró a media producción', k: 'produccion', m: 0.4, ahora: 'máquina descompuesta' },
  bomba: { tit: 'Falla la bomba de agua', costo: 15000, txt: 'La bomba de agua se quemó y no hay riego', k: 'produccion', m: 0.5, ahora: 'sin bomba de agua' },
}
const PROV: Record<string, string> = { impuntual: 'El pedido no llegó', incompleto: 'Pedido incompleto', defectuoso: 'Producto defectuoso', exhibicion: 'Un proveedor se queja' }
export const titulo = (c: Caso) => (c.tipo === 'equipo' ? FALLA[c.sub!].tit : c.tipo === 'proveedor' ? PROV[c.sub!] : 'Un cliente se queja')

const CLIENTE: [string, boolean][] = [
  ['compró un producto que ya estaba caducado y lo trae en la mano', true], ['revisó su ticket y le cobraron dos veces lo mismo', true], ['esperó veinte minutos en la fila y nadie abrió otra caja', true], ['dice que le contestaron de mal modo, y los demás clientes lo confirman', true], ['el precio del anaquel no coincide con el que le cobraron', true],
  ['quiere devolver algo que compró en otra tienda', false], ['reclama porque el banco rechazó su tarjeta', false], ['está furioso porque no hay dónde estacionarse en la calle', false], ['culpa a la tienda de que todo sube de precio', false], ['exige que le vendan fiado porque «siempre viene»', false], ['se queja de que la calle está cerrada por obras', false],
]
const mios = (e: Empresa, p: string) => e.u.filter(u => u && u.p === p && (u.t === 'compra' || u.t === 'venta')).map(u => u!)
const valor = (e: Empresa, p: string) => mios(e, p).reduce((a, u) => a + u.s.q * u.s.c, 0)
/** Quita parte de las existencias. `vuelve` es la parte de su costo que regresa a la caja. */
function perder(g: Estado, e: Empresa, p: string, parte: number, vuelve = 0) {
  const c = g.co[0]; let v = 0; for (const u of mios(e, p)) { v += u.s.q * u.s.c * parte; u.s.q *= 1 - parte }
  c.caja += v * vuelve; c.l.otros -= v * (1 - vuelve); return v
}
const cobrar = (g: Estado, v: number) => { g.co[0].caja += v; g.co[0].l.otros += v }
const pagar = (g: Estado, e: Empresa, v: number) => M.gastar(g, 0, 'operacion', v, e)
const redondo = (v: number) => Math.round(v / 50) * 50
const pesos = (v: number) => '$' + Math.round(v).toLocaleString('es-MX')
const producto = (p: string) => P[p].nombre.toLowerCase()
/** La mercancía que trae un mayorista; lo propio no cuenta. */
const comprados = (g: Estado, e: Empresa) => [...new Set(e.u.filter(u => u?.t === (e.sup ? 'venta' : 'compra') && u.p && u.s.q > 0).map(u => u!.p!))].filter(p => M.proveedores(g, e, p)[0]?.e === null)

// ---------- Aparición ----------
export type Nuevo = Omit<Caso, 'id' | 'dia'>
/** Parte de la existencia que falta o llega mala. Los problemas son frecuentes, así que cada uno cuesta poco. */
const FALTA = 0.25, MALO = 0.22
/** Arma un problema de ese tipo en la empresa, o null si ahí no puede pasar. Los daños se aplican en `golpe`. */
export function crear(g: Estado, e: Empresa, tipo: 'proveedor' | 'equipo' | 'cliente'): Nuevo | null {
  const de = <T,>(l: T[]) => l[Math.floor(R.dado(g) * l.length)], base = { tipo, emp: e.id, a: -1, justo: false }
  if (g.rh.casos.some(c => c.emp === e.id && c.tipo === tipo)) return null
  if (tipo === 'cliente') { if (e.tipo !== 'tienda') return null; const [t, justo] = de(CLIENTE); return { ...base, justo, txt: `En ${e.nombre}, un cliente ${t}.` } }
  if (tipo === 'equipo') {
    const l = e.tipo === 'tienda' ? [...(e.u.some(u => u?.t === 'venta' && u.p && FRIOS.includes(u.p)) ? ['frio', 'frio'] : []), 'caja', 'compu', 'mueble'] : e.tipo === 'granja' ? ['bomba'] : ['maquina'], sub = de(l)
    return { ...base, sub, monto: redondo(FALLA[sub].costo * (e.tipo === 'fabrica' ? 7 : e.sup ? 3 : 1) * g.pl), txt: `${FALLA[sub].txt} en ${e.nombre}${e.tipo === 'tienda' ? ', justo a la hora de más clientes' : ''}.` }
  }
  const ps = comprados(g, e); if (!ps.length) return null
  // Lo que pasa por tu centro llega revisado y con existencias de reserva.
  const rep = reparto(g, e); if (rep && R.dado(g) < CEDIS.fallas * rep) return null
  const p = de(ps), sub = de(e.tipo === 'tienda' ? ['impuntual', 'incompleto', 'defectuoso', 'exhibicion'] : ['impuntual', 'incompleto', 'defectuoso']), n = producto(p), v = valor(e, p)
  const txt = { impuntual: `El camión con ${n} no llegó a ${e.nombre} y queda poca mercancía.`, incompleto: `El pedido de ${n} llegó incompleto a ${e.nombre}, pero lo cobraron entero: faltan ${pesos(v * FALTA)}.`, defectuoso: `Parte del pedido de ${n} llegó en mal estado a ${e.nombre}. Vale ${pesos(v * MALO)}.`, exhibicion: `El proveedor de ${n} reclama que en ${e.nombre} sus productos están en el peor lugar del anaquel.` }[sub]!
  return { ...base, sub, p, monto: sub === 'incompleto' ? v * FALTA : sub === 'defectuoso' ? v * MALO : 0, txt }
}
/** Lo que se sufre mientras nadie lo resuelve. */
export function golpe(g: Estado, e: Empresa, c: Caso) {
  if (c.tipo === 'equipo') { const f = FALLA[c.sub!], x = { k: f.k, m: f.m, caso: c.id, txt: f.ahora }; if (c.sub === 'frio') FRIOS.forEach(p => pon(g, e, { ...x, p }, 40)); else pon(g, e, x, 40) }
  if (c.sub === 'impuntual') { perder(g, e, c.p!, 0.3, 1); pon(g, e, { k: 'surtido', p: c.p, m: 0, caso: c.id, txt: `sin entrega de ${producto(c.p!)}` }, 40) }
  if (c.sub === 'incompleto') perder(g, e, c.p!, FALTA)
}

// ---------- Decidir ----------
const urgente = (c: Caso) => redondo(c.monto! * 1.6), barato = (c: Caso) => redondo(c.monto! * 0.4), nuevo = (c: Caso) => redondo(c.monto! * 4)
const emergencia = (g: Estado, e: Empresa, c: Caso) => redondo(Math.max(300 * g.pl, mios(e, c.p!).reduce((a, u) => a + (u.t === 'venta' ? u.sal * u.s.c * 8 : 0), 0) * 0.06))
const reponer = (g: Estado) => redondo(200 * g.pl), vale = (g: Estado) => redondo(100 * g.pl)
export function opciones(g: Estado, e: Empresa, c: Caso): Opcion[] {
  const caja = g.co[0].caja, mano = destreza(g), sin = (k: number) => (caja < k ? 'No te alcanza.' : undefined)
  if (c.tipo === 'equipo') return [
    { id: 'urgente', nombre: 'Técnico de urgencia', efecto: `Cuesta ${pesos(urgente(c))} y queda hoy.`, no: sin(urgente(c)) },
    { id: 'normal', nombre: 'Técnico con cita', efecto: `Cuesta ${pesos(c.monto!)} y viene en 4 días.${c.sub === 'frio' ? ' Se echa a perder un poco de lo refrigerado.' : ''}`, no: sin(c.monto!) },
    { id: 'conocido', nombre: 'Que lo vea un conocido', efecto: `Cuesta ${pesos(barato(c))}. Si no queda, tendrás que decidir otra vez.`, prob: 0.55, no: c.fallo ? 'Ya lo intentó y no pudo.' : sin(barato(c)) },
    { id: 'nuevo', nombre: 'Comprar equipo nuevo', efecto: `Cuesta ${pesos(nuevo(c))}. Ahí casi no habrá descomposturas en dos años.`, no: sin(nuevo(c)) },
    { id: 'dejar', nombre: 'Aguantar así', efecto: `Un mes con el problema.${c.sub === 'frio' ? ' Pierdes buena parte de lo refrigerado.' : ''}` },
  ]
  if (c.tipo === 'cliente') return [
    { id: 'escuchar', nombre: 'Escuchar y explicar con calma', efecto: 'No cuesta nada. Funciona mejor si el problema no lo causó la tienda.' },
    { id: 'reponer', nombre: 'Disculparte y compensarlo', efecto: `Cuesta ${pesos(reponer(g))}. Es lo mejor si tiene razón.`, no: sin(reponer(g)) },
    { id: 'vale', nombre: 'Darle un vale', efecto: `Cuesta ${pesos(vale(g))}. Ayuda en casi cualquier caso.`, no: sin(vale(g)) },
    { id: 'discutir', nombre: 'Decirle que está equivocado', efecto: 'Rara vez termina bien, aunque sea cierto.' },
    { id: 'dejar', nombre: 'Dejar que se vaya molesto', efecto: 'Lo contará y vendrá menos gente durante un mes.' },
  ]
  const n = producto(c.p!)
  if (c.sub === 'impuntual') { const k = emergencia(g, e, c); return [
    { id: 'reclamar', nombre: 'Llamar y exigir la entrega', efecto: 'Si funciona, llega mañana. Si no, tarda 5 días.', prob: mano },
    { id: 'emergencia', nombre: 'Surtirte en otro lado', efecto: `Pagas ${pesos(k)} de más y no te quedas sin ${n}.`, no: sin(k) },
    { id: 'dejar', nombre: 'Esperar', efecto: `Llega en unos 5 días. Vendes solo lo que quede.` }] }
  if (c.sub === 'incompleto') return [
    { id: 'reclamar', nombre: 'Exigir que devuelvan todo', efecto: `Recuperas ${pesos(c.monto!)} o nada.`, prob: mano },
    { id: 'mitad', nombre: 'Negociar la mitad', efecto: `Recuperas ${pesos(c.monto! / 2)} seguro.` },
    { id: 'dejar', nombre: 'Dejarlo así', efecto: 'Pierdes lo que faltó.' }]
  if (c.sub === 'defectuoso') return [
    { id: 'reclamar', nombre: 'Devolver el producto', efecto: `Recuperas ${pesos(c.monto!)} o nada.`, prob: mano },
    { id: 'rematar', nombre: 'Rematarlo', efecto: `Recuperas la mitad, ${pesos(c.monto! / 2)}, y avisas a los clientes por qué está barato.` },
    { id: 'vender', nombre: 'Venderlo como si nada', efecto: 'No pierdes mercancía, pero si lo notan vendrán menos clientes.', prob: 0.4 },
    { id: 'dejar', nombre: 'Tirarlo', efecto: `Pierdes ${pesos(c.monto!)}.` }]
  return [
    { id: 'lugar', nombre: 'Darle un mejor lugar', efecto: `Te deja ${n} 3 % más barato por 3 meses. Lo demás se ve un poco menos.` },
    { id: 'cobrar', nombre: 'Pedirle un pago por el espacio', efecto: `Si acepta, ganas ${pesos(1800 * g.pl)}. Si no, te sube el precio 2 % por 2 meses.`, prob: mano - 0.15 },
    { id: 'explicar', nombre: 'Explicarle cómo acomodas', efecto: 'Si lo convences, todo sigue igual. Si no, te sube el precio 2 % por 2 meses.', prob: mano + 0.1 },
    { id: 'dejar', nombre: 'No hacerle caso', efecto: 'Es probable que te suba el precio 3 % por 3 meses.' }]
}
const destreza = (g: Estado, jefe?: Jefe) => (jefe ? 0.4 + 0.5 * (jefe.hab / 100) : 0.45 + 0.25 * (g.rh.dir.energia / 100))
const fama = (g: Estado, e: Empresa, m: number) => pon(g, e, { k: 'venta', m, txt: m > 1 ? 'clientes contentos la recomiendan' : 'un cliente molesto habla mal de ella' }, 30)

/** Resultado de una decisión. `sigue` deja el asunto abierto. */
export function decidir(g: Estado, e: Empresa, c: Caso, id: string, jefe?: Jefe): { t: string; ok: boolean; sigue?: boolean } {
  const z = jefe?.bien === undefined ? R.dado(g) : jefe.bien ? 0 : 0.999, mano = destreza(g, jefe), n = c.p ? producto(c.p) : ''
  if (c.tipo === 'equipo') {
    if (id === 'conocido') { pagar(g, e, barato(c)); if (z >= 0.55) { c.fallo = true; c.dia = g.dia; return { t: 'No quedó: sigue descompuesto. Tienes que decidir otra vez.', ok: false, sigue: true } } quitaEfectos(e, c); return { t: 'Quedó funcionando y salió barato.', ok: true } }
    const hasta = id === 'normal' ? 4 : id === 'dejar' ? 30 : -1
    for (const x of e.mal ?? []) if (x.caso === c.id) x.hasta = g.dia + hasta
    if (id === 'urgente') pagar(g, e, urgente(c)); if (id === 'normal') pagar(g, e, c.monto!); if (id === 'nuevo') { pagar(g, e, nuevo(c)); e.nuevo = g.dia }
    let v = 0; if (c.sub === 'frio' && hasta > 0) for (const p of PERECE) v += perder(g, e, p, id === 'normal' ? 0.08 : 0.4)
    const echado = v > 1 ? ` Se echaron a perder ${pesos(v)} de mercancía.` : ''
    return { t: id === 'urgente' ? 'El técnico llegó y quedó arreglado hoy mismo.' : id === 'normal' ? `Queda arreglado en 4 días.${echado}` : id === 'nuevo' ? 'El equipo nuevo ya está funcionando.' : `Seguirán un mes con el problema.${echado}`, ok: id !== 'dejar' }
  }
  if (c.tipo === 'cliente') {
    const p = id === 'escuchar' ? mano + (c.justo ? -0.2 : 0.2) : id === 'reponer' ? (c.justo ? 0.95 : 0.75) : id === 'vale' ? (c.justo ? 0.72 : 0.8) : id === 'discutir' ? (c.justo ? 0.03 : 0.2) : 0, ok = z < p
    if (id === 'reponer') pagar(g, e, reponer(g)); if (id === 'vale') pagar(g, e, vale(g))
    if (ok) { if (id !== 'discutir') fama(g, e, id === 'reponer' && !c.justo ? 1.02 : 1.04); return { t: id === 'discutir' ? 'Se fue sin decir más. Esta vez tuviste suerte.' : 'Se fue tranquilo y dijo que volverá.', ok } }
    fama(g, e, id === 'discutir' ? 0.92 : id === 'dejar' ? 0.95 : 0.985)
    return { t: id === 'discutir' ? 'La discusión subió de tono, alguien la grabó y ya circula en redes.' : id === 'dejar' ? 'Se fue molesto y ya lo está contando.' : c.justo && id === 'escuchar' ? 'Tenía razón y esperaba algo más que una explicación.' : 'Se fue molesto a pesar de todo.', ok }
  }
  if (c.sub === 'impuntual') {
    const ok = id === 'emergencia' || (id === 'reclamar' && z < mano); if (id === 'emergencia') pagar(g, e, emergencia(g, e, c))
    if (ok) quitaEfectos(e, c); else for (const x of e.mal ?? []) if (x.caso === c.id) x.hasta = g.dia + 5
    return { t: id === 'emergencia' ? `Ya hay ${n} otra vez.` : ok ? `Se disculparon: el pedido de ${n} llega mañana.` : `El pedido de ${n} tardará 5 días.`, ok }
  }
  if (c.sub === 'incompleto') { const ok = id === 'mitad' || (id === 'reclamar' && z < mano), v = id === 'mitad' ? c.monto! / 2 : ok ? c.monto! : 0; if (v) cobrar(g, v); return { t: ok ? `Te devolvieron ${pesos(v)}.` : id === 'reclamar' ? 'Dicen que entregaron completo y no devolvieron nada.' : 'Perdiste lo que faltó.', ok } }
  if (c.sub === 'defectuoso') {
    const v = valor(e, c.p!), parte = v > 0 ? Math.min(1, c.monto! / v) : 0
    if (id === 'vender') { const ok = z < 0.4; if (!ok) { for (const u of mios(e, c.p!)) u.s.ql *= 0.85; fama(g, e, 0.93) } return { t: ok ? 'Nadie lo notó.' : 'Varios clientes lo notaron y se corrió la voz.', ok } }
    const ok = id === 'rematar' || (id === 'reclamar' && z < mano), k = perder(g, e, c.p!, parte, id === 'rematar' ? 0.5 : ok ? 1 : 0)
    return { t: id === 'rematar' ? `Lo remataste y recuperaste ${pesos(k / 2)}.` : ok ? `Aceptaron la devolución: recuperaste ${pesos(k)}.` : `Perdiste ${pesos(k)} de ${n}.`, ok }
  }
  const sube = (m: number, d: number) => pon(g, e, { k: 'costo', p: c.p, m, txt: `${n} ${Math.round((m - 1) * 100)} % más caro` }, d)
  if (id === 'lugar') { pon(g, e, { k: 'costo', p: c.p, m: 0.97, txt: `${n} 3 % más barato` }, 90); pon(g, e, { k: 'venta', m: 0.99, txt: 'lo demás se ve un poco menos' }, 90); return { t: `El proveedor quedó contento y te bajó el precio de ${n}.`, ok: true } }
  const ok = z < (id === 'cobrar' ? mano - 0.15 : id === 'explicar' ? mano + 0.1 : 0.35)
  if (!ok) sube(id === 'dejar' ? 1.03 : 1.02, id === 'dejar' ? 90 : 60); else if (id === 'cobrar') cobrar(g, 1800 * g.pl)
  return { t: ok ? (id === 'cobrar' ? `Aceptó pagar ${pesos(1800 * g.pl)} por un mejor lugar.` : id === 'explicar' ? 'Entendió tus razones.' : 'No volvió a mencionarlo.') : `Se molestó y te subió el precio de ${n}.`, ok }
}
/** Lo que elegiría alguien con criterio. */
export function sensata(g: Estado, e: Empresa, c: Caso) {
  const hay = new Set(opciones(g, e, c).filter(o => !o.no).map(o => o.id)), l = c.tipo === 'equipo' ? (c.sub === 'mueble' || c.sub === 'compu' ? ['normal', 'conocido'] : ['urgente', 'normal', 'conocido']) : c.tipo === 'cliente' ? (c.justo ? ['reponer', 'escuchar'] : ['escuchar']) : c.sub === 'exhibicion' ? ['explicar'] : c.sub === 'impuntual' ? ['emergencia', 'reclamar'] : ['reclamar']
  return l.find(x => hay.has(x)) ?? 'dejar'
}

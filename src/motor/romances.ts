// Relaciones sentimentales en el trabajo. Las reglas son las mismas para cualquier pareja:
// lo que importa es si hay evidencia y si una persona manda sobre la otra.
import type { Empresa, Estado } from './motor'
import type { Caso, Jefe, Opcion, Sitio } from './conflictos'
import * as R from './rh'
import type { Ejecutivo, Empleado, Puesto } from './rh'
import { sumar } from './estres'

const RUMOR = ['Siempre llegan y se van al mismo tiempo', 'En el grupo de WhatsApp ya circulan bromas', 'Siempre piden el mismo turno y el mismo descanso', 'Alguien del equipo lo comentó, pero nadie ha visto nada']
const PRUEBA = ['Un cliente vio que se besaban en la bodega en horas de trabajo', 'Lo confirmaron: son pareja y se cubren los turnos', 'Dejaron la caja sola para verse atrás, y quedó grabado en la cámara', 'Subieron una foto de pareja con el uniforme puesto']
/** En oficina, entre auxiliares. */
const PRUEBA_OFI = ['Los vieron besarse en la sala de juntas en horas de trabajo', 'Lo confirmaron: son pareja y se cubren los retrasos', 'Mandaron por error un mensaje muy personal al grupo de la oficina', 'Subieron una foto de pareja desde la oficina']
const pesos = (v: number) => '$' + Math.round(v).toLocaleString('es-MX')
const gente = R.alguien
/** Otra gerencia con gerente y con lugar para un auxiliar más; primero la que menos tiene. */
export function otraGerencia(g: Estado, ger: Puesto) {
  const p = (Object.keys(g.rh.ej) as Puesto[]).filter(x => x !== ger && R.cabeAux(g, x)).sort((x, y) => R.auxDe(g, x).length - R.auxDe(g, y).length)[0]
  return p && { nombre: `la ${R.datosPuesto(p).nombre}`, mover: (q: Empleado) => { R.moverAux(g, q, p) } }
}
type Alguien = { x: Empleado | Ejecutivo; q?: Empleado; pu?: Puesto }
export const pareja = (g: Estado, c: Pick<Caso, 'a' | 'b' | 'pu' | 'nombre'>): [Alguien, Alguien] | null => {
  const a = gente(g, c.a), b = gente(g, c.b), j = c.pu && g.rh.ej[c.pu]; if (!a) return null
  if (b) return b.emp === a.emp ? [{ x: a, q: a }, { x: b, q: b }] : null
  return j && j.nombre === c.nombre ? [{ x: a, q: a }, { x: j, pu: c.pu }] : null
}
/** Una persona está por encima de la otra. */
export const jerarquia = (p: [Alguien, Alguien]) => !!p[1].pu || (p[0].q!.oficio !== p[1].q!.oficio && (R.manda(p[0].q!) || R.manda(p[1].q!)))

// ---------- Aparición ----------
/** Arma el caso con quien se relaciona `a`, o null si no hay con quién. */
export function crear(g: Estado, e: Sitio, a: Empleado, evid = R.dado(g) < 0.45): Omit<Caso, 'id' | 'dia'> | null {
  if (a.dueno === 'si') return null
  const libre = (q: Empleado) => q !== a && q.dueno !== 'si' && !q.amor && !g.rh.casos.some(c => c.a === q.id || c.b === q.id), cerca = (e.ger ? R.auxDe(g, e.ger) : R.enEmpresa(g, e)).filter(libre)
  const mandos = (e.ger ? [e.ger, `jef:${R.base(e.ger)}`, R.base(e.ger)] as Puesto[] : [...R.areas(e).flatMap(a => [`jef:${a}`, `ger:${a}`, a]), `reg:${e.ci}`] as Puesto[]).filter(p => g.rh.ej[p] && g.rh.ej[p]!.dueno !== 'si')
  if (mandos.length && (!cerca.length || R.dado(g) < 0.2)) { const pu = mandos[Math.floor(R.dado(g) * mandos.length)]; return armar(g, e, { a: a.id, pu, nombre: g.rh.ej[pu]!.nombre }, evid) }
  return cerca.length ? armar(g, e, { a: a.id, b: cerca[Math.floor(R.dado(g) * cerca.length)].id }, evid) : null
}
function armar(g: Estado, e: Sitio, con: Pick<Caso, 'a' | 'b' | 'pu' | 'nombre'>, evid: boolean): Omit<Caso, 'id' | 'dia'> | null {
  const p = pareja(g, con); if (!p) return null
  const l = evid ? (e.ger ? PRUEBA_OFI : PRUEBA) : RUMOR, [m, n] = [p[0].x.nombre, p[1].x.nombre], jefa = p[1].pu ? `${n} ocupa la ${R.datosPuesto(p[1].pu).nombre}` : jerarquia(p) ? `${p[0].q!.oficio === 'jefe' || (p[1].q!.oficio !== 'jefe' && R.manda(p[0].q!)) ? m : n} tiene mando en el local` : ''
  return { tipo: 'romance', emp: e.id, ...(e.ger ? { ger: e.ger } : {}), justo: false, evid, ...con, txt: `${evid ? 'Hay evidencia de una relación' : 'Se rumora una relación'} entre ${m} y ${n}, de ${e.ger ? 'la ' : ''}${e.nombre}. ${l[Math.floor(R.dado(g) * l.length)]}.${jefa && ` ${jefa}: el equipo teme favoritismos.`}` }
}
/** Lo que no se resolvió vuelve a salir, ya con evidencia. */
export function pendiente(g: Estado, q: Empleado, e: Sitio): Omit<Caso, 'id' | 'dia'> | null {
  const m = q.amor!, x = armar(g, e, { a: q.id, b: m.b, pu: m.pu, nombre: m.nombre }, true); delete q.amor; return x
}

// ---------- Opciones ----------
/** Otra sucursal de la misma ciudad que tenga un puesto disponible. */
function lugar(g: Estado, c: Caso): ReturnType<typeof otraGerencia> {
  if (c.ger) { const a = gente(g, c.a); return otraGerencia(g, (a && R.gerenciaDe(g, a)) || c.ger) }
  const e = g.emp.find(x => x.id === c.emp)!, falta = (f: Empresa) => R.necesita(g, f) - R.enEmpresa(g, f).length
  const d = g.emp.filter(f => f.co === 0 && f !== e && f.ci === e.ci && R.oficioDe(f) === R.oficioDe(e) && falta(f) > 0).sort((x, y) => falta(y) - falta(x))[0]
  return d && { nombre: d.nombre, mover: q => { q.emp = d.id } }
}
const mueve = (p: [Alguien, Alguien]) => [p[1].q, p[0].q].find(q => q && !R.manda(q))
const reciente = (p: [Alguien, Alguien]) => (p[0].x.desde >= p[1].x.desde ? 0 : 1)
const flojo = (p: [Alguien, Alguien]) => (p[0].x.hab <= p[1].x.hab ? 0 : 1)
const exito = (g: Estado, c: Caso, jefe?: Jefe) => Math.min(0.9, (jefe ? 0.35 + 0.5 * (jefe.hab / 100) : 0.42 + 0.2 * (g.rh.clima / 100) + 0.13 * (g.rh.dir.energia / 100)) - (c.pu ? 0.08 : 0))
const RENUNCIA = 'Con renuncia: cuesta menos, pero pueden demandarte', LIQUIDA = 'Con liquidación completa: cuesta más, sin riesgo de demanda'
export function opciones(g: Estado, c: Caso): Opcion[] {
  const p = pareja(g, c), caja = g.co[0].caja; if (!p) return []
  if (!c.evid) return [{ id: 'hablar', nombre: 'Hablar con ambas personas', efecto: 'Sin evidencia es lo único que procede. Les recuerdas las reglas del trabajo; si no funciona, el asunto volverá.', prob: exito(g, c) }]
  const d = lugar(g, c), m = mueve(p), r = reciente(p), f = flojo(p), k = [0, 1].map(i => R.finiquito(g, p[i].x)), no = (v: number) => (caja < v ? 'No te alcanza para el finiquito.' : undefined)
  const sale = (i: number, por: string): Opcion => ({ id: `sale${i}`, nombre: `Desvincular a ${p[i].x.nombre}`, efecto: `${por}. Firma su renuncia por conflicto de intereses: pagas ${pesos(k[i])} de finiquito, sin liquidación. Puede demandarte (riesgo de ${Math.round(riesgoDemanda(g, p[i].x) * 100)} %).`, peligro: true, no: no(k[i]), grupo: RENUNCIA })
  const t = [0, 1].map(i => R.indemnizacion(g, p[i].x)), noL = (v: number) => (caja < v ? 'No te alcanza para la liquidación.' : undefined)
  const liquida = (i: number, por: string): Opcion => ({ id: `liq${i}`, nombre: `Liquidar a ${p[i].x.nombre}`, efecto: `${por}. Pagas ${pesos(t[i])} de liquidación completa y no puede demandarte.`, peligro: true, no: noL(t[i]), grupo: LIQUIDA })
  const donde = c.ger ? 'gerencia' : 'sucursal', MENOS = 'Es quien tiene menos antigüedad', FLOJO = 'Es quien menos produce', DOS = 'Es quien tiene menos antigüedad y también quien menos produce'
  return [
    { id: 'separar', nombre: `Separar a la pareja de ${donde}`, efecto: d && m ? `${m.nombre} pasa a ${d.nombre}, donde hay un puesto disponible.` : `Una de las dos personas pasa a otra ${donde}.`, no: !m ? `Ninguna de las dos puede cambiar de ${donde}.` : !d ? c.ger ? 'No hay otra gerencia con lugar.' : 'No hay un puesto disponible en otra sucursal de esta ciudad.' : undefined },
    ...(r === f ? [sale(r, DOS)] : [sale(r, MENOS), sale(f, FLOJO)]),
    { id: 'ambos', nombre: 'Desvincular a ambas personas', efecto: `Dos renuncias por conflicto de intereses: pagas ${pesos(k[0] + k[1])} de finiquitos y quedan dos vacantes. Cada persona puede demandarte.`, peligro: true, no: no(k[0] + k[1]), grupo: RENUNCIA },
    ...(r === f ? [liquida(r, DOS)] : [liquida(r, MENOS), liquida(f, FLOJO)]),
    { id: 'liqambos', nombre: 'Liquidar a ambas personas', efecto: `Pagas ${pesos(t[0] + t[1])} de dos liquidaciones completas y quedan dos vacantes. Nadie puede demandarte.`, peligro: true, no: noL(t[0] + t[1]), grupo: LIQUIDA },
    { id: 'dejar', nombre: 'No hacer nada', efecto: 'El clima empeora, y volverá a pasar.', grupo: 'Dejarlo pasar' },
  ]
}

// ---------- Decidir ----------
/** Con renuncia se paga el finiquito y puede demandar; con liquidación completa ya no hay nada que reclamar. */
function sale(g: Estado, p: Alguien, emp: number, liquida = false) {
  if (liquida) { const k = R.indemnizacion(g, p.x); if (p.q) R.salir(g, p.q, 'despido'); else R.salirDireccion(g, p.pu!, true); return k }
  quiza(g, emp, p.x)
  if (p.q) { const k = R.finiquito(g, p.q); R.salir(g, p.q, 'interes'); return k }
  return R.salirDireccion(g, p.pu!)
}
/** Devuelve qué pasó y cuánto cambia el ánimo del equipo. */
export function decidir(g: Estado, c: Caso, id: string, jefe?: Jefe): { t: string; ok: boolean; animo: number } | null {
  const p = pareja(g, c); if (!p) return null
  const a = p[0].q!, dos = `${p[0].x.nombre} y ${p[1].x.nombre}`, otra = (desde: number, mas: number) => { a.amor = { b: c.b, pu: c.pu, nombre: c.nombre, dia: g.dia + desde + Math.floor(R.dado(g) * mas) } }, peso = jerarquia(p) ? 1.4 : 1
  if (id === 'hablar') { const ok = jefe?.bien ?? R.dado(g) < exito(g, c, jefe); if (!ok) otra(12, 25); return { t: ok ? `${dos} entendieron las reglas y el rumor se apagó.` : `${dos} lo negaron, pero el rumor sigue.`, ok, animo: ok ? 1 : -1 } }
  if (id === 'dejar') { if (c.evid) otra(60, 60); else otra(12, 25); return { t: c.evid ? `Nadie hizo nada con ${dos}. El equipo habla de favoritismos y el ambiente empeora.` : `Nadie habló con ${dos} y el rumor creció.`, ok: false, animo: (c.evid ? -7 : -2) * peso } }
  if (id === 'separar') { const m = mueve(p), d = lugar(g, c); if (!m || !d) return null; d.mover(m); return { t: `${m.nombre} pasó a ${d.nombre}. Siguen trabajando para ti, sin mezclar las cosas.`, ok: true, animo: 1 } }
  if (id === 'ambos') { const k = sale(g, p[0], c.emp) + sale(g, p[1], c.emp); return { t: `${dos} firmaron su renuncia por conflicto de intereses. Pagaste ${pesos(k)} de finiquitos.`, ok: true, animo: -4 } }
  if (id === 'liqambos') { const k = sale(g, p[0], c.emp, true) + sale(g, p[1], c.emp, true); return { t: `Liquidaste a ${dos} conforme a la ley. Pagaste ${pesos(k)} y no pueden demandarte.`, ok: true, animo: -4 } }
  const liq = id.startsWith('liq'), i = id.endsWith('1') ? 1 : 0, va = p[i], queda = p[1 - i], k = sale(g, va, c.emp, liq); let mas = ''
  // Quien se queda puede tomarlo mal.
  if (queda.q) { queda.q.tenso = g.dia + 60; if (R.dado(g) < 0.25) { queda.q.seVa ??= g.dia + 5 + Math.floor(R.dado(g) * 20); mas = ` ${queda.x.nombre} lo tomó muy mal.` } } else sumar(queda.x, 12)
  return { t: liq ? `Liquidaste a ${va.x.nombre} conforme a la ley. Pagaste ${pesos(k)} y no puede demandarte.${mas}` : `${va.x.nombre} firmó su renuncia por conflicto de intereses. Pagaste ${pesos(k)} de finiquito.${mas}`, ok: true, animo: -2 }
}
/** Lo que haría alguien con criterio: hablar, separar y, si no hay lugar, que salga quien menos aporta. */
export function sensata(g: Estado, c: Caso) {
  const p = pareja(g, c); if (!c.evid || !p) return 'hablar'
  const l = opciones(g, c).filter(o => !o.no).map(o => o.id); return ['separar', p[flojo(p)].pu ? '' : `sale${flojo(p)}`, `sale${reciente(p)}`].find(x => l.includes(x)) ?? 'dejar'
}

// ---------- Demandas ----------
/** Alguien que firmó su renuncia por presión y puede reclamar. `monto`: lo que faltó para la liquidación completa. */
export interface Demanda { nombre: string; emp: number; monto: number; dia: number }
/** Con un buen equipo de Recursos Humanos las salidas se manejan mejor; más antigüedad, más que reclamar. */
export const riesgoDemanda = (g: Estado, x: { desde: number }) => Math.max(0.1, 0.35 + Math.min(0.15, ((g.dia - x.desde) / 360) * 0.04) - 0.2 * R.alMando(g, 'rh'))
export function quiza(g: Estado, emp: number, x: Empleado | Ejecutivo, seguro = false) {
  const p = seguro ? 1 : riesgoDemanda(g, x), z = R.dado(g), dia = g.dia + 20 + Math.floor(R.dado(g) * 40)
  if (z < p) g.rh.demandas.push({ nombre: x.nombre, emp, monto: R.indemnizacion(g, x) - R.finiquito(g, x), dia })
}
/** Demandas que llegan hoy. */
export function demandas(g: Estado): Omit<Caso, 'id' | 'dia'>[] {
  const l = g.rh.demandas.filter(d => d.dia <= g.dia); if (!l.length) return []
  g.rh.demandas = g.rh.demandas.filter(d => d.dia > g.dia)
  return l.map(d => ({ tipo: 'demanda' as const, emp: d.emp, a: -1, justo: true, nombre: d.nombre, monto: d.monto, txt: `${d.nombre} te demandó por despido injustificado. Dice que firmó su renuncia por presión y reclama la liquidación completa: ${pesos(d.monto)} más de lo que ya le pagaste.` }))
}
const abogado = (g: Estado) => Math.round((6000 * g.pl) / 100) * 100
const ganar = (g: Estado) => 0.25 + 0.2 * R.alMando(g, 'rh')
export function opcionesDemanda(g: Estado, c: Caso): Opcion[] {
  const caja = g.co[0].caja, m = c.monto!, k = abogado(g)
  return [
    { id: 'conciliar', nombre: 'Conciliar', efecto: `Pagas ${pesos(m)} y se cierra el caso.`, no: caja < m ? 'No te alcanza.' : undefined },
    { id: 'juicio', nombre: 'Ir a juicio', efecto: `Pagas ${pesos(k)} de abogado. Si pierdes, son ${pesos(m * 1.5)} por la liquidación y los salarios caídos.`, prob: ganar(g), no: caja < k ? 'No te alcanza para el abogado.' : undefined },
    { id: 'dejar', nombre: 'No presentarte', efecto: `Pierdes el caso y pagas ${pesos(m * 1.5)}.`, peligro: true },
  ]
}
export function decidirDemanda(g: Estado, c: Caso, id: string): { t: string; ok: boolean; animo: number } {
  const m = c.monto!
  if (id === 'conciliar') { R.gasto(g, m); return { t: `Conciliaste con ${c.nombre} por ${pesos(m)}.`, ok: true, animo: 0 } }
  if (id === 'juicio') { R.gasto(g, abogado(g)); if (R.dado(g) < ganar(g)) return { t: `Ganaste el juicio contra ${c.nombre}: solo pagaste al abogado.`, ok: true, animo: -1 } }
  R.gasto(g, m * 1.5); return { t: `Perdiste el caso de ${c.nombre} y pagaste ${pesos(m * 1.5)}.`, ok: false, animo: -2 }
}
export const sensataDemanda = (g: Estado, c: Caso) => opcionesDemanda(g, c).find(o => !o.no)!.id

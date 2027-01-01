// Recursos humanos: organigrama, sueldos y clima laboral de la compañía del jugador.
import { apoyo, esApoyo, gente, plazas } from './corporativo'
import { vigila } from './bolsa'
import { avisar, azar, ciudadId, sede, type Empresa, type Estado } from './motor'
import * as D from './datos'
import type { Oficio } from './datos'
import { valor } from './socios'
import type { Caso, Resuelto } from './conflictos'
import type { Demanda } from './romances'
import { efecto, estudios, perfil, type Reporte } from './perfil'
import { factor } from './incidentes'
import * as E from './estres'
import * as RE from './reinversion'
import type { Gastos } from './gustos'
import { anotar, pesos } from './bitacora'

/** Ocho direcciones centrales, una regional por ciudad (`reg:cancun`), la general (`dg`) y los apoyos que se crean: gerencia (`ger:rh`) y jefatura (`jef:rh`). */
export type Puesto = 'operaciones' | 'rh' | 'finanzas' | 'produccion' | 'marketing' | 'ti' | 'compras' | 'logistica' | 'control' | 'auditoria' | 'mantenimiento' | 'dg' | `reg:${string}` | `ger:${string}` | `jef:${string}`
export interface DatosPuesto { id: Puesto; nombre: string; corto: string; desde: number; base: number; texto: string
  /** también se abre al tener esto */ con?: 'cedis' | 'oficina' | 'planta'; /** vacante no cuesta nada: ayuda, pero no es indispensable */ opcional?: boolean; /** sin jefatura de área */ sinJef?: boolean }
/** Lo que se lleva de estrés cada mando. */
export interface Presion { /** resuelve sin preguntarte */ solo?: boolean; /** 0 a 100 */ estres?: number; /** último día en que pidió ayuda */ alerta?: number; /** último aumento */ subida?: number; /** meses seguidos al límite */ agotado?: number; /** reportes en su expediente */ hist?: Reporte[]; /** estudios con los que entró */ edu?: string; /** foto que subió el jugador */ img?: string; /** ya se eligieron su nombre y su foto: no se pueden cambiar */ fijo?: boolean }
/** Relación con el dueño: la tienen, dijo que no o ya terminó. */
export type ConDueno = 'si' | 'no' | 'fin'
/** Aumentos o ascensos que se le dieron para insistirle, y cuándo fue el último. */
export interface Favores { n: number; dia: number }
/** Una línea del registro de relaciones del dueño. Queda aunque la persona ya no trabaje aquí. */
export interface Lazo { id: number; nombre: string; puesto: string; estado: ConDueno; /** cuándo respondió */ dia: number; /** cuándo terminó */ fin?: number; /** favores para insistirle */ n?: number }
export interface Ejecutivo extends Presion { nombre: string; /** día de su último ascenso */ sube?: number; dueno?: ConDueno; lazo?: number; favores?: Favores; gen?: 'm' | 'h'; foto: number; hab: number; sueldo: number; desde: number; quejas: number }
/** Antes de contratar, el jugador puede cambiar `nombre` y poner `img`. */
export interface Candidato { nombre: string; /** cómo se dibuja, si no basta el nombre */ gen?: 'm' | 'h'; hab: number; pide: number; edu?: string; img?: string; /** retrato elegido, solo mandos */ foto?: number; /** empresa que publicó la vacante */ en?: number; /** puesto al que aspira, en el corporativo */ ofi?: Oficio }
export interface Empleado extends Presion { id: number; dueno?: ConDueno; lazo?: number; favores?: Favores; nombre: string; gen?: 'm' | 'h'; oficio: Oficio; emp: number; sueldo: number; hab: number; desde: number
  /** días en que se le levantó un acta */ actas?: number[]; /** conflictos en los que ha participado */ inc?: number
  /** último día que no viene */ ausente?: number; /** hasta cuándo sigue de malas */ tenso?: number; /** día en que se irá sin avisar */ seVa?: number; /** faltantes por descontar de su sueldo */ debe?: number; /** día de su último cambio de puesto */ cambio?: number; /** ya aprovechó sus estudios al ascender */ prep?: boolean; /** nombre con el que entró, si se lo cambiaron */ orig?: string
  /** relación sin resolver y cuándo vuelve a dar problemas */ amor?: { b?: number; pu?: Puesto; nombre?: string; dia: number } }
export type Aspirante = Candidato
export interface Baja { nombre: string; motivo: 'renuncia' | 'despido' | 'abandono' | 'causa' | 'interes'; pago: number; dia: number }
export interface Dueno extends Presion {
  /** cómo se dibuja */ gen?: 'm' | 'h'
  nombre: string; foto: number
  /** sueldo mensual fijado a mano; con `auto` se usa el sugerido */ sueldo: number; auto: boolean
  /** 0 a 100: baja si cobras muy poco */ energia: number
  /** dinero personal, fuera de la compañía */ ahorro: number
  /** cobrado en el mes en curso, bruto */ cobrado: number
  /** en qué gasta lo suyo */ gustos?: Gastos
}
export const duenoNuevo = (nombre: string, foto: number): Dueno => ({ nombre, foto, sueldo: 0, auto: true, energia: 100, ahorro: 0, cobrado: 0 })
export interface Equipo {
  dir: Dueno
  /** los retratos de la dirección ya solo los elige el jugador */ elige?: boolean
  ej: Partial<Record<Puesto, Ejecutivo>>; cand: Partial<Record<Puesto, Candidato[]>>
  politica: number; clima: number; auto: boolean; abiertos: Puesto[]
  gente: Empleado[]; bajas: Baja[]; aspira: Aspirante[] | null; sig: number
  /** registro de las relaciones del dueño */ lazos?: Lazo[]
  /** tienda que atiende el dueño */ dueno: number
  /** el dueño prefiere cubrir las vacantes, aunque haya Recursos Humanos */ aMano?: boolean; /** ascensos que esperan visto bueno */ propone?: Puesto[]; /** día de la última propuesta */ propuso?: number; /** puestos que el dueño dejó vacantes, y cuándo */ niega?: Partial<Record<Puesto, number>>; /** desde cuándo está libre cada mando */ libres?: Partial<Record<Puesto, number>>
  /** cubrir renuncias sin preguntar */ reponer: boolean
  /** conflictos que esperan al dueño */ casos: Caso[]; resueltos: Resuelto[]; numCaso: number; ultimoCaso: number; /** último día difícil */ racha: number
  /** versión anterior: una sola relación del dueño */ amor?: { id: number; desde: number }
  /** demandas que están por llegar */ demandas: Demanda[]
  /** auxiliares de cada gerencia */ aux?: Partial<Record<Puesto, Empleado[]>>; /** quienes piden trabajo de auxiliar en cada gerencia */ candAux?: Partial<Record<Puesto, Aspirante[]>>
  /** puestos de apoyo creados */ creados: Puesto[]; /** ya eres presidente de la compañía */ presi: boolean; /** lo delegable se resuelve sin preguntar */ delega?: boolean; /** último tropiezo de tu equipo que se avisó */ ultimoFallo?: number; /** los que siguieron, sin avisar todavía */ fallos?: number; /** direcciones que siguen en tensión y cuándo vuelve a salir */ roce?: { pu: Puesto[]; dia: number }
  /** días con el dueño al límite */ grave: number; /** mandos que piden una decisión */ alertas: ('dir' | Puesto)[]
  /** empresas con horas extra y hasta qué día */ extra: Record<number, number>; /** azar propio de los conflictos */ sem: number
}
/** `desde`: cuántas empresas necesitas para que se abra el puesto. */
export const PUESTOS: DatosPuesto[] = [
  { id: 'operaciones', nombre: 'Dirección de Operaciones', corto: 'Operaciones', desde: 5, base: 15000, texto: 'Dirige tus tiendas y a su personal: llegan más clientes, la gente rinde más y bajan los gastos de servicios.' },
  { id: 'rh', nombre: 'Dirección de Recursos Humanos', corto: 'Personal', desde: 9, base: 13000, texto: 'Mejora el clima laboral y reduce las renuncias.' },
  { id: 'finanzas', nombre: 'Dirección de Finanzas', corto: 'Finanzas', desde: 11, base: 15000, con: 'oficina', texto: 'Consigue crédito más barato y un límite más alto.' },
  { id: 'produccion', nombre: 'Dirección de Producción', corto: 'Producción', desde: Infinity, base: 15000, con: 'planta', opcional: true, texto: 'Dirige talleres, fábricas y granjas: menos piezas defectuosas, menos fallas de máquinas y mejor calidad.' },
  { id: 'marketing', nombre: 'Dirección de Marketing', corto: 'Marketing', desde: 8, base: 14000, opcional: true, sinJef: true, texto: 'Construye tu marca: tus anuncios rinden más y llegan más clientes a todas tus tiendas.' },
  { id: 'ti', nombre: 'Dirección de Tecnologías de la Información', corto: 'TI', desde: 8, base: 15000, opcional: true, sinJef: true, texto: 'Conecta cajas, inventarios y oficinas: bajan el gasto central y los faltantes de mercancía.' },
  { id: 'compras', nombre: 'Dirección de Compras', corto: 'Compras', desde: 14, base: 14000, texto: 'Negocia con los mayoristas: tu mercancía cuesta hasta 3 % menos.' },
  { id: 'logistica', nombre: 'Dirección de Logística', corto: 'Logística', desde: 18, base: 13000, con: 'cedis', texto: 'Organiza rutas y bodegas: bajan los fletes y el gasto central de reparto.' },
  { id: 'control', nombre: 'Dirección de Contraloría', corto: 'Contraloría', desde: 22, base: 13000, texto: 'Hace los inventarios físicos por ti y vigila la merma: bajan las pérdidas y el robo en todos tus negocios.' },
]
/** Auditoría no tiene dirección propia: es una gerencia que depende de Contraloría. */
const AUDITORIA: DatosPuesto = { id: 'auditoria', nombre: 'Dirección de Auditoría', corto: 'Auditoría', desde: Infinity, base: 13000, sinJef: true, texto: 'Depende de Contraloría. Hace por ti los arqueos de caja chica, y saber que alguien revisa baja los faltantes.' }
/** Solo existe como gerencia y depende de Finanzas. */
const MANTENIMIENTO: DatosPuesto = { id: 'mantenimiento', nombre: 'Dirección de Mantenimiento', corto: 'Mantenimiento', desde: Infinity, base: 13000, sinJef: true, texto: 'Depende de Finanzas. Cuida el equipo de todos tus negocios, que se descompone menos, y coordina la limpieza y la seguridad del corporativo.' }
const definido = (p: Puesto) => (p === 'auditoria' ? AUDITORIA : p === 'mantenimiento' ? MANTENIMIENTO : PUESTOS.find(q => q.id === p))
/** Departamento al que pertenece un puesto. */
export const base = (p: Puesto) => (p.startsWith('ger:') || p.startsWith('jef:') ? p.slice(4) : p) as Puesto
export const nivel = (p: Puesto) => (p.startsWith('ger:') ? 1 : p.startsWith('jef:') ? 2 : 0)
/** Gerencia y jefatura del mismo departamento. */
export const apoyos = (p: Puesto): Puesto[] => (base(p) === 'dg' ? [] : definido(base(p))?.sinJef ? [`ger:${base(p)}`] : [`ger:${base(p)}`, `jef:${base(p)}`])
/** Puestos que se pueden crear debajo de este. */
export const debajo = (p: Puesto): Puesto[] => [...(nivel(p) ? [] : apoyos(p)), ...(p === 'control' || p === 'ger:control' ? ['ger:auditoria' as const] : p === 'finanzas' || p === 'ger:finanzas' ? ['ger:mantenimiento' as const] : [])]
/** Hay alguien, del nivel que sea, a cargo del departamento. */
export const cubierto = (g: Estado, p: Puesto) => !!g.rh.ej[base(p)] || apoyos(p).some(q => g.rh.ej[q])
/** Recursos Humanos cubre las vacantes. */
export const cubreRH = (g: Estado) => !g.rh.aMano && cubierto(g, 'rh')
/** Las renuncias se reponen sin preguntar. */
export const repone = (g: Estado) => g.rh.reponer || cubreRH(g)
const plaza = (p: Puesto) => (base(p).startsWith('reg:') ? ciudadId(base(p).slice(4)) : null)
export const datosPuesto = (p: Puesto): DatosPuesto => {
  if (p === 'dg') return { id: p, nombre: 'Dirección General', corto: 'General', desde: 0, base: 26000, texto: 'Lleva la estrategia contigo: se le pueden delegar demandas e inversiones, y te quita dos tercios de la carga. Lo operativo es de supervisores y jefaturas.' }
  if (p === 'ger:mantenimiento') return { ...MANTENIMIENTO, id: p, desde: 0, nombre: 'Gerencia de Mantenimiento' }
  if (p === 'ger:auditoria') return { ...AUDITORIA, id: p, desde: 0, nombre: 'Gerencia de Auditoría' }
  if (nivel(p)) { const d = datosPuesto(base(p)), n = nivel(p); return { ...d, id: p, desde: 0, nombre: d.nombre.replace(/^Dirección/, n === 1 ? 'Gerencia' : 'Jefatura'), texto: `${n === 1 ? 'Reparte el trabajo de la dirección y ve lo estratégico' : 'Le puedes delegar los problemas operativos del área'}. Si no hay nadie arriba, cubre ${n === 1 ? 'poco más de la mitad' : 'una tercera parte'} de lo que haría la dirección.` } }
  const c = plaza(p); if (!c) return definido(p)!
  return { id: p, nombre: `Dirección Regional de ${c.nombre}`, corto: c.nombre, desde: 0, base: 14000, texto: `Cuida tus empresas de ${c.nombre} cuando tú no estás ahí: evita que pierdan clientes y mercancía.` }
}
export const POLITICAS = [{ v: 0.87, n: 'Austera' }, { v: 1, n: 'De mercado' }, { v: 1.12, n: 'Competitiva' }, { v: 1.25, n: 'Generosa' }]
/** Quita los retratos repetidos de partidas anteriores. */
export function sinRepetir(g: Estado) { const v = new Set([g.rh.dir.foto]); for (const e of ejes(g)) { if (v.has(e.foto)) e.foto = -1; v.add(e.foto) } }
export const HAB_MAX = 95

export const sinCasos = () => ({ casos: [], resueltos: [], numCaso: 0, ultimoCaso: -99, racha: -60, extra: {}, sem: 20011, demandas: [], creados: [], presi: false, grave: 0, alertas: [] })
export const equipoNuevo = (nombre: string, foto: number): Equipo => ({ elige: true, dir: duenoNuevo(nombre, foto), ej: {}, cand: {}, politica: 0.87, clima: 55, auto: true, abiertos: [], gente: [], bajas: [], aspira: null, sig: 1, dueno: 0, reponer: false, ...sinCasos() })
const mias = (g: Estado) => g.emp.filter(e => e.co === 0)
export const ejes = (g: Estado) => Object.values(g.rh.ej).filter((e): e is Ejecutivo => !!e)
/** ¿Ya tienes lo que abre ese puesto? */
const tiene = (g: Estado, c: DatosPuesto['con']) => !!c && mias(g).some(e => (c === 'planta' ? e.tipo === 'taller' || e.tipo === 'fabrica' || e.tipo === 'granja' : e.tipo === c))
const CON = { cedis: 'un centro de distribución', oficina: 'oficina corporativa', planta: 'un taller, fábrica o granja' }
/** Qué hace falta para que se abra, por ejemplo «18 empresas o un centro de distribución». */
export const abreCon = (d: DatosPuesto) => [Number.isFinite(d.desde) && `${d.desde} empresas`, d.con && CON[d.con]].filter(Boolean).join(' o ')
/** Direcciones vacantes que ya hacen falta. Las opcionales, o las que se abrieron antes de tiempo, no pesan. */
export const pendientes = (g: Estado) => { const n = mias(g).length; return g.rh.abiertos.filter(p => { const d = definido(p); return !cubierto(g, p) && (!d || (!d.opcional && n >= d.desde)) }) }
export const vacantes = (g: Estado) => pendientes(g).filter(p => !plaza(p))
/** Quién ve cada negocio, en orden: si no hay nadie en el área propia, lo toma Operaciones. */
export const areas = (e: { tipo: D.Tipo }): Puesto[] => (e.tipo === 'tienda' ? ['operaciones'] : e.tipo === 'oficina' ? ['mantenimiento', 'finanzas'] : e.tipo === 'cedis' ? ['logistica', 'operaciones'] : ['produccion', 'operaciones'])
/** Comercial y Operaciones son un solo departamento. Quien venía de Comercial toma el puesto equivalente o el libre más cercano, con el mismo sueldo. */
export function unirComercial(g: Estado) {
  const r = g.rh, son = (p: string) => p.endsWith('comercial'), todos = [...Object.keys(r.ej), ...r.abiertos, ...r.creados, ...Object.keys(r.cand), ...Object.keys(r.aux ?? {})]; if (!todos.some(son)) return
  const quita = <T>(o: Partial<Record<string, T>>, p: string) => { const v = o[p]; delete o[p]; return v }, paso: Record<string, Puesto> = {}, movidos: string[] = []
  const otros: Puesto[] = ['ger:marketing', 'ger:ti', 'ger:rh', 'ger:compras', 'ger:finanzas', 'jef:rh', 'jef:compras', 'jef:finanzas']
  const plan: [string, Puesto[]][] = [['comercial', ['operaciones', ...(r.abiertos.includes('marketing') ? ['marketing' as const] : []), 'ger:operaciones', 'jef:operaciones']], ['ger:comercial', ['ger:operaciones', 'ger:marketing', 'jef:operaciones']], ['jef:comercial', ['jef:operaciones', 'ger:operaciones']]]
  for (const [de, a] of plan) { const e = quita<Ejecutivo>(r.ej, de), p = e && [...a, ...otros].find(q => !r.ej[q]); if (!e || !p) continue
    r.ej[p] = e; paso[de] = p; delete r.cand[p]; const l = nivel(p) ? r.creados : r.abiertos; if (!l.includes(p)) l.push(p); movidos.push(`${e.nombre} ocupa la ${datosPuesto(p).nombre}`) }
  const aux = r.aux && quita<Empleado[]>(r.aux, 'ger:comercial'); if (aux?.length) { const p = nivel(paso['ger:comercial'] ?? 'dg') === 1 ? paso['ger:comercial'] : 'ger:operaciones'; r.aux![p] = [...auxDe(g, p), ...aux]; if (!disponible(g, p)) { r.creados.push(p); buscar(g, p) } }
  for (const x of [...r.casos, ...r.gente.flatMap(q => q.amor ?? [])]) if (x.pu && son(x.pu)) x.pu = paso[x.pu]
  r.abiertos = r.abiertos.filter(p => !son(p)); r.creados = r.creados.filter(p => !son(p)); for (const p of Object.keys(r.cand)) if (son(p)) quita(r.cand, p)
  r.alertas = r.alertas.filter(q => q === 'dir' || r.ej[q])
  if (movidos.length) avisar(g, `Comercial y Operaciones ahora son un solo departamento. ${movidos.join('; ')}. Conservan su sueldo.`, 'info')
}
/** Auditoría pasó de dirección a gerencia: quien ya estaba conserva su trabajo y su sueldo. */
export function ordenarAuditoria(g: Estado) {
  const viejos: Puesto[] = ['auditoria', 'jef:auditoria']; if (!viejos.some(p => g.rh.ej[p] || g.rh.abiertos.includes(p) || g.rh.creados.includes(p))) return
  const r = g.rh, van = (['auditoria', 'ger:auditoria', 'jef:auditoria'] as Puesto[]).flatMap(p => { const e = r.ej[p]; delete r.ej[p]; delete r.cand[p]; return e ?? [] })
  const libre = (['ger:auditoria', 'ger:control', 'jef:control', 'control'] as Puesto[]).filter(p => !r.ej[p])
  for (const e of van) { const p = libre.shift(); if (!p) { r.ej['jef:auditoria'] = e; if (!r.creados.includes('jef:auditoria')) r.creados.push('jef:auditoria'); continue } r.ej[p] = e; const l = nivel(p) ? r.creados : r.abiertos; if (!l.includes(p)) l.push(p); delete r.cand[p] }
  r.abiertos = r.abiertos.filter(p => p !== 'auditoria'); r.creados = r.creados.filter(p => p !== 'jef:auditoria' || r.ej[p]); r.alertas = r.alertas.filter(q => q === 'dir' || r.ej[q])
  if (r.creados.includes('ger:auditoria') && !r.ej['ger:auditoria'] && !r.cand['ger:auditoria']) buscar(g, 'ger:auditoria')
}
/** Ya hay alguien en una dirección, no solo gerencias o jefaturas. */
/** Alguien en una gerencia o dirección: con una jefatura todavía no hace falta oficina. */
export const pideOficina = (g: Estado) => (Object.keys(g.rh.ej) as Puesto[]).some(p => g.rh.ej[p] && nivel(p) < 2)
/** Antes el juego ponía retratos por su cuenta: una sola vez, deja cambiar los que ya están. */
export function soltarRetratos(g: Estado) { if (g.rh.elige) return; g.rh.elige = true; for (const e of ejes(g)) if (e.foto >= 0) delete e.fijo }
/** Ciudad donde está el dueño: la de la tienda que atiende. */
export const miPlaza = (g: Estado) => g.emp.find(e => e.id === g.rh.dueno)?.ci ?? g.sede
/** Una ciudad sin ti y sin dirección regional se descuida. */
export const descuidada = (g: Estado, ci: string) => miPlaza(g) !== ci && !cubierto(g, `reg:${ci}`)
/** Habilidad con la que se dirige un departamento, de 0 a 1: cuenta quien más aporte y qué tan agotado esté. */
export const alMando = (g: Estado, p: Puesto) => { const v = (q: Puesto, k: number) => { const e = g.rh.ej[q]; return e ? (e.hab / 100) * k * E.lucidez(e) : 0 }; return Math.max(v(p, 1), v(`ger:${p}`, (p === 'auditoria' || p === 'mantenimiento' ? 0.9 : 0.55) + 0.02 * ayuda(g, `ger:${p}`)), v(`jef:${p}`, 0.35)) }
const regional = (g: Estado, ci: string) => (cubierto(g, `reg:${ci}`) ? 0.97 + 0.08 * alMando(g, `reg:${ci}`) : 0)
const atencion = (g: Estado, ci: string) => (descuidada(g, ci) ? 0.88 : Math.max(miPlaza(g) === ci ? 1 : 0, regional(g, ci)))

export function efectos(g: Estado, co: number) {
  if (co !== 0) return { op: 1, prod: 1, calidad: 0, atrae: 1, anuncios: 1, interes: 1, credito: 0.3, compras: 1, flete: 1, central: 1, merma: 1 }
  const r = g.rh, h = (p: Puesto) => alMando(g, p), animo = (r.clima - 60) / 100, k = E.contagio(g), re = RE.efectos(g)
  return {
    op: re.op * (1 - 0.13 * h('operaciones')) * (1 + 0.03 * vacantes(g).length),
    prod: k * (1 + 0.18 * h('operaciones')) * (1 + 0.35 * animo),
    calidad: 9 * h('operaciones') + 10 * animo,
    atrae: re.atrae * k * (1 + 0.18 * h('operaciones') + 0.05 * h('marketing')) * (1 + 0.25 * animo), anuncios: 1 + 0.4 * h('operaciones') + 0.5 * h('marketing'),
    interes: 1 - 0.3 * h('finanzas'), credito: 0.3 + 0.3 * h('finanzas'),
    compras: 1 - 0.03 * h('compras'), flete: 1 - 0.5 * h('logistica'), central: re.central * (1 - 0.3 * h('logistica')) * (1 - 0.15 * h('ti')), merma: re.merma * (1 - 0.35 * h('control')),
  }
}

// ---------- Personal ----------
export const oficioDe = (e: Empresa): Oficio => (e.tipo === 'tienda' ? 'ventas' : e.tipo === 'fabrica' || e.tipo === 'taller' ? 'obrero' : e.tipo === 'cedis' ? 'almacen' : e.tipo === 'oficina' ? 'limpieza' : 'campo')
/** Lugares vacíos del corporativo, primero los que solo ocupa una persona. */
export const huecos = (g: Estado, e: Empresa) => (Object.entries(plazas(e)) as [Oficio, number][]).flatMap(([o, n]) => Array<Oficio>(Math.max(0, n - enEmpresa(g, e).filter(q => q.oficio === o).length)).fill(o))
/** Puesto que toma quien entra hoy. */
export const entraDe = (g: Estado, e: Empresa): Oficio => (e.tipo === 'oficina' && huecos(g, e)[0]) || oficioDe(e)
export const enEmpresa = (g: Estado, e: Empresa) => g.rh.gente.filter(q => q.emp === e.id)
export const sueldoOficio = (g: Estado, o: Oficio, ci: string) => D.OFICIOS[o].sueldo * g.pl * ciudadId(ci).salarios
const ciDe = (g: Estado, q: Empleado) => g.emp.find(e => e.id === q.emp)?.ci ?? g.sede
const rinde = (hab: number) => 0.75 + hab / 200
/** Azar aparte: los conflictos no alteran clientes, clima ni rival de la misma partida. */
export function dado(g: Estado) { let t = (g.rh.sem = (g.rh.sem + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
export const ausente = (g: Estado, q: Empleado) => (q.ausente ?? -1) >= g.dia
/** Personas que de verdad trabajan hoy: sin ausentes, y quien anda de malas rinde menos. */
const manos = (g: Estado, e: Empresa) => enEmpresa(g, e).reduce((a, q) => a + (ausente(g, q) ? 0 : rinde(q.hab) * ((q.tenso ?? 0) > g.dia ? 0.95 : 1)), 0) + ((g.rh.extra[e.id] ?? -1) >= g.dia ? 0.6 : 0)
/** Venta diaria que atiende bien una persona; en un supermercado rinde más. */
const porPersona = (e: Empresa) => D.VENTA_PERSONA * (e.sup ? D.SUPER.persona : 1)
/** Personas que hacen falta para no perder ventas ni producción (sin contar al dueño). */
const puestosTaller = (e: Empresa) => e.u.reduce((a, u) => a + (u?.t === 'produccion' && u.p ? (D.TALLER[u.p]?.gente ?? 2) * u.nv : 0), 0)
export function necesita(g: Estado, e: Empresa) {
  if (esApoyo(e)) return gente(g, e)
  if (e.sup) return Math.max(6, Math.ceil(e.pot / (porPersona(e) * g.pl) - (g.rh.dueno === e.id ? rindeDueno(g) : 0) - 0.08))
  if (e.tipo === 'tienda') return Math.max(g.rh.dueno === e.id && e.co === 0 ? 0 : 1, Math.ceil(e.pot / (D.VENTA_PERSONA * g.pl) - (g.rh.dueno === e.id && e.co === 0 ? rindeDueno(g) : 0) - 0.08))
  if (e.tipo === 'taller') return Math.max(0, puestosTaller(e) - (g.rh.dueno === e.id ? 1 : 0))
  return e.u.reduce((a, u) => a + (u ? (u.t === 'produccion' ? (e.tipo === 'fabrica' ? 6 : 3) * u.nv : 1) : 0), 0)
}
/** Venta diaria máxima que atiende el personal de una tienda. */
export function atiende(g: Estado, e: Empresa) {
  if (e.co !== 0) return Infinity
  const n = manos(g, e) + (g.rh.dueno === e.id ? rindeDueno(g) : 0)
  return n * porPersona(e) * g.pl * efectos(g, 0).prod * factor(g, e, 'personal')
}
export function rendimiento(g: Estado, e: Empresa) {
  if (e.co !== 0) return 1
  // En su taller, el dueño es un par de manos más.
  const tuyo = e.tipo === 'taller' && g.rh.dueno === e.id, n = manos(g, e) + (tuyo ? rindeDueno(g) : 0)
  return Math.min(1, (n / Math.max(1, tuyo ? puestosTaller(e) : necesita(g, e))) * efectos(g, 0).prod) * factor(g, e, 'produccion')
}
/** Supervisores y jefes de sucursal. */
export const manda = (q: { oficio: Oficio }) => q.oficio === 'encargado' || q.oficio === 'jefe'
export const jefeDe = (g: Estado, e: Empresa) => g.rh.gente.find(q => q.emp === e.id && q.oficio === 'jefe')
export const supervisorDe = (g: Estado, e: Empresa) => g.rh.gente.find(q => q.emp === e.id && q.oficio === 'encargado')
const llena = (g: Estado, e: Empresa) => e.co === 0 && e.tipo === 'tienda' && enEmpresa(g, e).length >= D.SUCURSAL.desde
/** La tienda ya tiene gente suficiente para un jefe de sucursal y el puesto está libre. */
export const cabeJefe = (g: Estado, e: Empresa) => llena(g, e) && !jefeDe(g, e)
/** Con cinco empleados o más hacen falta jefe y supervisor. Si la atiendes tú, haces de jefe. */
export const incompleta = (g: Estado, e: Empresa) => llena(g, e) && g.rh.dueno !== e.id && !(jefeDe(g, e) && supervisorDe(g, e))
/** Una tienda sin dueño ni encargado atiende peor. */
export const conMando = (g: Estado, e: Empresa) => e.co !== 0 || g.rh.dueno === e.id || g.rh.gente.some(q => q.emp === e.id && manda(q))
export const mando = (g: Estado, e: Empresa) => (e.co === 0 ? atencion(g, e.ci) : 1) * (incompleta(g, e) ? 1 - D.SUCURSAL.venta : 1) * (!conMando(g, e) ? 0.88 : e.co === 0 && g.rh.dueno === e.id ? 0.88 + 0.12 * (g.rh.dir.energia / 100) : e.co === 0 ? E.supervisa(g, e) : 1)

/** Merma y robo hormiga: suben sin nadie a cargo y con mal clima laboral. */
export const merma = (g: Estado, e: Empresa) => (D.MERMA + (conMando(g, e) ? 0 : 0.013) + (incompleta(g, e) ? D.SUCURSAL.merma : 0) + (e.co === 0 && descuidada(g, e.ci) ? 0.008 : 0) + (e.co === 0 && enEmpresa(g, e).length ? Math.max(0, 55 - g.rh.clima) / 55 * 0.015 : 0)) * (e.seguro ? 0.15 + 0.45 * ciudadId(e.ci).robo : ciudadId(e.ci).robo) * efectos(g, e.co).merma * (e.co === 0 ? vigila(g) * (1 - D.OFICINA.merma * apoyo(g)) : 1)

export const plantillaTotal = (g: Estado) => g.rh.gente.length + 1 + Object.keys(g.rh.ej).length + auxTotal(g)
/** Costo mensual con prestaciones. */
export function nominaEmpresa(g: Estado, e: Empresa) {
  if (e.co === 0) return enEmpresa(g, e).reduce((a, q) => a + q.sueldo, 0) * (1 + D.CARGA)
  return (necesita(g, e) * sueldoOficio(g, oficioDe(e), e.ci)) * (1 + D.CARGA)
}
/** Los sueldos de dirección crecen con el tamaño del negocio. */
const tamano = (g: Estado, p: Puesto) => (0.8 + 0.03 * mias(g).filter(e => !plaza(p) || e.ci === plaza(p)!.id).length) * g.pl * (plaza(p) ?? sede(g)).salarios
export const sueldoMercado = (g: Estado, p: Puesto, hab: number) => Math.round((datosPuesto(p).base * [1.4, 1.2, 1.05][p === 'dg' ? 2 : nivel(p)] * (0.5 + hab / 100) * tamano(g, p)) / 100) * 100
/** Lo que el dueño rinde atendiendo su tienda; cansado rinde la mitad. */
export const rindeDueno = (g: Estado) => 1.1 * (0.5 + 0.5 * (g.rh.dir.energia / 100))
/** 15,000 con una tienda en Mérida; crece con cada empresa. */
export const sueldoSugerido = (g: Estado) => {
  const n = mias(g).length
  return n ? Math.round(((15_000 + 5000 * Math.min(9, n - 1)) * g.pl * sede(g).salarios) / 0.9 / 100) * 100 : 0
}
export const sueldoDirector = (g: Estado) => (g.rh.dir.auto ? sueldoSugerido(g) : g.rh.dir.sueldo)
/** Retención personal: 10 % hasta el sueldo sugerido y 30 % sobre el resto. */
export const netoDueno = (g: Estado, bruto: number, sugerido: number) => bruto - Math.min(bruto, sugerido) * 0.1 - Math.max(0, bruto - sugerido) * D.IMPUESTO
export function pagarDireccion(g: Estado) {
  const c = g.co[0], d = g.rh.dir, ej = (ejes(g).reduce((a, e) => a + e.sueldo, 0) + nominaAux(g)) / 30, yo = sueldoDirector(g) / 30
  c.caja -= ej; c.l.ejecutivos += ej
  // El dueño cobra al último: si no hay caja, ese día no cobra.
  if (yo > 0 && c.caja >= yo) { c.caja -= yo; c.l.ejecutivos += yo; d.cobrado += yo; d.ahorro += netoDueno(g, yo, sueldoSugerido(g) / 30) }
}
/** Mete dinero personal a la compañía. Si hay socio, su parte se diluye. */
export function aportar(g: Estado, monto: number) {
  const d = g.rh.dir, c = g.co[0], m = Math.min(monto, d.ahorro); if (!(m > 0)) return 0
  const s = g.soc.socio; if (s) { const v = Math.max(1, valor(g)); s.pct *= v / (v + m) }
  const k = g.bolsa?.cotiza; if (k) { const v = Math.max(1, valor(g)); k.acciones *= (v + m) / v }
  anotar(g, 'Finanzas', 'aporta', m, (_, t) => `Aportación de ${pesos(t)} de tu bolsa`)
  d.ahorro -= m; c.caja += m; c.capital += m; c.socioMes += m; return m
}
export const energiaMeta = (g: Estado, cobro: number) => { const s = sueldoSugerido(g); return s <= 0 ? 100 : 20 + 80 * Math.min(1, cobro / s) ** 0.7 }
function descanso(g: Estado) {
  const d = g.rh.dir, meta = energiaMeta(g, d.cobrado * 1.02), antes = d.energia
  d.energia += (meta - d.energia) * (meta < d.energia ? 0.08 : 0.18); d.cobrado = 0
  for (const [n, t] of [[70, 'Llevas meses cobrando poco y ya se nota el cansancio: atiendes peor tu tienda.'], [45, 'Estás agotado. Ponte un sueldo digno o tu tienda seguirá perdiendo clientes.']] as const) if (antes >= n && d.energia < n) avisar(g, t, 'mal')
}
export const nominaDireccion = (g: Estado) => sueldoDirector(g) + ejes(g).reduce((a, e) => a + e.sueldo, 0) + nominaAux(g)

export const gasto = (g: Estado, m: number) => { g.co[0].caja -= m; g.co[0].l.personal += m }
export const costoVacante = (g: Estado) => Math.round(D.COSTO_VACANTE * g.pl)
export const costoAlta = (g: Estado) => Math.round(D.COSTO_ALTA * g.pl)
function aspirante(g: Estado, o: Oficio, ci: string, suerte: (g: Estado) => number = azar): Aspirante {
  const de = (a: string[]) => a[Math.floor(suerte(g) * a.length)], hab = Math.round(Math.max(15, Math.min(85, 25 + suerte(g) * 45 + (g.rh.politica - 1) * 80)))
  const nombre = `${sinTocayo(PERSONAS, de(PERSONAS), ejes(g).map(e => e.nombre))} ${de(APELLIDOS)} ${de(APELLIDOS)}`, edu = estudios(`${nombre}·${hab}·${g.dia}`)
  return { nombre, hab, edu, pide: Math.round((sueldoOficio(g, o, ci) * g.rh.politica * (0.94 + hab / 800) * efecto(edu).pide) / 50) * 50 }
}
/** Publica `n` vacantes: llegan dos aspirantes más que lugares. Los de otras empresas siguen esperando. */
export function publicar(g: Estado, e: Empresa, n = 1) {
  const k = costoVacante(g) * n; if (g.co[0].caja < k) return false
  gasto(g, k); const otros = (g.rh.aspira ?? []).filter(a => a.en !== e.id && mias(g).some(f => f.id === a.en))
  g.rh.aspira = [...Array.from({ length: n + 2 }, (_, i) => { const l = huecos(g, e).slice(0, n), ofi = e.tipo === 'oficina' ? l[i % l.length] ?? oficioDe(e) : undefined; return { ...aspirante(g, ofi ?? oficioDe(e), e.ci), en: e.id, ...(ofi ? { ofi } : {}) } }), ...otros]; return true
}
export const aspirantes = (g: Estado, e: Empresa) => (g.rh.aspira ?? []).filter(a => a.en === e.id)
const persona = (g: Estado, a: Aspirante, oficio: Oficio, emp: number, fijo: boolean): Empleado => ({ id: g.rh.sig++, nombre: a.nombre, oficio, emp, sueldo: a.pide, hab: a.hab, desde: g.dia, edu: a.edu, ...(a.gen ? { gen: a.gen } : {}), ...(a.img ? { img: a.img } : {}), ...(fijo ? { fijo } : {}) })
function alta(g: Estado, e: Empresa, a: Aspirante, fijo = false) { gasto(g, costoAlta(g)); g.rh.gente.push(persona(g, a, a.ofi ?? entraDe(g, e), e.id, fijo)) }
const altas = (g: Estado, k: number) => anotar(g, 'Personal', 'alta', k, (_, t) => `Contratación de ${t === 1 ? '1 persona' : `${t} personas`}`)
export function contratarAspirante(g: Estado, e: Empresa, i: number) {
  const a = g.rh.aspira?.[i]; if (!a || g.co[0].caja < costoAlta(g)) return false
  alta(g, e, a, true); g.rh.aspira!.splice(i, 1); altas(g, 1)
  // En el corporativo, al llenarse un puesto se retiran los demás que lo pedían.
  if (a.ofi && !huecos(g, e).includes(a.ofi)) g.rh.aspira = g.rh.aspira!.filter(x => x.en !== e.id || x.ofi !== a.ofi)
  return true
}
/** Recursos Humanos entrevista a tres y se queda con la persona más hábil. */
export function reclutar(g: Estado, e: Empresa) { const o = entraDe(g, e), l = [0, 1, 2].map(() => aspirante(g, o, e.ci, dado)).sort((a, b) => b.hab - a.hab); gasto(g, costoVacante(g)); alta(g, e, l[0]); altas(g, 1) }
/** Contrata a varias personas sin entrevistar. `solo`: lo hizo la reposición automática. */
export function contratarVarios(g: Estado, e: Empresa, n: number, solo = false) {
  let k = 0; const c = costoVacante(g) + costoAlta(g)
  while (k < n && g.co[0].caja >= c) { gasto(g, costoVacante(g)); alta(g, e, aspirante(g, entraDe(g, e), e.ci)); k++ }
  if (k && !solo) altas(g, k)
  return k
}
/** Cambia el nombre sin alterar su perfil: edad, estudios y demás siguen igual. */
function renombrar(q: Empleado, nombre: string) { if (nombre === q.nombre) return; q.orig ??= q.nombre; q.nombre = nombre }
/** Elige de una vez el nombre y la foto de alguien que ya está en la compañía. Solo se puede una vez. */
export function fijar(g: Estado, q: Empleado | Ejecutivo | Dueno, x: { nombre: string; img?: string; foto?: number; gen?: 'm' | 'h' }) {
  const n = x.nombre.trim().replace(/\s+/g, ' '); if (q.fijo || !n) return false
  if ('oficio' in q) renombrar(q, n)
  else { q.nombre = n; q.foto = x.img || (x.foto ?? 0) < 0 ? -1 : x.foto !== undefined && !ocupados(g, q).includes(x.foto) ? x.foto : q.foto }
  if (x.gen) q.gen = x.gen
  if (x.img) q.img = x.img; else delete q.img
  q.fijo = true; return true
}
/** Retratos que ya usa alguien más. */
export const ocupados = (g: Estado, yo?: Ejecutivo | Dueno) => [g.rh.dir, ...ejes(g)].filter(o => o !== yo && o.foto >= 0).map(o => o.foto)
/** En el corporativo no hay supervisores: ahí mandan las jefaturas, gerencias y direcciones. */
export const supervisable = (e: { tipo: D.Tipo }) => e.tipo !== 'oficina'
/** Cambia a alguien de negocio. En la oficina toma el primer puesto libre, con el mismo sueldo. */
export function trasladar(g: Estado, q: Empleado, e: Empresa) { if (q.emp === e.id && !manda(q)) return; const o = entraDe(g, e), sigue = q.oficio === 'jefe' ? e.tipo === 'tienda' && !jefeDe(g, e) : q.oficio === 'encargado' && supervisable(e); q.emp = e.id; if (!sigue) { q.oficio = o; delete q.estres } }
/** Partidas anteriores: había supervisores en el corporativo. */
export function sinSupervisorEnOficina(g: Estado) { for (const e of mias(g)) if (!supervisable(e)) for (const q of enEmpresa(g, e)) if (q.oficio === 'encargado') trasladar(g, q, e) }
/** Partidas anteriores: «Administración» se reparte entre asistente, recepción y auxiliares de Mantenimiento, y el corporativo estrena limpieza y seguridad. */
export function ordenarOficina(g: Estado) {
  const e = mias(g).find(x => x.tipo === 'oficina'), l = e ? enEmpresa(g, e).filter(q => (q.oficio as string) === 'admin' || q.oficio === 'encargado') : []; if (!e || !l.some(q => (q.oficio as string) === 'admin')) return
  const [a, b, ...resto] = l.sort((x, y) => y.hab - x.hab), m: Puesto = 'ger:mantenimiento'; a.oficio = 'asistente'; if (b) b.oficio = 'recepcion'; for (const q of l) delete q.estres
  if (!disponible(g, m)) { g.rh.creados.push(m); buscar(g, m) }
  for (const q of resto) if (auxDe(g, m).length < AUX_MAX) { g.rh.gente.splice(g.rh.gente.indexOf(q), 1); q.oficio = 'aux'; q.emp = -1; (g.rh.aux ??= {})[m] = [...auxDe(g, m), q] } else q.oficio = 'limpieza'
  for (const o of huecos(g, e)) if (o === 'limpieza' || o === 'seguridad') g.rh.gente.push(persona(g, aspirante(g, o, e.ci, dado), o, e.id, false))
  g.rh.aspira = (g.rh.aspira ?? []).filter(x => x.en !== e.id)
  avisar(g, `${e.nombre} se reorganizó: ${a.nombre} es asistente de Dirección${b ? ` y ${b.nombre} está en recepción` : ''}. ${resto.length ? 'Los demás son auxiliares de Mantenimiento. ' : ''}Entraron limpieza y seguridad. Falta contratar la Gerencia de Mantenimiento en Equipo.`, 'info')
}
export function ascender(g: Estado, q: Empleado) {
  const e = g.emp.find(x => x.id === q.emp); if (e && !supervisable(e)) return
  if (!q.prep) { q.prep = true; q.hab = Math.min(90, q.hab + efecto(perfil(g, q).educacion).asc) }
  q.oficio = 'encargado'; q.estres = 40; q.sueldo = Math.max(q.sueldo, Math.round((sueldoOficio(g, 'encargado', ciDe(g, q)) * g.rh.politica) / 50) * 50)
}
/** Hace a alguien jefe de sucursal. */
export function nombrarJefe(g: Estado, q: Empleado) {
  const e = g.emp.find(x => x.id === q.emp); if (!e || !cabeJefe(g, e)) return false
  const antes = q.oficio; if (antes !== 'encargado') ascender(g, q)
  q.oficio = 'jefe'; q.estres = 40; q.sueldo = Math.max(q.sueldo, Math.round((sueldoOficio(g, 'jefe', e.ci) * g.rh.politica) / 50) * 50); return true
}
/** Completa los mandos de una tienda: sube quien supervisa y la persona más hábil toma su lugar. */
export function ponerJefe(g: Estado, e: Empresa) {
  const mejor = () => enEmpresa(g, e).filter(q => !manda(q)).sort((a, b) => b.hab - a.hab)[0], j = supervisorDe(g, e) ?? mejor()
  const nuevo = j && nombrarJefe(g, j) ? j : undefined, s = enEmpresa(g, e).length >= D.SUCURSAL.desde && !supervisorDe(g, e) ? mejor() : undefined; if (s) ascender(g, s)
  return { jefe: nuevo, supervisor: s }
}
/** Al juntar tiendas en un supermercado queda un solo jefe; los demás supervisan. */
export function unSoloJefe(g: Estado, e: Empresa) { enEmpresa(g, e).filter(q => q.oficio === 'jefe').sort((a, b) => b.hab - a.hab).slice(1).forEach(q => { q.oficio = 'encargado' }) }
/** Busca jefe de sucursal fuera de la compañía: llegan tres candidatos con más experiencia. */
export function publicarJefe(g: Estado, e: Empresa) {
  const k = costoVacante(g); if (!cabeJefe(g, e) || g.co[0].caja < k) return false
  gasto(g, k); const n = [0, 1, 2].map(() => { const a = aspirante(g, 'jefe', e.ci), hab = Math.min(85, a.hab + 15); return { ...a, hab, en: e.id, ofi: 'jefe' as Oficio } })
  g.rh.aspira = [...n, ...(g.rh.aspira ?? []).filter(a => a.en !== e.id || a.ofi !== 'jefe')]; return true
}
/** Puesto de arriba que está vacante para esta persona: 'encargado' en su negocio, o una jefatura, gerencia o dirección de su área. */
export function ascensoDe(g: Estado, q: Empleado | Ejecutivo): Puesto | 'encargado' | null {
  const libre = (l: Puesto[]) => l.find(p => disponible(g, p) && !g.rh.ej[p]) ?? null
  if (!('id' in q)) { const p = (Object.keys(g.rh.ej) as Puesto[]).find(x => g.rh.ej[x] === q); if (!p || p === 'dg' || plaza(p)) return null; const b = base(p), n = nivel(p); return libre(n === 2 ? [`ger:${b}`, b] : n === 1 ? [b] : ['dg']) }
  const ger = gerenciaDe(g, q); if (ger) return libre([`jef:${base(ger)}`, `ger:${base(ger)}`])
  const e = g.emp.find(x => x.id === q.emp); if (!e) return null
  if (supervisable(e) && !manda(q)) return enEmpresa(g, e).some(x => x.oficio === 'encargado') ? null : 'encargado'
  return libre(areas(e).flatMap(a => [`jef:${a}`, `ger:${a}`] as Puesto[]))
}
/** Sube a la persona a ese puesto y devuelve su ficha nueva. Conserva antigüedad, expediente y, al menos, su sueldo. */
export function promover(g: Estado, q: Empleado | Ejecutivo, a: Puesto | 'encargado' | null = ascensoDe(g, q)): Empleado | Ejecutivo | null {
  if (!a) return null
  if (a === 'encargado') { ascender(g, q as Empleado); return q }
  let e: Ejecutivo
  if ('id' in q) { const i = g.rh.gente.indexOf(q); if (i >= 0) g.rh.gente.splice(i, 1); else sacarAux(g, q); e = { nombre: q.nombre, foto: -1, hab: q.hab, sueldo: q.sueldo, desde: q.desde, quejas: 0, estres: 30, ...(q.solo ? { solo: true } : {}), hist: q.hist, edu: perfil(g, q).educacion, dueno: q.dueno, favores: q.favores, ...(q.lazo ? { lazo: q.lazo } : {}), ...(q.gen ? { gen: q.gen } : {}), ...(q.img ? { img: q.img } : {}), ...(q.fijo ? { fijo: true } : {}) } }
  else { e = q; const p = (Object.keys(g.rh.ej) as Puesto[]).find(x => g.rh.ej[x] === q)!; delete g.rh.ej[p]; buscar(g, p) }
  g.rh.ej[a] = e; delete g.rh.cand[a]; e.sueldo = Math.max(e.sueldo, sueldoMercado(g, a, e.hab)); e.sube = g.dia; return e
}
const anos = (g: Estado, q: { desde: number }) => (g.dia - q.desde) / 360
/** Aguinaldo y vacaciones proporcionales: lo que se paga si la persona renuncia. */
export const finiquito = (g: Estado, q: { desde: number; sueldo: number }) => Math.round((q.sueldo / 30) * 27 * (anos(g, q) % 1))
/** Despedir: tres meses, veinte días por año y el finiquito. */
export const indemnizacion = (g: Estado, q: { desde: number; sueldo: number }) => Math.round(q.sueldo * 3 + (q.sueldo / 30) * 20 * anos(g, q)) + finiquito(g, q)
/** Actas levantadas en los últimos doce meses. */
export const actas = (g: Estado, q: Empleado) => (q.actas ?? []).filter(d => d > g.dia - 360).length
export const ACTAS = 3
/** Con tres actas en un año el despido es justificado y solo se paga el finiquito. */
export const conCausa = (g: Estado, q: Empleado) => actas(g, q) >= ACTAS
export const costoDespido = (g: Estado, q: Empleado) => (conCausa(g, q) ? finiquito(g, q) : indemnizacion(g, q))
export function salir(g: Estado, q: Empleado, motivo: Baja['motivo']) {
  const pago = motivo === 'despido' ? indemnizacion(g, q) : finiquito(g, q)
  gasto(g, pago); const i = g.rh.gente.indexOf(q); if (i >= 0) g.rh.gente.splice(i, 1); else sacarAux(g, q)
  g.rh.bajas.unshift({ nombre: q.nombre, motivo, pago, dia: g.dia }); g.rh.bajas.length = Math.min(200, g.rh.bajas.length)
}
export function despedirEmpleado(g: Estado, q: Empleado) { const causa = conCausa(g, q); salir(g, q, causa ? 'causa' : 'despido'); g.rh.clima = Math.max(0, g.rh.clima - (causa ? 8 : 30) / (g.rh.gente.length + 3)); anotar(g, 'Personal', 'baja', 1, (_, t) => `Despido de ${t === 1 ? '1 persona' : `${t} personas`}`) }
export const costoCierre = (g: Estado, e: Empresa) => (e.co === 0 ? enEmpresa(g, e).reduce((a, q) => a + indemnizacion(g, q), 0) : 0)
/** Todo el personal, los pendientes y quien atiende cambian de empresa sin liquidación. */
export function pasar(g: Estado, de: Empresa, a: Empresa) {
  for (const q of enEmpresa(g, de)) q.emp = a.id
  for (const c of g.rh.casos) if (c.emp === de.id) c.emp = a.id
  if (g.rh.dueno === de.id) g.rh.dueno = a.id
}
/** Al cerrar una empresa se liquida a quien siga ahí. */
export function cerrar(g: Estado, e: Empresa) {
  for (const q of enEmpresa(g, e)) salir(g, q, 'despido')
  if (g.rh.dueno === e.id) { const o = mias(g).filter(f => f !== e), t = o.some(f => f.tipo === 'tienda') ? o.filter(f => f.tipo === 'tienda') : o.filter(f => f.tipo === 'taller'); g.rh.dueno = (t.find(f => f.ci === e.ci) ?? t[0])?.id ?? 0 }
}
/** Subir la política iguala a quien gana menos; bajarla solo afecta a los nuevos. */
export function ponerPolitica(g: Estado, v: number) {
  if (v !== g.rh.politica) anotar(g, 'Personal', 'politica', 0, () => `Sueldos del personal al ${Math.round(v * 100)} % del mercado`)
  g.rh.politica = v
  for (const q of [...g.rh.gente, ...auxiliares(g)]) q.sueldo = Math.max(q.sueldo, Math.round((sueldoOficio(g, q.oficio, ciDe(g, q)) * v) / 50) * 50)
}
/** Lo que cuesta al mes, con prestaciones, subir la política y cuántos puntos de clima da. */
export function efectoPolitica(g: Estado, v: number) {
  const sube = (q: Empleado) => Math.max(0, Math.round((sueldoOficio(g, q.oficio, ciDe(g, q)) * v) / 50) * 50 - q.sueldo), n = g.rh.gente
  return { costo: [...n, ...auxiliares(g)].reduce((a, q) => a + sube(q), 0) * (1 + D.CARGA), puntos: n.length ? (n.reduce((a, q) => a + sube(q) / sueldoOficio(g, q.oficio, ciDe(g, q)), 0) / n.length) * 130 : 0 }
}
export const pagoRelativo = (g: Estado) => { const n = g.rh.gente; return n.length ? n.reduce((a, q) => a + q.sueldo / sueldoOficio(g, q.oficio, ciDe(g, q)), 0) / n.length : g.rh.politica }
/** Probabilidad mensual de que una persona renuncie. */
export const riesgo = (g: Estado, q: Empleado) => Math.min(0.35, 0.014 * ciudadId(ciDe(g, q)).rotacion * Math.exp((60 - g.rh.clima) / 22) * (q.sueldo < sueldoOficio(g, q.oficio, ciDe(g, q)) * 0.85 ? 1.5 : 1) * (manda(q) && E.de(q) >= E.ALTO ? 1.8 : 1) * (1 - 0.4 * alMando(g, 'rh')) * RE.efectos(g).renuncias)
export const rotacion = (g: Estado) => g.rh.bajas.filter(b => b.dia > g.dia - 360).length / Math.max(1, g.rh.gente.length + auxTotal(g))

// ---------- Contratación ----------
const NOMBRES = ['Andrés', 'Lucía', 'Rodrigo', 'Ximena', 'Gerardo', 'Paola', 'Joaquín', 'Carmen', 'Óscar', 'Daniela', 'Sergio', 'Karla']
const PERSONAS = ['Lucía', 'Andrés', 'Ximena', 'Mateo', 'Rosa', 'Emilio', 'Itzel', 'Gerardo', 'Carmen', 'Iván', 'Nayeli', 'Tomás', 'Paola', 'Marcos', 'Jimena', 'Raúl', 'Yazmín', 'Óscar', 'Daniela', 'Sergio', 'Abril', 'Hugo', 'Karla', 'Noé']
/** El siguiente nombre de la lista que nadie lleva, para no confundir a la dirección con el personal. */
const sinTocayo = (l: string[], n: string, usan: string[]) => { const v = new Set(usan.map(x => x.split(' ')[0])), i = l.indexOf(n); return l.map((_, k) => l[(i + k) % l.length]).find(x => !v.has(x)) ?? n }
const MUJERES = ['Lucía', 'Ximena', 'Rosa', 'Itzel', 'Carmen', 'Nayeli', 'Paola', 'Jimena', 'Yazmín', 'Daniela', 'Abril', 'Karla']
/** Sale del nombre con el que llegó, salvo que el jugador elija otra cosa. */
export const esMujer = (q: { nombre: string; orig?: string; gen?: 'm' | 'h' }) => (q.gen ? q.gen === 'm' : MUJERES.includes((q.orig ?? q.nombre).split(' ')[0]))
const APELLIDOS = ['Canul', 'Pech', 'Dzul', 'Cámara', 'Peniche', 'Chan', 'Herrera', 'Góngora', 'Ku', 'Medina', 'Solís', 'Uc', 'Zapata', 'Balam', 'Rosado', 'Montes', 'Cauich']
export function buscar(g: Estado, p: Puesto) {
  const de = (a: string[]) => a[Math.floor(azar(g) * a.length)]
  const mandan = ejes(g).map(e => e.nombre), otros: string[] = [...mandan, ...g.rh.gente.map(q => q.nombre)]
  g.rh.cand[p] = [0, 1, 2].map(k => {
    const hab = Math.round(32 + k * 16 + azar(g) * 16)
    const nombre = `${sinTocayo(NOMBRES, de(NOMBRES), otros)} ${de(APELLIDOS)}`, edu = estudios(`${nombre}·${hab}·${g.dia}`, true)
    return { nombre, hab, edu, pide: Math.round((sueldoMercado(g, p, hab) * (0.94 + azar(g) * 0.14) * efecto(edu).pide / efecto('Licenciatura').pide) / 100) * 100 }
  })
}
export const disponible = (g: Estado, p: Puesto) => g.rh.abiertos.includes(p) || g.rh.creados.includes(p)
/** Crea un puesto de apoyo. Los de dirección se abren al crecer. */
export const puedeCrear = (g: Estado, p: Puesto) => !(!nivel(p) || !mias(g).length || (base(p) === 'produccion' && !tiene(g, 'planta')) || (p !== 'ger:auditoria' && !apoyos(p).includes(p)) || (plaza(p) && !g.rh.abiertos.includes(base(p))))
export function crearPuesto(g: Estado, p: Puesto) {
  if (disponible(g, p)) return true
  if (!puedeCrear(g, p)) return false
  g.rh.creados.push(p); buscar(g, p); return true
}
export const quitarPuesto = (g: Estado, p: Puesto) => { if (nivel(p) && !g.rh.ej[p] && !auxDe(g, p).length) { g.rh.creados = g.rh.creados.filter(q => q !== p); delete g.rh.cand[p] } }
/** Tiendas o fábricas con las que dejas la dirección general y pasas a la presidencia. */
export const PRESIDENCIA = { tiendas: 10, fabricas: 3 }
export const cargoDueno = (g: Estado) => (g.rh.presi ? 'Presidencia (CEO)' : 'Dirección general')
export const costoBusqueda = (g: Estado) => Math.round(60 * g.pl) * 100
export function otrosCandidatos(g: Estado, p: Puesto) {
  const k = costoBusqueda(g); if (g.co[0].caja < k) return false
  pagar(g, k); buscar(g, p); return true
}
const pagar = gasto
export function contratar(g: Estado, p: Puesto, i: number) {
  const c = g.rh.cand[p]?.[i]; if (!c || g.rh.ej[p] || !disponible(g, p)) return false
  // Nadie recibe un retrato que no elegiste: entra con sus iniciales y se le puede poner foto después, una sola vez.
  const foto = !c.img && c.foto !== undefined && c.foto >= 0 && !ocupados(g).includes(c.foto) ? c.foto : -1, elegida = !!c.img || foto >= 0
  g.rh.ej[p] = { nombre: c.nombre, foto, hab: c.hab, sueldo: c.pide, desde: g.dia, quejas: 0, estres: 30, ...(elegida ? { fijo: true } : {}), edu: c.edu, ...(c.gen ? { gen: c.gen } : {}), ...(c.img ? { img: c.img } : {}) }
  anotar(g, 'Personal', `puesto:${p}`, 0, () => `Contratación de ${c.nombre} en ${datosPuesto(p).nombre}, ${pesos(c.pide)} al mes`); delete g.rh.cand[p]; return true
}
/** Habilidad que suma un curso, según los estudios. */
export const puntosCurso = (g: Estado, p: Puesto) => efecto(perfil(g, g.rh.ej[p]!, p).educacion).curso
export const costoCurso = (g: Estado, e: Ejecutivo) => Math.round((e.sueldo * 1.5) / 100) * 100
export function capacitar(g: Estado, p: Puesto) {
  const e = g.rh.ej[p]; if (!e || e.hab >= HAB_MAX) return false
  const k = costoCurso(g, e); if (g.co[0].caja < k) return false
  pagar(g, k); e.hab = Math.min(HAB_MAX, e.hab + puntosCurso(g, p)); return true
}
export const igualar = (g: Estado, p: Puesto) => { const e = g.rh.ej[p]; if (e) { e.sueldo = Math.max(e.sueldo, sueldoMercado(g, p, e.hab)); e.quejas = 0 } }
export const liquidacion = (e: Ejecutivo) => e.sueldo * 3
/** Renuncia de un directivo: solo se paga el finiquito. */
export function salirDireccion(g: Estado, p: Puesto, liquida = false) {
  const e = g.rh.ej[p]; if (!e) return 0
  const pago = liquida ? indemnizacion(g, e) : finiquito(g, e); gasto(g, pago); delete g.rh.ej[p]; buscar(g, p)
  g.rh.bajas.unshift({ nombre: e.nombre, motivo: liquida ? 'despido' : 'interes', pago, dia: g.dia }); g.rh.bajas.length = Math.min(200, g.rh.bajas.length); return pago
}
export function despedir(g: Estado, p: Puesto) {
  const e = g.rh.ej[p]; if (!e) return
  anotar(g, 'Personal', `fuera:${p}`, 0, () => `Despido de ${e.nombre}, de ${datosPuesto(p).nombre}`)
  pagar(g, liquidacion(e)); delete g.rh.ej[p]; g.rh.clima = Math.max(0, g.rh.clima - 4); buscar(g, p)
}
/** Con quiénes tiene una relación el dueño, mientras trabajen aquí. */
export const conDueno = (g: Estado): (Empleado | Ejecutivo)[] => [...ejes(g), ...g.rh.gente, ...auxiliares(g)].filter(q => q.dueno === 'si')
/** Cuánto daña según qué tan cerca trabaja de ti: mandos y asistente, supervisión y el resto. */
export const pesoDe = (q: Empleado | Ejecutivo) => (!('id' in q) || q.oficio === 'asistente' ? 24 : manda(q) ? 18 : 12)
/** Lo que tus relaciones le quitan al clima. Cada una a la vez agrava las demás. */
export const pesoAmor = (g: Estado) => { const l = conDueno(g); return Math.round(l.reduce((a, q) => a + pesoDe(q), 0) * (1 + 0.25 * Math.max(0, l.length - 1))) }
/** Un favoritismo se recuerda un año. */
export const pesoFavores = (g: Estado) => 6 * [...ejes(g), ...g.rh.gente, ...auxiliares(g)].reduce((a, q) => a + (q.favores && g.dia - q.favores.dia < 360 ? q.favores.n : 0), 0)
/** Todo lo que tus asuntos personales le quitan al clima. Mientras pese, solo pagar mejor lo contrarresta: Personal no tiene autoridad para arreglarlo. */
export const pesoDueno = (g: Estado) => pesoAmor(g) + pesoFavores(g)
/** Antes solo podía haber una, guardada aparte. */
export function ordenarAmor(g: Estado) { const a = g.rh.amor; if (!a) return; delete g.rh.amor; const q = alguien(g, a.id); if (q) q.dueno = 'si' }
export const climaMeta = (g: Estado) => Math.max(5, Math.min(100, 60 + (pagoRelativo(g) - 1) * 130 + (pesoDueno(g) ? 0 : 20 * alMando(g, 'rh')) + RE.efectos(g).clima - E.malHumor(g) - pesoDueno(g) - 4 * vacantes(g).length - 14 * sobrecarga(g)))
/** Parte de tus empresas donde falta personal. */
export const sobrecarga = (g: Estado) => { const m = mias(g); return m.length ? m.filter(e => enEmpresa(g, e).length < necesita(g, e)).length / m.length : 0 }

// ---------- Cierre de mes ----------
export function abrirPuestos(g: Estado) {
  const cuantas = (t: string) => mias(g).reduce((a, e) => a + (e.tipo !== t ? 0 : e.sup ? D.SUPER.tiendas : 1), 0)
  if (!g.rh.presi && (cuantas('tienda') >= PRESIDENCIA.tiendas || cuantas('fabrica') >= PRESIDENCIA.fabricas)) {
    g.rh.presi = true; g.rh.creados.push('dg'); buscar(g, 'dg'); avisar(g, 'Ya eres presidente de tu compañía. Puedes contratar una Dirección General que lleve la operación diaria.', 'bien')
  }
  const n = mias(g).length, mia = miPlaza(g), con = new Set(mias(g).map(e => e.ci).filter(c => c !== mia))
  g.rh.abiertos = g.rh.abiertos.filter(p => !plaza(p) || g.rh.ej[p] || con.has(plaza(p)!.id))
  for (const c of con) { const p: Puesto = `reg:${c}`; if (g.rh.abiertos.includes(p)) continue
    g.rh.abiertos.push(p); buscar(g, p)
    avisar(g, `Tus empresas de ${ciudadId(c).nombre} necesitan una dirección regional: sin ella venden 12 % menos y pierden más mercancía. Hay candidatos en Equipo.`, 'info')
  }
  // Con corporativo ya se puede contratar Finanzas: la auditoría de la Bolsa pide a alguien ahí.
  for (const p of PUESTOS) if ((n >= p.desde || tiene(g, p.con)) && !g.rh.abiertos.includes(p.id)) {
    g.rh.abiertos.push(p.id); buscar(g, p.id)
    avisar(g, p.opcional || n < p.desde ? `Ya puedes contratar una ${p.nombre}. Hay candidatos en Equipo.` : `Tu negocio creció: ya necesitas una ${p.nombre}. Hay candidatos en Equipo.`, 'info')
  }
}
export function cierre(g: Estado, inflacion: number) {
  const r = g.rh; descanso(g); E.cierre(g)
  for (const q of [...r.gente]) {
    q.sueldo *= inflacion; q.hab = Math.min(90, q.hab + 0.35 * efecto(perfil(g, q).educacion).ritmo)
    if (azar(g) >= riesgo(g, q) || q.seVa) continue
    // Tres de cada diez renuncias son sin avisar y ocurren cualquier día del mes.
    if (dado(g) < 0.3) { q.seVa = g.dia + 1 + Math.floor(dado(g) * 28); continue }
    const e = g.emp.find(f => f.id === q.emp)!, pago = finiquito(g, q); salir(g, q, 'renuncia')
    const nuevo = repone(g) && enEmpresa(g, e).length < necesita(g, e) && contratarVarios(g, e, 1, true) === 1
    if (nuevo && q.oficio === 'jefe') ponerJefe(g, e)
    else if (nuevo && q.oficio === 'encargado') ascender(g, enEmpresa(g, e).sort((a, b) => b.hab - a.hab)[0])
    // Con Recursos Humanos, una renuncia ya cubierta queda en Nómina y no interrumpe.
    if (!nuevo || !cubreRH(g)) avisar(g, `${q.nombre} renunció en ${e.nombre}. Finiquito: ${Math.round(pago).toLocaleString('es-MX')} pesos.${nuevo ? ' Ya contrataste reemplazo.' : ''}`, 'mal')
  }
  for (const p of Object.keys(r.aux ?? {}) as Puesto[]) for (const q of auxDe(g, p)) {
    q.sueldo *= inflacion; q.hab = Math.min(90, q.hab + 0.35 * efecto(perfil(g, q).educacion).ritmo); if (dado(g) >= riesgo(g, q) || q.seVa) continue
    if (dado(g) < 0.3) { q.seVa = g.dia + 1 + Math.floor(dado(g) * 28); continue }
    const pago = finiquito(g, q); salir(g, q, 'renuncia'); const n = repone(g) ? contratarAux(g, p) : null
    if (!n || !cubreRH(g)) avisar(g, `${q.nombre}, auxiliar de la ${datosPuesto(p).nombre}, renunció. Finiquito: ${Math.round(pago).toLocaleString('es-MX')} pesos.${n ? ` ${n.nombre} toma su lugar.` : ''}`, 'mal')
  }
  r.clima += (climaMeta(g) - r.clima) * 0.25
  for (const p of (Object.keys(r.ej) as Puesto[]).map(datosPuesto)) {
    const e = r.ej[p.id]; if (!e) continue
    const m = sueldoMercado(g, p.id, e.hab)
    if (r.auto) { if (g.dia % 90 === 0) igualar(g, p.id); e.quejas = 0; continue }
    e.quejas = e.sueldo < m * 0.88 ? e.quejas + 1 : 0
    if (e.quejas === 1) avisar(g, `${e.nombre} pide un aumento: en otra compañía le pagarían más.`, 'mal')
    if (e.quejas >= 4) { avisar(g, `${e.nombre} renunció a la ${p.nombre} por su sueldo.`, 'mal'); delete r.ej[p.id]; r.clima = Math.max(0, r.clima - 5); buscar(g, p.id) }
  }
}

// ---------- Auxiliares ----------
export const AUX_MAX = 5
export const auxDe = (g: Estado, p: Puesto) => g.rh.aux?.[p] ?? []
export const auxTotal = (g: Estado) => Object.values(g.rh.aux ?? {}).reduce((a, l) => a + (l?.length ?? 0), 0)
/** Costo mensual de un auxiliar promedio, ya con prestaciones. */
export const costoAux = (g: Estado) => Math.round((sueldoOficio(g, 'aux', g.sede) * g.rh.politica * (1 + D.CARGA)) / 50) * 50
export const auxiliares = (g: Estado) => Object.values(g.rh.aux ?? {}).flatMap(l => l ?? [])
/** Cualquier empleado, de un local o auxiliar de una gerencia. */
export const alguien = (g: Estado, id?: number) => (id === undefined ? undefined : g.rh.gente.find(q => q.id === id) ?? auxiliares(g).find(q => q.id === id))
export const nominaAux = (g: Estado) => auxiliares(g).reduce((a, q) => a + q.sueldo, 0) * (1 + D.CARGA)
export const altaAux = (g: Estado) => costoVacante(g) + costoAlta(g)
/** Lo que ayudan hasta `n` de ellos, empezando por los más hábiles. Con 50 de habilidad cada uno cuenta como 1. */
export const ayuda = (g: Estado, p: Puesto, n = AUX_MAX) => auxDe(g, p).map(q => (ausente(g, q) ? 0 : (0.6 + 0.8 * (q.hab / 100)) * ((q.tenso ?? 0) > g.dia ? 0.9 : 1))).sort((a, b) => b - a).slice(0, n).reduce((a, v) => a + v, 0)
/** Solo las gerencias tienen auxiliares, de uno a cinco. */
export const cabeAux = (g: Estado, p: Puesto) => nivel(p) === 1 && !!g.rh.ej[p] && auxDe(g, p).length < AUX_MAX
/** Publica la vacante: llegan tres candidatos para esa gerencia. */
export function publicarAux(g: Estado, p: Puesto) {
  const k = costoVacante(g); if (!cabeAux(g, p) || g.co[0].caja < k) return false
  gasto(g, k); (g.rh.candAux ??= {})[p] = [0, 1, 2].map(() => aspirante(g, 'aux', g.sede, dado)); return true
}
function entraAux(g: Estado, p: Puesto, a: Aspirante, fijo = false) {
  const q = persona(g, a, 'aux', -1, fijo); gasto(g, costoAlta(g)); (g.rh.aux ??= {})[p] = [...auxDe(g, p), q]
  anotar(g, 'Personal', `aux:${p}`, 1, (_, t) => `${t === 1 ? 'Un auxiliar' : `${t} auxiliares`} para la ${datosPuesto(p).nombre}`); return q
}
export function elegirAux(g: Estado, p: Puesto, i: number) {
  const l = g.rh.candAux?.[p], a = l?.[i]; if (!a || !cabeAux(g, p) || g.co[0].caja < costoAlta(g)) return null
  l.splice(i, 1); return entraAux(g, p, a, true)
}
/** Contrata sin entrevistar. */
export function contratarAux(g: Estado, p: Puesto) {
  if (!cabeAux(g, p) || g.co[0].caja < altaAux(g)) return null
  gasto(g, costoVacante(g)); return entraAux(g, p, aspirante(g, 'aux', g.sede, dado))
}
export const gerenciaDe = (g: Estado, q: Empleado) => (Object.keys(g.rh.aux ?? {}) as Puesto[]).find(p => auxDe(g, p).includes(q))
export const ponerAux = (g: Estado, q: Empleado, p: Puesto) => { q.oficio = 'aux'; q.emp = -1; (g.rh.aux ??= {})[p] = [...auxDe(g, p), q] }
export const sacarAux = (g: Estado, q: Empleado) => { const p = gerenciaDe(g, q); if (p) g.rh.aux![p] = auxDe(g, p).filter(x => x !== q) }
export function moverAux(g: Estado, q: Empleado, p: Puesto) { if (!cabeAux(g, p)) return false; sacarAux(g, q); g.rh.aux![p] = [...auxDe(g, p), q]; return true }
/** Partidas anteriores: los auxiliares solo tenían nombre. Su antigüedad cuenta desde hoy. */
export function completarAux(g: Estado) {
  for (const l of Object.values(g.rh.aux ?? {})) for (const q of l ?? []) if (q.id === undefined) Object.assign(q, { id: g.rh.sig++, oficio: 'aux', emp: -1, hab: 50, desde: g.dia, sueldo: Math.round(sueldoOficio(g, 'aux', g.sede) / 50) * 50, edu: estudios(`${q.nombre}·${g.rh.sig}`) })
}

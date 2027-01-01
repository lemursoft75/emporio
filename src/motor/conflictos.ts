// Problemas que hay que resolver. Aquí están los del personal: pleitos, insubordinación, retardos, faltas y abandonos;
// los de proveedores, equipo y clientes están en `incidentes.ts`.
// Los atiende quien esté a cargo; si no hay nadie, llegan al dueño.
import { previene } from './industrial'
import { avisar, ciudadId, type Empresa, type Estado } from './motor'
import * as I from './incidentes'
import { efectos as reinvertido } from './reinversion'
import { sensata as finDeAno } from './posada'
import * as L from './romances'
import { registrar } from './perfil'
import { ALTO, auxIdeal, de as estres, lucidez, sumar } from './estres'
import * as R from './rh'
import type { Empleado, Presion, Puesto } from './rh'

export type TipoCaso = 'pleito' | 'insubordinacion' | 'retardo' | 'falta' | 'abandono' | 'romance' | 'demanda' | 'directores' | 'proveedor' | 'equipo' | 'cliente'
export interface Caso {
  id: number; tipo: TipoCaso; emp: number; /** empleado principal */ a: number; b?: number; dia: number
  txt: string; /** la persona tenía una razón válida */ justo: boolean
  /** de quien se fue sin avisar */ nombre?: string; encargado?: boolean; sueldo?: number; ofi?: R.Empleado['oficio']
  /** ya se le mostró al dueño */ visto?: boolean; /** se puede delegar: no le pesa al dueño hasta que lo toma */ libre?: boolean
  /** relación comprobada, no solo un rumor */ evid?: boolean; /** directivo que forma parte del caso */ pu?: Puesto; /** el otro, en un pleito entre direcciones */ pu2?: Puesto; nombre2?: string
  /** es entre auxiliares: la gerencia donde trabajan */ ger?: Puesto; /** clase de problema con proveedor o equipo */ sub?: string; /** producto */ p?: string; /** pesos en juego */ monto?: number; /** ya falló la reparación barata */ fallo?: boolean
}
export interface Resuelto { dia: number; tipo: TipoCaso; txt: string; quien: string; ok: boolean; tit?: string }
export interface Opcion { /** encabezado bajo el que se muestra */ grupo?: string; id: string; nombre: string; efecto: string; /** de 0 a 1 */ prob?: number; /** por qué no se puede */ no?: string; peligro?: boolean }

export const TITULO: Record<TipoCaso, string> = { pleito: 'Pleito entre empleados', insubordinacion: 'Insubordinación', retardo: 'Llega tarde', falta: 'No se presentó', abandono: 'Se fue sin avisar', romance: 'Relación entre empleados', demanda: 'Demanda laboral', directores: 'Conflicto entre direcciones', proveedor: 'Proveedor', equipo: 'Equipo descompuesto', cliente: 'Un cliente se queja' }
/** Los que no son del personal. */
export const externo = (c: { tipo: TipoCaso }) => c.tipo === 'proveedor' || c.tipo === 'equipo' || c.tipo === 'cliente'
export const titulo = (c: Caso) => (externo(c) ? I.titulo(c) : c.tipo === 'romance' && !c.evid ? 'Rumor de una relación' : TITULO[c.tipo])
/** Días que espera un caso antes de contar como ignorado. */
export const PLAZO = 3
/** Probabilidad mensual por persona con clima normal. */
const TASA_EXT = { tienda: { proveedor: 0.034, equipo: 0.024, cliente: 0.042 }, otra: { proveedor: 0.024, equipo: 0.045, cliente: 0 } }
/** Hasta cuánto puede gastar por su cuenta quien está a cargo de un local. */
const AUTORIZA = 8000
const TASA = { retardo: 0.032, falta: 0.026, pleito: 0.017, insubordinacion: 0.012 }
/** Un negocio chico tiene más tropiezos por persona; en una cadena se reparten y los atienden los mandos. */
const tropiezos = (g: Estado) => 1 + 1.4 / Math.max(1, mias(g).length)
/** Días mínimos entre dos problemas para el dueño, y días sin ninguno a partir de los que ya le toca uno. */
const RESPIRO = 7, CALMA = 22
/** Relaciones: no dependen del clima ni del carácter. */
const ROMANCE = 0.007

type Motivo = [string, boolean]
const PLEITO = { ventas: ['por los turnos del fin de semana', 'por quién acomoda la mercancía', 'por un comentario en el grupo de WhatsApp', 'porque uno siente que hace el trabajo del otro', 'frente a los clientes, por un cobro mal hecho'], otros: ['por quién dejó sucia el área de trabajo', 'por el turno de la noche', 'por una herramienta que no aparece', 'porque uno siente que hace el trabajo del otro', 'por quién descarga el camión'], oficina: ['por quién entrega el reporte del mes', 'porque uno siente que hace el trabajo del otro', 'por el aire acondicionado', 'por un archivo que alguien borró', 'por un comentario en el grupo de WhatsApp'] }
const INSUB: Motivo[] = [['se negó a hacer el inventario y contestó de mal modo', false], ['sigue usando el celular aunque ya se le pidió que no', false], ['se fue antes de terminar su turno, aunque se le pidió quedarse', false], ['se negó a trabajar horas extra porque las anteriores no se le pagaron', true], ['se negó a cargar bultos pesados porque trae lastimada la espalda', true]]
const INSUB_OFI: Motivo[] = [['se negó a rehacer un reporte y contestó de mal modo', false], ['sigue usando el celular aunque ya se le pidió que no', false], ['se fue antes de terminar el cierre del mes, aunque se le pidió quedarse', false], ['se negó a quedarse más tarde porque las horas extra anteriores no se le pagaron', true], ['se negó a firmar un documento que traía datos equivocados', true]]
const INSUB_SERV: Motivo[] = [['dejó su lugar sin avisar y contestó de mal modo', false], ['sigue usando el celular aunque ya se le pidió que no', false], ['se fue antes de que llegara su relevo', false], ['se negó a doblar turno porque el anterior no se le pagó', true], ['se negó a usar material sin guantes ni protección', true]]
const RETARDO: Motivo[] = [['lleva una semana llegando media hora tarde. Dice que es el tráfico', false], ['llegó tarde cuatro veces este mes y no da explicación', false], ['llega tarde los lunes, casi siempre con desvelo', false], ['llega tarde desde que lleva a su mamá a sus terapias', true], ['llega tarde porque cambiaron la ruta de su camión', true]]
const FALTA: Motivo[] = [['no llegó hoy y no contesta el teléfono', false], ['faltó hoy. Alguien del equipo vio fotos suyas en la playa', false], ['volvió a faltar después del día de quincena', false], ['no llegó hoy: su hijo amaneció con fiebre y avisó tarde', true], ['no llegó hoy: está en urgencias del Seguro Social', true]]

const persona = R.alguien
/** Donde pasa el problema. Los auxiliares no están en un local: su lugar es la gerencia. */
export type Sitio = Empresa & { ger?: Puesto }
const gerencia = (g: Estado, ger: Puesto) => ({ id: -1, co: 0, tipo: 'oficina', nombre: R.datosPuesto(ger).nombre, ci: g.sede, u: [], hist: [], ger }) as unknown as Sitio
const gerDe = (g: Estado, c: Pick<Caso, 'a' | 'ger'>) => { const a = c.ger && persona(g, c.a); return (a && R.gerenciaDe(g, a)) || c.ger }
export const empresaDe = (g: Estado, c: Caso): Sitio | undefined => { if (c.tipo === 'directores') return entreDos(g, c) ? { ...gerencia(g, c.pu!), nombre: 'Direcciones' } : undefined; const p = gerDe(g, c); return p ? gerencia(g, p) : g.emp.find(e => e.id === c.emp) }
/** Las dos direcciones en pleito, si siguen en su puesto. */
const entreDos = (g: Estado, c: Caso) => { const a = g.rh.ej[c.pu!], b = g.rh.ej[c.pu2!]; return a && b && a.nombre === c.nombre && b.nombre === c.nombre2 ? ([a, b] as const) : null }
/** Pasa en las oficinas: ahí manda la línea de reporte, no el dueño. */
export const corporativo = (g: Estado, c: Caso) => c.tipo !== 'directores' && empresaDe(g, c)?.tipo === 'oficina'
/** A quién le reporta un puesto, hacia arriba. Auditoría depende de Contraloría y Mantenimiento de Finanzas. */
export function arribaDe(p: Puesto): Puesto[] {
  const b = R.base(p), d = (b === 'auditoria' ? 'control' : b === 'mantenimiento' ? 'finanzas' : b) as Puesto
  return p === 'dg' ? [] : R.nivel(p) === 0 ? ['dg'] : [...(R.nivel(p) === 2 ? [`ger:${b}` as Puesto] : []), d, 'dg']
}
const equipo = (g: Estado, e: Sitio) => (e.ger ? R.auxDe(g, e.ger) : R.enEmpresa(g, e))
/** Hace falta gente en ese lugar. */
const falta = (g: Estado, e: Sitio) => equipo(g, e).length < (e.ger ? auxIdeal(g, e.ger) : R.necesita(g, e))
const elige = <T,>(g: Estado, l: T[]) => l[Math.floor(R.dado(g) * l.length)]
/** En un equipo grande, un solo caso pesa menos en el ánimo de todos. */
export const animo = (g: Estado, v: number) => { g.rh.clima = Math.max(0, Math.min(100, g.rh.clima + v * Math.min(1, 6 / (g.rh.gente.length + 2)))) }
/** Una de cada cinco personas da bastante más lata que las demás. */
const caracter = (q: Empleado) => (((q.id * 7919) % 97) % 5 === 0 ? 2.6 : 0.6)
const tenso = (g: Estado, q: Empleado) => (q.tenso ?? 0) > g.dia

// ---------- Quién lo atiende ----------
export interface Jefe { nombre: string; cargo: string; hab: number; /** a quién le pesa */ quien: Presion; /** ya se sabe cómo le salió */ bien?: boolean }
/** Lo que deciden gerencias y direcciones: demandas, inversiones en equipo y relaciones que tocan a un directivo. Lo demás es operativo. */
export const estrategico = (g: Estado, c: Caso) => c.tipo === 'demanda' || !!c.pu || (c.tipo === 'equipo' && (c.monto ?? 0) > AUTORIZA * g.pl)
/** A quién se le puede delegar, en orden. Lo operativo, a quien supervisa el local o a una jefatura; lo estratégico, a una gerencia o dirección. */
export function delegados(g: Estado, c: Caso): Jefe[] {
  const e = empresaDe(g, c); if (!e || c.tipo === 'directores') return []
  const de = (q: Puesto): Jefe[] => { const j = g.rh.ej[q]; return j && q !== c.pu ? [{ nombre: j.nombre, cargo: R.datosPuesto(q).nombre, hab: j.hab, quien: j }] : [] }
  if (corporativo(g, c)) return linea(g, c, e).flatMap(de)
  const suyas = R.areas(e), reg = `reg:${e.ci}` as Puesto
  if (estrategico(g, c)) return (c.tipo === 'equipo' ? ['mantenimiento' as const, ...suyas, reg, 'dg' as const] : (['rh', 'dg'] as Puesto[])).flatMap(p => (p === 'dg' ? de(p) : [...de(`ger:${p}` as Puesto), ...de(p)]))
  // En el corporativo, recepción y asistente dependen de la Dirección General; limpieza y seguridad, de Mantenimiento.
  if (e.tipo === 'oficina') { const o = persona(g, c.a)?.oficio ?? c.ofi; return ([...(o === 'recepcion' || o === 'asistente' ? ['dg'] : ['ger:mantenimiento', 'jef:finanzas']), 'jef:rh'] as Puesto[]).flatMap(de) }
  const jef = (ps: Puesto[]) => [...new Set(ps)].flatMap(p => de(`jef:${p}` as Puesto)), enc = (menos = 0): Jefe[] => R.enEmpresa(g, e).filter(q => R.manda(q) && q.id !== c.a && q.id !== c.b && !R.ausente(g, q)).sort((a, b) => +(b.oficio === 'jefe') - +(a.oficio === 'jefe')).map(q => ({ nombre: q.nombre, cargo: `${q.oficio === 'jefe' ? 'jefatura' : 'supervisor'} de ${e.nombre}`, hab: Math.max(10, q.hab - menos), quien: q }))
  if (c.tipo === 'cliente') return [...enc(), ...jef(['operaciones', reg])]
  if (c.tipo === 'equipo') return [...jef(suyas), ...enc()]
  if (c.tipo === 'proveedor') return [...jef(c.sub === 'exhibicion' ? ['operaciones', 'compras'] : ['compras']), ...enc()]
  if (c.tipo === 'romance') return [...jef(['rh']), ...enc(), ...jef([...suyas, reg])]
  // La insubordinación suele ser contra quien supervisa: la ve mejor alguien de fuera.
  if (c.tipo === 'insubordinacion') return [...jef([...suyas, reg, 'rh']), ...enc(15)]
  return [...enc(), ...jef([...suyas, reg, 'rh'])]
}
/** En el corporativo: primero a quien le reportan y luego hacia arriba. Si esos puestos están vacantes, lo ve Recursos Humanos u otra dirección o gerencia. */
function linea(g: Estado, c: Caso, e: Sitio): Puesto[] {
  const ger = gerDe(g, c), o = persona(g, c.a)?.oficio ?? c.ofi, hay = Object.keys(g.rh.ej) as Puesto[], dirs = hay.filter(p => R.nivel(p) === 0), gers = hay.filter(p => R.nivel(p) === 1)
  // Con un directivo de por medio decide alguien de mayor nivel, nunca un igual.
  if (c.pu) return [...new Set([...arribaDe(c.pu), ...(R.nivel(c.pu) ? ['rh' as Puesto, ...dirs] : [])])]
  const suya: Puesto[] = c.tipo === 'demanda' ? ['ger:rh', 'rh', 'dg'] : ger ? [ger, ...arribaDe(ger)] : e.tipo === 'oficina' && (o === 'recepcion' || o === 'asistente') ? ['dg'] : ['ger:mantenimiento', 'finanzas', 'dg']
  return [...new Set<Puesto>([...suya, 'ger:rh', 'rh', ...dirs, ...gers, ...(ger ? [`jef:${R.base(ger)}` as Puesto] : ['jef:finanzas' as Puesto]), 'jef:rh'])]
}
/** Quien ya tiene permiso de resolver sin preguntar va primero, aunque el asunto le tocara antes a otra persona. */
const deConfianza = (l: Jefe[]) => { const s = l.filter(j => j.quien.solo); return s.find(j => estres(j.quien) < ALTO) ?? s[0] }
/** Quien lo tomaría: la persona de confianza o la primera que no esté rebasada por el estrés. */
export const responsable = (g: Estado, c: Caso): Jefe | null => { const l = delegados(g, c); return (corporativo(g, c) ? undefined : deConfianza(l)) ?? l.find(j => estres(j.quien) < ALTO) ?? l[0] ?? null }
const DIFICIL: Partial<Record<TipoCaso, number>> = { pleito: 0.03, insubordinacion: 0.08, romance: 0.08, demanda: 0.08, proveedor: 0.03, equipo: 0.03 }
/** Probabilidad de que le salga bien: depende de su habilidad, de su estrés y de lo delicado del asunto. */
export const acierto = (g: Estado, c: Caso, j: Jefe) => Math.max(0.15, Math.min(0.92, 0.3 + 0.62 * (j.hab / 100) * lucidez(j.quien) - (DIFICIL[c.tipo] ?? 0)))
export const riesgo = (p: number) => (p >= 0.75 ? 'bajo' : p >= 0.62 ? 'medio' : 'alto')
/** Qué puede pasar si le sale mal. */
export const siFalla = (c: Caso) => (c.tipo === 'equipo' ? 'tarda más y cuesta la mitad más' : c.tipo === 'cliente' ? 'el cliente se va molesto' : c.tipo === 'proveedor' ? (c.sub === 'exhibicion' ? 'el proveedor te sube el precio' : c.sub === 'impuntual' ? 'el pedido tarda 5 días' : 'no recuperas nada') : c.tipo === 'demanda' ? 'pierdes el caso' : c.tipo === 'abandono' ? 'la vacante se queda abierta' : 'el problema sigue y baja el clima')

// ---------- Opciones ----------
const acotar = (p: number) => Math.max(0.1, Math.min(0.95, p))
function probabilidad(g: Estado, c: Caso, id: string, jefe?: Jefe) {
  const a = persona(g, c.a), n = a ? R.actas(g, a) : 0
  const mano = jefe ? 0.35 + 0.5 * (jefe.hab / 100) : 0.42 + 0.25 * (g.rh.clima / 100) + 0.13 * (g.rh.dir.energia / 100)
  if (id === 'hablar') return acotar(mano + (c.justo ? 0.2 : 0) - 0.08 * n - (c.tipo === 'insubordinacion' ? 0.1 : 0))
  if (id === 'acta') return c.justo ? 0.45 : 0.75
  if (id === 'suspender') return c.justo ? 0.5 : 0.88
  if (id === 'horario') return c.justo ? 0.95 : 0.55
  if (id === 'descontar') return c.justo ? 0.4 : 0.65
  return 1
}
/** Lo que el dueño ve: sin saber si la razón es válida, eso lo juzga por el relato. */
const vista = (g: Estado, c: Caso, id: string) => probabilidad(g, { ...c, justo: false }, id)
const destino = (g: Estado, c: Caso): { nombre: string; mover: (q: Empleado) => void } | undefined => {
  const ger = gerDe(g, c); if (ger) return L.otraGerencia(g, ger)
  const d = otroLocal(g, c); return d && { nombre: d.nombre, mover: q => { q.emp = d.id } }
}
const otroLocal = (g: Estado, c: Caso) => { const e = empresaDe(g, c)!; return g.emp.filter(f => f.co === 0 && f !== e && f.ci === e.ci && R.oficioDe(f) === R.oficioDe(e)).sort((x, y) => (R.enEmpresa(g, x).length - R.necesita(g, x)) - (R.enEmpresa(g, y).length - R.necesita(g, y)))[0] }
/** Quién se cambia de lugar: nunca quien manda. */
const mueve = (g: Estado, c: Caso) => [persona(g, c.b), persona(g, c.a)].find(q => q && !R.manda(q))
const pesos = (v: number) => '$' + Math.round(v).toLocaleString('es-MX')
const costoReemplazo = (g: Estado) => R.costoVacante(g) + R.costoAlta(g)
const horasExtra = (c: Caso) => Math.round((c.sueldo ?? 0) * 0.4)

export function opciones(g: Estado, c: Caso): Opcion[] {
  const caja = g.co[0].caja, e = empresaDe(g, c)!, a = persona(g, c.a), l: Opcion[] = []
  if (externo(c)) return I.opciones(g, e, c)
  if (c.tipo === 'romance') return L.opciones(g, c)
  if (c.tipo === 'directores') return opcionesDirectores(g, c)
  if (c.tipo === 'demanda') return L.opcionesDemanda(g, c)
  if (c.tipo === 'abandono') {
    const k = costoReemplazo(g), h = horasExtra(c), cupo = e.ger && !R.cabeAux(g, e.ger) ? 'Esa gerencia necesita primero un gerente, o ya no tiene lugar.' : undefined
    return [
      { id: 'candidatos', nombre: 'Buscar candidatos', efecto: `Publicar la vacante cuesta ${pesos(R.costoVacante(g))}. Llegan tres y eliges en Equipo, ${e.ger ? 'Organigrama' : 'Nómina'}.`, no: cupo ?? (caja < R.costoVacante(g) ? 'No te alcanza.' : undefined) },
      { id: 'reemplazar', nombre: 'Contratar reemplazo', efecto: `Cuesta ${pesos(k)} y empieza mañana.`, no: cupo ?? (caja < k ? 'No te alcanza.' : undefined) },
      ...(e.ger ? [] : [{ id: 'cubrir', nombre: 'Pagar horas extra al equipo', efecto: `Cuesta ${pesos(h)}. Cubren parte del trabajo durante un mes.`, no: !R.enEmpresa(g, e).length ? 'No queda nadie que lo cubra.' : caja < h ? 'No te alcanza.' : undefined }]),
      { id: 'dejar', nombre: 'Dejar la vacante', efecto: 'No gastas, pero quienes se quedan cargan con su trabajo y el clima baja.' },
    ]
  }
  l.push({ id: 'hablar', nombre: c.tipo === 'pleito' ? 'Sentarlos a hablar' : c.tipo === 'falta' ? 'Preguntarle qué pasó' : 'Hablar en privado', efecto: 'Si funciona, mejora el clima. Te cansa un poco.', prob: vista(g, c, 'hablar') })
  if (c.tipo === 'pleito') { const d = destino(g, c), m = mueve(g, c); l.push({ id: 'separar', nombre: 'Separarlos', efecto: d && m ? `${m.nombre} pasa a ${d.nombre}. Se acaba el pleito.` : e.ger ? 'Uno de los dos pasa a otra gerencia.' : 'Uno de los dos pasa a otra empresa.', no: !m ? 'Los dos supervisan: ninguno puede cambiar de lugar.' : !d ? e.ger ? 'Necesitas otra gerencia con lugar.' : 'Necesitas otra empresa del mismo tipo en esta ciudad.' : undefined }) }
  if (c.tipo === 'retardo') l.push({ id: 'horario', nombre: 'Ajustarle el horario', efecto: 'Bueno si tiene una razón válida. Si no, los demás pedirán lo mismo.', prob: vista(g, c, 'horario') })
  if (c.tipo === 'falta') l.push({ id: 'descontar', nombre: 'Descontarle el día', efecto: 'Ahorras un día de sueldo. Si tenía una razón válida, el equipo lo verá injusto.', prob: vista(g, c, 'descontar') })
  l.push({ id: 'acta', nombre: c.tipo === 'pleito' ? 'Acta a los dos' : 'Levantar un acta', efecto: 'Baja un poco el clima. Con 3 actas en un año puedes despedir sin indemnización.', prob: vista(g, c, 'acta') })
  if (c.tipo === 'insubordinacion') l.push({ id: 'suspender', nombre: 'Suspender 3 días sin sueldo', efecto: 'Cuenta como acta y esos días te falta esa persona.', prob: vista(g, c, 'suspender') })
  if (a && c.tipo !== 'pleito' && (c.tipo === 'insubordinacion' || R.actas(g, a) >= 2)) { const k = R.costoDespido(g, a); l.push({ id: 'despedir', nombre: 'Despedir', efecto: R.conCausa(g, a) ? `Tiene ${R.actas(g, a)} actas: solo pagas ${pesos(k)} de finiquito.` : `Pagas ${pesos(k)}, porque tiene ${R.actas(g, a) === 1 ? '1 acta' : `${R.actas(g, a)} actas`} de 3.`, peligro: true, no: caja < k ? 'No te alcanza para liquidarlo.' : undefined }) }
  l.push({ id: 'dejar', nombre: 'Dejarlo pasar', efecto: c.tipo === 'pleito' ? 'Puede calmarse solo o empeorar.' : 'El equipo lo nota y puede repetirse.' })
  return l
}

// ---------- Pleitos entre direcciones ----------
const ROCE = ['por el presupuesto del próximo año', 'porque cada quien culpa al otro de un mal resultado', 'por quién decide en un proyecto que toca a las dos áreas', 'porque uno le dio órdenes al equipo del otro', 'en plena junta, por un reporte con cifras distintas', 'por quién se lleva el crédito de un buen mes']
/** Arma un pleito entre dos direcciones al azar, o null si no hay dos. */
export function crearDirectores(g: Estado): Omit<Caso, 'id' | 'dia'> | null {
  const l = (Object.keys(g.rh.ej) as Puesto[]).filter(p => R.nivel(p) === 0 && g.rh.ej[p]); if (l.length < 2) return null
  const [x, y] = g.rh.roce?.pu.every(p => l.includes(p)) ? g.rh.roce.pu : (() => { const a = elige(g, l); return [a, elige(g, l.filter(p => p !== a))] })(), a = g.rh.ej[x]!, b = g.rh.ej[y]!
  return { tipo: 'directores', emp: -1, a: -1, justo: false, pu: x, nombre: a.nombre, pu2: y, nombre2: b.nombre, txt: `${a.nombre}, de la ${R.datosPuesto(x).nombre}, y ${b.nombre}, de la ${R.datosPuesto(y).nombre}, discutieron ${elige(g, ROCE)}. Sus equipos ya lo notan.` }
}
const acuerdo = (g: Estado, id: string) => acotar((id === 'reglas' ? 0.58 : 0.42) + 0.2 * (g.rh.clima / 100) + 0.13 * (g.rh.dir.energia / 100))
function opcionesDirectores(g: Estado, c: Caso): Opcion[] {
  const A = c.nombre!, B = c.nombre2!
  return [
    { id: 'hablar', nombre: 'Sentarlos a hablar', efecto: 'Si funciona, mejora el clima y los dos se calman. Te cansa un poco.', prob: acuerdo(g, 'hablar') },
    { id: 'reglas', nombre: 'Definir qué decide cada quien', efecto: 'Dejas por escrito las responsabilidades de cada área. Te cansa más, pero evita que se repita.', prob: acuerdo(g, 'reglas') },
    { id: 'razon0', nombre: `Darle la razón a ${A}`, efecto: `Se acaba hoy, pero ${B} lo toma mal y le sube el estrés.` },
    { id: 'razon1', nombre: `Darle la razón a ${B}`, efecto: `Se acaba hoy, pero ${A} lo toma mal y le sube el estrés.` },
    { id: 'dejar', nombre: 'Dejar que lo arreglen solos', efecto: 'Baja el clima de toda la empresa, les sube el estrés a los dos y es probable que se repita.' },
  ]
}
function decidirDirectores(g: Estado, c: Caso, id: string): { t: string; ok: boolean } | null {
  const l = entreDos(g, c); if (!l || !opcionesDirectores(g, c).some(o => o.id === id)) return null
  const dos = `${c.nombre} y ${c.nombre2}`, [a, b] = l, r = g.rh, vuelve = (en: number) => { r.roce = { pu: [c.pu!, c.pu2!], dia: g.dia + en + Math.floor(R.dado(g) * 20) } }; delete r.roce
  // Un pleito arriba se contagia a toda la empresa: aquí el tamaño del equipo no lo suaviza.
  const clima = (v: number) => { r.clima = Math.max(0, Math.min(100, r.clima + v)) }
  if (id === 'razon0' || id === 'razon1') { const pierde = id === 'razon0' ? b : a, gana = id === 'razon0' ? a : b; sumar(pierde, 14); sumar(gana, -4); clima(-1); return { t: `Le diste la razón a ${gana.nombre}. ${pierde.nombre} acató la decisión, pero quedó con molestia.`, ok: true } }
  if (id === 'dejar') { sumar(a, 10); sumar(b, 10); clima(-5); vuelve(20); return { t: `${dos} dejaron de coordinarse y sus equipos tomaron partido.`, ok: false } }
  const p = acuerdo(g, id); r.dir.energia = Math.max(0, r.dir.energia - (id === 'reglas' ? 6 : 3))
  if (R.dado(g) < p) { sumar(a, -6); sumar(b, -6); clima(2); return { t: id === 'reglas' ? `${dos} ya saben qué decide cada quien y firmaron el acuerdo.` : `${dos} aclararon las cosas y vuelven a trabajar juntos.`, ok: true } }
  sumar(a, 5); sumar(b, 5); clima(-2); vuelve(15); return { t: `${dos} no llegaron a un acuerdo y la tensión sigue.`, ok: false }
}

// ---------- Decidir ----------
const calma = (g: Estado, q?: Empleado) => { if (q) q.tenso = 0 }
const altera = (g: Estado, q?: Empleado) => { if (q) q.tenso = g.dia + 90 }
const acta = (g: Estado, q?: Empleado) => { if (q) q.actas = [...(q.actas ?? []).filter(d => d > g.dia - 360), g.dia] }
function reemplaza(g: Estado, e: Sitio, encargado?: boolean) {
  if (e.ger) return R.contratarAux(g, e.ger)
  if (R.contratarVarios(g, e, 1) !== 1) return null
  const n = g.rh.gente.at(-1)!; if (encargado && !R.conMando(g, e)) R.ascender(g, R.enEmpresa(g, e).sort((x, y) => y.hab - x.hab)[0])
  return n
}
/** Aplica una decisión. Sin `jefe`, decide el dueño. Devuelve qué pasó, o null si ya no se pudo. */
export function decidir(g: Estado, c: Caso, id: string, jefe?: Jefe): string | null {
  const e = empresaDe(g, c), a = persona(g, c.a), b = persona(g, c.b), r = g.rh
  if (!jefe && c.libre) { delete c.libre; sumar(r.dir, PESO[c.tipo]) }
  if (e && externo(c)) {
    const o = opciones(g, c).find(x => x.id === id); if (!o || o.no) return null
    if (!jefe && id !== 'dejar') r.dir.energia = Math.max(0, r.dir.energia - 2)
    const x = I.decidir(g, e, c, id, jefe); if (!x.sigue) quita(g, c); anota(g, c, x.t, x.ok, jefe); return x.t
  }
  if (c.tipo === 'directores') { const x = decidirDirectores(g, c, id); quita(g, c); if (x) anota(g, c, x.t, x.ok, undefined, id); return x && x.t }
  if (e && c.tipo === 'demanda') {
    if (!opciones(g, c).some(o => o.id === id && !o.no)) return null
    const x = L.decidirDemanda(g, c, id); animo(g, x.animo); quita(g, c); anota(g, c, x.t, x.ok, jefe); return x.t
  }
  if (e && c.tipo === 'romance') {
    if (!L.pareja(g, c)) { quita(g, c); return null }
    // Dejar vencer un rumor también es una decisión, aunque no se ofrezca.
    if (id !== 'dejar' && !opciones(g, c).some(o => o.id === id && !o.no)) return null
    const x = L.decidir(g, c, id, jefe); if (!x) return null
    if (!jefe && id === 'hablar') r.dir.energia = Math.max(0, r.dir.energia - 3)
    animo(g, x.animo); quita(g, c); anota(g, c, x.t, x.ok, jefe, id); return x.t
  }
  if (!e || (c.tipo !== 'abandono' && !a) || (c.tipo === 'pleito' && !b)) { quita(g, c); return null }
  const op = opciones(g, c).find(o => o.id === id); if (!op || op.no) return null
  const ok = jefe?.bien ?? R.dado(g) < probabilidad(g, c, id, jefe), A = a?.nombre ?? c.nombre ?? '', dos = b ? `${A} y ${b.nombre}` : A, son = !!b
  let t = '', bien = ok
  if (!jefe && id === 'hablar') r.dir.energia = Math.max(0, r.dir.energia - 3)
  if (id === 'reemplazar') { const n = reemplaza(g, e, c.encargado); t = n ? `${n.nombre} toma el lugar de ${A}.` : `Nadie tomó el lugar de ${A}.`; bien = !!n }
  else if (id === 'candidatos') { if (e.ger) R.publicarAux(g, e.ger); else R.publicar(g, e); bien = true; t = `Publicaste la vacante de ${A} en ${e.nombre}: tres candidatos te esperan en Equipo, ${e.ger ? 'Organigrama' : 'Nómina'}.` }
  else if (id === 'cubrir') { R.gasto(g, horasExtra(c)); r.extra[e.id] = g.dia + 30; animo(g, 1); t = `El equipo de ${e.nombre} cubre el trabajo de ${A} durante un mes.` }
  else if (id === 'separar') { const d = destino(g, c)!, m = mueve(g, c)!; d.mover(m); calma(g, a); calma(g, b); t = `${m.nombre} pasó a ${d.nombre} y el pleito terminó.` }
  else if (id === 'despedir') { const con = R.conCausa(g, a!), k = R.costoDespido(g, a!); R.despedirEmpleado(g, a!); t = `${A} ya no trabaja aquí. ${con ? 'Había actas suficientes: solo pagaste el finiquito' : 'Pagaste la liquidación completa'}, ${pesos(k)}.` }
  else if (id === 'dejar') {
    if (c.tipo === 'abandono') { const hueco = falta(g, e); animo(g, hueco ? -3 : 0); t = hueco ? 'La vacante sigue abierta y el equipo está cargado de trabajo.' : 'El equipo alcanza sin esa persona.'; bien = !hueco }
    else if (c.tipo === 'pleito' && R.dado(g) < 0.45) { calma(g, a); calma(g, b); t = `${dos} se arreglaron por su cuenta.`; bien = true }
    else { bien = false; animo(g, c.tipo === 'pleito' ? -5 : c.tipo === 'insubordinacion' ? -4 : -2); altera(g, a); altera(g, b); t = c.tipo === 'pleito' ? 'El pleito creció y ya afecta a todo el equipo.' : c.tipo === 'insubordinacion' ? 'Los demás vieron que no pasó nada.' : 'Nadie dijo nada y es probable que se repita.'
      if (c.tipo === 'pleito' && R.dado(g) < 0.3) { const q = R.dado(g) < 0.5 ? a! : b!; q.seVa ??= g.dia + 5 + Math.floor(R.dado(g) * 15) } }
  } else {
    if (id === 'suspender') { a!.ausente = g.dia + 3; R.gasto(g, -Math.min(a!.sueldo / 10, Math.max(0, g.co[0].l.personal))); }
    if (id === 'descontar') R.gasto(g, -Math.min(a!.sueldo / 30, Math.max(0, g.co[0].l.personal)))
    if (id === 'acta' || id === 'suspender') { acta(g, a); acta(g, b) }
    if (ok) { calma(g, a); calma(g, b) } else { altera(g, a); altera(g, b) }
    const injusto = c.justo && (id === 'acta' || id === 'suspender' || id === 'descontar')
    animo(g, injusto ? -4 : id === 'hablar' ? (ok ? 3 : -1.5) : id === 'horario' ? (c.justo ? 3 : ok ? 0 : -2.5) : id === 'descontar' ? (ok ? 0 : -1) : ok ? -1 : -2.5)
    const que = { hablar: 'La plática', acta: son ? 'El acta a los dos' : 'El acta', suspender: 'La suspensión', horario: 'El nuevo horario', descontar: 'El descuento' }[id]
    t = injusto ? `${A} tenía una razón válida y al equipo le pareció injusto.` : ok ? `${que} funcionó con ${dos}.` : `${que} no sirvió: ${dos} ${son ? 'siguen' : 'sigue'} igual.`
    if (injusto) bien = false
  }
  quita(g, c)
  anota(g, c, t, bien, jefe, id)
  return t
}
function anota(g: Estado, c: Caso, txt: string, ok: boolean, jefe?: Jefe, id?: string) {
  const quien = jefe ? `${jefe.nombre}, ${jefe.cargo}` : g.rh.dir.nombre; if (id) registrar(g, c, titulo(c), txt, quien, id)
  const l = g.rh.resueltos; l.unshift({ dia: g.dia, tipo: c.tipo, tit: titulo(c), txt, quien, ok }); l.length = Math.min(200, l.length)
}
const quita = (g: Estado, c: Caso) => { g.rh.casos = g.rh.casos.filter(x => x !== c && x.id !== c.id) }

/** Cuando le sale bien, decide con criterio: habla primero, levanta actas si se repite y despide con causa. */
function gestionar(g: Estado, c: Caso, jefe: Jefe): string | null {
  if (externo(c)) { const e = empresaDe(g, c)!; return decidir(g, c, I.sensata(g, e, c), jefe) }
  if (c.tipo === 'demanda') return decidir(g, c, L.sensataDemanda(g, c), jefe)
  if (c.tipo === 'romance') {
    const id = L.sensata(g, c), e = empresaDe(g, c)!, t = decidir(g, c, id, jefe)
    if (t && id !== 'hablar' && id !== 'dejar') { if (id !== 'separar' && falta(g, e) && g.co[0].caja > costoReemplazo(g) * 5) reemplaza(g, e, !e.ger && !R.conMando(g, e)) }
    return t
  }
  const a = persona(g, c.a), e = empresaDe(g, c)!, puede = new Set(opciones(g, c).filter(o => !o.no).map(o => o.id))
  let id = 'hablar'
  if (c.tipo === 'abandono') id = falta(g, e) && puede.has('reemplazar') && g.co[0].caja > costoReemplazo(g) * 5 ? 'reemplazar' : 'dejar'
  else if (a && R.conCausa(g, a) && puede.has('despedir')) id = 'despedir'
  else if (c.tipo === 'pleito') id = a && tenso(g, a) && puede.has('separar') ? 'separar' : 'hablar'
  else if (!c.justo && a && ((a.inc ?? 0) >= 3 || tenso(g, a) || c.tipo === 'insubordinacion')) id = 'acta'
  const t = decidir(g, c, id, jefe)
  if (id === 'despedir' && falta(g, e) && g.co[0].caja > costoReemplazo(g) * 5) reemplaza(g, e)
  return t
}
/** Cuando le sale mal: castiga a quien tenía razón, no convence o se tarda. */
function tropezar(g: Estado, c: Caso, jefe: Jefe): string | null {
  const ex = externo(c), id = c.tipo === 'equipo' ? 'normal' : c.tipo === 'cliente' ? 'escuchar' : c.tipo === 'proveedor' ? (c.sub === 'exhibicion' ? 'explicar' : 'reclamar') : c.tipo === 'demanda' || c.tipo === 'abandono' || (c.tipo === 'romance' && c.evid) ? 'dejar' : c.justo ? 'acta' : 'hablar'
  let t = decidir(g, c, id, jefe) ?? decidir(g, c, 'dejar', jefe); if (!t) return null
  if (c.tipo === 'equipo') { const k = Math.round(c.monto! / 2); R.gasto(g, k); t = `Se tardó en llamar al técnico y salió más caro: ${pesos(k)} de más. ${t}` } else if (!ex && c.tipo !== 'demanda') animo(g, -1.5)
  const x = g.rh.resueltos[0]; x.txt = t; x.ok = false; return t
}
/** Le pasa el asunto a alguien de tu equipo. Puede salir mal. */
export function delegar(g: Estado, c: Caso, jefe: Jefe): { t: string; bien: boolean } {
  const bien = R.dado(g) < acierto(g, c, jefe), j = { ...jefe, bien }
  sumar(jefe.quien, PESO[c.tipo] / (0.6 + jefe.hab / 125))
  const t = bien ? gestionar(g, c, j) : tropezar(g, c, j)
  quita(g, c); if (t && !bien) sumar(g.rh.dir, 2)
  return { t: t ?? 'Ya no hizo falta: la situación cambió.', bien: bien || !t }
}
/** Sin preguntarte: porque ya confías en esa persona o porque acabas de atender otra cosa. Si lo resuelve, queda en el historial; solo avisa lo que no pudo resolver. */
function solo(g: Estado, c: Caso, jefe: Jefe) {
  const e = empresaDe(g, c)!, r = delegar(g, c, jefe)
  const x = g.rh.resueltos[0], bien = r.bien && (x?.txt !== r.t || x.ok || (c.tipo === 'abandono' && R.cubreRH(g))); if (bien) return
  // Si se juntan varios en pocos días, el siguiente aviso dice cuántos fueron.
  if (g.dia - (g.rh.ultimoFallo ?? -99) < 5) { g.rh.fallos = (g.rh.fallos ?? 0) + 1; return }
  const n = g.rh.fallos ?? 0; g.rh.ultimoFallo = g.dia; delete g.rh.fallos
  avisar(g, `${jefe.nombre} no pudo resolver un problema en ${e.nombre}: ${titulo(c).toLowerCase()}. ${r.t}${n ? ` Además, ${n === 1 ? 'otro problema salió mal' : `otros ${n} problemas salieron mal`} en estos días: están en Equipo, Problemas.` : ''}`, 'mal')
}

/** Lo que cansa resolver un caso: menos a quien tiene más habilidad. */
const PESO: Record<TipoCaso, number> = { pleito: 7, insubordinacion: 8, retardo: 4, falta: 4, abandono: 6, romance: 6, demanda: 8, directores: 7, proveedor: 5, equipo: 6, cliente: 5 }
/** En ese local alguien con mando ya tiene permiso: si el asunto es con esa persona o no vino, lo ve otro mando, también sin preguntar. */
const confiado = (g: Estado, c: Caso) => g.rh.gente.some(q => q.emp === c.emp && !!q.solo && R.manda(q))
function nuevo(g: Estado, x: Omit<Caso, 'id' | 'dia'>) {
  const c: Caso = { ...x, id: ++g.rh.numCaso, dia: g.dia }, jefe = responsable(g, c)
  if (externo(c)) I.golpe(g, empresaDe(g, c)!, c)
  for (const id of [c.a, c.b]) { const q = persona(g, id); if (q) q.inc = (q.inc ?? 0) + 1 }
  if (jefe) {
    // Lo de las oficinas se queda en las oficinas: lo resuelve a quien le reportan.
    if (corporativo(g, c) || g.rh.delega || jefe.quien.solo || confiado(g, c) || (c.tipo === 'abandono' && R.repone(g)) || g.rh.casos.length || g.dia - g.rh.ultimoCaso < RESPIRO) return solo(g, c, jefe)
    c.libre = true; g.rh.ultimoCaso = g.dia; g.rh.casos.push(c); return
  }
  sumar(g.rh.dir, PESO[c.tipo])
  g.rh.ultimoCaso = g.dia
  if (c.tipo === 'abandono' && R.repone(g)) { const e = empresaDe(g, c)!, t = falta(g, e) ? decidir(g, c, 'reemplazar') : decidir(g, c, 'dejar'); if (t) { if (!R.cubreRH(g)) avisar(g, `${c.nombre} dejó ${e.nombre} sin avisar. ${t}`, 'mal'); return } }
  g.rh.casos.push(c)
}
export function dia(g: Estado) {
  const r = g.rh
  // Cerrar el local no libra de una demanda: pasa a otra empresa y, si no queda ninguna, espera.
  const otra = g.emp.find(e => e.co === 0), sigue = (id: number) => (g.emp.some(e => e.id === id) ? id : otra!.id)
  if (otra) { for (const c of r.casos) if (c.tipo === 'demanda') c.emp = sigue(c.emp); for (const x of L.demandas(g)) nuevo(g, { ...x, emp: sigue(x.emp) }) }
  if (r.casos.length) {
    r.casos = r.casos.filter(c => empresaDe(g, c) && (c.tipo === 'abandono' || c.tipo === 'demanda' || c.tipo === 'directores' || externo(c) || (c.tipo === 'romance' && !!L.pareja(g, c) && persona(g, c.a)!.emp === c.emp) || (c.tipo !== 'romance' && (persona(g, c.a)?.emp === c.emp && (c.b === undefined || persona(g, c.b)?.emp === c.emp)))))
    for (const c of r.casos.filter(x => corporativo(g, x))) { const j = responsable(g, c); if (j) solo(g, c, j) }
    for (const c of [...r.casos]) if (g.dia - c.dia >= PLAZO) { const e = empresaDe(g, c)!, j = responsable(g, c); if (j) { const r = delegar(g, c, j); if (!r.bien) avisar(g, `No decidiste a tiempo y ${j.nombre} no pudo resolver un problema en ${e.nombre}. ${r.t}`, 'mal'); continue }
      const t = decidir(g, c, 'dejar'); sumar(g.rh.dir, 4); if (t) avisar(g, `No atendiste un problema en ${e.nombre}. ${t}`, 'mal') }
  }
  for (const e of g.emp) if (e.mal) { e.mal = e.mal.filter(x => x.hasta >= g.dia); if (!e.mal.length) delete e.mal }
  if (g.dia % 30 === 0) return // el cierre de mes ya trae consejos y avisos
  if (!racha(g)) { externos(g); toca(g) }
  const f = Math.max(0.45, Math.min(2.8, Math.exp((60 - r.clima) / 28))) * tropiezos(g) * reinvertido(g).conflictos
  // Entre más direcciones, más roces. Lo que quedó mal resuelto regresa.
  if (!r.casos.length && g.dia - r.ultimoCaso >= RESPIRO) {
    const n = (Object.keys(r.ej) as Puesto[]).filter(p => R.nivel(p) === 0).length
    if (n > 1 && (r.roce ? r.roce.dia <= g.dia : R.dado(g) < (Math.min(0.12, 0.03 + 0.015 * (n - 1)) * f) / 30)) { const x = crearDirectores(g); delete r.roce; if (x) nuevo(g, x) }
  }
  for (const q of [...r.gente, ...R.auxiliares(g)]) {
    if (persona(g, q.id) !== q) continue
    const ger = q.oficio === 'aux' ? R.gerenciaDe(g, q) : undefined, e = ger ? gerencia(g, ger) : g.emp.find(x => x.id === q.emp)!
    if (q.seVa && q.seVa <= g.dia) { const k = { nombre: q.nombre, encargado: R.manda(q), sueldo: q.sueldo, ofi: q.oficio }; R.salir(g, q, 'abandono'); nuevo(g, { tipo: 'abandono', emp: e.id, ...(ger ? { ger } : {}), a: q.id, justo: false, txt: `${q.nombre}${ger ? `, auxiliar de la ${e.nombre}, dejó de venir` : ` dejó de venir a ${e.nombre}`} y mandó un mensaje: ya no regresa. Le pagaste lo que se le debía.`, ...k }); continue }
    if (R.ausente(g, q) || r.casos.some(c => c.a === q.id || c.b === q.id)) continue
    const m = q.amor ? (q.amor.dia <= g.dia ? L.pendiente(g, q, e) : null) : R.dado(g) < ROMANCE / 30 ? L.crear(g, e, q) : null
    if (m) { if ((r.casos.length >= 2 || g.dia - r.ultimoCaso < RESPIRO) && !responsable(g, { ...m, id: 0, dia: 0 })) { if (m.evid) q.amor = { b: m.b, pu: m.pu, nombre: m.nombre, dia: g.dia + 5 } } else nuevo(g, m); continue }
    const p = (f * caracter(q) * (tenso(g, q) ? 2.5 : 1) * (R.manda(q) ? 0.35 : 1)) / 30, z = R.dado(g)
    let s = 0; const tipo = (Object.keys(TASA) as (keyof typeof TASA)[]).find(t => z < (s += TASA[t] * p)); if (!tipo) continue
    const x = delPersonal(g, e, q, tipo); if (!x) continue
    // Al dueño no se le juntan: como mucho uno por semana, salvo en un día difícil.
    if ((r.casos.length >= 2 || g.dia - r.ultimoCaso < RESPIRO) && !responsable(g, { ...x, id: 0, dia: 0 })) continue
    if (tipo === 'falta') q.ausente = g.dia + 1
    nuevo(g, x)
  }
}
/** Arma un conflicto con esa persona; un pleito necesita a alguien más. */
function delPersonal(g: Estado, e: Sitio, q: Empleado, tipo: keyof typeof TASA): I.Nuevo | null {
  const otros = tipo === 'pleito' ? equipo(g, e).filter(x => x !== q && !R.ausente(g, x) && !g.rh.casos.some(c => c.a === x.id || c.b === x.id)) : []
  if (tipo === 'pleito' && !otros.length) return null
  const b = tipo === 'pleito' ? elige(g, otros) : undefined
  const [txt, justo] = b ? [`${q.nombre} y ${b.nombre} discutieron en ${e.ger ? 'la ' : ''}${e.nombre} ${elige(g, e.ger ? PLEITO.oficina : e.tipo === 'tienda' ? PLEITO.ventas : PLEITO.otros)}.`, false] as Motivo : (([m, j]) => [`${q.nombre}, ${e.ger ? 'auxiliar de la' : 'de'} ${e.nombre}, ${m}.`, j] as Motivo)(elige(g, tipo === 'insubordinacion' ? (e.ger || q.oficio === 'asistente' ? INSUB_OFI : e.tipo === 'oficina' ? INSUB_SERV : INSUB) : tipo === 'retardo' ? RETARDO : FALTA))
  return { tipo, emp: e.id, ...(e.ger ? { ger: e.ger } : {}), a: q.id, ...(b ? { b: b.id } : {}), txt, justo }
}
const alta = (g: Estado, e: Empresa) => { const t = ciudadId(e.ci).temporada, m = Math.floor(g.dia / 30) % 12; return (t[m] * 12) / t.reduce((a, b) => a + b, 0) > 1.08 }
const mias = (g: Estado) => g.emp.filter(e => e.co === 0 && e.u.some(u => u?.t === 'venta' && u.sal > 0))
/** Proveedores, equipo y clientes en un día cualquiera. El equipo falla más cuando más se usa. */
function externos(g: Estado) {
  const r = g.rh
  for (const e of mias(g)) {
    const t = TASA_EXT[e.tipo === 'tienda' ? 'tienda' : 'otra'], corto = e.tipo === 'tienda' && R.enEmpresa(g, e).length < R.necesita(g, e)
    const tasa = { proveedor: t.proveedor, equipo: t.equipo * (alta(g, e) ? 1.8 : 1) * (e.nuevo !== undefined && g.dia - e.nuevo < 720 ? 0.15 : 1) * previene(g, e) * (1 - 0.35 * R.alMando(g, 'mantenimiento')), cliente: t.cliente * (corto ? 1.6 : 1) * (r.clima < 45 ? 1.4 : 1) }
    const z = R.dado(g) / Math.min(1.8, tropiezos(g)); let s = 0; const tipo = (['proveedor', 'equipo', 'cliente'] as const).find(k => z < (s += tasa[k] / 30)); if (!tipo) continue
    const x = I.crear(g, e, tipo); if (!x) continue
    if ((r.casos.length >= 2 || g.dia - r.ultimoCaso < RESPIRO) && !responsable(g, { ...x, id: 0, dia: 0 })) continue
    nuevo(g, x)
  }
}
/** Si el dueño lleva semanas sin un problema, le llega uno. Lo que ya atiende un mando no se fuerza. */
function toca(g: Estado) {
  const r = g.rh, l = mias(g).filter(e => e.tipo === 'tienda' && e.hist.length)
  if (!l.length || r.casos.length || g.dia - r.ultimoCaso < CALMA || R.dado(g) > 0.12) return
  const e = elige(g, l), q = R.enEmpresa(g, e).filter(x => !R.ausente(g, x) && !R.manda(x) && !x.amor && !x.seVa), z = R.dado(g)
  if (q.length && z < 0.55) {
    const p = elige(g, q), tipo = elige(g, ['falta', 'retardo', 'retardo', 'pleito', 'insubordinacion'] as const), x = delPersonal(g, e, p, tipo)
    if (x && !responsable(g, { ...x, id: 0, dia: 0 })) { if (tipo === 'falta') p.ausente = g.dia; nuevo(g, x) }
  } else { const x = I.crear(g, e, elige(g, ['cliente', 'cliente', 'proveedor', 'equipo'] as const)); if (x && !responsable(g, { ...x, id: 0, dia: 0 })) nuevo(g, x) }
}
/** Un día difícil: todo pasa a la vez en el mismo local, más seguido en temporada alta. */
function racha(g: Estado) {
  const r = g.rh, l = mias(g).filter(e => e.tipo === 'tienda' && e.hist.length >= 2)
  if (!l.length || r.casos.length || g.dia - r.racha < 120) return false
  const e = l.find(x => x.id === r.dueno && R.dado(g) < 0.5) ?? elige(g, l); if (R.dado(g) >= (alta(g, e) ? 0.2 : 0.1) / 30) return false
  dificil(g, e); return true
}
export function dificil(g: Estado, e: Empresa) {
  const r = g.rh, antes = r.casos.length; r.racha = g.dia
  for (const t of ['equipo', 'proveedor', 'cliente'] as const) { const x = I.crear(g, e, t); if (x) nuevo(g, x) }
  const q = R.enEmpresa(g, e).filter(x => !R.ausente(g, x) && !R.manda(x))
  if (q.length) { const p = elige(g, q), tipo = elige(g, ['falta', 'retardo', 'pleito', 'falta'] as const), x = delPersonal(g, e, p, tipo) ?? delPersonal(g, e, p, 'falta')!; if (x.tipo === 'falta') p.ausente = g.dia + 1; nuevo(g, x) }
  const n = r.casos.length - antes
  if (n) avisar(g, `Día difícil en ${e.nombre}: todo se juntó. Te toca resolver ${n === 1 ? 'un problema' : `${n} problemas`}.`, 'mal')
}
/** Lo que haría una persona sensata; para simulaciones. */
export function atender(g: Estado) {
  finDeAno(g)
  for (const c of [...g.rh.casos]) { const e = empresaDe(g, c); if (!e) continue; const j = responsable(g, c); if (j && acierto(g, c, j) >= 0.6) { delegar(g, c, j); continue } if (externo(c)) { decidir(g, c, I.sensata(g, e, c)); continue }
    if (c.tipo === 'demanda') { decidir(g, c, L.sensataDemanda(g, c)); continue }
    if (c.tipo === 'romance') { decidir(g, c, L.sensata(g, c)); continue }
    if (c.tipo === 'directores') { decidir(g, c, 'reglas'); continue }
    const o = opciones(g, c).filter(x => !x.no), a = persona(g, c.a)
    decidir(g, c, c.tipo === 'abandono' ? (falta(g, e) && o.some(x => x.id === 'reemplazar') ? 'reemplazar' : 'dejar') : a && R.conCausa(g, a) && o.some(x => x.id === 'despedir') ? 'despedir' : 'hablar') }
}

import { nueva as bitacoraNueva } from '../motor/bitacora'
import type { Resultado } from '../motor/clase'
import { mudarDueno } from '../motor/corporativo'
import { abrirPuestos, completarAux, ordenarAmor, ordenarOficina, ordenarAuditoria, sinRepetir, sinSupervisorEnOficina, soltarRetratos, unirComercial } from '../motor/rh'
import { crearPlazas, type Estado } from '../motor/motor'
import { CONSUMO } from '../motor/datos'
import { PLAZO } from '../motor/conflictos'
import { recuperar } from '../motor/perfil'
import { patrimonioReal, rangoDe, superar, type Records } from '../motor/rangos'
import { misionDe, type Avance } from '../motor/campana'
import { buscar, duenoNuevo, sinCasos } from '../motor/rh'
const nf = (d: number) => new Intl.NumberFormat('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d })
export const plata = (v: number) => { const a = Math.abs(v), s = v < 0 && a >= 0.5 ? '−$' : '$'; return s + (a >= 1e7 ? nf(1).format(a / 1e6) + ' M' : a >= 1e6 ? nf(2).format(a / 1e6) + ' M' : nf(0).format(a)) }
export const corta = (v: number) => { const a = Math.abs(v), s = v < 0 && a >= 0.5 ? '−$' : '$'; return s + (a >= 1e6 ? nf(1).format(a / 1e6) + ' M' : a >= 1e4 ? nf(0).format(a / 1e3) + ' mil' : nf(0).format(a)) }
export const precio = (v: number) => '$' + nf(v >= 100 ? 0 : 2).format(v)
export const num = (v: number) => nf(v > 0 && v < 10 ? 1 : 0).format(v)
export const pct = (v: number) => new Intl.NumberFormat('es-MX', { maximumFractionDigits: v < 0.1 ? 1 : 0 }).format(v * 100) + '\u00a0%'
const K = 'emporio.partida.v2', KM = 'emporio.campana.partida', KA = 'emporio.campana.avance', KR = 'emporio.records', KP = 'emporio.perfil', KC = 'emporio.clase.partida', KI = 'emporio.clase.intentos'
const lee = <T,>(k: string, si: T): T => { try { return (JSON.parse(localStorage.getItem(k) || 'null') as T) ?? si } catch { return si } }
const pon = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }
/** La campaña, la clase y el juego libre tienen cada quien su partida. */
const lugar = (g: Estado) => (g.clase ? KC : g.mision ? KM : K)
export const cargarRecords = () => lee<Records>(KR, {})
export const cargarAvance = () => lee<Avance>(KA, {})
export const guardarAvance = (a: Avance) => pon(KA, a)
/** Lo último que escribió el jugador sobre sí mismo. */
export interface Perfil { dir: string; foto: number; img?: string; nombre: string; logo: { n: number; img?: string } }
/** Datos escolares, solo en este dispositivo. */
export interface Datos { nombre: string; grupo: string; materia: string }
export const cargarDatos = (): Datos => { const a = lee<Partial<Datos>>('emporio.alumno', {}), s = (v: unknown) => (typeof v === 'string' ? v : ''); return { nombre: s(a.nombre), grupo: s(a.grupo), materia: s(a.materia) } }
export const guardarDatos = (d: Datos) => pon('emporio.alumno', d)
/** Lo que guarda el docente: sus actividades y los resultados de su grupo. */
export interface Aula { hechas: string[]; res: Resultado[] }
export const cargarAula = (): Aula => { const a = lee<Partial<Aula>>('emporio.docente', {}); return { hechas: a.hechas ?? [], res: a.res ?? [] } }
export const guardarAula = (a: Aula) => pon('emporio.docente', a)
export const cargarPerfil = () => lee<Perfil | null>(KP, null)
export const guardarPerfil = (p: Perfil) => pon(KP, p)
export const guardar = (g: Estado) => { if (!g.mision && !g.clase) { const a = cargarRecords(), b = superar(a, g); if (JSON.stringify(a) !== JSON.stringify(b)) pon(KR, b) } return pon(lugar(g), g) }
/** Pone al día una partida guardada con una versión anterior del juego. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const arreglar = (g: any): Estado => { g.rh.dir = { ...duenoNuevo('', 0), ...g.rh.dir }; for (const c of g.co) for (const l of [c.l, ...c.hist.map((h: { l: object }) => h.l)]) l.central ??= 0; g.sede ??= g.ciudad; g.abiertas ??= [g.ciudad]; g.plazas ??= {}; g.credito ??= null; g.logo ??= null; const antes = !g.rh.creados; g.rh = { ...sinCasos(), ...g.rh }; for (const c of g.rh.casos) if (g.dia - c.dia >= PLAZO) c.dia = g.dia; if (antes) for (const p of g.rh.abiertos) if (!g.rh.ej[p]) buscar(g, p); g.modo ??= 'intermedio'; g.omitidos ??= {}; g.merma ??= 0; g.bitacora ??= bitacoraNueva(g.dia); for (const e of g.emp) e.ci ??= g.ciudad; crearPlazas(g); sinRepetir(g); soltarRetratos(g); ordenarAuditoria(g); unirComercial(g); completarAux(g); ordenarOficina(g); ordenarAmor(g); sinSupervisorEnOficina(g); mudarDueno(g); abrirPuestos(g); recuperar(g); if (g.hechas.includes('meta')) { g.hechas = g.hechas.filter((h: string) => h !== 'meta'); g.gano = false } for (const m of [g.mkt, ...Object.values(g.plazas).map((p: any) => p.mkt)]) for (const p of CONSUMO) m[p.id] ??= { d: 0, v: [0, 0], pm: p.ref * g.pl }; if (g.mision && !misionDe(g)) delete g.mision; if (!g.mision) g.rango ??= rangoDe(patrimonioReal(g)); return g }
const abre = (k: string): Estado | null => { try { const g = JSON.parse(localStorage.getItem(k) || 'null'); return g?.v === 2 ? arreglar(g) : null } catch { return null } }
export const cargar = () => abre(K)
export const cargarMision = () => { const g = abre(KM); return g?.mision && !g.mision.fin ? g : null }
export const cargarClase = () => { const g = abre(KC); return g?.clase ? g : null }
/** Cuántas veces se ha empezado una actividad en este dispositivo. */
export const otroIntento = (id: string) => { const a = lee<Record<string, number>>(KI, {}), n = (a[id] ?? 0) + 1; pon(KI, { ...a, [id]: n }); return n }
export const borrar = (g?: Estado) => { try { localStorage.removeItem(g ? lugar(g) : K) } catch { /* sin almacenamiento */ } }
/** Partida de las reglas anteriores: no es compatible, pero no se borra sin permiso. */
const VIEJA = 'emporio.partida.v1'
export const hayVieja = () => { try { return !!localStorage.getItem(VIEJA) } catch { return false } }
export const borrarVieja = () => { try { localStorage.removeItem(VIEJA) } catch { /* sin almacenamiento */ } }

import { sinRepetir } from '../motor/rh'
import { crearPlazas, type Estado } from '../motor/motor'
import { CONSUMO } from '../motor/datos'
import { PLAZO } from '../motor/conflictos'
import { recuperar } from '../motor/perfil'
import { buscar, duenoNuevo, sinCasos } from '../motor/rh'
const nf = (d: number) => new Intl.NumberFormat('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d })
export const plata = (v: number) => { const a = Math.abs(v), s = v < 0 && a >= 0.5 ? '−$' : '$'; return s + (a >= 1e7 ? nf(1).format(a / 1e6) + ' M' : a >= 1e6 ? nf(2).format(a / 1e6) + ' M' : nf(0).format(a)) }
export const corta = (v: number) => { const a = Math.abs(v), s = v < 0 && a >= 0.5 ? '−$' : '$'; return s + (a >= 1e6 ? nf(1).format(a / 1e6) + ' M' : a >= 1e4 ? nf(0).format(a / 1e3) + ' mil' : nf(0).format(a)) }
export const precio = (v: number) => '$' + nf(v >= 100 ? 0 : 2).format(v)
export const num = (v: number) => nf(v > 0 && v < 10 ? 1 : 0).format(v)
export const pct = (v: number) => new Intl.NumberFormat('es-MX', { maximumFractionDigits: v < 0.1 ? 1 : 0 }).format(v * 100) + '\u00a0%'
const K = 'emporio.partida.v2'
export const guardar = (g: Estado) => { try { localStorage.setItem(K, JSON.stringify(g)); return true } catch { return false } }
/** Pone al día una partida guardada con una versión anterior del juego. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const arreglar = (g: any): Estado => { g.rh.dir = { ...duenoNuevo('', 0), ...g.rh.dir }; for (const c of g.co) for (const l of [c.l, ...c.hist.map((h: { l: object }) => h.l)]) l.central ??= 0; g.sede ??= g.ciudad; g.abiertas ??= [g.ciudad]; g.plazas ??= {}; g.credito ??= null; g.logo ??= null; const antes = !g.rh.creados; g.rh = { ...sinCasos(), ...g.rh }; for (const c of g.rh.casos) if (g.dia - c.dia >= PLAZO) c.dia = g.dia; if (antes) for (const p of g.rh.abiertos) if (!g.rh.ej[p]) buscar(g, p); g.modo ??= 'intermedio'; g.omitidos ??= {}; g.merma ??= 0; for (const e of g.emp) e.ci ??= g.ciudad; crearPlazas(g); sinRepetir(g); recuperar(g); if (g.hechas.includes('meta')) { g.hechas = g.hechas.filter((h: string) => h !== 'meta'); g.gano = false } for (const p of CONSUMO) g.mkt[p.id] ??= { d: 0, v: [0, 0], pm: p.ref * g.pl }; return g }
export const cargar = (): Estado | null => { try { const g = JSON.parse(localStorage.getItem(K) || 'null'); return g?.v === 2 ? arreglar(g) : null } catch { return null } }
export const borrar = () => { try { localStorage.removeItem(K) } catch { /* sin almacenamiento */ } }
/** Partida de las reglas anteriores: no es compatible, pero no se borra sin permiso. */
const VIEJA = 'emporio.partida.v1'
export const hayVieja = () => { try { return !!localStorage.getItem(VIEJA) } catch { return false } }
export const borrarVieja = () => { try { localStorage.removeItem(VIEJA) } catch { /* sin almacenamiento */ } }

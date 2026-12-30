import { avisar, type Estado } from '../motor/motor'
import { equipoNuevo } from '../motor/rh'
const nf = (d: number) => new Intl.NumberFormat('es-MX', { minimumFractionDigits: d, maximumFractionDigits: d })
export const plata = (v: number) => { const a = Math.abs(v), s = v < 0 && a >= 0.5 ? '−$' : '$'; return s + (a >= 1e7 ? nf(1).format(a / 1e6) + ' M' : a >= 1e6 ? nf(2).format(a / 1e6) + ' M' : nf(0).format(a)) }
export const corta = (v: number) => { const a = Math.abs(v), s = v < 0 && a >= 0.5 ? '−$' : '$'; return s + (a >= 1e6 ? nf(1).format(a / 1e6) + ' M' : a >= 1e4 ? nf(0).format(a / 1e3) + ' mil' : nf(0).format(a)) }
export const precio = (v: number) => '$' + nf(v >= 100 ? 0 : 2).format(v)
export const num = (v: number) => nf(v > 0 && v < 10 ? 1 : 0).format(v)
export const pct = (v: number) => new Intl.NumberFormat('es-MX', { maximumFractionDigits: v < 0.1 ? 1 : 0 }).format(v * 100) + '\u00a0%'
// Las partidas de la primera versión pasan a la ciudad nueva equivalente.
const ANTES: Record<string, string> = { cdmx: 'merida', lima: 'campeche', bogota: 'villahermosa', baires: 'cancun' }
function convertir(g: Estado) {
  if (ANTES[g.ciudad]) { g.ciudad = ANTES[g.ciudad]; if (g.ciudad === 'merida') for (const c of g.mapa) if (c.t === 'agua') c.t = 'selva' }
  if (!g.rh) { // partidas anteriores a Recursos humanos
    g.rh = equipoNuevo('Dirección general', 0)
    for (const c of g.co) for (const l of [c.l, ...c.hist.map(h => h.l)]) l.ejecutivos ??= 0
    avisar(g, 'Nuevo: elige tu nombre y tu retrato en Equipo, y contrata a tus ejecutivos.', 'info')
  }
  return g
}
const K = 'emporio.partida.v1'
export const guardar = (g: Estado) => { try { localStorage.setItem(K, JSON.stringify(g)); return true } catch { return false } }
export const cargar = (): Estado | null => { try { const g = JSON.parse(localStorage.getItem(K) || 'null'); return g?.v === 1 ? convertir(g) : null } catch { return null } }

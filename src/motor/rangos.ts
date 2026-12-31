// Rangos del juego libre y mejores marcas.
import * as M from './motor'
import type { Estado } from './motor'

/** Patrimonio en pesos del primer día (sin inflación) para cada rango. */
export const RANGOS = [
  { nombre: 'Changarrero', desde: -Infinity }, { nombre: 'Comerciante', desde: 2e6 }, { nombre: 'Empresario', desde: 1e7 },
  { nombre: 'Magnate del sureste', desde: 1e8 }, { nombre: 'Titán', desde: 5e8 }, { nombre: 'Leyenda', desde: 1e9 },
]
export const patrimonioReal = (g: Estado) => M.balance(g, 0).patrimonio / g.pl
export const rangoDe = (v: number) => RANGOS.reduce((a, r, i) => (v >= r.desde ? i : a), 0)
/** El rango más alto alcanzado se conserva aunque después baje el patrimonio. */
export function revisar(g: Estado) {
  if (g.mision || g.clase) return
  const n = rangoDe(patrimonioReal(g)); if (g.rango === undefined) { g.rango = n; return }
  if (n > g.rango) { g.rango = n; M.avisar(g, `Subiste de rango: ahora eres ${RANGOS[n].nombre}.`, 'bien') }
}

export interface Marca { v: number; quien: string }
export type Clave = 'patrimonio' | 'tiendas' | 'mes' | 'anos'
export type Records = Partial<Record<Clave, Marca>>
export const RECORDS: { id: Clave; txt: string }[] = [
  { id: 'patrimonio', txt: 'Mayor patrimonio, sin inflación' }, { id: 'tiendas', txt: 'Más tiendas abiertas' },
  { id: 'mes', txt: 'Mejor utilidad en un mes' }, { id: 'anos', txt: 'Años completos sin quebrar' },
]
export function medir(g: Estado): Record<Clave, number> {
  return { patrimonio: Math.round(patrimonioReal(g)), tiendas: M.tiendasDe(g, 0).length, mes: Math.round(Math.max(0, ...g.co[0].hist.map(h => h.neta))), anos: Math.floor(g.dia / 360) }
}
/** Une las marcas guardadas con las de esta partida. Las misiones no cuentan. */
export function superar(r: Records, g: Estado): Records {
  if (g.mision || g.clase) return r
  const m = medir(g), n = { ...r }
  for (const { id } of RECORDS) if (m[id] > (n[id]?.v ?? 0)) n[id] = { v: m[id], quien: g.co[0].nombre }
  return n
}

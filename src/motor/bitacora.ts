// Registro de decisiones del jugador, para revisar después qué hizo y qué pasó con su utilidad.
import type { Estado } from './motor'

export type Ramo = 'Crecimiento' | 'Finanzas' | 'Personal' | 'Operación' | 'Precios'
/** `k` junta decisiones iguales del mismo mes; `n` cuántas fueron y `m` su monto. */
export interface Decision { dia: number; ramo: Ramo; k: string; txt: string; n: number; m: number }
export interface Bitacora { /** día en que empezó el registro */ desde: number; d: Decision[] }
const TOPE = 400
export const pesos = (v: number) => (v < 0 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString('es-MX')
export const nueva = (dia = 0): Bitacora => ({ desde: dia, d: [] })
/** Anota una decisión. Si ya hay una igual este mes, las suma en un solo renglón. */
export function anotar(g: Estado, ramo: Ramo, k: string, m: number, txt: (n: number, m: number) => string) {
  const b = (g.bitacora ??= nueva(g.dia)), mes = Math.floor(g.dia / 30), q = b.d.find(x => x.k === k && Math.floor(x.dia / 30) === mes)
  if (q) { q.n++; q.m += m; q.txt = txt(q.n, q.m); return }
  b.d.push({ dia: g.dia, ramo, k, txt: txt(1, m), n: 1, m })
  if (b.d.length > TOPE) { const j = b.d.findIndex(q => q.ramo === 'Precios' || q.ramo === 'Operación'); b.d.splice(j < 0 ? 0 : j, 1) }
}
/** Utilidad mensual promedio de los 3 meses cerrados antes y los 3 meses completos después. */
export function efecto(g: Estado, d: Decision): { antes: number; despues: number } | null {
  const mes = Math.floor(d.dia / 30), h = g.co[0].hist, de = (a: number, b: number) => { const l = h.filter(m => m.mes >= a && m.mes <= b && m.l.ventas > 0); return l.length === 3 ? l.reduce((s, m) => s + m.neta, 0) / 3 : null }
  const antes = de(mes - 2, mes), despues = de(mes + 2, mes + 4); return antes === null || despues === null ? null : { antes, despues }
}
const PESO: Record<Ramo, number> = { Crecimiento: 4, Finanzas: 3, Personal: 2, Precios: 1, Operación: 1 }
/** Las más importantes, en orden de fecha. */
export function clave(g: Estado, tope: number): Decision[] {
  const l = g.bitacora?.d ?? []; if (l.length <= tope) return l
  const peso = (d: Decision) => { const e = efecto(g, d); return PESO[d.ramo] + (e ? Math.min(2, Math.abs(e.despues - e.antes) / (Math.abs(e.antes) + 1000)) : 0) }
  const si = new Set(l.map((d, i) => [peso(d), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, tope).map(x => x[1])); return l.filter((_, i) => si.has(i))
}

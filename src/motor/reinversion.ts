// Reinvertir en lo que ya tienes: capacitación, tecnología, energía solar, imagen y bienestar.
import type { Empresa, Estado } from './motor'
import { invertir } from './motor'
import * as R from './rh'
import { anotar, pesos } from './bitacora'

export type Mejora = 'capacitacion' | 'tecnologia' | 'imagen' | 'solar' | 'bienestar'
/** `n`: a cuántas personas o locales alcanzó; si creces, rinde menos hasta ampliarla. */
export interface Hecha { dia: number; n: number }
interface Efecto { merma: number; op: number; central: number; atrae: number; conflictos: number; renuncias: number; clima: number }
const NADA: Efecto = { merma: 1, op: 1, central: 1, atrae: 1, conflictos: 1, renuncias: 1, clima: 0 }
export const MEJORAS: Record<Mejora, { nombre: string; texto: string; por: 'gente' | 'local' | 'tienda'; costo: number; dias: number; ef: Partial<Efecto> }> = {
  capacitacion: { nombre: 'Capacitación al personal', texto: 'Mejora las habilidades de todos, reduce mermas y conflictos, y atrae más clientes.', por: 'gente', costo: 3500, dias: 360, ef: { merma: 0.88, atrae: 1.02, conflictos: 0.75 } },
  tecnologia: { nombre: 'Tecnología', texto: 'Punto de venta, cámaras y control de inventario: bajan los gastos y los robos, y mejora el clima laboral.', por: 'local', costo: 28_000, dias: 1080, ef: { merma: 0.8, op: 0.96, central: 0.92, clima: 3 } },
  imagen: { nombre: 'Remodelar tus tiendas', texto: 'Pintura, letreros, luz y exhibidores nuevos: entran más clientes.', por: 'tienda', costo: 30_000, dias: 720, ef: { atrae: 1.03 } },
  solar: { nombre: 'Paneles solares', texto: 'Bajan el recibo de luz de todos tus negocios durante ocho años.', por: 'local', costo: 45_000, dias: 2880, ef: { op: 0.88 } },
  bienestar: { nombre: 'Bienestar del personal', texto: 'Comedor, uniformes, apoyo escolar y seguro médico básico: mejora el clima y renuncia menos gente.', por: 'gente', costo: 2500, dias: 360, ef: { clima: 4, renuncias: 0.8, conflictos: 0.9 } },
}
export const TODAS = Object.keys(MEJORAS) as Mejora[]
const peso = (e: Empresa) => (e.sup ? 5 : e.tipo === 'fabrica' ? 6 : e.tipo === 'cedis' ? 3 : 1)
const locales = (g: Estado, k: Mejora) => g.emp.filter(e => e.co === 0 && (MEJORAS[k].por === 'local' || e.tipo === 'tienda'))
const tamano = (g: Estado, k: Mejora) => (MEJORAS[k].por === 'gente' ? R.plantillaTotal(g) - 1 : locales(g, k).reduce((a, e) => a + peso(e), 0))
/** Días que le quedan; 0 si no está hecha o ya venció. */
export const queda = (g: Estado, k: Mejora) => { const h = g.reinv?.[k]; return h ? Math.max(0, h.dia + MEJORAS[k].dias - g.dia) : 0 }
/** De 0 a 1: a qué parte de la compañía alcanza hoy. */
export const alcance = (g: Estado, k: Mejora) => (queda(g, k) ? Math.min(1, g.reinv![k]!.n / Math.max(1, tamano(g, k))) : 0)
export function efectos(g: Estado): Efecto {
  const r = { ...NADA }; if (!g.reinv) return r
  for (const k of TODAS) { const a = alcance(g, k), ef = MEJORAS[k].ef; if (a) for (const c of Object.keys(ef) as (keyof Efecto)[]) { if (c === 'clima') r.clima += ef.clima! * a; else r[c] *= 1 + (ef[c]! - 1) * a } }
  if (R.pesoDueno(g) > 0) r.clima = 0
  return r
}
/** Qué se puede hacer hoy: empezar, renovar cuando está por vencer o ampliar si creciste. */
export function propuesta(g: Estado, k: Mejora): { tipo: 'nueva' | 'renovar' | 'ampliar'; n: number; costo: number } | null {
  const t = tamano(g, k), m = MEJORAS[k], q = queda(g, k); if (t < 1) return null
  const de = (tipo: 'nueva' | 'renovar' | 'ampliar', n: number) => ({ tipo, n, costo: Math.round((n * m.costo * g.pl) / 100) * 100 })
  if (!q) return de('nueva', t)
  if (q < m.dias / 4) return de('renovar', t)
  const falta = t - g.reinv![k]!.n; return falta >= 1 ? de('ampliar', falta) : null
}
/** Lo que dejaría al mes con tus números del último año; nulo si no se mide en pesos o aún no hay ventas. */
export function beneficio(g: Estado, k: Mejora): number | null {
  const h = g.co[0].hist.filter(m => m.l.ventas > 0).slice(-12), ef = { ...NADA, ...MEJORAS[k].ef }; if (!h.length || k === 'bienestar') return null
  const s = h.reduce((a, m) => { const x = m.merma ?? 0; return a + (m.l.ventas - m.l.costo) * (ef.atrae - 1) + x * (1 - ef.merma) + Math.max(0, m.l.operacion - x) * (1 - ef.op) + m.l.central * (1 - ef.central) }, 0)
  return Math.max(0, s / h.length)
}
export function hacer(g: Estado, k: Mejora) {
  const p = propuesta(g, k), m = MEJORAS[k], c = g.co[0]; if (!p || c.caja < p.costo) return false
  const t = tamano(g, k), r = (g.reinv ??= {})
  if (k === 'tecnologia' || k === 'solar') for (const e of locales(g, k)) invertir(g, e, (p.costo * peso(e)) / t)
  else if (k === 'imagen') { c.caja -= p.costo; c.l.publicidad += p.costo } else R.gasto(g, p.costo)
  if (k === 'capacitacion') { const v = p.n / t; for (const q of [...g.rh.gente, ...R.auxiliares(g)]) q.hab = Math.max(q.hab, Math.min(90, q.hab + 5 * v)); for (const e of Object.values(g.rh.ej)) if (e) e.hab = Math.max(e.hab, Math.min(R.HAB_MAX, e.hab + 2 * v)) }
  r[k] = p.tipo === 'ampliar' ? { dia: r[k]!.dia, n: t } : { dia: g.dia, n: t }
  anotar(g, 'Crecimiento', `re:${k}`, p.costo, (_, v) => `Reinversión en ${m.nombre.toLowerCase()}, ${pesos(v)}`); return true
}

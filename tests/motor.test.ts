import { describe, expect, it } from 'vitest'
import * as M from '../src/motor/motor'
import { CIUDADES, CONSUMO, P } from '../src/motor/datos'

const cuadra = (g: M.Estado) => { for (const c of g.co) { const b = M.balance(g, c.id); expect(Math.abs(b.activos - b.deuda - b.capital - b.retenidas)).toBeLessThan(1) } }
const lote = (g: M.Estado, t: any) => { let r: any, best = 1e9; for (let y = 0; y < M.N; y++) for (let x = 0; x < M.N; x++) if (M.permitido(g, t, x, y) && M.dist({ x, y }, M.CENTRO) < best) { best = M.dist({ x, y }, M.CENTRO); r = { x, y } } return r }
const abrir = (g: M.Estado, t: any, ps: string[]) => { const s = lote(g, t); return M.construir(g, 0, t, s.x, s.y, ps)! }
const correr = (g: M.Estado, n: number) => { for (let i = 0; i < n; i++) M.dia(g) }

describe('contabilidad', () => {
  it('el balance cuadra durante 10 años en todas las ciudades, con ambos jugando', () => {
    for (const c of CIUDADES) {
      const g = M.nuevaPartida(c.id, 'X', 7)
      for (let m = 0; m < 120; m++) { correr(g, 30); cuadra(g); M.rival(g, 0); cuadra(g) }
      for (const e of g.emp) for (const u of e.u) if (u) { expect(Number.isFinite(u.precio + u.s.q + u.s.c)).toBe(true); expect(u.s.q).toBeGreaterThanOrEqual(0) }
    }
  })
  it('el flujo de caja explica el cambio en caja', () => {
    const g = M.nuevaPartida('merida', 'X', 3); abrir(g, 'tienda', ['pan', 'jeans']); M.prestamo(g, 0, 200000); correr(g, 90)
    M.venderEmpresa(g, g.emp.find(e => e.co === 0)!); correr(g, 30)
    for (const h of g.co[0].hist) {
      const op = h.neta + h.l.depreciacion - h.dInv
      if (h.mes < 4) expect(op - h.capex + h.dDeuda).toBeCloseTo(h.dCaja, 0)
    }
    cuadra(g)
  })
})
describe('cadena de suministro', () => {
  it('granja → fábrica → tienda usa mercancía propia y baja el costo', () => {
    const g = M.nuevaPartida('campeche', 'X', 5); g.co[0].caja = g.co[0].capital = 9e6; g.co[0].cajaIni = 9e6
    const t = abrir(g, 'tienda', ['queso']); correr(g, 60); const antes = t.u[1]!.s.c
    const f = abrir(g, 'fabrica', ['queso']); const gr = abrir(g, 'granja', ['leche']); correr(g, 120)
    expect(f.u[7]!.sal).toBeGreaterThan(0); expect(gr.u[3]!.sal).toBeGreaterThan(0)
    expect(t.u[1]!.s.c).toBeLessThan(antes * 0.8); expect(t.u[1]!.s.ql).toBeGreaterThan(45); cuadra(g)
  })
  it('todas las plantillas quedan bien conectadas', () => {
    const g = M.nuevaPartida('campeche', 'X', 5); g.co[0].caja = 1e9
    for (const p of CONSUMO) { const f = abrir(g, 'fabrica', [p.id]); f.u.forEach((_, i) => expect(M.problema(f, i)).toBeNull()) }
    const t = abrir(g, 'tienda', ['pan', 'cafe', 'bolso']); t.u.forEach((_, i) => expect(M.problema(t, i)).toBeNull())
    const c = abrir(g, 'granja', ['trigo', 'leche']); c.u.forEach((_, i) => expect(M.problema(c, i)).toBeNull())
  })
})
describe('mercado', () => {
  it('subir el precio reduce las ventas', () => {
    const v = (k: number) => { const g = M.nuevaPartida('campeche', 'X', 5); const t = abrir(g, 'tienda', ['cafe']); t.u[1]!.precio *= k; correr(g, 25); return t.u[1]!.sal }
    expect(v(1.3)).toBeLessThan(v(1) * 0.7)
  })
  it('una partida guardada continúa igual', () => {
    const a = M.nuevaPartida('villahermosa', 'X', 9); abrir(a, 'tienda', ['pan']); correr(a, 100)
    const b = JSON.parse(JSON.stringify(a)); correr(a, 200); correr(b, 200); expect(JSON.stringify(b)).toBe(JSON.stringify(a))
  })
})

import { describe, expect, it } from 'vitest'
import { administrar } from './bot'
import * as C from '../src/motor/conflictos'
import * as GU from '../src/motor/gustos'
import * as M from '../src/motor/motor'
import * as P from '../src/motor/posada'
import * as R from '../src/motor/rh'
import * as RE from '../src/motor/reinversion'
import { arreglar } from '../src/ui/util'

const base = (() => { const g = M.nuevaPartida('merida', 'x', 7, 'X', 0, 1); for (let d = 0; d < 900; d++) { if (d % 15 === 0) administrar(g, false); M.dia(g); C.atender(g) } return JSON.stringify(g) })()
const copia = () => JSON.parse(base) as M.Estado
const cuadra = (g: M.Estado) => { const b = M.balance(g, 0); return Math.abs(b.patrimonio - b.capital - b.retenidas) }

describe('fin de año', () => {
  const dic = (f: P.Festejo) => { const g = copia(); g.posada = { ano: 2 }; g.co[0].caja = 1e6; g.rh.clima = 50; const caja = g.co[0].caja, k = P.costo(g, f); expect(P.festejar(g, f)).toBeTruthy(); expect(caja - g.co[0].caja).toBeCloseTo(k); return g.rh.clima }
  it('la posada mejora más que el bono y no hacer nada lo baja', () => { const a = dic('posada'), b = dic('bono'), c = dic('nada'); expect(a).toBeGreaterThan(b); expect(b).toBeGreaterThan(50); expect(c).toBeLessThan(50) })
  it('pregunta en diciembre desde dos empleados, una vez, y si no decides cuenta como nada', () => {
    const g = copia(); delete g.posada; while (g.dia % 360 !== 331) M.dia(g); expect(P.invitados(g)).toBeGreaterThanOrEqual(2); expect(P.pendiente(g)).toBe(true)
    while (g.dia % 360 !== 356) M.dia(g); expect(g.posada!.hecho).toBe('nada'); expect(P.festejar(g, 'posada')).toBeNull()
    const s = copia(); delete s.posada; s.rh.gente.length = 1; s.rh.reponer = false; while (s.dia % 360 !== 330) M.dia(s); s.rh.gente.length = Math.min(1, s.rh.gente.length); M.dia(s); expect(s.posada).toBeUndefined()
  })
  it('no alcanza si falta caja, y no tapa las relaciones del dueño', () => {
    const g = copia(); g.posada = { ano: 2 }; g.co[0].caja = 10; expect(P.festejar(g, 'posada')).toBeNull(); expect(P.pendiente(g)).toBe(true)
    g.co[0].caja = 1e6; g.rh.gente[0].lazo = { dia: g.dia } as never; if (R.pesoDueno(g) > 0) { const c = g.rh.clima; P.festejar(g, 'posada'); expect(g.rh.clima).toBe(c) }
  })
})
it('el video de la posada depende de cuántos son', () => { expect([2, 9, 10, 50].map(n => P.video(n).archivo.slice(9, 14))).toEqual(['chica', 'chica', 'grand', 'grand']) })
describe('reinversión', () => {
  it('cada mejora cambia lo que promete, vence y las cuentas cuadran', () => {
    for (const k of RE.TODAS) {
      const g = copia(); g.co[0].caja += 5e6; g.co[0].capital += 5e6; const antes = R.efectos(g, 0), meta = R.climaMeta(g), q = g.rh.gente[0], hab = q.hab, d0 = cuadra(g), ef = RE.MEJORAS[k].ef
      expect(RE.hacer(g, k)).toBe(true); expect(cuadra(g)).toBeCloseTo(d0, 0); const x = R.efectos(g, 0)
      if (ef.merma) expect(x.merma).toBeLessThan(antes.merma); if (ef.op) expect(x.op).toBeLessThan(antes.op); if (ef.atrae) expect(x.atrae).toBeGreaterThan(antes.atrae); if (ef.clima) expect(R.climaMeta(g)).toBeGreaterThanOrEqual(meta)
      if (k === 'capacitacion') expect(q.hab).toBeGreaterThan(hab)
      expect(RE.hacer(g, k)).toBe(false); g.dia += RE.MEJORAS[k].dias; expect(RE.alcance(g, k)).toBe(0); expect(RE.propuesta(g, k)!.tipo).toBe('nueva')
    }
  })
  it('al crecer alcanza a menos gente y ampliar cuesta solo la diferencia', () => {
    const g = copia(); g.co[0].caja = 1e7; RE.hacer(g, 'capacitacion'); const n = g.rh.gente.length; g.rh.gente.push(...JSON.parse(JSON.stringify(g.rh.gente))); expect(RE.alcance(g, 'capacitacion')).toBeLessThan(0.75)
    const p = RE.propuesta(g, 'capacitacion')!; expect(p.tipo).toBe('ampliar'); expect(p.n).toBe(n); RE.hacer(g, 'capacitacion'); expect(RE.alcance(g, 'capacitacion')).toBe(1)
  })
})
describe('deseos personales', () => {
  it('salen de tus ahorros y luego de utilidades, con impuesto y cuentas cuadradas', () => {
    const g = copia(), c = g.co[0]; g.rh.dir.ahorro = 20_000; g.rh.dir.estres = 70; c.caja += 3e6; c.retenidas += 3e6; const d0 = cuadra(g), caja = c.caja, p = GU.pago(g, 'vehiculo')
    expect(p.ahorro).toBe(20_000); expect(p.retiro * 0.9).toBeCloseTo(p.precio - 20_000, 0); expect(GU.darse(g, 'vehiculo')).toBeTruthy()
    expect(caja - c.caja).toBeCloseTo(p.retiro, 0); expect(cuadra(g)).toBeCloseTo(d0, 0); expect(g.rh.dir.ahorro).toBeCloseTo(0, 0); expect(g.rh.dir.estres!).toBeLessThan(70); expect(GU.darse(g, 'vehiculo')).toBeNull()
    const b = GU.bienes(g)[0], v = b.valor; expect(v).toBeLessThan(b.costo); GU.cerrarMes(g); expect(b.valor).toBeLessThan(v); const e = GU.alVender(b); expect(GU.vender(g, b)).toBeCloseTo(e); expect(g.rh.dir.ahorro).toBeCloseTo(e); expect(GU.bienes(g)).toHaveLength(0)
  })
  it('con socio, su parte también sale', () => { const g = copia(), c = g.co[0]; c.caja += 3e6; c.retenidas += 3e6; g.rh.dir.ahorro = 0; g.soc.socio = { nombre: 'S', pct: 0.3, puso: 1, desde: 0, recibido: 0 }; const p = GU.pago(g, 'viaje'); GU.darse(g, 'viaje'); expect(g.soc.socio.recibido).toBeCloseTo(p.retiro * 0.3); expect(p.precio).toBeCloseTo(p.retiro * 0.7 * 0.9) })
  it('avisa cuando te sobra, no insiste, y a la gente mal pagada le molesta', () => {
    const g = copia(), c = g.co[0]; g.rh.dir.ahorro = 0; c.retenidas = -1e6; expect(GU.aviso(g)).toBeNull(); g.rh.dir.ahorro = 200_000; expect(GU.aviso(g)).toBe('viaje'); GU.visto(g, 'viaje'); expect(GU.aviso(g)).toBeNull(); g.dia += 91; expect(GU.aviso(g)).toBeNull(); g.rh.dir.ahorro = 4e5; expect(GU.aviso(g)).toBe('hogar')
    for (const q of g.rh.gente) q.sueldo *= 0.8; const k = g.rh.clima; expect(GU.ofende(g)).toBe(true); GU.darse(g, 'viaje'); expect(g.rh.clima).toBeLessThan(k)
  })
  it('una partida anterior sigue sin nada de esto', () => { const g = copia(); delete g.posada; delete g.reinv; delete g.rh.dir.gustos; const h = arreglar(JSON.parse(JSON.stringify(g)))!; for (let d = 0; d < 400; d++) M.dia(h); expect(GU.bienes(h)).toEqual([]); expect(Number.isFinite(h.co[0].caja)).toBe(true) })
})

import { camino, Escena, type Quien } from '../src/ui/andar'
import * as LU from '../src/ui/lugares'
import { pisos, reparteOficina } from '../src/ui/Oficina'
import { rotular } from '../src/ui/rotulo'
import { compradores, jefeEn, reparte, reparteSuper } from '../src/ui/Interior'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { marcha, Planta, reparteCedis, reparteFabrica, reparteGranja, reparteTaller, tuLugar } from '../src/ui/Planta'
import { guia } from '../src/ui/guia'
import * as IND from '../src/motor/industrial'
import * as CL from '../src/motor/clase'
import { ancho, codigos, renglones } from '../src/ui/pdf'
import { claveDe, hayReporte, reporte } from '../src/ui/hojas'
import * as BI from '../src/motor/bitacora'
import { aCodigo, aTexto, deTexto, nombreArchivo } from '../src/ui/formato'
import { describe, expect, it } from 'vitest'
import * as M from '../src/motor/motor'
import * as AM from '../src/motor/amor'
import * as AS from '../src/motor/ascensos'
import * as PL from '../src/motor/planes'
import * as SE from '../src/motor/seleccion'
import { Ficha } from '../src/ui/Equipo'
import * as CP from '../src/motor/cambios'
import * as R from '../src/motor/rh'
import * as D from '../src/motor/datos'
import * as S from '../src/motor/socios'
import * as A from '../src/motor/asesor'
import * as I from '../src/motor/incidentes'
import * as E from '../src/motor/estres'
import * as L from '../src/motor/romances'
import * as B from '../src/motor/bolsa'
import * as COR from '../src/motor/corporativo'
import * as Pf from '../src/motor/perfil'
import * as C from '../src/motor/conflictos'
import * as CT from '../src/motor/control'
import * as EST from '../src/motor/estudio'
import * as CA from '../src/motor/campana'
import * as RG from '../src/motor/rangos'
import { administrar, administrarRed, jugar, obedecer } from './bot'
import { arreglar } from '../src/ui/util'
import { CIUDADES, CONSUMO, EN_FABRICA, EN_GRANJA, EN_SUPER, EN_TALLER, EN_TIENDA, FABRICAS, P, proceso, SUPER } from '../src/motor/datos'

const DIBUJOS = Object.keys(import.meta.glob('../src/interior/*.webp'))
const cuadra = (g: M.Estado) => { for (const c of g.co) { const b = M.balance(g, c.id); expect(Math.abs(b.activos - b.deuda - b.capital - b.retenidas)).toBeLessThan(1) } }
const lote = (g: M.Estado, t: any) => { let r: any, best = 1e9; for (let y = 0; y < M.N; y++) for (let x = 0; x < M.N; x++) if (M.permitido(g, t, x, y) && M.dist({ x, y }, M.CENTRO) < best) { best = M.dist({ x, y }, M.CENTRO); r = { x, y } } return r }
/** Abre sin importar dinero ni requisitos, con el personal necesario. */
const abrir = (g: M.Estado, t: any, ps: string[]) => {
  const s = lote(g, t), c = g.co[0], antes = c.caja; c.caja = 1e9
  const falsas = t === 'tienda' ? [] : Array.from({ length: 10 }, () => ({ co: 0, tipo: 'tienda', ci: g.ciudad, hist: [1, 1, 1], u: [], x: -1, y: -1 }) as any); if (t === 'fabrica') falsas.push({ co: 0, tipo: 'fabrica', nombre: '', ci: g.ciudad, suelo: 0, obra: 0, dep: 0, hist: [], u: [{ t: 'produccion', p: ps[0], s: { q: 0, c: 0, b: 0, ql: 0 } }], x: -1, y: -1 }); if (t === 'granja') falsas.push({ co: 0, tipo: 'fabrica', ci: g.ciudad, hist: [], u: [], x: -1, y: -1 })
  g.emp.push(...falsas); const e = M.construir(g, 0, t, s.x, s.y, ps)!; g.emp = g.emp.filter(q => !falsas.includes(q))
  R.contratarVarios(g, e, t === 'tienda' ? 2 : R.necesita(g, e)); const puesto = 1e9 - c.caja; c.caja = antes; c.capital += puesto; return e
}
const correr = (g: M.Estado, n: number) => { for (let i = 0; i < n; i++) M.dia(g) }

describe('contabilidad', () => {
  // Una por ciudad: juntas rozaban el límite de tiempo.
  it.each(CIUDADES)('el balance cuadra durante 10 años en $nombre, con ambos jugando', c => {
    const g = M.nuevaPartida(c.id, 'X', 7)
    for (let m = 0; m < 120; m++) { correr(g, 30); cuadra(g); administrar(g, true); cuadra(g) }
    for (const e of g.emp) for (const u of e.u) if (u) { expect(Number.isFinite(u.precio + u.s.q + u.s.c)).toBe(true); expect(u.s.q).toBeGreaterThanOrEqual(0) }
  }, 30000)
  it('el flujo de caja explica el cambio en caja', () => {
    const g = M.nuevaPartida('merida', 'X', 3); abrir(g, 'tienda', ['pan', 'jeans']); M.prestamo(g, 0, 200000); g.co[0].cajaIni = g.co[0].caja + g.co[0].l.personal; g.co[0].capexMes = 0; g.co[0].invIni = 0; correr(g, 90)
    M.venderEmpresa(g, g.emp.find(e => e.co === 0)!); correr(g, 30)
    for (const h of g.co[0].hist) {
      const op = h.neta + h.l.depreciacion - h.dInv
      if (h.mes < 4) expect(op - h.capex + h.dDeuda + h.dSocio).toBeCloseTo(h.dCaja, 0)
    }
    cuadra(g)
  })
})
describe('cadena de suministro', () => {
  it('granja → fábrica → tienda usa mercancía propia y baja el costo', () => {
    const g = M.nuevaPartida('campeche', 'X', 5); g.co[0].caja = g.co[0].capital = 9e7
    const t = abrir(g, 'tienda', ['queso']); correr(g, 60); const antes = t.u[1]!.s.c
    const f = abrir(g, 'fabrica', ['queso']); const gr = abrir(g, 'granja', ['leche']); correr(g, 120)
    expect(f.u[7]!.sal).toBeGreaterThan(0); expect(gr.u[3]!.sal).toBeGreaterThan(0)
    expect(t.u[1]!.s.c).toBeLessThan(antes * 0.8); expect(t.u[1]!.s.ql).toBeGreaterThan(45); cuadra(g)
  })
  it('todas las plantillas quedan bien conectadas', () => {
    const g = M.nuevaPartida('campeche', 'X', 5); g.co[0].caja = g.co[0].capital = 1e9
    for (const p of EN_FABRICA) { const f = abrir(g, 'fabrica', [p.id]); f.u.forEach((_, i) => expect(M.problema(f, i)).toBeNull()) }
    const t = abrir(g, 'tienda', ['pan', 'cafe', 'bolso']); t.u.forEach((_, i) => expect(M.problema(t, i)).toBeNull())
    const c = abrir(g, 'granja', ['trigo', 'leche']); c.u.forEach((_, i) => expect(M.problema(c, i)).toBeNull())
  })
})
describe('mercado', () => {
  it('subir el precio reduce las ventas', () => {
    const v = (k: number) => { const g = M.nuevaPartida('campeche', 'X', 5); const t = abrir(g, 'tienda', ['cafe']); t.u[1]!.precio *= k; t.u[1]!.modo = 'manual'; correr(g, 60); return t.u[1]!.sal }
    expect(v(1.3)).toBeLessThan(v(1) * 0.7)
  })
  it('una partida guardada continúa igual', () => {
    const a = M.nuevaPartida('villahermosa', 'X', 9); abrir(a, 'tienda', ['pan']); correr(a, 100)
    const b = JSON.parse(JSON.stringify(a)); correr(a, 200); correr(b, 200); expect(JSON.stringify(b)).toBe(JSON.stringify(a))
  })
})
describe('recursos humanos', () => {
  it('empiezas con medio millón y sin empleados; alcanza para rentar y contratar a dos', () => {
    const g = M.nuevaPartida('merida', 'X', 5); expect(g.co[0].caja).toBe(500_000); expect(g.rh.gente).toHaveLength(0)
    const l = lote(g, 'tienda'); expect(M.permitido(g, 'tienda', l.x, l.y)).toBe(true)
    const s = M.sitio(g, 'tienda')!, e = M.construir(g, 0, 'tienda', s.x, s.y, ['pan', 'cafe', 'jeans'])!
    expect(e.rentado).toBe(true); expect(R.contratarVarios(g, e, 2)).toBe(2); expect(g.co[0].caja).toBeGreaterThan(80_000)
    for (let y = 0; y < M.N; y++) for (let x = 0; x < M.N; x++) if (!M.seRenta(g, x, y)) expect(M.construir(g, 0, 'tienda', x, y, ['pan'])).toBeNull()
  })
  it('despedir cuesta mucho más que una renuncia, y todo cuadra', () => {
    const g = M.nuevaPartida('merida', 'X', 5); const e = abrir(g, 'tienda', ['pan']); g.co[0].caja += 5e5; g.co[0].capital += 5e5; correr(g, 200)
    const q = R.enEmpresa(g, e)[0] ?? (R.contratarVarios(g, e, 1), R.enEmpresa(g, e)[0]); expect(R.indemnizacion(g, q)).toBeGreaterThan(R.finiquito(g, q) * 3)
    R.despedirEmpleado(g, q); expect(g.rh.bajas[0]).toMatchObject({ nombre: q.nombre, motivo: 'despido' }); cuadra(g)
  })
  it('con mal clima renuncia más gente', () => {
    const g = M.nuevaPartida('merida', 'X', 5); abrir(g, 'tienda', ['pan']); const q = g.rh.gente[0]
    g.rh.clima = 85; const bien = R.riesgo(g, q); g.rh.clima = 25; expect(R.riesgo(g, q)).toBeGreaterThan(bien * 5)
  })
})
describe('de taller a fábrica', () => {
  const con = (p = 'pan', ci = 'merida') => {
    const g = M.nuevaPartida(ci, 'X', 5), c = g.co[0]; c.caja += 3e7; c.capital += 3e7; c.cajaIni = c.caja
    abrir(g, 'tienda', ['refresco', p === 'camiseta' ? 'pan' : p, 'embutidos']).hist = [1, 1, 1]; const z = M.sitio(g, 'taller')!, t = M.construir(g, 0, 'taller', z.x, z.y, [p])!
    R.contratarVarios(g, t, R.necesita(g, t)); for (const u of t.u) if (u?.t === 'venta') u.modo = 'gerente'; return { g, t, s: M.sitio(g, 'fabrica', false)! }
  }
  const sano = (g: M.Estado, n: number) => { g.rh.reponer = true; for (let i = 0; i < n; i++) { g.rh.dir.estres = 30; g.rh.clima = 65; C.atender(g); M.dia(g) } }
  it('sin taller no hay fábrica, aunque sobren tiendas y dinero', () => {
    const g = M.nuevaPartida('merida', 'X', 5); for (let i = 0; i < 10; i++) abrir(g, 'tienda', ['cafe']).hist = [5, 5, 5]; g.co[0].caja = 5e7; const s = M.sitio(g, 'fabrica', false)!
    expect(M.construir(g, 0, 'fabrica', s.x, s.y, ['pan'])).toBeNull(); expect(M.requisitosFabrica(g, 'pan').some(r => r.ok)).toBe(false)
  })
  it('un taller bien llevado cumple en un año, y solo para su giro', () => {
    for (const p of ['pan', 'camiseta']) { const { g } = con(p); sano(g, 330); expect(M.requisitosFabrica(g, p).every(r => r.ok)).toBe(false); sano(g, 40); expect(M.requisitosFabrica(g, p).filter(r => !r.ok), p).toEqual([]); expect(M.requisitosFabrica(g, 'salsa').every(r => r.ok)).toBe(false) }
    const { g } = con(); sano(g, 370); expect(M.requisitosFabrica(g, 'galletas').every(r => r.ok)).toBe(true)
  }, 20000)
  it('se muda con su gente, sin liquidar a nadie, y el balance cuadra', () => {
    for (const parte of [0, 0.5]) {
      const { g, t, s } = con(); sano(g, 370); const ids = R.enEmpresa(g, t).map(q => q.id), q = M.cotizarFabrica(g, s.x, s.y, 'pan', parte), c = g.co[0], antes = c.caja, pers = c.l.personal, e = M.abrirFabrica(g, s.x, s.y, 'pan', parte)!
      expect(e.tipo).toBe('fabrica'); expect(g.emp).not.toContain(t); expect(R.enEmpresa(g, e).map(z => z.id)).toEqual(ids); expect(c.l.personal).toBe(pers); expect(Math.abs(antes - c.caja - q.contado)).toBeLessThan(2); cuadra(g)
      expect(g.obras?.length ?? 0).toBe(parte ? 1 : 0); if (parte) expect(g.obras![0].saldo).toBeLessThanOrEqual(q.total * 0.5)
      R.contratarVarios(g, e, R.necesita(g, e) - ids.length); sano(g, 300); cuadra(g); expect(e.hist.slice(-3).reduce((a, v) => a + v, 0)).toBeGreaterThan(0); if (parte) expect(g.obras![0].saldo).toBeLessThan(q.credito)
      // Con el giro dominado, la segunda ya no pide otro taller.
      c.caja += 2e7; c.capital += 2e7; const z = M.sitio(g, 'fabrica', false)!; expect(M.abrirFabrica(g, z.x, z.y, 'galletas', 0)!.nombre).toBe('Panificadora 2'); expect(M.requisitosFabrica(g, 'queso').length).toBeGreaterThan(0); cuadra(g)
    }
  }, 20000)
  it('el préstamo nunca pasa de la mitad y hay que tener para arrancar', () => {
    const { g, s } = con(); sano(g, 370); const q = M.cotizarFabrica(g, s.x, s.y, 'pan', 0.9); expect(q.credito).toBeLessThanOrEqual(q.total / 2); expect(q.credito).toBeGreaterThan(q.total * 0.49)
    const pide = q.contado + q.arranque + M.reservaBanco(g); g.co[0].caja = pide - 1; expect(M.abrirFabrica(g, s.x, s.y, 'pan', 0.5)).toBeNull(); g.co[0].caja = pide + 1; expect(M.abrirFabrica(g, s.x, s.y, 'pan', 0)).toBeNull(); expect(M.abrirFabrica(g, s.x, s.y, 'pan', 0.5)).not.toBeNull()
  })
  it('no se repite un taller en la misma ciudad y el rival no necesita uno', () => {
    const { g } = con(); const z = M.sitio(g, 'taller')!; expect(M.construir(g, 0, 'taller', z.x, z.y, ['pan'])).toBeNull(); expect(M.construir(g, 0, 'taller', z.x, z.y, ['queso'])).not.toBeNull(); expect(M.requisitos(g, 1, 'fabrica', false)).toHaveLength(2)
  })
})
describe('empezar con un taller', () => {
  const abre = (ci: string, p: string, propio = 1, z = 7) => { const g = M.nuevaPartida(ci, 'X', z, 'X', 0, propio); M.empezarTaller(g); const s = M.sitio(g, 'taller')!; return { g, t: M.construir(g, 0, 'taller', s.x, s.y, [p])! } }
  it('se puede solo si lo eliges, y el dueño cuenta como una persona', () => {
    const n = M.nuevaPartida('merida', 'X', 7), s = M.sitio(n, 'taller')!; expect(M.construir(n, 0, 'taller', s.x, s.y, ['pan'])).toBeNull(); expect(M.siguiente(n)!.id).toBe('tienda')
    for (const c of CIUDADES) for (const p of EN_TALLER) { const { g, t } = abre(c.id, p.id); expect(t, c.id + p.id).toBeTruthy(); expect(g.rh.dueno).toBe(t.id); expect(R.necesita(g, t)).toBe(1); expect(M.siguiente(g)!.id).toBe('taller'); expect(M.requisitos(g, 0, 'taller', true)).toHaveLength(1) }
    const { g, t } = abre('merida', 'pan'); const solo = R.rendimiento(g, t); expect(solo).toBeGreaterThan(0.3); R.contratarVarios(g, t, 1); expect(R.rendimiento(g, t)).toBeGreaterThan(solo); g.rh.dueno = 0; expect(R.necesita(g, t)).toBe(2)
  })
  it('bien llevado aguanta tres años fuera de Cancún, con la mitad prestada', () => {
    for (const c of ['merida', 'campeche', 'villahermosa']) for (const p of EN_TALLER) { const { g, t } = abre(c, p.id, 0.5); R.contratarVarios(g, t, 1); for (const u of t.u) if (u?.t === 'venta') u.modo = 'gerente'; g.rh.reponer = true; for (let d = 0; d < 1080; d++) { if (d % 5 === 0) E.atender(g); C.atender(g); M.dia(g) } expect(g.fin, c + ' ' + p.id).toBeNull(); expect(g.co[0].caja, c + ' ' + p.id).toBeGreaterThan(0); cuadra(g) }
  }, 20000)
  it('siguiendo los consejos abre el taller y después su primera tienda', () => {
    const g = M.nuevaPartida('merida', 'x', 7, 'X', 0, 0.5); M.empezarTaller(g); g.modo = 'aprendiz'
    const atiende = () => { for (const c of A.consejos(g)) { if (c.hacer) { if (c.hacer()) A.omitir(g, c.id); continue } const d = c.ir!; if (d.t === 'terreno') M.en(g, d.ci, () => M.construir(g, 0, d.tipo, d.x, d.y, d.ps)) } }
    atiende(); expect(g.emp.filter(e => e.co === 0).map(e => e.tipo)).toEqual(['taller']); for (let d = 0; d < 1800 && !g.fin; d++) { M.dia(g); C.atender(g); if (A.tocaConsejo(g)) atiende() }
    expect(g.fin).toBeNull(); expect(M.tiendasDe(g, 0).length).toBeGreaterThan(0)
  }, 20000)
})
describe('sueldo del dueño', () => {
  const con = (sueldo: number | null) => { const g = M.nuevaPartida('merida', 'X', 5); abrir(g, 'tienda', ['pan', 'cafe', 'jeans']); g.co[0].caja += 1e6; g.co[0].capital += 1e6; if (sueldo !== null) { g.rh.dir.auto = false; g.rh.dir.sueldo = sueldo } correr(g, 360); cuadra(g); return g }
  it('sin sueldo te desgastas y rindes menos; con el sugerido no', () => {
    const a = con(0), b = con(null); expect(a.rh.dir.energia).toBeLessThan(55); expect(b.rh.dir.energia).toBeGreaterThan(97)
    expect(R.rindeDueno(a)).toBeLessThan(R.rindeDueno(b)); expect(a.rh.dir.ahorro).toBe(0); expect(b.rh.dir.ahorro).toBeGreaterThan(50_000)
  })
  it('aportar ahorros no crea dinero y diluye al socio', () => {
    const g = con(20_000); g.soc.socio = { nombre: 'S', pct: 0.4, puso: 1, desde: 0, recibido: 0 }
    const t = g.co[0].caja + g.rh.dir.ahorro; R.aportar(g, 50_000); expect(g.co[0].caja + g.rh.dir.ahorro).toBeCloseTo(t, 4); expect(g.soc.socio.pct).toBeLessThan(0.4); cuadra(g)
    const c = g.co[0].caja; expect(R.aportar(g, 1e12)).toBeLessThan(1e6); expect(g.rh.dir.ahorro).toBe(0); expect(g.co[0].caja).toBeGreaterThan(c)
  })
  it('sin caja, el dueño no cobra', () => { const g = M.nuevaPartida('merida', 'X', 5); abrir(g, 'tienda', ['pan']); g.co[0].caja = -5e6; correr(g, 10); expect(g.rh.dir.ahorro).toBe(0) })
})
describe('primera tienda de abarrotes, según la guía', () => {
  for (const c of CIUDADES.map(c => c.id)) it(`en ${c} paga 15,000 al dueño y no quiebra`, () => {
    for (const s of [3, 8, 21]) {
      const g = M.nuevaPartida(c, 'X', s), l = M.sitio(g, 'tienda')!, e = M.construir(g, 0, 'tienda', l.x, l.y, ['refresco', 'pan', 'embutidos'])!
      R.contratarVarios(g, e, 1); g.rh.reponer = true; g.rh.dir.auto = false; g.rh.dir.sueldo = 15_000
      let min = Infinity; for (let i = 0; i < 1080; i++) { M.dia(g); C.atender(g); min = Math.min(min, g.co[0].caja) }
      const h = g.co[0].hist.slice(1, 13), m = (f: (x: M.Mes) => number) => h.reduce((a, x) => a + f(x), 0) / 12
      expect(min).toBeGreaterThan(10_000); expect(g.fin).toBeFalsy(); expect(m(x => x.neta)).toBeGreaterThan(0); expect(m(x => x.l.ejecutivos)).toBeGreaterThan(14_900)
      const ventas = m(x => x.l.ventas), margen = 1 - m(x => x.l.costo) / ventas
      expect(ventas).toBeGreaterThan(240_000); expect(ventas).toBeLessThan(380_000); expect(margen).toBeGreaterThan(0.16); expect(margen).toBeLessThan(c === 'cancun' ? 0.26 : 0.225)
      if (c === 'merida') { expect(m(x => x.l.renta)).toBeGreaterThan(5500); expect(m(x => x.l.renta)).toBeLessThan(8000); expect(m(x => x.inv)).toBeGreaterThan(115_000); expect(m(x => x.inv)).toBeLessThan(175_000) }
    }
  })
})
describe('personalidad de cada plaza', () => {
  it('cada ciudad empieza con lo que cuesta su primera tienda', () => { for (const c of CIUDADES) { const g = M.nuevaPartida(c.id, 'x', 4), l = M.sitio(g, 'tienda')!; expect(g.co[0].caja).toBe(c.capital); expect(M.costoTotal(g, 'tienda', l.x, l.y, ['pan', 'granos', 'botanas'])).toBeLessThan(c.capital * 0.72) } })
  it('sin deuda, Cancún crece antes que Mérida y Mérida antes que Campeche', () => {
    const med = (c: string) => Array.from({ length: 5 }, (_, i) => jugar(c, (i + 1) * 77, false).hitos[10] ?? 99).sort((a, b) => a - b)[2], [ca, me, cp] = ['cancun', 'merida', 'campeche'].map(med)
    expect(ca).toBeLessThan(me); expect(me).toBeLessThan(cp); expect(ca).toBeGreaterThan(3.5); expect(cp).toBeLessThan(11)
  }, 40000)
  it('un desastre quita mercancía y ventas, y el balance cuadra', () => {
    for (const c of ['cancun', 'villahermosa']) { const g = M.nuevaPartida(c, 'x', 3); for (let i = 0; i < 4; i++) abrir(g, 'tienda', ['pan', 'granos']); correr(g, 60); const d = M.demanda(g, 'pan'), inv = M.inventario(g, 0); let v = 0; for (let i = 0; i < 6 && !v; i++) v = M.desastre(g)
      expect(v).toBeGreaterThan(0); expect(M.inventario(g, 0)).toBeCloseTo(inv - v, 0); expect(M.demanda(g, 'pan')).toBeLessThan(d * 0.5); correr(g, 40); cuadra(g); expect(g.ev.some(e => e.tipo === 'desastre')).toBe(false) }
  })
  it('las cámaras bajan la merma, sobre todo en Villahermosa', () => {
    const baja = (c: string) => { const g = M.nuevaPartida(c, 'x', 3); const e = abrir(g, 'tienda', ['pan']); const a = R.merma(g, e); e.seguro = true; return a - R.merma(g, e) }
    expect(baja('campeche')).toBeGreaterThan(0); expect(baja('villahermosa')).toBeGreaterThan(baja('merida') * 2)
  })
  it('en Cancún septiembre vende casi la mitad que julio', () => { const g = M.nuevaPartida('cancun', 'x', 1); expect(M.temporada(g, 8) / M.temporada(g, 6)).toBeLessThan(0.6) })
})
describe('ritmo de crecimiento en Mérida', () => {
  const mediana = (socio: boolean, deuda: boolean, k = 10) => { const r = Array.from({ length: 9 }, (_, i) => jugar('merida', (i + 1) * 77, socio, deuda).hitos[k] ?? 99).sort((a, b) => a - b); return r[4] }
  it('sin deuda llega a 10 tiendas entre 5 y 7.5 años', () => { const t = mediana(false, false); expect(t).toBeGreaterThan(5); expect(t).toBeLessThan(7.5) }, 30000)
  it('con crédito o socio tarda entre 3.5 y 5', () => { for (const s of [false, true]) { const t = mediana(s, true); expect(t).toBeGreaterThanOrEqual(3.4); expect(t).toBeLessThan(5) } }, 30000)
})
it('el socio nunca entra antes de 3 años de operar', () => { const { g } = jugar('merida', 154, true, true); if (g.soc.socio) expect(g.soc.socio.desde).toBeGreaterThanOrEqual(36 * 30); expect(S.listo(M.nuevaPartida('merida', 'x', 1))).toBe(false) }, 20000)
describe('talleres y compras', () => {
  const taller = (p: string, n: number, solo: boolean) => {
    const g = M.nuevaPartida('merida', 'x', 7), c = g.co[0]; c.caja = c.capital = c.cajaIni = 9e6
    for (let i = 0; i < n; i++) { const s = M.sitio(g, 'tienda')!, e = M.construir(g, 0, 'tienda', s.x, s.y, ['refresco', p, 'embutidos'])!; e.hist = [1, 1, 1]; R.contratarVarios(g, e, 2) }
    const s = M.sitio(g, 'taller')!, e = M.construir(g, 0, 'taller', s.x, s.y, [p])!; for (const u of e.u) if (u?.t === 'venta') { u.modo = 'gerente'; u.interno = solo }
    R.contratarVarios(g, e, R.necesita(g, e)); g.rh.reponer = true; for (let d = 0; d < 540; d++) M.dia(g)
    const b = M.balance(g, 0); expect(b.activos).toBeCloseTo(b.deuda + b.capital + b.retenidas, 0)
    return e.hist.slice(-8).reduce((a, v) => a + v, 0) / 8
  }
  it('la panadería pierde con una sola tienda y gana si vende a vecinos o surte a tres', () => { expect(taller('pan', 1, true)).toBeLessThan(0); expect(taller('pan', 1, false)).toBeGreaterThan(5000); expect(taller('pan', 3, true)).toBeGreaterThan(5000) }, 20000)
  it('un taller pide una tienda con ganancias', () => { const g = M.nuevaPartida('merida', 'x', 7), s = M.sitio(g, 'taller')!; expect(M.construir(g, 0, 'taller', s.x, s.y, ['pan'])).toBeNull() })
  it('empacar y comprar en volumen bajan el costo; un local listo cuesta menos', () => {
    const g = M.nuevaPartida('merida', 'x', 7); g.co[0].caja = g.co[0].capital = 9e6; const s = M.sitio(g, 'tienda')!, e = M.construir(g, 0, 'tienda', s.x, s.y, ['granos'])!, costo = () => M.proveedores(g, e, 'granos').at(-1)!.precio, a = costo()
    M.empacar(g, e); const b = costo(); expect(b).toBeLessThan(a); for (let i = 0; i < 2; i++) { const q = M.sitio(g, 'tienda')!; M.construir(g, 0, 'tienda', q.x, q.y, ['pan']) } expect(costo()).toBeLessThan(b)
    const t = g.mapa.map((_, i) => [i % M.N, Math.floor(i / M.N)]).filter(([x, y]) => M.seRenta(g, x, y)), l = t.find(([x, y]) => M.yaListo(g, x, y))!, n = t.find(([x, y]) => !M.yaListo(g, x, y))!
    expect(M.costoObra(g, 'tienda', n[0], n[1]) - M.costoObra(g, 'tienda', l[0], l[1])).toBeGreaterThan(100_000)
  })
})
describe('cuatro ciudades en una partida', () => {
  /** Red con tres tiendas que ganan en Mérida y una en Cancún. */
  const red = () => {
    const g = M.nuevaPartida('merida', 'X', 5); for (let i = 0; i < 3; i++) abrir(g, 'tienda', ['pan', 'embutidos']).hist = [9, 9, 9]
    g.co[0].caja += 3e6; g.co[0].capital += 3e6; expect(M.abrirPlaza(g, 'cancun')).toBe(true); const lejana = M.en(g, 'cancun', () => abrir(g, 'tienda', ['pan', 'embutidos'])); return { g, lejana }
  }
  it('abrir plaza pide tres tiendas con ganancias y dinero', () => {
    const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja = g.co[0].capital = 5e6; expect(M.abrirPlaza(g, 'cancun')).toBe(false)
    M.ir(g, 'cancun'); const s = M.sitio(g, 'tienda')!; expect(M.construir(g, 0, 'tienda', s.x, s.y, ['pan'])).toBeNull()
  })
  it('ir y volver no cambia nada', () => {
    const { g } = red(), a = JSON.stringify([g.mapa, g.mkt, g.ev]); for (const id of ['cancun', 'campeche', 'villahermosa', 'merida']) M.ir(g, id); expect(JSON.stringify([g.mapa, g.mkt, g.ev])).toBe(a); expect(Object.keys(g.plazas)).toHaveLength(3)
  })
  it('ver otra ciudad no altera la simulación', () => {
    const { g } = red(), b = JSON.parse(JSON.stringify(g)) as M.Estado; M.ir(b, 'cancun'); correr(g, 200); correr(b, 200); expect(b.ciudad).toBe('cancun'); M.ir(b, 'merida')
    expect(M.balance(b, 0)).toEqual(M.balance(g, 0)); expect(b.mkt).toEqual(g.mkt)
  })
  it('cada ciudad tiene su mercado y el rival compite en las dos; todo cuadra', () => {
    const { g, lejana } = red(); correr(g, 120); expect(lejana.u[1]!.sal).toBeGreaterThan(0); expect(g.emp.some(e => e.co === 1 && e.ci === 'cancun')).toBe(true); cuadra(g)
    const h = g.co[0].hist.at(-1)!; expect(h.neta + h.l.depreciacion - h.dInv - h.capex + h.dDeuda + h.dSocio).toBeCloseTo(h.dCaja, 0)
  })
  it('una dirección regional mejora las tiendas donde no está el dueño', () => {
    const { g, lejana } = red(); R.abrirPuestos(g); const antes = R.mando(g, lejana), m = R.merma(g, lejana); expect(R.descuidada(g, 'cancun')).toBe(true); expect(R.contratar(g, 'reg:cancun', 2)).toBe(true)
    expect(R.mando(g, lejana)).toBeGreaterThan(antes * 1.1); expect(R.merma(g, lejana)).toBeLessThan(m); expect(R.descuidada(g, 'merida')).toBe(false); correr(g, 90); cuadra(g)
  })
  it('un taller surte a otra ciudad con flete de carretera, y el del rival no', () => {
    const { g, lejana } = red(); const t = abrir(g, 'taller', ['pan']), o = M.proveedores(g, lejana, 'pan').find(q => q.e === t)!; expect(o).toBeTruthy(); expect(o.flete).toBeGreaterThan(M.proveedores(g, g.emp[0], 'pan').find(q => q.e === t)!.flete)
    correr(g, 90); expect(lejana.u[1]!.s.c).toBeLessThan(M.en(g, 'cancun', () => M.precioImportacion(g, 'pan'))); cuadra(g); t.co = 1; expect(M.proveedores(g, lejana, 'pan').some(q => q.e === t)).toBe(false); t.co = 0
  })
  for (const c of CIUDADES) it(`la red cuadra durante 12 años desde ${c.nombre} y llega a las cuatro`, () => {
    const g = M.nuevaPartida(c.id, 'X', 77); for (let m = 0; m < 288 && !g.fin; m++) { administrarRed(g); correr(g, 15); if (m % 8 === 0) cuadra(g) } expect(g.fin).toBeFalsy(); expect(g.abiertas.length).toBeGreaterThanOrEqual(c.id === 'campeche' ? 2 : 4); cuadra(g)
  }, 60000)
})
describe('diez direcciones', () => {
  it('con corporativo, el dueño trabaja solo ahí y nadie parece estar en dos lugares', () => {
    const g = M.nuevaPartida('merida', 'X', 9); g.co[0].caja += 5e6; g.co[0].capital += 5e6; const t = M.sitio(g, 'tienda')!, e = M.construir(g, 0, 'tienda', t.x, t.y, ['pan'])!; expect(g.rh.dueno).toBe(e.id)
    g.rh.ej.operaciones = { nombre: 'Daniela Ku', foto: -1, hab: 60, sueldo: 1e4, desde: 0, quejas: 0 }; g.rh.ej['jef:operaciones'] = { ...g.rh.ej.operaciones, nombre: 'Óscar Uc' }; expect(jefeEn(g, e)).toBeTruthy()
    for (let i = 0; i < 40; i++) { R.publicar(g, e); expect(R.aspirantes(g, e).some(q => /^(Daniela|Óscar) /.test(q.nombre))).toBe(false) }
    const s = M.sitio(g, 'oficina')!, o = M.construir(g, 0, 'oficina', s.x, s.y, [])!; expect(g.rh.dueno).toBe(o.id); expect(R.necesita(g, e)).toBeGreaterThan(0); expect(jefeEn(g, e)).toBeUndefined(); expect(g.avisos.some(a => a.txt.includes(`dejaste de atender ${e.nombre}`))).toBe(true)
    expect(reparteOficina(g, 'direccion').gente.filter(p => p.id === 'tu')).toHaveLength(1); const l = rotular(g, [{ id: 'a', nombre: 'Daniela Pech Chan' }, { id: 'b', nombre: 'Hugo Ku Uc' }] as never); expect(l.map(p => p.rotulo)).toEqual(['Daniela Pech', 'Hugo'])
    g.rh.dueno = e.id; COR.mudarDueno(g); expect(g.rh.dueno).toBe(o.id); M.venderEmpresa(g, o); expect(g.rh.dueno).toBe(e.id); correr(g, 30); cuadra(g)
  })
  it('producción, marketing y TI ayudan; auditoría depende de contraloría; logística llega con el centro', () => {
    const g = M.nuevaPartida('merida', 'X', 9); g.co[0].caja += 9e6; g.co[0].capital += 9e6; const pon = (t: 'tienda' | 'taller', ps: string[]) => { const s = M.sitio(g, t)!; return M.construir(g, 0, t, s.x, s.y, ps)! }
    const e = pon('tienda', ['pan']); expect(R.crearPuesto(g, 'jef:produccion')).toBe(false); expect(R.crearPuesto(g, 'jef:ti')).toBe(false); expect(R.crearPuesto(g, 'jef:auditoria')).toBe(false); expect(R.crearPuesto(g, 'ger:auditoria')).toBe(true)
    e.hist.push(9e3, 9e3, 9e3); const t = pon('taller', ['botanas']); R.contratarVarios(g, t, 2); expect(g.rh.abiertos).toContain('produccion'); expect(g.rh.abiertos).not.toContain('logistica'); expect(R.pendientes(g)).toEqual([])
    const jefe = (n: string) => ({ nombre: n, foto: -1, hab: 80, sueldo: 2e4, desde: 0, quejas: 0 }), d = IND.defectos(g, t), v = IND.previene(g, t), caso = { id: 0, tipo: 'equipo', emp: t.id, a: -1, dia: 0, txt: '', justo: false, monto: 1 } as never
    g.rh.ej['jef:operaciones'] = jefe('Ope'); g.rh.ej['jef:produccion'] = jefe('Pro'); expect(IND.defectos(g, t)).toBeLessThan(d); expect(IND.previene(g, t)).toBeLessThan(v); expect(C.delegados(g, caso).map(j => j.nombre)).toEqual(['Pro', 'Ope'])
    const x = R.efectos(g, 0); g.rh.ej.marketing = jefe('Mar'); g.rh.ej['ger:ti'] = jefe('Tec'); const y = R.efectos(g, 0); expect(y.anuncios).toBeGreaterThan(x.anuncios); expect(y.atrae).toBeGreaterThan(x.atrae); expect(y.central).toBeLessThan(x.central)
    g.emp.push({ ...JSON.parse(JSON.stringify(e)), id: 900, tipo: 'cedis', u: Array(9).fill(null) }); R.abrirPuestos(g); expect(g.rh.abiertos).toContain('logistica'); expect(R.pendientes(g)).toEqual([]); g.emp.pop()
    R.ascender(g, R.enEmpresa(g, t)[0]); expect(D.nombreOficio('encargado', t.tipo)).toBe('Supervisión de producción'); expect(D.nombreOficio('encargado', e.tipo)).toBe('Supervisión')
    // Partidas anteriores: la dirección de auditoría pasa a gerencia sin que nadie pierda el trabajo.
    g.rh.ej = { auditoria: jefe('A'), 'ger:auditoria': jefe('B'), 'jef:auditoria': jefe('C'), control: jefe('D') } as never; g.rh.abiertos.push('auditoria', 'control'); arreglar(g); expect(Object.fromEntries(Object.entries(g.rh.ej).map(([k, q]) => [k, q!.nombre]))).toEqual({ 'ger:auditoria': 'A', 'ger:control': 'B', 'jef:control': 'C', control: 'D' }); expect(g.rh.abiertos).not.toContain('auditoria')
    for (const p of Object.keys(g.rh.ej) as R.Puesto[]) { expect(R.disponible(g, p)).toBe(true); expect(R.datosPuesto(p).nombre).toBeTruthy() } expect(CT.auditor(g).nombre).toBe('A'); const z = JSON.stringify(g.rh.ej); arreglar(g); expect(JSON.stringify(g.rh.ej)).toBe(z); correr(g, 95); cuadra(g)
  })
  it('comercial se une a operaciones sin que nadie pierda el trabajo ni el sueldo', () => {
    const jefe = (n: string, sueldo: number) => ({ nombre: n, foto: -1, hab: 60, sueldo, desde: 0, quejas: 0 }), viejo = (ej: object) => { const g = M.nuevaPartida('merida', 'X', 9), s = M.sitio(g, 'tienda')!; g.co[0].caja += 9e6; g.co[0].capital += 9e6; R.contratarVarios(g, M.construir(g, 0, 'tienda', s.x, s.y, ['pan'])!, 2); g.rh.ej = ej as never; g.rh.abiertos = ['comercial', 'operaciones', 'rh'] as never; g.rh.creados = Object.keys(ej).filter(k => k.includes(':')) as never; g.rh.cand = { comercial: [] } as never; return g }
    const g = viejo({ 'jef:comercial': jefe('Lucía', 11), operaciones: jefe('Mateo', 12) }); arreglar(g); expect(g.rh.ej['jef:operaciones']).toMatchObject({ nombre: 'Lucía', sueldo: 11 }); expect(g.rh.ej.operaciones!.nombre).toBe('Mateo'); expect(JSON.stringify(g.rh)).not.toContain('comercial"')
    const h = viejo({ comercial: jefe('A', 1), 'ger:comercial': jefe('B', 2), 'jef:comercial': jefe('C', 3), operaciones: jefe('D', 4), 'ger:operaciones': jefe('E', 5), 'jef:operaciones': jefe('F', 6) })
    h.rh.aux = { 'ger:comercial': [{ nombre: 'X' }] } as never; h.rh.casos = [{ id: 1, dia: h.dia, tipo: 'romance', emp: h.emp[0].id, a: h.rh.gente[0].id, pu: 'ger:comercial', nombre: 'B', txt: '', justo: false, evid: true }] as never
    const antes = R.auxTotal(h); arreglar(h); expect((Object.values(h.rh.ej) as R.Ejecutivo[]).map(e => e.nombre + e.sueldo).sort()).toEqual(['A1', 'B2', 'C3', 'D4', 'E5', 'F6']); expect(R.auxTotal(h)).toBe(antes); expect(h.rh.ej[h.rh.casos[0].pu!]!.nombre).toBe('B')
    for (const p of Object.keys(h.rh.ej) as R.Puesto[]) { expect(R.disponible(h, p)).toBe(true); expect(R.datosPuesto(p).nombre).toBeTruthy() } const z = JSON.stringify(h.rh.ej); arreglar(h); expect(JSON.stringify(h.rh.ej)).toBe(z); correr(h, 65); cuadra(h)
  })
  it('en el corporativo no hay supervisores', () => {
    const g = M.nuevaPartida('merida', 'X', 9), s = M.sitio(g, 'tienda')!; g.co[0].caja += 9e6; g.co[0].capital += 9e6; const e = M.construir(g, 0, 'tienda', s.x, s.y, ['pan'])!; R.contratarVarios(g, e, 2)
    const o: M.Empresa = { ...JSON.parse(JSON.stringify(e)), id: 901, tipo: 'oficina', nombre: 'Corporativo', u: Array(9).fill(null) }; g.emp.push(o); const [a, b] = R.enEmpresa(g, e); R.ascender(g, a); expect(a.oficio).toBe('encargado'); const k = a.sueldo
    a.emp = o.id; arreglar(g); expect(a).toMatchObject({ oficio: 'recepcion', sueldo: k }); R.ascender(g, a); expect(a.oficio).toBe('recepcion')
    R.ascender(g, b); R.trasladar(g, b, o); expect(b.oficio).toBe('asistente'); R.trasladar(g, b, e); expect(b.oficio).toBe('ventas'); R.ascender(g, b); R.trasladar(g, b, e); expect(b.oficio).toBe('encargado')
  })
  it('el corporativo anterior se reparte y Mantenimiento depende de Finanzas', () => {
    const g = M.nuevaPartida('merida', 'X', 9), s = M.sitio(g, 'tienda')!; g.co[0].caja += 9e6; g.co[0].capital += 9e6; const e = M.construir(g, 0, 'tienda', s.x, s.y, ['pan'])!; R.contratarVarios(g, e, 7)
    const o: M.Empresa = { ...JSON.parse(JSON.stringify(e)), id: 901, tipo: 'oficina', nombre: 'Corporativo', u: Array(9).fill(null) }; g.emp.push(o); const cinco = R.enEmpresa(g, e).slice(0, 5); cinco.forEach((q, i) => { q.emp = 901; q.oficio = 'admin' as never; q.hab = 30 + i * 10 })
    const sueldos = cinco.map(q => q.sueldo), caja = g.co[0].caja; arreglar(g); expect(g.co[0].caja).toBe(caja); expect(cinco.map(q => q.oficio)).toEqual(['aux', 'aux', 'aux', 'recepcion', 'asistente']); expect(cinco.map(q => q.sueldo)).toEqual(sueldos)
    const m: R.Puesto = 'ger:mantenimiento', hay = (x: string) => R.enEmpresa(g, o).filter(q => q.oficio === x).length; expect(R.auxDe(g, m)).toHaveLength(3); expect([hay('limpieza'), hay('seguridad'), R.necesita(g, o), R.huecos(g, o).length]).toEqual([3, 3, 8, 0]); expect(R.disponible(g, m)).toBe(true); expect(g.rh.cand[m]).toHaveLength(3)
    const z = JSON.stringify(g.rh.gente); arreglar(g); expect(JSON.stringify(g.rh.gente)).toBe(z); expect(R.debajo('finanzas')).toContain(m); expect(R.cubierto(g, 'finanzas')).toBe(false)
    const quien = (x: string) => C.delegados(g, { id: 0, tipo: 'retardo', emp: 901, a: R.enEmpresa(g, o).find(q => q.oficio === x)!.id, dia: 0, txt: '', justo: false }).map(j => j.nombre), jefe = (n: string) => ({ nombre: n, foto: -1, hab: 70, sueldo: 2e4, desde: 0, quejas: 0 })
    g.rh.ej = { [m]: jefe('Mtto'), dg: jefe('Gral'), 'jef:rh': jefe('Per'), 'jef:operaciones': jefe('Ope') } as never; expect(quien('limpieza')).toEqual(['Mtto', 'Gral', 'Per']); expect(quien('seguridad')).toEqual(['Mtto', 'Gral', 'Per']); expect(quien('recepcion')).toEqual(['Gral', 'Mtto', 'Per']); expect(quien('asistente')).toEqual(['Gral', 'Mtto', 'Per'])
    R.salir(g, R.enEmpresa(g, o).find(q => q.oficio === 'seguridad')!, 'renuncia'); R.publicar(g, o); const l = R.aspirantes(g, o); expect(l.every(x => x.ofi === 'seguridad')).toBe(true); expect(R.contratarAspirante(g, o, g.rh.aspira!.indexOf(l[1]))).toBe(true); expect(hay('seguridad')).toBe(3); expect(R.aspirantes(g, o)).toHaveLength(0)
    for (const [piso, n] of [['direccion', 2], ['gerencias', 1]] as const) for (const x of ['barre', 'vigila']) expect(reparteOficina(g, piso).gente.filter(q => q.papel === x)).toHaveLength(n); correr(g, 65)
  })
  it('un corporativo nuevo llena cada puesto', () => {
    const g = M.nuevaPartida('merida', 'X', 9), s = M.sitio(g, 'tienda')!; g.co[0].caja += 9e6; g.co[0].capital += 9e6; const e = M.construir(g, 0, 'tienda', s.x, s.y, ['pan'])!, o: M.Empresa = { ...JSON.parse(JSON.stringify(e)), id: 901, tipo: 'oficina', u: Array(9).fill(null) }; g.emp.push(o); R.publicar(g, o, 8)
    expect(R.aspirantes(g, o)).toHaveLength(10); R.contratarVarios(g, o, 8); expect(R.huecos(g, o)).toEqual([])
  })
  it('nadie recibe foto sin que la elijas, y una gerencia abre el corporativo, no una jefatura', () => {
    const g = M.nuevaPartida('merida', 'X', 9); g.co[0].caja += 5e6; g.co[0].capital += 5e6; const t = M.sitio(g, 'tienda')!; M.construir(g, 0, 'tienda', t.x, t.y, ['pan'])
    const ya = (p: R.Puesto) => { if (!g.rh.abiertos.includes(p)) g.rh.abiertos.push(p); R.buscar(g, p); g.rh.cand[p]!.forEach(c => { c.gen = 'h' }) }, ok = () => M.requisitos(g, 0, 'oficina', true)[0].ok
    R.crearPuesto(g, 'ger:operaciones'); R.contratar(g, 'ger:operaciones', 0); const e = g.rh.ej['ger:operaciones']!; expect(e.foto).toBe(-1); expect(e.fijo).toBeUndefined(); expect(ok()).toBe(true); g.rh.ej = { 'jef:operaciones': e }; expect(ok()).toBe(false); g.rh.ej = { 'ger:operaciones': e }
    expect(R.fijar(g, e, { nombre: e.nombre, foto: 2 })).toBe(true); expect(e.foto).toBe(2); expect(R.fijar(g, e, { nombre: 'Otra' })).toBe(false)
    ya('operaciones'); g.rh.cand.operaciones![0].foto = 3; const hay = R.disponible(g, 'operaciones'); if (hay) { R.contratar(g, 'operaciones', 0); expect(g.rh.ej.operaciones).toMatchObject({ foto: 3, fijo: true }) } else g.rh.ej.operaciones = { ...e, foto: 3, fijo: true }
    expect(ok()).toBe(true); const s = M.sitio(g, 'oficina')!; expect(M.construir(g, 0, 'oficina', s.x, s.y, [])).toBeTruthy()
    delete g.rh.elige; R.soltarRetratos(g); expect(e.fijo).toBeUndefined(); expect(R.fijar(g, e, { nombre: e.nombre, foto: -1 })).toBe(true); expect(e.foto).toBe(-1); R.soltarRetratos(g); expect(e.fijo).toBe(true)
  })
  it('ocho centrales y tres regionales, sin retratos puestos solos, y todo cuadra', () => {
    const g = M.nuevaPartida('merida', 'X', 5), c = g.co[0]; const e = abrir(g, 'tienda', ['pan', 'granos']); c.caja += 5e7; c.capital += 5e7
    const costo = () => M.proveedores(g, e, 'pan').at(-1)!, a = costo(), m = R.merma(g, e)
    g.emp.push(...['cancun', 'campeche', 'villahermosa'].flatMap(ci => Array.from({ length: 8 }, (_, i) => ({ ...JSON.parse(JSON.stringify(e)), id: 900 + g.emp.length + i + ci.length * 10, ci }))))
    const antes = g.emp; R.abrirPuestos(g); expect(g.rh.abiertos).toHaveLength(11); for (const p of [...g.rh.abiertos]) expect(R.contratar(g, p, 2)).toBe(true); g.emp = antes.filter(q => q.id < 900)
    const fotos = [g.rh.dir, ...R.ejes(g)].map(q => q.foto); expect(fotos).toHaveLength(12); expect(fotos.slice(1).every(f => f < 0)).toBe(true)
    expect(costo().precio).toBeLessThan(a.precio * 0.99); expect(costo().flete).toBeLessThan(a.flete * 0.8); expect(R.merma(g, e)).toBeLessThan(m); correr(g, 60); cuadra(g)
  })
})
describe('crédito para emprender', () => {
  it('todas las opciones empiezan con el mismo dinero y el balance cuadra', () => {
    for (const c of CIUDADES) for (const p of [1, 0.5, 0.2, 0]) { const g = M.nuevaPartida(c.id, 'X', 5, 'X', 0, p); expect(g.co[0].caja).toBe(c.capital); expect(g.co[0].capital).toBeCloseTo(c.capital * p, 0); expect(M.balance(g, 0).patrimonio).toBeCloseTo(c.capital * p, 0); cuadra(g) }
  })
  it('seis meses de gracia, cuota fija y se liquida a los cinco años', () => {
    const g = M.nuevaPartida('merida', 'X', 5, 'X', 0, 0), { monto, cuota } = g.credito!; g.co[0].caja += 5e6; g.co[0].capital += 5e6; correr(g, 180); expect(g.credito!.saldo).toBe(monto)
    correr(g, 30); expect(monto - g.credito!.saldo).toBeCloseTo(cuota - (monto * 0.24) / 12, 0); const h = g.co[0].hist.at(-1)!; expect(h.neta + h.l.depreciacion - h.dInv - h.capex + h.dDeuda + h.dSocio).toBeCloseTo(h.dCaja, 0)
    correr(g, 52 * 30); expect(g.credito).not.toBeNull(); correr(g, 30); expect(g.credito).toBeNull(); cuadra(g)
  })
  it('adelantar no crea ni pierde dinero, y no deja pagar de más', () => {
    const g = M.nuevaPartida('merida', 'X', 5, 'X', 0, 0.5), p = M.balance(g, 0).patrimonio; expect(M.adelantar(g, 25_000)).toBe(25_000); expect(g.credito!.saldo).toBe(225_000); M.adelantar(g, 1e9); expect(g.credito).toBeNull(); expect(M.balance(g, 0).patrimonio).toBeCloseTo(p, 4); expect(g.co[0].caja).toBe(250_000); cuadra(g)
  })
  it('en Mérida, un negocio bien llevado no quiebra: con una quinta parte propia paga 15,000 de sueldo; con todo prestado, 10,000', () => {
    for (const [p, sueldo] of [[0.2, 15_000], [0, 10_000]]) for (const s of [3, 8, 21]) { const g = M.nuevaPartida('merida', 'X', s, 'X', 0, p), l = M.sitio(g, 'tienda')!, e = M.construir(g, 0, 'tienda', l.x, l.y, ['refresco', 'pan', 'embutidos'])!; R.contratarVarios(g, e, 1); g.rh.reponer = true; g.rh.dir.auto = false; g.rh.dir.sueldo = sueldo; for (let i = 0; i < 1800; i++) { M.dia(g); C.atender(g) } expect(g.fin).toBeFalsy(); expect(g.credito).toBeNull(); cuadra(g) }
  })
})
it('el banco pide reserva para abrir algo más, y deja de pedirla al liquidar', () => {
  const g = M.nuevaPartida('merida', 'X', 5, 'X', 0, 0), s = M.sitio(g, 'tienda')!, k = M.costoTotal(g, 'tienda', s.x, s.y, ['pan']), r = M.reservaBanco(g); expect(r).toBe(g.credito!.cuota * 3); expect(g.credito!.tasa).toBeCloseTo(0.24)
  g.co[0].caja = k + r - 1; expect(M.construir(g, 0, 'tienda', s.x, s.y, ['pan'])).toBeNull(); g.co[0].caja = k + r; expect(M.construir(g, 0, 'tienda', s.x, s.y, ['pan'])).not.toBeNull()
  delete g.credito!.reserva; expect(M.reservaBanco(g)).toBe(0); g.credito = null; expect(M.reservaBanco(g)).toBe(0)
})
describe('asesor e indicadores', () => {
  it('cada modo aconseja con su frecuencia', () => {
    for (const [modo, n] of [['aprendiz', 12], ['intermedio', 4], ['avanzado', 2], ['experto', 1]] as const) { const g = M.nuevaPartida('merida', 'X', 5); g.modo = modo; let k = 0; for (let i = 0; i < 360; i++) { M.dia(g); if (A.tocaConsejo(g)) k++ } expect(k).toBe(n) }
  })
  it('pedir consejos no cambia la partida', () => {
    const { g } = jugar('cancun', 77, false, false, 3, 0.5), a = JSON.stringify(g); for (const m of A.MODOS) { g.modo = m.id; const l = A.consejos(g); expect(l.length).toBeGreaterThan(0); for (const c of l) expect(!!(c.hacer || c.ir)).toBe(true) } g.modo = 'aprendiz'; expect(JSON.stringify(g)).toBe(a); A.indicadores(g); expect(JSON.stringify(g)).toBe(a)
  })
  it('lo omitido no vuelve en tres meses, salvo lo urgente', () => {
    const g = M.nuevaPartida('merida', 'X', 5), e = abrir(g, 'tienda', ['pan', 'granos']); correr(g, 30); R.enEmpresa(g, e).forEach(q => { q.oficio = 'ventas' }); g.rh.dueno = 0; const tiene = () => A.consejos(g, 99).some(c => c.id === 'encargado'); expect(tiene()).toBe(true); A.omitir(g, 'encargado'); expect(tiene()).toBe(false); g.dia += 90; expect(tiene()).toBe(true)
  })
  it('quien acepta todo no quiebra, crece y su balance cuadra', () => {
    for (const c of ['merida', 'villahermosa', 'cancun', 'campeche']) for (const s of [77, 231]) { const g = obedecer(c, s, 'aprendiz', 6); expect(g.fin).toBeFalsy(); expect(g.emp.filter(e => e.co === 0).length).toBeGreaterThanOrEqual(2); cuadra(g) }
  }, 30000)
  it('los indicadores coinciden con el cierre del mes', () => {
    const g = M.nuevaPartida('merida', 'X', 5, 'X', 0, 0.5); abrir(g, 'tienda', ['pan', 'embutidos']); correr(g, 119); const i = A.indicadores(g); M.dia(g); const h = g.co[0].hist.at(-1)!, j = A.indicadores(g)
    expect(i.proyeccion / h.l.ventas).toBeCloseTo(1, 1); expect(j.ventas).toBe(h.l.ventas); expect(j.neta).toBe(h.neta); expect(j.mes).toBe('abr'); expect(Math.abs(i.neta - h.neta)).toBeLessThan(h.l.ventas * 0.02); expect(h.merma!).toBeGreaterThan(0); expect(h.merma!).toBeLessThan(h.l.operacion); expect(j.mermaPct).toBeLessThan(0.05); expect(g.merma).toBe(0)
  })
})
describe('logo', () => {
  it('se cambia cada tres años y se conserva al guardar', () => {
    const g = M.nuevaPartida('merida', 'X', 5); expect(M.ponerLogo(g, 2)).toBe(true); expect(M.ponerLogo(g, 3)).toBe(false); g.dia = 1079; expect(M.esperaLogo(g)).toBe(1); expect(M.ponerLogo(g, 3)).toBe(false)
    g.dia = 1080; expect(M.ponerLogo(g, -1, 'data:image/webp;base64,AA')).toBe(true); expect(JSON.parse(JSON.stringify(g)).logo).toEqual({ n: -1, img: 'data:image/webp;base64,AA', dia: 1080, cambio: true }); expect(M.ponerLogo(g, 1)).toBe(false)
  })
  it('el primero es gratis; cambiarlo cuesta por empresa, baja ventas unos meses y se recupera', () => {
    const g = M.nuevaPartida('merida', 'X', 5); M.ponerLogo(g, 0); expect(g.co[0].caja).toBe(500_000); expect(M.extraneza(g)).toBe(0)
    const e = abrir(g, 'tienda', ['pan', 'cafe']); g.co[0].caja += 2e6; g.co[0].capital += 2e6; g.co[0].marca.cafe = 40; correr(g, 1080); g.co[0].marca.cafe = 40; R.contratarVarios(g, e, 5) // personal de sobra: que el límite sean los clientes
    const k = M.costoLogo(g), caja = g.co[0].caja, igual = JSON.parse(JSON.stringify(g)) as M.Estado; expect(k).toBeGreaterThan(15_000); expect(M.ponerLogo(g, 3)).toBe(true); expect(g.co[0].caja).toBeCloseTo(caja - k, 4); expect(M.marcaDe(g, 0, 'cafe')).toBeCloseTo(28); cuadra(g)
    correr(g, 30); correr(igual, 30); const v = (x: M.Estado) => x.co[0].hist.at(-1)!.l.ventas; expect(v(g)).toBeLessThan(v(igual)); expect(v(g)).toBeGreaterThan(v(igual) * 0.8); correr(g, 150); expect(M.extraneza(g)).toBe(0); cuadra(g); expect(e.hist.length).toBeGreaterThan(0)
  })
  it('sin dinero no se puede cambiar', () => { const g = M.nuevaPartida('merida', 'X', 5); M.ponerLogo(g, 0); g.dia = 1080; g.co[0].caja = 100; expect(M.ponerLogo(g, 1)).toBe(false); expect(g.logo!.n).toBe(0) })
  it('con cinco tiendas o más da un impulso de un año tras la recuperación', () => {
    for (const n of [4, 5]) {
      const g = M.nuevaPartida('merida', 'X', 5); M.ponerLogo(g, 0); g.co[0].caja += 8e6; g.co[0].capital += 8e6; for (let i = 0; i < n; i++) abrir(g, 'tienda', ['pan', 'cafe']); g.dia = 1080; expect(M.ponerLogo(g, 2)).toBe(true); g.co[0].marca.cafe = 40
      g.dia += 179; expect(M.impulsoLogo(g)).toBe(0); g.dia += 1; expect(M.impulsoLogo(g)).toBe(n === 5 ? 360 : 0); expect(M.marcaDe(g, 0, 'cafe')).toBeCloseTo(n === 5 ? 46 : 40); g.dia += 359; expect(M.impulsoLogo(g)).toBe(n === 5 ? 1 : 0); g.dia += 1; expect(M.impulsoLogo(g)).toBe(0); expect(M.marcaDe(g, 0, 'cafe')).toBeCloseTo(40); cuadra(g)
    }
  })
})
describe('conflictos', () => {
  const con = (n = 2) => { const g = M.nuevaPartida('merida', 'X', 5), e = abrir(g, 'tienda', ['pan', 'granos']); g.co[0].caja += 1e6; g.co[0].capital += 1e6; R.contratarVarios(g, e, n); return { g, e, q: g.rh.gente } }
  const caso = (g: M.Estado, x: Partial<C.Caso>): C.Caso => { const c = { id: 900 + g.rh.casos.length, tipo: 'insubordinacion', emp: g.emp.find(e => e.co === 0)!.id, a: g.rh.gente[0].id, dia: g.dia, txt: '', justo: false, ...x } as C.Caso; g.rh.casos.push(c); return c }
  it('sin nadie a cargo le llegan al dueño; con encargado o dirección, no', () => {
    const { g, e, q } = con(3), c = caso(g, { tipo: 'retardo' }), i = caso(g, { tipo: 'insubordinacion' }); expect(C.responsable(g, c)).toBeNull(); R.ascender(g, q[1]); expect(C.responsable(g, c)!.nombre).toBe(q[1].nombre); expect(C.responsable(g, { ...c, a: q[1].id })).toBeNull()
    const pon = (p: R.Puesto, nombre: string) => { g.rh.ej[p] = { nombre, foto: -1, hab: 60, sueldo: 1, desde: 0, quejas: 0 } }; pon('operaciones', 'Dir'); expect(C.responsable(g, i)!.nombre).toBe(q[1].nombre); pon('jef:produccion', 'Ope'); expect(C.responsable(g, i)!.nombre).toBe(q[1].nombre); pon('jef:operaciones', 'Com'); expect(C.responsable(g, i)!.nombre).toBe('Com'); expect(C.responsable(g, { ...c, a: q[1].id })!.nombre).toBe('Com'); e.tipo = 'taller'; expect(C.responsable(g, i)!.nombre).toBe('Ope')
  })
  it('con tres actas en un año el despido solo cuesta el finiquito; las viejas no cuentan', () => {
    const { g, q } = con(); g.dia = 500; const a = q[0]; expect(R.costoDespido(g, a)).toBe(R.indemnizacion(g, a)); for (let k = 0; k < 3; k++) expect(C.decidir(g, caso(g, {}), 'acta')).toBeTruthy()
    expect(R.actas(g, a)).toBe(3); expect(R.costoDespido(g, a)).toBe(R.finiquito(g, a)); const caja = g.co[0].caja, k = R.finiquito(g, a); C.decidir(g, caso(g, {}), 'despedir'); expect(g.co[0].caja).toBeCloseTo(caja - k, 4); expect(g.rh.bajas[0].motivo).toBe('causa'); expect(g.rh.gente).not.toContain(a)
    q[0].actas = [1, 2, 3]; expect(R.conCausa(g, q[0])).toBe(false); cuadra(g)
  })
  it('quien falta no atiende, y las horas extra cubren parte', () => {
    const { g, e, q } = con(), n = R.atiende(g, e); q[0].ausente = g.dia + 2; const m = R.atiende(g, e); expect(m).toBeLessThan(n); g.rh.extra[e.id] = g.dia + 5; expect(R.atiende(g, e)).toBeGreaterThan(m); g.dia += 3; delete g.rh.extra[e.id]; expect(R.atiende(g, e)).toBeCloseTo(n)
  })
  it('castigar una razón válida enoja al equipo e ignorar un caso lo empeora', () => {
    const { g } = con(), a = g.rh.clima; C.decidir(g, caso(g, { tipo: 'falta', justo: true }), 'descontar'); expect(g.rh.clima).toBeLessThan(a); const b = g.rh.clima; caso(g, {}); correr(g, C.PLAZO); expect(g.rh.casos.filter(c => c.id >= 900).length).toBe(0); expect(g.rh.clima).toBeLessThan(b); cuadra(g)
  })
  it('separar cambia de tienda y solo se puede si hay otra', () => {
    const { g, q } = con(); g.co[0].caja += 2e6; g.co[0].capital += 2e6; let c = caso(g, { tipo: 'pleito', b: q[1].id }); expect(C.opciones(g, c).find(o => o.id === 'separar')!.no).toBeTruthy(); expect(C.decidir(g, c, 'separar')).toBeNull()
    const f = abrir(g, 'tienda', ['pan', 'granos']), n = R.enEmpresa(g, f).length; expect(C.decidir(g, c, 'separar')).toBeTruthy(); expect(R.enEmpresa(g, f).length).toBe(n + 1); expect(g.rh.casos).not.toContain(c)
  })
  it('irse sin avisar deja la vacante y se puede reemplazar', () => {
    const { g, e, q } = con(); q[0].seVa = 1; const id = q[0].id, n = q.length; correr(g, 1); const c = g.rh.casos.find(x => x.tipo === 'abandono')!; expect(c.a).toBe(id); expect(g.rh.bajas[0].motivo).toBe('abandono'); expect(R.enEmpresa(g, e).length).toBe(n - 1); C.decidir(g, c, 'reemplazar'); expect(R.enEmpresa(g, e).length).toBe(n); cuadra(g)
  })
  it('los encargados resuelven solos si así lo pides, y con mal clima hay más casos', () => {
    const n = (clima: number, enc: boolean) => { let casos = 0, mios = 0; for (let s = 1; s < 5; s++) { const { g, e, q } = con(6); g.rh.sem = s * 999; if (enc) { R.ascender(g, q[0]); q[0].hab = 80; g.rh.delega = true } g.rh.politica = 1; for (let i = 0; i < 720; i++) { g.rh.clima = clima; g.co[0].caja = Math.max(g.co[0].caja, 5e5); M.dia(g); mios += g.rh.casos.filter(c => c.dia === g.dia).length; if (R.enEmpresa(g, e).length < 4) R.contratarVarios(g, e, 2); C.atender(g) } casos += g.rh.numCaso } return { casos, mios } }
    const bien = n(80, false), mal = n(25, false), jefe = n(50, true); expect(mal.casos).toBeGreaterThan(bien.casos * 1.3); expect(bien.mios).toBeGreaterThan(0); expect(jefe.mios).toBeLessThan(jefe.casos * 0.5)
  })
  it('una partida anterior sin estos datos sigue funcionando', () => { const { g } = con(); const r = g.rh as unknown as Record<string, unknown>; for (const k of Object.keys(R.sinCasos())) delete r[k]; g.rh = { ...R.sinCasos(), ...g.rh }; correr(g, 90); cuadra(g) })
})
describe('proveedores, equipo y clientes', () => {
  const con = (tipo: M.Empresa['tipo'] = 'tienda') => { const g = M.nuevaPartida('merida', 'X', 5), e = abrir(g, tipo, ['embutidos', 'refresco']); g.co[0].caja += 1e6; g.co[0].capital += 1e6; R.contratarVarios(g, e, 3); correr(g, 65); g.rh.casos = []; delete e.mal; return { g, e } }
  const mete = (g: M.Estado, e: M.Empresa, tipo: 'proveedor' | 'equipo' | 'cliente', sub?: string) => { g.rh.casos = []; for (let i = 0; i < 400; i++) { const x = I.crear(g, e, tipo); if (x && (!sub || x.sub === sub)) { const c = { ...x, id: ++g.rh.numCaso, dia: g.dia } as C.Caso; I.golpe(g, e, c); g.rh.casos.push(c); return c } } throw new Error(`no salió ${sub}`) }
  const TODOS = [['proveedor', 'impuntual'], ['proveedor', 'incompleto'], ['proveedor', 'defectuoso'], ['proveedor', 'exhibicion'], ['equipo', 'frio'], ['equipo', 'caja'], ['equipo', 'compu'], ['equipo', 'mueble'], ['cliente', undefined]] as const
  it('todas las decisiones cierran el caso y el balance cuadra', () => {
    const { g } = con(), foto = JSON.stringify(g); let n = 0
    for (const [t, s] of TODOS) for (let k = 0; k < 5; k++) for (const sem of [1, 77, 5005]) {
      const h = JSON.parse(foto) as M.Estado, e = h.emp.find(x => x.co === 0)!; h.rh.sem = sem; const c = mete(h, e, t, s), o = C.opciones(h, c)[k]; if (!o || o.no) continue
      cuadra(h); expect(C.decidir(h, c, o.id)).toBeTruthy(); expect(h.rh.casos.includes(c)).toBe(!!c.fallo); for (const u of e.u) if (u) expect(u.s.q).toBeGreaterThanOrEqual(0); correr(h, 3); cuadra(h); n++
    }
    expect(n).toBeGreaterThan(80)
  })
  it('un enfriador descompuesto vende menos refrigerados hasta que se arregla', () => {
    const { g, e } = con(), a = () => M.atractivo(g, e, 'embutidos', 120, 45), n = a(), c = mete(g, e, 'equipo', 'frio'); expect(a()).toBeCloseTo(n * 0.6); C.decidir(g, c, 'urgente'); expect(a()).toBeCloseTo(n, 1)
    const d = mete(g, e, 'equipo', 'frio'); C.decidir(g, d, 'normal'); expect(a()).toBeCloseTo(n * 0.6); g.dia += 5; expect(a()).toBeCloseTo(n, 1)
  })
  it('sin entrega no entra mercancía de mayorista, y surtirse en otro lado lo resuelve', () => {
    const { g, e } = con(), c = mete(g, e, 'proveedor', 'impuntual'), q = () => e.u.filter(u => u?.p === c.p).reduce((a, u) => a + u!.s.q, 0), n = q(); correr(g, 1); expect(q()).toBeLessThanOrEqual(n); C.decidir(g, c, 'emergencia'); correr(g, 2); expect(q()).toBeGreaterThan(n)
  })
  it('cada área atiende lo suyo; solo, todo te toca a ti', () => {
    const { g, e } = con(), c = (tipo: C.TipoCaso, sub?: string, monto = 0) => C.responsable(g, { id: 0, tipo, sub, monto, emp: e.id, a: -1, dia: 0, txt: '', justo: false })?.nombre
    expect([c('proveedor', 'impuntual'), c('equipo', 'caja'), c('cliente')]).toEqual([undefined, undefined, undefined])
    R.ascender(g, g.rh.gente[0]); const enc = g.rh.gente[0].nombre; expect([c('proveedor', 'impuntual'), c('equipo', 'caja', 1800), c('cliente'), c('equipo', 'maquina', 45000)]).toEqual([enc, enc, enc, undefined])
    for (const [p, nombre] of [['jef:compras', 'Comp'], ['operaciones', 'Dir'], ['jef:operaciones', 'Ope']] as const) g.rh.ej[p] = { nombre, foto: -1, hab: 60, sueldo: 1, desde: 0, quejas: 0 }
    expect([c('proveedor', 'impuntual'), c('proveedor', 'exhibicion'), c('equipo', 'caja', 1800), c('equipo', 'maquina', 45000), c('cliente')]).toEqual(['Comp', 'Ope', 'Ope', 'Dir', enc])
  })
  it('un día difícil junta varios problemas en el mismo local, y un equipo completo los absorbe', () => {
    const { g, e } = con(); C.dificil(g, e); expect(g.rh.casos.length).toBeGreaterThanOrEqual(3); expect(new Set(g.rh.casos.map(c => c.emp)).size).toBe(1); C.atender(g); correr(g, 40); cuadra(g)
    const h = con(); R.ascender(h.g, h.g.rh.gente[0]); const n = h.g.rh.resueltos.length; C.dificil(h.g, h.e); expect(h.g.rh.casos.length).toBeLessThanOrEqual(1); expect(h.g.rh.resueltos.length).toBeGreaterThan(n + 1); cuadra(h.g)
  })
  it('ignorar los problemas los da por perdidos al vencer el plazo', () => { const { g, e } = con(); const c = mete(g, e, 'proveedor', 'incompleto'); correr(g, C.PLAZO + 1); expect(g.rh.casos).not.toContain(c); cuadra(g) })
})
describe('contraloría: inventarios, mermas y arqueos', () => {
  const con = (n = 4) => { const g = M.nuevaPartida('merida', 'X', 5), e = abrir(g, 'tienda', ['pan', 'granos']); g.co[0].caja += 2e6; g.co[0].capital += 2e6; R.contratarVarios(g, e, n - R.enEmpresa(g, e).length); R.ascender(g, R.enEmpresa(g, e)[0]); return { g, e, q: R.enEmpresa(g, e) } }
  it('se cuenta un domingo al mes; el total del súper cada cuatro y el arqueo cada tres', () => {
    for (let m = 0; m < 24; m++) { let n = 0; for (let d = m * 30; d < m * 30 + 30; d++) if (CT.tocaContar(d)) { n++; expect(CT.domingo(d)).toBe(true); expect(CT.tocaTotal(d)).toBe((m + 1) % 4 === 0); expect(CT.tocaArqueo(d)).toBe((m + 1) % 3 === 0) } expect(n).toBe(1) }
  })
  it('ayuda la mitad hasta 4 personas y el 20 % si son más, con 3 o 6 horas dobles', () => {
    expect([1, 2, 3, 4, 5, 10, 11, 30].map(CT.ayudan)).toEqual([1, 1, 2, 2, 1, 2, 3, 6]); const { g, e, q } = con(4); for (const x of q) x.sueldo = 9000; expect(CT.costoExtra(g, e)).toBeCloseTo((9000 / 240) * 2 * 3 * 2); e.tipo = 'fabrica'; expect(CT.costoExtra(g, e)).toBeCloseTo((9000 / 240) * 2 * 6 * 2)
  })
  it('del excedente paga 30 % o 50 % quien supervisa y el resto se reparte; nadie debe más de un mes', () => {
    const { g, e, q } = con(4), [r, ...o] = q; expect(CT.cobrar(g, e, 1000, 0.3)).toBeCloseTo(1000); expect(r.debe).toBeCloseTo(300); for (const x of o) expect(x.debe).toBeCloseTo(700 / 3)
    for (const x of q) delete x.debe; CT.cobrar(g, e, 1000, 0.5); expect(r.debe).toBeCloseTo(500); CT.cobrar(g, e, 1e6, 0.5); for (const x of q) expect(x.debe).toBeCloseTo(x.sueldo); g.ctl = { absorbe: true }; expect(CT.cobrar(g, e, 1000, 0.3)).toBe(0)
    for (const x of q) delete x.debe; r.oficio = 'ventas'; delete g.ctl; expect(CT.cobrar(g, e, 1000, 0.3)).toBeCloseTo(700)
  })
  it('el faltante sale del inventario al contar, se descuenta en la nómina y el balance cuadra', () => {
    const { g, e, q } = con(4); correr(g, 20); const l = CT.libreta(e); l.falta = l.base * 0.05; const inv = M.balance(g, 0).inv, a = CT.contar(g, e, CT.contralor(g), true)!; expect(CT.mal(a)).toBe(true); expect(a.cobro).toBeGreaterThan(0); expect(inv - M.balance(g, 0).inv).toBeCloseTo(a.dif, 2); cuadra(g)
    const d = q.reduce((t, x) => t + (x.debe ?? 0), 0); expect(d).toBeCloseTo(a.cobro); correr(g, 15); expect(g.rh.gente.reduce((t, x) => t + (x.debe ?? 0), 0)).toBeLessThan(d); cuadra(g); correr(g, 200); cuadra(g); expect(new Set(l.actas.map(x => x.tipo))).toEqual(new Set(['total', 'merma', 'arqueo']))
  })
  it('después de cada conteo queda pendiente el resultado, con el arqueo cuando toca', () => {
    const { g, e } = con(4); let n = 0
    for (let i = 0; i < 400; i++) { M.dia(g); g.rh.casos = []; const l = CT.resultado(g); expect(l.length > 0).toBe(CT.tocaContar(g.dia) && e.ctl!.actas.some(a => a.dia === g.dia)); if (l.length) { n++; expect(l[0].i.dia).toBe(g.dia); expect(!!l[0].q).toBe(CT.tocaArqueo(g.dia)); delete g.ctl!.ver; expect(CT.resultado(g)).toEqual([]) } }
    expect(n).toBeGreaterThan(10)
  })
  it('al cierre de cada mes queda pendiente la merma', () => {
    const { g } = con(4); let n = 0
    for (let i = 0; i < 200; i++) { M.dia(g); g.rh.casos = []; const l = CT.mermaDelMes(g); expect(l.length > 0).toBe(g.dia % 30 === 0); if (l.length) { n++; expect(l[0].a.dif).toBeGreaterThan(0); delete g.ctl!.verMerma; expect(CT.mermaDelMes(g)).toEqual([]) } }
    expect(n).toBe(6)
  })
  it('si el jugador lo pide, los resultados salen solo cuando hay desviaciones', () => {
    const ve = (clima: number, solo?: boolean) => { const { g, e } = con(4); g.ctl = { solo }; let n = 0, malas = 0
      for (let i = 0; i < 360; i++) { g.rh.clima = clima; M.dia(g); g.rh.casos = []; const hoy = (e.ctl?.actas ?? []).filter(a => a.dia === g.dia), d = hoy.some(CT.mal), sale = CT.resultado(g).length + CT.mermaDelMes(g).length > 0; expect(sale).toBe(hoy.length > 0 && (d || !solo)); n += +sale; malas += +d; delete g.ctl!.ver; delete g.ctl!.verMerma } return { n, malas } }
    const s = ve(15, true), t = ve(15); expect(s.n).toBe(s.malas); expect(s.n).toBeGreaterThan(0); expect(t.n).toBeGreaterThan(t.malas)
  })
  it('con peor clima salen peor inventarios, mermas y arqueos', () => {
    const n = (clima: number) => { const t = { total: 0, merma: 0, arqueo: 0, rapido: 0 }, v = { ...t }; for (let s = 1; s <= 6; s++) { const { g, e } = con(4); g.rh.sem = s * 991; for (let d = 0; d < 360; d++) { g.rh.clima = clima; g.co[0].caja = Math.max(g.co[0].caja, 5e5); M.dia(g); C.atender(g); if (R.enEmpresa(g, e).length < 4) R.contratarVarios(g, e, 1); if (!CT.responsable(g, e)) R.ascender(g, R.enEmpresa(g, e)[0]); for (const a of e.ctl?.actas ?? []) if (a.dia === g.dia) { t[a.tipo] += a.pct; v[a.tipo]++ } } } return { total: t.total / v.total, merma: t.merma / v.merma, arqueo: t.arqueo / v.arqueo } }
    const bien = n(80), mal = n(20); expect(mal.total).toBeGreaterThan(bien.total * 1.5); expect(mal.merma).toBeGreaterThan(bien.merma * 1.3); expect(mal.arqueo).toBeGreaterThan(bien.arqueo); expect(mal.total).toBeGreaterThan(CT.tolInventario(con().e))
  })
  it('sin Contraloría ni Auditoría le toca al dueño; con ellas, no', () => {
    const { g } = con(); expect([CT.contralor(g).dueno, CT.auditor(g).dueno]).toEqual([true, true]); for (const p of ['jef:control', 'ger:auditoria'] as R.Puesto[]) g.rh.ej[p] = { nombre: p, foto: -1, hab: 70, sueldo: 9000, desde: 0, quejas: 0 }; expect([CT.contralor(g).nombre, CT.auditor(g).nombre]).toEqual(['jef:control', 'ger:auditoria']); correr(g, 100); cuadra(g)
  })
  it('el conteo rápido solo toca los productos de más valor', () => {
    const { g, e } = con(); correr(g, 20); const us = e.u.filter(u => u?.p && u.s.q > 0), l = CT.libreta(e); l.falta = l.base * 0.02; const { ps, parte } = CT.claseA(e), antes = us.map(u => u!.s.q); expect(parte).toBeGreaterThanOrEqual(0.7); CT.contar(g, e, CT.contralor(g), false); us.forEach((u, i) => { if (ps.includes(u!.p!)) expect(u!.s.q).toBeLessThan(antes[i]); else expect(u!.s.q).toBe(antes[i]) }); cuadra(g)
  })
})
describe('estrés y jerarquía', () => {
  const con = (n = 1) => { const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja += 2e7; g.co[0].capital += 2e7; for (let i = 0; i < n; i++) R.contratarVarios(g, abrir(g, 'tienda', ['pan', 'granos']), 2); return g }
  const pon = (g: M.Estado, p: R.Puesto, hab = 60) => { g.rh.ej[p] = { nombre: p, foto: -1, hab, sueldo: R.sueldoMercado(g, p, hab), desde: g.dia, quejas: 0, estres: 30 }; return g.rh.ej[p]! }
  it('dirigir más sin ayuda estresa más, y delegar lo baja', () => {
    expect(E.metaDueno(con(6))).toBeGreaterThan(E.metaDueno(con(2)) + 25); const g = con(6), a = E.metaDueno(g); for (const e of g.emp) if (e.co === 0) R.ascender(g, R.enEmpresa(g, e)[0]); const b = E.metaDueno(g); expect(b).toBeLessThan(a - 25); pon(g, 'jef:operaciones'); expect(E.metaDueno(g)).toBeLessThan(b); pon(g, 'dg'); expect(E.metaDueno(g)).toBeLessThan(30)
  })
  it('arriba de 85 % baja el clima y el rendimiento; arriba de 95 % empeora cada día', () => {
    const g = con(), c = R.climaMeta(g), n = R.efectos(g, 0).atrae; g.rh.dir.estres = 84; expect(R.climaMeta(g)).toBeCloseTo(c); g.rh.dir.estres = 92; expect(R.climaMeta(g)).toBeLessThan(c - 8); expect(R.efectos(g, 0).atrae).toBeLessThan(n); expect(R.efectos(g, 1).atrae).toBe(1)
    g.rh.dir.estres = 98; const v = E.contagio(g); g.rh.grave = 60; expect(E.contagio(g)).toBeLessThan(v - 0.15); g.rh.grave = 9999; expect(E.contagio(g)).toBeGreaterThan(0.45)
  })
  it('resolver problemas suma estrés a quien los atiende', () => {
    const g = con(), e = g.emp.find(x => x.co === 0)!; g.rh.dir.estres = 30; C.dificil(g, e); expect(E.de(g.rh.dir)).toBeGreaterThan(43); const h = con(), f = h.emp.find(x => x.co === 0)!, q = R.enEmpresa(h, f)[0]; R.ascender(h, q); const yo = E.de(h.rh.dir), s = E.de(q); C.dificil(h, f); expect(E.de(q)).toBeGreaterThan(s + 8); expect(E.de(h.rh.dir) - yo).toBeLessThan(9)
  })
  it('lo operativo va a la jefatura y lo estratégico a gerencia y dirección', () => {
    const g = con(), c = { id: 0, tipo: 'proveedor', emp: g.emp.find(e => e.co === 0)!.id, a: -1, dia: 0, txt: '', justo: false } as C.Caso, quien = () => C.responsable(g, c)?.nombre
    for (const p of ['dg', 'compras', 'ger:compras', 'rh'] as R.Puesto[]) pon(g, p); expect(quien()).toBeUndefined(); pon(g, 'jef:compras'); expect(quien()).toBe('jef:compras')
    const d = { ...c, tipo: 'demanda', monto: 9000 } as C.Caso; expect(C.responsable(g, d)!.nombre).toBe('rh'); const k = pon(g, 'ger:rh'); expect(C.responsable(g, d)!.nombre).toBe('ger:rh'); k.estres = 90; expect(C.responsable(g, d)!.nombre).toBe('rh')
  })
  it('delegar es más arriesgado con poca habilidad o mucho estrés, y se cumple lo que se anuncia', () => {
    const g = con(), e = g.emp.find(x => x.co === 0)!, q = R.enEmpresa(g, e)[0]; R.ascender(g, q); const c = { id: 0, tipo: 'cliente', emp: e.id, a: -1, dia: g.dia, txt: '', justo: true } as C.Caso, p = (hab: number, estres: number) => { q.hab = hab; q.estres = estres; return C.acierto(g, c, C.delegados(g, c)[0]) }
    expect(p(90, 30)).toBeGreaterThan(p(50, 30) + 0.15); expect(p(60, 97)).toBeLessThan(p(60, 30)); expect(C.riesgo(p(95, 20))).toBe('bajo'); expect(C.riesgo(p(30, 20))).toBe('alto')
    const foto = JSON.stringify(g); for (const tipo of ['cliente', 'retardo', 'falta'] as const) { let bien = 0, prob = 0; for (let n = 0; n < 400; n++) { const h = JSON.parse(foto) as M.Estado, a = h.rh.gente[1]; h.rh.sem = n * 7919; const x = { ...c, tipo, a: tipo === 'cliente' ? -1 : a.id } as C.Caso; h.rh.casos = [x]; const j = C.delegados(h, x)[0]; prob = C.acierto(h, x, j); const r = C.delegar(h, x, j); if (r.bien) bien++; expect(h.rh.resueltos[0].ok).toBe(r.bien); expect(h.rh.casos.length).toBe(0) } expect(Math.abs(bien / 400 - prob)).toBeLessThan(0.08) }
  })
  it('con supervisor te preguntan; si confías en esa persona, no, y todos los problemas se pueden delegar', () => {
    const g = con(), e = g.emp.find(x => x.co === 0)!, q = R.enEmpresa(g, e)[0]; R.ascender(g, q); const yo = E.de(g.rh.dir); C.dificil(g, e); expect(g.rh.casos.length).toBe(1); expect(g.rh.casos[0].libre).toBe(true)
    const c = g.rh.casos[0], ops = C.opciones(g, c).find(o => !o.no)!, antes = E.de(g.rh.dir); C.decidir(g, c, ops.id); expect(E.de(g.rh.dir)).toBeGreaterThan(antes); expect(yo).toBeLessThan(100)
    g.rh.casos = []; g.rh.ultimoCaso = -99; q.solo = true; C.dificil(g, e); expect(g.rh.casos.length).toBe(0); cuadra(g)
    for (const p of ['jef:compras', 'jef:operaciones', 'jef:rh', 'rh'] as R.Puesto[]) pon(g, p, 30); delete q.solo; const foto = JSON.stringify(g)
    for (const tipo of ['pleito', 'insubordinacion', 'retardo', 'falta', 'abandono', 'romance', 'demanda', 'equipo'] as const) for (let n = 0; n < 12; n++) { const h = JSON.parse(foto) as M.Estado, [a, b] = h.rh.gente; h.rh.sem = n * 7919; const x = { id: 5, dia: h.dia, tipo, emp: e.id, a: a.id, b: b.id, txt: '', justo: n % 2 === 0, evid: n % 3 === 0, nombre: 'Ana', sueldo: 9000, monto: 1000, sub: 'caja' } as C.Caso; if (tipo === 'retardo' || tipo === 'falta') { x.a = b.id; delete x.b } h.rh.casos = [x]; const j = C.delegados(h, x)[0]; if (!j) { expect(['pleito', 'romance']).toContain(tipo); continue } expect(C.delegar(h, x, j).t).not.toContain('undefined'); expect(h.rh.casos.length).toBe(0); cuadra(h); correr(h, 3); cuadra(h) }
  })
  it('se crean, contratan y eliminan puestos; una jefatura cubre parte del departamento', () => {
    const g = con(); expect(R.crearPuesto(g, 'operaciones')).toBe(false); expect(R.crearPuesto(g, 'jef:reg:cancun')).toBe(false); expect(R.crearPuesto(g, 'jef:operaciones')).toBe(true); expect(g.rh.cand['jef:operaciones']!.length).toBe(3); expect(R.contratar(g, 'jef:operaciones', 2)).toBe(true); const a = R.alMando(g, 'operaciones'); expect(a).toBeGreaterThan(0.15); pon(g, 'operaciones'); expect(R.alMando(g, 'operaciones')).toBeGreaterThan(a)
    R.quitarPuesto(g, 'jef:operaciones'); expect(g.rh.creados).toContain('jef:operaciones'); R.despedir(g, 'jef:operaciones'); R.quitarPuesto(g, 'jef:operaciones'); expect(g.rh.creados).not.toContain('jef:operaciones'); correr(g, 60); cuadra(g)
    for (const p of ['dg', 'operaciones', 'ger:operaciones', 'jef:operaciones'] as R.Puesto[]) pon(g, p, 55); const s = ['dg', 'operaciones', 'ger:operaciones', 'jef:operaciones'].map(p => R.sueldoMercado(g, p as R.Puesto, 55)); expect([...s].sort((x, y) => y - x)).toEqual(s)
  })
  it('un aumento alivia una vez por trimestre y repartir el trabajo alivia más', () => {
    const g = con(9), e = pon(g, 'operaciones', 45); e.estres = 90; const m = E.metaPuesto(g, 'operaciones', e); expect(E.aumento(g, e)).toBe(true); const v = E.de(e); expect(v).toBeLessThan(80); expect(E.aumento(g, e)).toBe(false); expect(E.de(e)).toBe(v); expect(E.metaPuesto(g, 'operaciones', e)).toBeLessThan(m); pon(g, 'ger:operaciones'); expect(E.metaPuesto(g, 'operaciones', e)).toBeLessThan(m - 15)
  })
  it('quien pasa cuatro meses al límite se va, y a los tres meses se vuelve a preguntar', () => {
    const g = con(); pon(g, 'jef:rh'); g.rh.creados.push('jef:rh'); for (let i = 0; i < 119; i++) { if (g.rh.ej['jef:rh']) g.rh.ej['jef:rh'].estres = 100; M.dia(g); if (i === 0) expect(g.rh.alertas).toContain('jef:rh'); if (i === 5) g.rh.alertas = []; if (i === 50) expect(g.rh.alertas).not.toContain('jef:rh'); if (i === 95) expect(g.rh.alertas).toContain('jef:rh') } M.dia(g); expect(g.rh.ej['jef:rh']).toBeUndefined(); cuadra(g)
  })
  it('todas las salidas funcionan y el balance cuadra', () => {
    const g = con(5); pon(g, 'operaciones', 40); for (const q of ['dir', 'operaciones'] as const) for (const s of E.salidas(g, q)) { if (!g.rh.ej.operaciones) pon(g, 'operaciones'); expect(s.no).toBeUndefined(); if (s.hacer) expect(s.hacer()).toBeTruthy(); else expect(E.contratarEn(g, s.ver!)).toBeTruthy(); correr(g, 2); cuadra(g) }
  })
  it('con diez tiendas pasas a la presidencia', () => { const g = con(9); correr(g, 30); expect(R.cargoDueno(g)).toBe('Dirección general'); expect(R.disponible(g, 'dg')).toBe(false); abrir(g, 'tienda', ['pan']); correr(g, 30); expect(R.cargoDueno(g)).toBe('Presidencia (CEO)'); expect(E.contratarEn(g, 'dg')).toBeTruthy(); cuadra(g) })
})
describe('relaciones entre empleados', () => {
  const con = () => { const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja += 3e6; g.co[0].capital += 3e6; const e = abrir(g, 'tienda', ['pan', 'granos']), f = abrir(g, 'tienda', ['pan', 'granos']); R.contratarVarios(g, e, 3); g.dia = 400; const q = R.enEmpresa(g, e); q[0].desde = 10; q[1].desde = 200; q[0].hab = 30; q[1].hab = 70; return { g, e, f, q } }
  const caso = (g: M.Estado, x: Partial<C.Caso>) => { const c = { id: ++g.rh.numCaso, tipo: 'romance', emp: g.emp.find(e => e.co === 0)!.id, a: g.rh.gente[0].id, dia: g.dia, txt: '', justo: false, ...x } as C.Caso; g.rh.casos.push(c); return c }
  const ej = (g: M.Estado, p: R.Puesto) => { g.rh.ej[p] = { nombre: 'Jefe ' + p, foto: -1, hab: 60, sueldo: 20000, desde: 100, quejas: 0 } }
  it('sin evidencia solo se habla; si no funciona, vuelve con evidencia', () => {
    const { g, q } = con(); let volvio = false, sirvio = false
    for (let s = 1; s < 30 && !(volvio && sirvio); s++) { g.rh.sem = s * 77; delete q[0].amor; const c = caso(g, { b: q[1].id, evid: false }); expect(C.opciones(g, c).map(o => o.id)).toEqual(['hablar']); expect(C.decidir(g, c, 'ambos')).toBeNull(); expect(C.decidir(g, c, 'hablar')).toBeTruthy(); expect(g.rh.casos).not.toContain(c); if (q[0].amor) { const x = L.pendiente(g, q[0], g.emp.find(x => x.id === q[0].emp)!)!; expect(x.evid).toBe(true); expect(x.b).toBe(q[1].id); volvio = true } else sirvio = true }
    expect(volvio && sirvio).toBe(true); const c = caso(g, { b: q[1].id, evid: false }); correr(g, C.PLAZO); expect(g.rh.casos).not.toContain(c)
  })
  it('separar exige un puesto disponible en otra sucursal', () => {
    const { g, e, f, q } = con(), c = caso(g, { b: q[1].id, evid: true }); R.contratarVarios(g, f, 6); expect(C.opciones(g, c)[0].no).toMatch(/puesto disponible/); expect(C.decidir(g, c, 'separar')).toBeNull(); expect(g.rh.casos).toContain(c)
    for (const x of R.enEmpresa(g, f)) g.rh.gente.splice(g.rh.gente.indexOf(x), 1); g.rh.dueno = e.id; f.pot = 20000; R.ascender(g, q[1]); expect(C.decidir(g, c, 'separar')).toBeTruthy(); expect(q[0].emp).toBe(f.id); expect(q[1].emp).toBe(e.id)
  })
  it('desvincular paga solo el finiquito y se registra como renuncia por conflicto de intereses', () => {
    const { g, q } = con(), c = caso(g, { b: q[1].id, evid: true }), o = C.opciones(g, c); expect(o.map(x => x.id)).toEqual(['separar', 'sale1', 'sale0', 'ambos', 'liq1', 'liq0', 'liqambos', 'dejar']); expect(o[1].nombre).toContain(q[1].nombre); expect(o[2].nombre).toContain(q[0].nombre)
    const k = R.finiquito(g, q[0]), caja = g.co[0].caja; expect(k).toBeLessThan(R.indemnizacion(g, q[0])); C.decidir(g, c, 'sale0'); expect(g.co[0].caja).toBeCloseTo(caja - k, 4); expect(g.rh.bajas[0]).toMatchObject({ nombre: q[0].nombre, motivo: 'interes', pago: k }); expect(g.rh.gente).toContain(q[1]); cuadra(g)
    const h = con(), d = caso(h.g, { b: h.q[1].id, evid: true }); h.q[1].hab = 10; expect(C.opciones(h.g, d).length).toBe(6); const n = h.g.rh.gente.length; C.decidir(h.g, d, 'ambos'); expect(h.g.rh.gente.length).toBe(n - 2); cuadra(h.g)
  })
  it('con liquidación completa se paga más y nunca hay demanda, tampoco con un directivo', () => {
    for (const id of ['liq0', 'liq1', 'liqambos']) for (let s = 1; s <= 25; s++) for (const alto of [false, true]) {
      const { g, q } = con(); g.rh.sem = s * 991; ej(g, 'operaciones'); const a = q[0], b = alto ? g.rh.ej.operaciones! : q[1], van = id === 'liq0' ? [a] : id === 'liq1' ? [b] : [a, b], k = van.reduce((t, x) => t + R.indemnizacion(g, x), 0), caja = g.co[0].caja
      expect(C.decidir(g, caso(g, alto ? { pu: 'operaciones', nombre: b.nombre, evid: true } : { b: q[1].id, evid: true }), id)).toContain('demandarte'); expect(caja - g.co[0].caja).toBeCloseTo(k, 4); expect(g.rh.demandas.length).toBe(0); expect(g.rh.bajas.slice(0, van.length).every(x => x.motivo === 'despido')).toBe(true); expect(g.rh.gente.includes(a)).toBe(id === 'liq1'); cuadra(g)
    }
  })
  it('no hacer nada empeora el clima, más si hay jerarquía, y vuelve a pasar', () => {
    const { g, q } = con(), c0 = g.rh.clima; C.decidir(g, caso(g, { b: q[1].id, evid: true }), 'dejar'); const baja = c0 - g.rh.clima; expect(baja).toBeGreaterThan(3); expect(q[0].amor!.dia).toBeGreaterThanOrEqual(g.dia + 60); g.rh.clima = c0; R.ascender(g, q[0]); C.decidir(g, caso(g, { b: q[1].id, evid: true }), 'dejar'); expect(c0 - g.rh.clima).toBeGreaterThan(baja)
  })
  it('nadie resuelve su propio caso, y con un directivo también funciona', () => {
    const { g, q } = con(); R.ascender(g, q[0]); const c = caso(g, { b: q[1].id, evid: true }); expect(C.responsable(g, c)).toBeNull(); ej(g, 'jef:operaciones'); expect(C.responsable(g, c)!.nombre).toBe('Jefe jef:operaciones'); ej(g, 'operaciones'); const d = caso(g, { a: q[1].id, pu: 'operaciones', nombre: 'Jefe operaciones', evid: true }); expect(C.responsable(g, d)).toBeNull(); ej(g, 'rh'); expect(C.responsable(g, d)!.nombre).toBe('Jefe rh')
    g.rh.casos = [d]; C.decidir(g, d, 'sale1'); expect(g.rh.ej.operaciones).toBeUndefined(); expect(g.rh.bajas[0].nombre).toBe('Jefe operaciones'); correr(g, 30); cuadra(g)
  })
  it('surgen entre personas del mismo nivel y de distinto nivel', () => {
    const { g, e, q } = con(); R.ascender(g, q[0]); ej(g, 'operaciones'); let igual = 0, distinto = 0, dire = 0; for (let i = 0; i < 200; i++) { const x = L.crear(g, e, q[i % 3])!; if (x.pu) dire++; else if (L.jerarquia(L.pareja(g, x)!)) distinto++; else igual++; expect(x.a).not.toBe(x.b) } expect(Math.min(igual, distinto, dire)).toBeGreaterThan(15)
  })
  it('quien firma por presión puede demandar: conciliar, juicio o perder por no ir', () => {
    let hubo = 0, gano = 0, perdio = 0
    for (let s = 1; s <= 60; s++) { const { g, q } = con(); g.rh.sem = s * 991; const monto = R.indemnizacion(g, q[0]) - R.finiquito(g, q[0]); C.decidir(g, caso(g, { b: q[1].id, evid: true }), 'sale0'); if (!g.rh.demandas.length) continue
      hubo++; expect(g.rh.demandas[0].monto).toBe(monto); g.dia = g.rh.demandas[0].dia; g.rh.casos = []; C.dia(g); const c = g.rh.casos.find(x => x.tipo === 'demanda')!; expect(c.monto).toBe(monto); expect(C.responsable(g, c)).toBeNull(); expect(g.rh.demandas.length).toBe(0)
      const caja = g.co[0].caja, id = ['conciliar', 'juicio', 'dejar'][hubo % 3]; C.decidir(g, c, id); const pago = caja - g.co[0].caja; expect(g.rh.casos).not.toContain(c)
      if (id === 'conciliar') expect(pago).toBeCloseTo(monto, 4); else if (id === 'dejar') expect(pago).toBeCloseTo(monto * 1.5, 4); else if (pago < 10_000) gano++; else { perdio++; expect(pago).toBeGreaterThan(monto * 1.5) } cuadra(g) }
    expect(hubo).toBeGreaterThan(12); expect(hubo).toBeLessThan(36); expect(gano + perdio).toBeGreaterThan(3)
  })
  it('Recursos Humanos baja el riesgo y lleva las demandas; cerrar el local no las borra', () => {
    const { g, e, f, q } = con(), p = L.riesgoDemanda(g, q[0]); ej(g, 'rh'); expect(L.riesgoDemanda(g, q[0])).toBeLessThan(p); g.rh.delega = true; g.rh.demandas = [{ nombre: 'Ana', emp: e.id, monto: 9000, dia: g.dia }]; C.dia(g); expect(g.rh.resueltos.find(r => r.tipo === 'demanda')!.quien).toContain('Recursos Humanos'); delete g.rh.ej.rh
    g.rh.demandas = [{ nombre: 'Eva', emp: e.id, monto: 9000, dia: g.dia }]; M.venderEmpresa(g, e); C.dia(g); expect(g.rh.casos.find(c => c.tipo === 'demanda')!.emp).toBe(f.id); correr(g, C.PLAZO + 1); expect(g.rh.casos.some(c => c.tipo === 'demanda')).toBe(false); cuadra(g)
  })
})
describe('buzón: tres días para decidir', () => {
  const con = () => { const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja += 3e6; g.co[0].capital += 3e6; const e = abrir(g, 'tienda', ['pan', 'granos']); R.contratarVarios(g, e, 4); g.dia = 31; g.rh.ultimoCaso = 1e9; return { g, e, q: R.enEmpresa(g, e) } }
  const mete = (g: M.Estado, a: R.Empleado, x: Partial<C.Caso> = {}) => { const c = { id: 900 + g.rh.casos.length, tipo: 'falta', emp: a.emp, a: a.id, dia: g.dia, txt: '', justo: false, ...x } as C.Caso; g.rh.casos.push(c); return c }
  const pasa = (g: M.Estado) => { g.dia++; C.dia(g) }
  it('espera dos días y al tercero cuenta como no hacer nada', () => {
    const { g, q } = con(), c = mete(g, q[0]), clima = g.rh.clima; expect(C.PLAZO).toBe(3); pasa(g); pasa(g); expect(g.rh.casos).toContain(c); expect(g.rh.clima).toBe(clima)
    pasa(g); expect(g.rh.casos).not.toContain(c); expect(g.rh.clima).toBeLessThan(clima); expect(g.avisos.some(a => a.txt.startsWith('No atendiste'))).toBe(true)
  })
  it('elegir antes del plazo lo saca del buzón y no se cobra dos veces', () => {
    const { g, q } = con(), c = mete(g, q[0]); pasa(g); expect(C.decidir(g, c, 'hablar')).toBeTruthy(); expect(g.rh.casos).not.toContain(c); for (let i = 0; i < 4; i++) pasa(g); expect(g.avisos.some(a => a.txt.startsWith('No atendiste'))).toBe(false)
  })
  it('cada problema lleva su propio plazo, también tras guardar y cargar', () => {
    let { g, q } = con(); mete(g, q[0]); pasa(g); pasa(g); mete(g, q[1], { id: 950 }); g = JSON.parse(JSON.stringify(g)); expect(g.rh.casos.map(c => c.id)).toEqual([900, 950]); pasa(g); expect(g.rh.casos.map(c => c.id)).toEqual([950]); pasa(g); expect(g.rh.casos.map(c => c.id)).toEqual([950]); pasa(g); expect(g.rh.casos.some(c => c.id === 950)).toBe(false)
  })
})
describe('expediente de cada persona', () => {
  const con = () => { const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja += 3e6; g.co[0].capital += 3e6; const e = abrir(g, 'tienda', ['pan', 'granos']); R.contratarVarios(g, e, 4); g.dia = 31; g.rh.ultimoCaso = 1e9; return { g, q: R.enEmpresa(g, e) } }
  const caso = (g: M.Estado, a: R.Empleado, x: Partial<C.Caso> = {}) => { const c = { id: 900, tipo: 'retardo', emp: a.emp, a: a.id, dia: g.dia, txt: 'Llegó tarde.', justo: false, ...x } as C.Caso; g.rh.casos.push(c); return c }
  it('los datos personales son coherentes, estables y la edad avanza', () => {
    const { g, q } = con(), base = q[0], vistos = new Set<string>()
    for (let i = 0; i < 2000; i++) { const p = Pf.perfil(g, { ...base, id: i, desde: g.dia, edu: undefined }); expect(p.edad).toBeGreaterThanOrEqual(18); expect(p.edad).toBeLessThan(57); expect(p.hijos).toBeLessThanOrEqual(Math.max(0, Math.floor((p.edad + 1 - 18) / 3))); if (p.edad < 22) expect(p.educacion).not.toMatch(/^Licenciatura/); vistos.add(p.civil).add(p.educacion) } expect(vistos.size).toBe(11)
    const a = Pf.perfil(g, base); expect(Pf.perfil(JSON.parse(JSON.stringify(g)), base)).toEqual(a); g.dia += 720; expect(Pf.perfil(g, base)).toEqual({ ...a, edad: a.edad + 2 })
    const j = { nombre: 'A', foto: -1, hab: 60, sueldo: 1, desde: 10, quejas: 0 } as R.Ejecutivo, d = Pf.perfil(g, j, 'rh'); j.nombre = 'B'; expect(Pf.perfil(g, j, 'rh')).toEqual(d); expect(d.edad).toBeGreaterThanOrEqual(30)
  })
  it('cada caso queda en el expediente, con acta o sin ella, y no se borra al año', () => {
    const { g, q } = con(); C.decidir(g, caso(g, q[0]), 'hablar'); C.decidir(g, caso(g, q[0], { tipo: 'insubordinacion' }), 'suspender'); C.decidir(g, caso(g, q[1], { tipo: 'pleito', b: q[2].id }), 'acta')
    expect(Pf.historial(q[0]).map(r => [r.tit, !!r.acta, !!r.susp])).toEqual([['Insubordinación', true, true], ['Llega tarde', false, false]]); expect(Pf.historial(q[1])[0].acta && Pf.historial(q[2])[0].acta).toBe(true); expect(Pf.historial(q[3])).toEqual([])
    g.dia += 400; expect(R.actas(g, q[0])).toBe(0); expect(Pf.historial(q[0]).length).toBe(2); C.decidir(g, caso(g, q[3], { tipo: 'romance', b: q[2].id, evid: false }), 'hablar'); expect(Pf.historial(q[3])).toEqual([])
    for (let i = 0; i < 30; i++) C.decidir(g, caso(g, q[3]), 'hablar'); expect(q[3].hist!.length).toBe(Pf.TOPE)
  })
  it('las partidas anteriores recuperan sus reportes y actas', () => {
    const { g, q } = con(); C.decidir(g, caso(g, q[0]), 'acta'); q[1].actas = [20]; for (const x of q) delete x.hist; g.rh.resueltos[0].txt = `El acta funcionó con ${q[0].nombre}.`; Pf.recuperar(g); expect(Pf.historial(q[0])).toHaveLength(1); expect(Pf.historial(q[0])[0]).toMatchObject({ tit: 'Llega tarde', acta: true }); expect(Pf.historial(q[1])[0]).toMatchObject({ tit: 'Acta levantada', dia: 20 }); expect(Pf.historial(q[2])).toEqual([])
  })
})
describe('estudios y contratación personalizada', () => {
  const con = () => { const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja += 3e6; g.co[0].capital += 3e6; const e = abrir(g, 'tienda', ['pan', 'granos']); return { g, e } }
  it('más estudios: aprende más rápido, pide más y asciende mejor, una sola vez', () => {
    const { g, e } = con(); R.contratarVarios(g, e, 2); const [a, b] = R.enEmpresa(g, e); a.edu = 'Licenciatura'; b.edu = 'Primaria'; a.hab = b.hab = 40; for (const q of [a, b]) q.sueldo = 30000; g.rh.clima = 100
    for (let i = 0; i < 12; i++) R.cierre(g, 1); expect(a.hab).toBeCloseTo(40 + 12 * 0.35 * 1.4, 5); expect(b.hab).toBeCloseTo(40 + 12 * 0.35 * 0.7, 5); expect(Pf.efecto('Licenciatura').pide).toBeGreaterThan(Pf.efecto('Primaria').pide)
    const h = a.hab; R.ascender(g, a); expect(a.hab).toBeCloseTo(h + 6, 5); a.oficio = 'ventas'; R.ascender(g, a); expect(a.hab).toBeCloseTo(h + 6, 5)
    g.rh.ej.rh = { nombre: 'Z', foto: -1, hab: 50, sueldo: 20000, desde: 0, quejas: 0, edu: 'Maestría' }; R.capacitar(g, 'rh'); expect(g.rh.ej.rh!.hab).toBe(58)
  })
  it('en promedio los estudios no cambian el ritmo del juego', () => {
    let r = 0, k = 0; const n = 20000; for (let i = 0; i < n; i++) { const x = Pf.efecto(Pf.estudios('p' + i)); r += x.ritmo; k += x.pide } expect(r / n).toBeCloseTo(1, 1); expect(k / n).toBeGreaterThan(0.99); expect(k / n).toBeLessThan(1.02)
  })
  it('el nombre y la foto elegidos llegan a la nómina; sin cambios, todo queda igual', () => {
    const { g, e } = con(); R.publicar(g, e); const [a, b] = g.rh.aspira!, n = b.nombre; a.nombre = 'Doña Lupita'; a.img = 'data:x'; const edu = a.edu; R.contratarAspirante(g, e, 0); R.contratarAspirante(g, e, 0)
    const [x, y] = R.enEmpresa(g, e).slice(-2); expect(x).toMatchObject({ nombre: 'Doña Lupita', img: 'data:x', edu }); expect(Pf.perfil(g, x).educacion).toBe(edu); expect(y.nombre).toBe(n); expect('img' in y).toBe(false); cuadra(g)
    R.crearPuesto(g, 'jef:operaciones'); const c = g.rh.cand['jef:operaciones']![0]; c.nombre = 'Beto'; c.img = 'data:y'; R.contratar(g, 'jef:operaciones', 0); const j = g.rh.ej['jef:operaciones']!; expect(j).toMatchObject({ nombre: 'Beto', img: 'data:y', foto: -1 });
  })
  it('nombre y foto se eligen una sola vez, sin alterar el perfil', () => {
    const { g, e } = con(); R.contratarVarios(g, e, 1); const q = R.enEmpresa(g, e).at(-1)!, n = q.nombre, a = Pf.perfil(g, q); expect(q.fijo).toBeUndefined(); expect(R.fijar(g, q, { nombre: '  ' })).toBe(false)
    expect(R.fijar(g, q, { nombre: ' Rosario  Uc ', img: 'data:x' })).toBe(true); expect(q).toMatchObject({ nombre: 'Rosario Uc', orig: n, img: 'data:x', fijo: true }); expect(Pf.perfil(g, q)).toEqual(a); expect(R.fijar(g, q, { nombre: 'Otra' })).toBe(false); expect(q.nombre).toBe('Rosario Uc')
    R.publicar(g, e); R.contratarAspirante(g, e, 0); const z = R.enEmpresa(g, e).at(-1)!; expect(z.fijo).toBe(true); expect(R.fijar(g, z, { nombre: 'Otra' })).toBe(false)
    const d = g.rh.dir; R.crearPuesto(g, 'jef:operaciones'); g.rh.cand['jef:operaciones']![0].foto = d.foto; R.contratar(g, 'jef:operaciones', 0); const j = g.rh.ej['jef:operaciones']!; expect(j.foto).toBe(-1); expect(R.fijar(g, j, { nombre: 'Otro', foto: 3 })).toBe(true); expect(R.fijar(g, j, { nombre: 'Otra' })).toBe(false); const f = d.foto; expect(R.fijar(g, d, { nombre: 'Ana', foto: j.foto })).toBe(true); expect(d).toMatchObject({ nombre: 'Ana', foto: f }); expect(R.fijar(g, d, { nombre: 'Eva' })).toBe(false)
  })
  it('cada empresa tiene sus candidatos, y uno más por vacante extra', () => {
    const { g, e } = con(), f = abrir(g, 'tienda', ['pan', 'granos']), caja = g.co[0].caja; expect(R.publicar(g, e, 3)).toBe(true); expect(g.co[0].caja).toBeCloseTo(caja - 3 * R.costoVacante(g), 5); expect(R.aspirantes(g, e)).toHaveLength(5); R.publicar(g, f); expect(R.aspirantes(g, e)).toHaveLength(5); expect(R.aspirantes(g, f)).toHaveLength(3); R.publicar(g, e); expect(R.aspirantes(g, e)).toHaveLength(3); cuadra(g)
  })
  it('cuando alguien se va sin avisar puedes buscar candidatos', () => {
    const { g, e } = con(), n = R.enEmpresa(g, e).length, c = { id: 900, tipo: 'abandono', emp: e.id, a: 777, nombre: 'Luis', sueldo: 9000, dia: g.dia, txt: '', justo: false } as C.Caso; g.rh.casos.push(c); expect(C.decidir(g, c, 'candidatos')).toContain('Luis'); expect(R.aspirantes(g, e)).toHaveLength(3); expect(R.enEmpresa(g, e)).toHaveLength(n); expect(g.rh.casos).not.toContain(c); cuadra(g)
  })
})

describe('compañía grande', () => {
  const grande = (n = 10) => { const g = M.nuevaPartida('merida', 'X', 5); g.modo = 'experto'; for (let i = 0; i < n; i++) abrir(g, 'tienda', ['pan', 'granos', 'refresco']).hist = [9e3, 9e3, 9e3]; g.co[0].caja += 9e6; g.co[0].capital += 9e6; return g }
  const gerente = (g: M.Estado) => { g.rh.ej['ger:rh'] = { nombre: 'G', foto: -1, hab: 60, sueldo: 2e4, desde: 0, quejas: 0 }; return g }
  /** Meses cerrados con buenos números, sin simularlos. */
  const historia = (g: M.Estado, n: number, neta = 5e5) => { const c = g.co[0]; correr(g, 30); const m = c.hist[0]; c.hist = Array.from({ length: n }, () => ({ ...m, neta, merma: 0, l: { ...m.l, ventas: 3e6 } })) }
  it('el centro pide 10 tiendas, y solo hay un corporativo', () => {
    const g = grande(9), s = lote(g, 'cedis'), o = lote(g, 'oficina'); expect(M.construir(g, 0, 'cedis', s.x, s.y, [])).toBeNull(); expect(M.construir(g, 0, 'oficina', o.x, o.y, [])).toBeNull()
    abrir(g, 'tienda', ['pan']); expect(M.construir(g, 0, 'cedis', s.x, s.y, [])).toBeTruthy(); expect(M.requisitos(g, 0, 'oficina', true)[0].ok).toBe(false); gerente(g); const q = lote(g, 'oficina'); expect(M.construir(g, 0, 'oficina', q.x, q.y, [])).toBeTruthy(); const p = lote(g, 'oficina'); expect(M.construir(g, 0, 'oficina', p.x, p.y, [])).toBeNull(); correr(g, 95); cuadra(g)
  })
  it('el centro abarata el surtido según su personal y la ciudad', () => {
    const g = grande(), t = M.tiendasDe(g, 0)[0], antes = M.proveedores(g, t, 'pan').find(o => !o.e)!, s = lote(g, 'cedis'), c = M.construir(g, 0, 'cedis', s.x, s.y, [])!; expect(COR.reparto(g, t)).toBe(0)
    R.contratarVarios(g, c, R.necesita(g, c)); const k = COR.reparto(g, t), hoy = M.proveedores(g, t, 'pan').find(o => !o.e)!; expect(k).toBeGreaterThan(0.8); expect(hoy.precio / antes.precio).toBeCloseTo(1 - 0.08 * k, 5); expect(hoy.flete).toBeLessThan(antes.flete)
    c.ci = 'cancun'; expect(COR.reparto(g, t)).toBeCloseTo(k * 0.5, 1); cuadra(g)
  })
  const lista = (r: B.Ruta) => { const g = gerente(grande()), o = abrir(g, 'oficina', []); historia(g, 40); R.crearPuesto(g, 'control'); g.rh.abiertos.includes('control') || g.rh.abiertos.push('control'); g.rh.ej.control = { nombre: 'C', foto: -1, hab: 70, sueldo: 3e4, desde: 0, quejas: 0 }; expect(B.transformar(g, r)).toBe(true); expect(B.gobernar(g, true)).toBe(true); Object.assign(B.de(g), { meses: 24, limpios: 4 }); return { g, o } }
  it('la simplificada sale a Bolsa: cuadra, diluye y respeta sus topes', () => {
    const { g } = lista('simple'); expect(B.paraOfrecer(g).filter(q => !q.ok)).toEqual([]); g.soc.socio = { nombre: 'S', pct: 0.3, puso: 1, desde: 0, recibido: 0 }
    const o = B.oferta(g, 0.2), caja = g.co[0].caja; expect(B.ofrecer(g, 0.35)).toBe(false); expect(B.ofrecer(g, 0.2)).toBe(true); expect(g.co[0].caja).toBeCloseTo(caja + o.neto, 3); expect(B.partePublico(g)).toBeCloseTo(0.2); expect(B.parteSocio(g)).toBeCloseTo(0.24); expect(B.parteTuya(g)).toBeCloseTo(0.56); cuadra(g)
    expect(B.ofrecer(g, 0.05)).toBe(false); expect(B.gobernar(g, false)).toBe(false); expect(B.oferta(g, 0.15).no).toBeTruthy(); correr(g, 400); cuadra(g); expect(g.bolsa!.cotiza!.precio).toBeGreaterThan(0)
  })
  it('la clásica exige 20 millones de UDIS y 15 % para el público', () => {
    const { g } = lista('clasica'); expect(B.paraOfrecer(g).filter(q => !q.ok)).toHaveLength(1); expect(B.ofrecer(g, 0.25)).toBe(false); g.co[0].caja += 2e8; g.co[0].capital += 2e8
    expect(B.paraOfrecer(g).every(q => q.ok)).toBe(true); expect(B.ofrecer(g, 0.1)).toBe(false); g.soc.socio = { nombre: 'S', pct: 0.45, puso: 1, desde: 0, recibido: 0 }; expect(B.oferta(g, 0.15).no).toContain('control'); g.soc.socio = null; expect(B.ofrecer(g, 0.15)).toBe(true); cuadra(g)
  })
  it('auditoría mes a mes, y suspensión si los reportes salen mal', () => {
    const { g } = lista('simple'), b = B.de(g); b.meses = 0; g.dia = 30; B.gobernar(g, false); B.cierre(g); expect(b.meses).toBe(0); B.gobernar(g, true); B.cierre(g); expect(b.meses).toBe(1)
    Object.assign(b, { meses: 12, limpios: 2 }); expect(B.ofrecer(g, 0.1)).toBe(true); const c = b.cotiza!; delete g.rh.ej.control; g.dia = 90; B.cierre(g); expect(c.suspendida).toBeUndefined(); g.dia = 180; B.cierre(g); expect(c.suspendida).toBe(true); expect(b.confianza).toBeLessThan(0.8)
    g.rh.ej.control = { nombre: 'C', foto: -1, hab: 70, sueldo: 3e4, desde: 0, quejas: 0 }; g.dia = 270; B.cierre(g); expect(c.suspendida).toBeUndefined(); cuadra(g)
  })
  it('para la Bolsa sirven 10 tiendas, 3 supermercados o una fábrica, si ganan dinero', () => {
    const va = (t: number, s: number, f: number, gana = 9e3) => { const g = grande(t + s); M.tiendasDe(g, 0).slice(0, s).forEach(e => { e.sup = { sanas: 5 } as M.Empresa['sup'] }); for (let i = 0; i < f; i++) { g.co[0].caja += 2e7; g.co[0].capital += 2e7; abrir(g, 'fabrica', ['pan']) } for (const e of g.emp) if (e.co === 0) e.hist = [gana, gana, gana]; return B.paraTransformar(g)[0].ok }
    expect([va(10, 0, 0), va(0, 3, 0), va(0, 0, 1), va(5, 2, 0)]).toEqual([true, true, true, true]); expect([va(9, 0, 0), va(0, 2, 0), va(2, 2, 0), va(0, 0, 1, -1), va(0, 3, 0, -1)]).toEqual([false, false, false, false, false])
  })
  it('el centro de distribución se abre con dos supermercados, no con uno', () => {
    for (const n of [1, 2]) { const g = grande(n); for (const e of M.tiendasDe(g, 0)) e.sup = { sanas: 5 } as M.Empresa['sup']; const s = lote(g, 'cedis'), q = M.requisitos(g, 0, 'cedis', false)[0]; expect(q.txt).toContain(`llevas ${n} supermercado`); expect(q.ok).toBe(n === 2); expect(!!M.construir(g, 0, 'cedis', s.x, s.y, [])).toBe(n === 2) }
  })
  it('con una sola fábrica se completa todo el camino a la Bolsa', () => {
    const g = M.nuevaPartida('merida', 'X', 5); g.modo = 'experto'; g.co[0].caja += 4e7; g.co[0].capital += 4e7; const s0 = lote(g, 'oficina'); expect(M.construir(g, 0, 'oficina', s0.x, s0.y, [])).toBeNull()
    const f = abrir(g, 'fabrica', ['pan']); f.hist = [9e4, 9e4, 9e4]; gerente(g); const s = lote(g, 'oficina'); expect(M.construir(g, 0, 'oficina', s.x, s.y, [])).toBeTruthy(); historia(g, 14); expect(R.disponible(g, 'finanzas')).toBe(true)
    f.hist = [9e4, 9e4, 9e4]; expect(B.transformar(g, 'simple')).toBe(true); expect(B.ofrecer(g, 0.1)).toBe(false); B.gobernar(g, true); expect(E.contratarEn(g, 'finanzas')).toBeTruthy(); expect(B.revision(g).filter(q => !q.ok)).toEqual([]); Object.assign(B.de(g), { meses: 12, limpios: 2 }); expect(B.ofrecer(g, 0.1)).toBe(true); cuadra(g)
  })
  it('atender el estrés de alguien que ya se fue no truena', () => { const g = grande(1); g.rh.alertas.push('control'); expect(() => E.atender(g)).not.toThrow() })
})

describe('exportar e importar', () => {
  const juega = () => { const g = M.nuevaPartida('merida', 'Ñandú & Cía', 7, 'Lía', 0, 1); for (let i = 0; i < 95; i++) M.dia(g); return g }
  it('la partida regresa idéntica por archivo y por código', async () => {
    const g = juega(), antes = JSON.stringify(g)
    for (const t of [aTexto(g), await aCodigo(g), (await aCodigo(g)).replace(/(.{76})/g, '$1\n') + '\n', JSON.stringify(g)]) { const r = await deTexto(t); expect(typeof r).toBe('object'); expect(JSON.parse(JSON.stringify(r))).toEqual(JSON.parse(antes)) }
    expect(nombreArchivo(g)).toBe('emporio-nandu-cia-dia95.json')
  })
  it('rechaza lo que no es una partida, sin tronar', async () => {
    const g = juega(), c = await aCodigo(g), roto = { ...g, mkt: null }
    for (const t of ['', 'hola', '{}', 'null', '[]', '{"v":2,"co":[],"emp":[]}', c.slice(0, 900), JSON.stringify({ ...g, v: 1 }), JSON.stringify(roto), JSON.stringify({ ...g, dia: null })]) expect(typeof await deTexto(t)).toBe('string')
  })
  it('quita imágenes que apunten a internet', async () => {
    const g = juega(); g.rh.dir.img = 'https://ejemplo.com/x.png'
    const r = await deTexto(aTexto(g)); expect(typeof r === 'object' && r.rh.dir.img).toBeUndefined()
    g.rh.dir.img = 'data:image/jpeg;base64,AAAA'; const q = await deTexto(aTexto(g)); expect(typeof q === 'object' && q.rh.dir.img).toBe('data:image/jpeg;base64,AAAA')
  })
})
describe('rangos y récords', () => {
  it('el rango sube, avisa y no baja', () => {
    const g = M.nuevaPartida('merida', 'X', 5); M.dia(g); expect(g.rango).toBe(0); g.co[0].caja += 12e6; g.co[0].capital += 12e6; M.dia(g); expect(RG.RANGOS[g.rango!].nombre).toBe('Empresario'); expect(g.avisos.some(a => a.txt.includes('Empresario'))).toBe(true)
    g.co[0].caja -= 12e6; g.co[0].capital -= 12e6; M.dia(g); expect(g.rango).toBe(2)
  })
  it('descuenta la inflación y respeta las fronteras', () => { expect([2e6 - 1, 2e6, 1e8, 1e9].map(RG.rangoDe)).toEqual([0, 1, 3, 5]); const g = M.nuevaPartida('merida', 'X', 5); g.pl = 2; expect(RG.patrimonioReal(g)).toBeCloseTo(250_000) })
  it('los récords solo mejoran y las misiones no cuentan', () => {
    const g = M.nuevaPartida('merida', 'Uno', 5), h = M.nuevaPartida('campeche', 'Dos', 5); g.dia = 800; h.dia = 400; const r = RG.superar(RG.superar({}, g), h)
    expect(r.anos).toEqual({ v: 2, quien: 'Uno' }); expect(r.patrimonio).toEqual({ v: 500_000, quien: 'Uno' }); expect(r.tiendas).toBeUndefined(); const c = CA.empezar('cortina', 'Tres', 5); c.dia = 9000; expect(RG.superar(r, c)).toBe(r)
  })
})
describe('campaña', () => {
  const jugarMision = (id: string, s: number, bien: boolean) => {
    const g = CA.empezar(id, 'X', s)
    for (let d = 0; d < 1801 && !g.mision!.fin; d++) {
      if (bien && id === 'herencia') {
        if (d % 30 === 0) for (const c of A.consejos(g)) { if (c.hacer) { if (c.hacer()) A.omitir(g, c.id) } else if (c.ir!.t === 'empresa' && c.ir!.vacantes) R.contratarVarios(g, g.emp.find(e => e.co === 0)!, c.ir!.vacantes) }
        if (d === 2) { R.ponerPolitica(g, 1.12); for (const e of M.tiendasDe(g, 0)) for (const u of e.u) if (u?.t === 'venta') u.modo = 'gerente' }
      } else if (bien && d % 15 === 0) { administrar(g, false, false, !g.emp.some(e => e.co === 0)); if (g.credito && g.co[0].caja > 90_000) M.adelantar(g, g.co[0].caja - 90_000) }
      M.dia(g); C.atender(g)
    } cuadra(g); return g
  }
  it('las tres misiones se pueden cumplir, la mayoría con tres estrellas', () => {
    for (const m of CA.CAMPANA.filter(q => q.cap === 1)) { const r = [1, 2, 3, 4, 5].map(s => jugarMision(m.id, s * 77, true).mision!); expect(r.filter(x => x.fin === 'bien').length, m.id).toBeGreaterThanOrEqual(4); expect(r.filter(x => CA.contar(x.estrellas) === 3).length, m.id).toBeGreaterThanOrEqual(3) }
  }, 30000)
  it('sin hacer nada se pierden', () => { for (const m of CA.CAMPANA.filter(q => q.cap === 1)) for (const s of [77, 154]) { const x = jugarMision(m.id, s, false).mision!; expect(x.fin, m.id).toBe('mal'); expect(x.motivo).toBeTruthy() } }, 30000)
  it('la herencia empieza cuadrada, abierta y perdiendo dinero', () => { const g = CA.empezar('herencia', 'X', 77); cuadra(g); expect(g.emp.filter(e => e.co === 0).length).toBe(1); correr(g, 30); expect(g.co[0].hist[0].neta).toBeLessThan(0); const h = g.co[0].hist[0]; expect(Math.abs(h.dCaja)).toBeLessThan(180_000); cuadra(g) })
  it('pagar todo el crédito el primer día no la cumple', () => { const g = CA.empezar('fiado', 'X', 77); M.adelantar(g, 1e9); expect(g.credito).toBeNull(); correr(g, 40); expect(g.mision!.fin).toBeUndefined() })
  it('más de 15 días en rojo pierde «Todo fiado»', () => { const g = CA.empezar('fiado', 'X', 77); const q = g.co[0]; q.capital -= 9e6; q.caja -= 9e6; correr(g, 15); expect(g.mision!.fin).toBeUndefined(); correr(g, 1); expect(g.mision!.fin).toBe('mal') })
  it('las estrellas se acumulan entre intentos y abren la siguiente', () => {
    const g = CA.empezar('cortina', 'X', 1); expect(CA.abierta({}, 0)).toBe(true); expect(CA.abierta({}, 1)).toBe(false); g.mision!.estrellas = [true, false, true]
    let a = CA.sumar({}, g); g.mision!.estrellas = [true, true, false]; a = CA.sumar(a, g); expect(a.cortina).toEqual([true, true, true]); expect(CA.abierta(a, 1)).toBe(true); expect(CA.abierta(a, 2)).toBe(false)
  })
  it('terminada, el tiempo ya no corre', () => { const g = CA.empezar('cortina', 'X', 1); g.mision!.fin = 'mal'; M.dia(g); expect(g.dia).toBe(0) })
})
describe('estudio', () => {
  const con = (n: number, s = 5, propio = 0.5) => { const g = M.nuevaPartida('merida', 'X', s, 'X', 0, propio); abrir(g, 'tienda', ['pan', 'embutidos', 'lacteos'].filter(p => P[p])); for (let m = 0; m < n; m++) { correr(g, 30); C.atender(g) } return g }
  it('los efectos del mes suman exactamente el cambio de utilidad', () => {
    for (const s of [3, 5, 9]) { const g = con(2, s); for (let m = 0; m < 24 && !g.fin; m++) { administrar(g, false); correr(g, 30); const p = EST.porque(g); if (!p) continue; const h = g.co[0].hist.slice(-2); expect(p.ahora).toBe(h[1].neta); expect(p.antes + p.causas.reduce((a, c) => a + c.v, 0) + p.resto).toBeCloseTo(p.ahora, 4); if (p.causas.length === 4) expect(Math.abs(p.resto)).toBeLessThanOrEqual(10 * Math.abs(p.causas[3].v) + 1) } }
  })
  it('las razones cuadran con los libros y con DuPont', () => {
    const g = con(14), x = EST.razones(g)!, v = (id: string) => x.r.find(r => r.id === id)!.n, h = g.co[0].hist.slice(-12), S = (f: (m: M.Mes) => number) => h.reduce((a, m) => a + f(m), 0), u = h.at(-1)!; expect(x.meses).toBe(12)
    expect(v('neto')).toBeCloseTo(S(m => m.neta) / S(m => m.l.ventas), 9); expect(v('roe')).toBeCloseTo(v('neto') * (S(m => m.l.ventas) / (u.patrimonio + u.deuda)) * ((u.patrimonio + u.deuda) / u.patrimonio), 9); expect(v('endeudamiento')).toBeCloseTo(u.deuda / (u.deuda + u.patrimonio), 9)
  })
  it('vender el punto de equilibrio deja la utilidad en cero, antes de impuestos', () => {
    const g = con(8), pe = EST.razones(g)!.r.find(r => r.id === 'equilibrio')!.n, h = g.co[0].hist, S = (f: (m: M.Mes) => number) => h.reduce((a, m) => a + f(m), 0) / h.length, ventas = S(m => m.l.ventas), variable = (S(m => m.l.costo) + S(m => m.merma ?? 0)) / ventas
    const fijo = ventas * (1 - variable) - S(m => m.neta + m.l.impuesto - m.l.otros); expect(pe * (1 - variable) - fijo).toBeCloseTo(0, 3)
  })
  it('lo que vence en un año respeta la gracia y no pasa del saldo', () => { const g = M.nuevaPartida('merida', 'X', 5, 'X', 0, 0.5), k = g.credito!; const a = EST.porVencer(g); expect(a).toBeGreaterThan(0); expect(a).toBeLessThan(k.cuota * 6); g.dia = 1200; expect(EST.porVencer(g)).toBeGreaterThan(a); k.saldo = 5000; expect(EST.porVencer(g)).toBeCloseTo(5000); g.credito = null; g.co[0].deuda = 700; expect(EST.porVencer(g)).toBe(700) })
  it('sin ventas no truena y cada ficha se puede leer en cualquier momento', () => { const n = M.nuevaPartida('cancun', 'X', 5); expect(EST.razones(n)).toBeNull(); expect(EST.porque(n)).toBeNull(); for (const g of [n, con(1), con(6)]) for (const f of Object.values(EST.GLOSARIO)) { const t = f.ej?.(g); if (t) expect(t).not.toMatch(/NaN|undefined|Infinity/) } })
})
describe('segundo capítulo', () => {
  const juega = (id: string, s: number, bien: boolean) => {
    const g = CA.empezar(id, 'X', s); cuadra(g)
    for (let d = 0; d < 1801 && !g.mision!.fin; d++) {
      if (bien && d % 15 === 0) {
        if (id === 'gente') { if (!d) R.ponerPolitica(g, 1.12); administrar(g, false, false, false); for (const p of g.rh.abiertos) if (!g.rh.ej[p] && g.co[0].caja > 150_000) R.contratar(g, p, 0) }
        else if (id === 'pan') {
          const ts = M.tiendasDe(g, 0), hay = g.emp.some(e => e.co === 0 && e.tipo === 'taller'); administrar(g, false, false, ts.length < 3)
          if (ts.length >= 3 && !hay) {
            for (const e of ts) if (!e.u.some(u => u?.t === 'venta' && u.p === 'pan')) { const v = e.u.findIndex(u => u?.t === 'venta'), c = e.u.findIndex(u => u?.t === 'compra' && u.p === e.u[v]!.p); M.cambiarProducto(g, e, c, 'pan'); M.cambiarProducto(g, e, v, 'pan') }
            const q = M.sitio(g, 'taller'); if (q && g.co[0].caja > M.costoTotal(g, 'taller', q.x, q.y, ['pan']) + 60_000) for (const u of M.construir(g, 0, 'taller', q.x, q.y, ['pan'])?.u ?? []) if (u?.t === 'venta') u.modo = 'gerente'
          }
          for (const e of g.emp) if (e.co === 0 && e.tipo === 'taller') R.contratarVarios(g, e, Math.max(0, R.necesita(g, e) - R.enEmpresa(g, e).length))
        } else administrar(g, false, true)
      }
      M.dia(g); C.atender(g)
    } cuadra(g); return g
  }
  for (const m of CA.CAMPANA.filter(q => q.cap === 2)) it(`campaña: «${m.nombre}» se gana jugando bien y se pierde sin hacer nada`, () => {
    const r = [77, 154, 231, 308, 385].map(s => juega(m.id, s, true)), ok = r.filter(g => g.mision!.fin === 'bien'); expect(ok.length).toBeGreaterThanOrEqual(3); expect(ok.some(g => CA.contar(g.mision!.estrellas) === 3)).toBe(true)
    for (const g of ok) expect(m.leccion(g)).not.toMatch(/NaN|undefined|Infinity/); expect(juega(m.id, 77, false).mision!.fin).toBe('mal')
  }, 40000)
  it('Altamar no pasa de su tope y las tiendas empiezan surtidas', () => { const g = CA.empezar('altamar', 'X', 7); for (const c of [0, 1]) for (const e of M.tiendasDe(g, c)) expect(e.u.some(u => u?.t === 'venta' && u.s.q > 0)).toBe(true); correr(g, 900); expect(M.tiendasDe(g, 1).length).toBeLessThanOrEqual(7) })
})
describe('tercer capítulo', () => {
  const juega = (id: string, s: number, bien: boolean) => {
    const g = CA.empezar(id, 'X', s), lim = CA.misionDe(g)!.limite * 30 + 1; cuadra(g)
    const hay = (t: string) => g.emp.some(e => e.co === 0 && e.tipo === t), c = g.co[0]
    const pon = (t: 'oficina' | 'cedis' | 'fabrica' | 'granja', ps: string[], col: number) => { const q = M.sitio(g, t, t === 'oficina'); if (hay(t) || !q || c.caja < M.costoTotal(g, t, q.x, q.y, ps) + col) return; const e = M.construir(g, 0, t, q.x, q.y, ps); if (e) for (const u of e.u) if (u?.t === 'venta') u.modo = 'gerente' }
    for (let d = 0; d < lim && !g.mision!.fin; d++) {
      if (bien && d % 15 === 0) {
        for (const e of g.emp) if (e.co === 0 && e.tipo !== 'tienda') { const f = R.necesita(g, e) - R.enEmpresa(g, e).length; if (f > 0) R.contratarVarios(g, e, f) }
        if (id === 'ciudades') {
          const falta = ['campeche', 'villahermosa', 'cancun'].find(q => !g.abiertas.includes(q)), vac = g.abiertas.find(q => !M.tiendasDe(g, 0).some(e => e.ci === q))
          for (const p of g.rh.abiertos) if (p.startsWith('reg:') && !g.rh.ej[p] && c.caja > 1e5) R.contratar(g, p, 1)
          M.ir(g, vac ?? g.sede); administrar(g, false, true, !!vac); if (!vac && falta && c.caja > M.costoPlaza(g, falta) + 620_000 * M.ciudadId(falta).inversion * g.pl) M.abrirPlaza(g, falta)
        } else if (id === 'campana') {
          administrar(g, false, false, false); pon('oficina', [], 3e5); B.gobernar(g, true); if (!g.rh.ej.finanzas && c.caja > 3e5) { if (!g.rh.abiertos.includes('finanzas')) R.crearPuesto(g, 'finanzas'); R.contratar(g, 'finanzas', 1) }
          if (!B.de(g).ruta) B.transformar(g, 'simple'); if (!B.de(g).cotiza && B.de(g).ruta) B.ofrecer(g, 0.2)
        } else { M.ir(g, 'merida'); pon('fabrica', ['pan'], 3e5); if (hay('fabrica')) { pon('granja', ['trigo', 'azucar'], 6e5); pon('cedis', [], 6e5) } if (hay('fabrica') || d > 360) administrarRed(g, true); else administrar(g, false, false, false) }
      }
      M.dia(g); C.atender(g)
    } cuadra(g); return g
  }
  for (const m of CA.CAMPANA.filter(q => q.cap === 3)) it(`final: «${m.nombre}» se gana con tres estrellas y se pierde sin hacer nada`, () => {
    // Siempre se gana; las tres estrellas salen con alguna de estas semillas.
    let g = juega(m.id, 77, true); for (const x of [79, 80]) { expect(g.mision!.fin).toBe('bien'); if (CA.contar(g.mision!.estrellas) === 3) break; g = juega(m.id, x, true) } expect(g.mision!.fin).toBe('bien'); expect(CA.contar(g.mision!.estrellas)).toBe(3); expect(m.leccion(g)).not.toMatch(/NaN|undefined|Infinity/); expect(m.leccion(g)).toBeTruthy(); expect(juega(m.id, 77, false).mision!.fin).toBe('mal')
  }, 100000)
  it('final: son diez misiones con ids y temas válidos, y no se cumplen solas', () => { expect(CA.CAMPANA).toHaveLength(10); expect(new Set(CA.CAMPANA.map(m => m.id)).size).toBe(10); for (const m of CA.CAMPANA) { const g = CA.empezar(m.id, 'X', 3); expect(m.metas(g).every(q => q.ok)).toBe(false); expect(m.leccion(g)).not.toMatch(/NaN|undefined|Infinity/) } })
})
describe('reporte escolar', () => {
  const quien = { nombre: 'José Ñ. (Pérez) \\', grupo: '3.º B', materia: 'Conta', texto: '' }, hoy = new Date(2026, 11, 31)
  const juega = (dias: number) => { const g = M.nuevaPartida('merida', 'Doña «Lucha» 😀', 5); for (let d = 0; d < dias; d++) { if (d % 15 === 0) administrar(g, false, true); M.dia(g); C.atender(g) } return g }
  /** Revisa que el PDF esté bien armado: tabla de objetos, longitudes y hojas. */
  const sano = (p: string) => {
    expect(p).toMatch(/^%PDF-1\.4\n[\x00-\x7F]*%%EOF\n$/); expect(p).not.toMatch(/NaN|undefined|Infinity|null/)
    const x = +p.match(/startxref\n(\d+)/)![1]; expect(p.slice(x, x + 4)).toBe('xref'); const l = p.slice(x).split('\n').filter(s => / 00000 n/.test(s)); l.forEach((s, i) => expect(p.slice(+s.slice(0, 10)).startsWith(`${i + 1} 0 obj`)).toBe(true))
    for (const m of p.matchAll(/\/Length (\d+) >>\nstream\n/g)) expect(p.slice(m.index! + m[0].length + +m[1]).startsWith('\nendstream')).toBe(true)
    return +p.match(/\/Count (\d+)/)![1]
  }
  it('arma un PDF válido desde el primer mes hasta partidas largas, con y sin reflexión', () => {
    const g0 = M.nuevaPartida('merida', 'X', 5); expect(hayReporte(g0)).toBe(false)
    for (const d of [31, 400, 1800]) { const g = juega(d); expect(hayReporte(g)).toBe(true); expect(sano(reporte(g, quien, hoy))).toBeGreaterThan(2); expect(sano(reporte(g, { nombre: '', grupo: '', materia: '', texto: 'hola '.repeat(600) }, hoy))).toBeGreaterThan(3) }
  })
  it('sale también en misiones y en partidas sin bitácora', () => { const g = CA.empezar('pan', 'X', 7); expect(g.bitacora!.d).toHaveLength(0); correr(g, 65); sano(reporte(g, quien, hoy)); delete g.bitacora; sano(reporte(g, quien, hoy)); g.fin = 'quiebra'; g.mision!.fin = 'mal'; g.mision!.motivo = 'Tu compañía quebró.'; sano(reporte(g, quien, hoy)) })
  it('la clave identifica la partida y no cambia al jugar ni al viajar', () => { const g = juega(40), k = claveDe(g); for (let d = 0; d < 200; d++) M.dia(g); expect(claveDe(g)).toBe(k); M.ir(g, 'cancun'); expect(claveDe(g)).toBe(k); expect(claveDe(M.nuevaPartida('merida', 'X', 6))).not.toBe(k) })
  it('las letras: acentos sí, emojis no, y nada se sale del renglón', () => { expect(codigos('ñÁ–😀a')).toEqual([241, 193, 150, 97]); for (const r of renglones('palabra '.repeat(40) + 'x'.repeat(300), 200)) expect(ancho(r)).toBeLessThanOrEqual(200) })
  it('la bitácora junta lo del mismo mes, ignora al rival y compara la utilidad', () => {
    const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja += 3e6; g.co[0].capital += 3e6; const e = abrir(g, 'tienda', ['pan']); const ya = g.rh.gente.length; R.contratarVarios(g, e, 1); R.contratarVarios(g, e, 1)
    expect(g.bitacora!.d.map(d => d.ramo)).toEqual(['Crecimiento', 'Personal']); expect(g.bitacora!.d[1].txt).toBe(`Contratación de ${ya + 2} personas`)
    const n = g.bitacora!.d.length; for (let i = 0; i < 4; i++) M.rival(g, 1); expect(g.bitacora!.d).toHaveLength(n)
    correr(g, 300); BI.anotar(g, 'Finanzas', 'x', 1, () => 'x'); const d = g.bitacora!.d.at(-1)!; expect(BI.efecto(g, d)).toBeNull(); correr(g, 120); const f = BI.efecto(g, d)!, h = g.co[0].hist; expect(f.antes).toBeCloseTo((h[7].neta + h[8].neta + h[9].neta) / 3, 4); expect(f.despues).toBeCloseTo((h[11].neta + h[12].neta + h[13].neta) / 3, 4)
    for (let i = 0; i < 900; i++) BI.anotar(g, 'Precios', 'p' + i, 1, () => 'p'); expect(g.bitacora!.d.length).toBeLessThanOrEqual(400); expect(g.bitacora!.d[0].ramo).toBe('Crecimiento'); expect(BI.clave(g, 24)).toHaveLength(24); cuadra(g)
  })
})
describe('modo de clase', () => {
  const act: CL.Actividad = { s: 12345, ci: 'cancun', propio: 0.5, meses: 12, modo: 'avanzado', titulo: 'Práctica 1: «equilibrio» 😀', nota: 'Entrega el lunes.\nTrae tu PDF.' }
  const juega = (alumno: string, a = act) => { const g = CL.empezar(a, 'E', 'D', 0, 1, alumno); for (let d = 0; d < a.meses * 30 + 40; d++) { if (d % 15 === 0) administrar(g, false, true); M.dia(g); C.atender(g) } return g }
  it('el código va y vuelve, también dentro de un mensaje, y rechaza lo dañado', () => {
    const c = CL.codigo(act); expect(CL.leer(c)).toEqual(act); expect(CL.leer(`Hola:\nhttps://x.mx/#clase=${c}\nSuerte`)).toEqual(act); expect(CL.leer(c.slice(0, 30) + '\n' + c.slice(30))).toEqual(act)
    expect(CL.leer(c.slice(0, -1) + (c.endsWith('A') ? 'B' : 'A'))).toBeNull(); expect(CL.leer(c.replace('.W', '.X'))).toBeNull(); expect(CL.leer('')).toBeNull(); expect(CL.leer(CL.codigo({ ...act, ci: 'marte' }))).toBeNull(); expect(CL.leer(CL.codigo({ ...act, meses: 7 }))).toBeNull()
  })
  it('todos tienen la misma inflación y los mismos sucesos, jueguen como jueguen', () => {
    const largo = { ...act, meses: 24 }, p = CL.empezar(largo, 'E', 'D', 0, 1, 'p'), q = CL.empezar(largo, 'E', 'D', 0, 1, 'q'); let v = 0; expect(p.mapa).toEqual(q.mapa)
    const suc = (g: M.Estado) => M.en(g, g.sede, () => g.ev.filter(e => e.tipo !== 'desastre'))
    for (let d = 0; d < 720; d++) { if (d % 15 === 0) administrar(p, false, true); M.dia(p); C.atender(p); if (p.fin || q.fin) break; M.dia(q); if (p.dia % 30 === 0) { expect(p.pl).toBe(q.pl); expect(suc(p)).toEqual(suc(q)); v += suc(p).length } }
    expect(p.dia).toBeGreaterThan(300); expect(v).toBeGreaterThan(0); cuadra(p); expect(CL.empezar({ ...largo, s: 9 }, 'E', 'D', 0, 1, 'a').mapa).not.toEqual(p.mapa)
  })
  it('termina a tiempo, se congela, y cada alumno tiene su propia clave', () => {
    const a = juega('a'), b = juega('b'); expect(a.clase!.fin).toBe('tiempo'); expect(a.dia).toBe(360); expect(a.modo).toBe('avanzado'); expect(a.rango).toBeUndefined(); expect(claveDe(a)).not.toBe(claveDe(b)); M.dia(a); expect(a.dia).toBe(360); expect(reporte(a, { nombre: 'A', grupo: '', materia: '', texto: '' }, new Date())).toContain('(Intento)')
    const g = CL.empezar(act, 'E', 'D', 0, 1, 'c'); g.co[0].caja = -1e9; for (let i = 0; i < 70; i++) M.dia(g); expect(g.clase!.fin).toBe('quiebra')
  })
  it('los resultados van y vuelven, se juntan sin repetir y avisan de copias', () => {
    const g = juega('a'), r = CL.resultado(g, 'Ana Ñu'), c = CL.codigoResultado(r); expect(Math.abs(r.patrimonio - r.puso - r.utilidad)).toBeLessThan(5)
    const mala = c.slice(0, -4) + (c.endsWith('AAAA') ? 'BBBB' : 'AAAA'), x = CL.leerResultados(`Resultado de Ana:\n${c}\n\nOtro ${mala} y ${CL.codigoResultado({ ...r, nombre: 'Beto' })}`); expect(x.bien[0]).toEqual(r); expect(x.bien).toHaveLength(2); expect(x.mal).toBe(1); expect(CL.repetida(x.bien[0], x.bien)!.nombre).toBe('Beto')
    expect(CL.juntar(x.bien, [{ ...r, mes: 3 }])).toHaveLength(2); expect(CL.juntar([{ ...r, mes: 3 }], [r])[0].mes).toBe(r.mes); expect(CL.mediana([5, 1, 3, 100])).toBe(4)
    expect(CL.tabla([{ ...r, nombre: '=HYPERLINK("x")', empresa: 'A, "B"' }], ',').split('\r\n')[1].startsWith(`"'=HYPERLINK(""x"")","A, ""B"""`)).toBe(true)
  })
  it('las actividades listas caben en su código y la guía tiene dos hojas', () => {
    for (const { concepto, preguntas, sigue, una, crece, mejora, ...p } of CL.LISTAS) { const a = { ...p, s: 5 }; expect(CL.leer(CL.codigo(a))).toEqual(a); expect(preguntas).toHaveLength(3) }
    expect(guia().match(/\/Type \/Page\b/g)).toHaveLength(3)
  })
})
describe('frecuencia de los problemas', () => {
  it('a quien atiende solo le llega más de uno al mes, igual en juego libre y en campaña, y sin amontonarse', () => {
    for (const modo of ['libre', 'herencia']) { let n = 0, dias = 0, seco = 0, max = 0
      for (let s = 1; s < 5; s++) { const g = modo === 'libre' ? M.nuevaPartida('merida', 'X', s * 31, 'X', 0, 0.5) : CA.empezar(modo, 'X', s * 31); let ult = 0, num = 0
        for (let d = 0; d < 540 && !g.fin && !g.mision?.fin; d++) { if (d % 15 === 0) administrar(g, false, true); M.dia(g); if (g.rh.numCaso > num) { num = g.rh.numCaso; ult = d } else if (d > 60) seco = Math.max(seco, d - ult); max = Math.max(max, g.rh.casos.length); C.atender(g); dias++ } n += num; cuadra(g) }
      const anual = n / dias * 360; expect(anual).toBeGreaterThan(12); expect(anual).toBeLessThan(30); expect(seco).toBeLessThan(100); expect(max).toBeLessThanOrEqual(6) }
  })
})
describe('la tienda por dentro', () => {
  it('se dibuja a cada quien según su nombre o lo que elija el jugador', () => {
    const q = (nombre: string, x = {}) => R.esMujer({ nombre, ...x }); expect(q('Rosa Pech Uc')).toBe(true); expect(q('Noé Pech Uc')).toBe(false); expect(q('Pat Uc', { orig: 'Itzel Ku' })).toBe(true); expect(q('Rosa Uc', { gen: 'h' })).toBe(false)
    const g = M.nuevaPartida('merida', 'X', 5), e = abrir(g, 'tienda', ['pan', 'granos']); R.publicar(g, e, 1); g.rh.aspira![0].gen = 'm'; g.rh.aspira![0].nombre = 'Pat Uc'; R.contratarAspirante(g, e, 0); expect(R.esMujer(g.rh.gente.at(-1)!)).toBe(true)
  })
  it('solo una persona cobra, y quien supervisa recorre la tienda', () => {
    const l = Array.from({ length: 9 }, (_, i) => ({ id: i, nombre: i % 2 ? 'Rosa Uc' : 'Noé Uc', oficio: i ? 'ventas' : 'encargado' }) as R.Empleado), r = reparte(l)
    expect(r[0].img).toBe('hmanda'); expect(r.filter(x => x.papel === 'quieto').length).toBe(1); expect(r.length).toBe(8); expect(reparte(l.slice(1, 5)).map(x => x.img).filter((x, i, a) => a.indexOf(x) !== i)).toEqual([])
  })
  it('todos los puntos se conectan, y la gente camina sin salirse del piso', () => {
    for (const [lugar, base] of [[LU.TIENDA, 1691], [LU.GERENCIAS, 1631], [LU.DIRECCION, 1600], [LU.CEDIS, 1639], [LU.SUPERMERCADO, 1586], [LU.GRANJA, 1690], ...Object.values(LU.TALLER).map(l => [l, 1691] as const), ...Object.values(LU.FABRICA).map(l => [l, 1639] as const)] as const) {
      const ns = Object.keys(lugar.nodos); for (const a of ns) for (const b of ns) expect(camino(lugar, a, b).at(-1)).toBe(b)
      for (const m of Object.values(lugar.metas)) for (const [n] of m) expect(lugar.nodos[n]).toBeTruthy()
      const papeles = Object.keys(lugar.metas), l: Quien[] = [{ id: 'fijo', papel: 'quieto', mira: 1, en: LU.COBRA }, ...papeles.map((papel, i) => ({ id: 'p' + i, papel, mira: 1 as const })), ...(lugar === LU.DIRECCION ? LU.DESPACHOS.map((d, i) => ({ id: 'd' + i, papel: 'dirige', mira: 1 as const, ...d })) : [])], s = new Escena(lugar); s.pon(l)
      const pasos: Record<string, number> = {}, salio = new Set<string>(); let peor = 0, bajo = -1e9
      for (let i = 0; i < 6000; i++) { const antes = new Map([...s.actores].map(([k, a]) => [k, [a.x, a.y]])); s.avanza(l, 0.05); let paseo = 0
        for (const [k, a] of s.actores) { const [x, y] = antes.get(k)!, d = Math.hypot(a.x - x, a.y - y); if (a.ve > 0) peor = Math.max(peor, d); pasos[k] = (pasos[k] ?? 0) + d; if (!a.ve) salio.add(k); if (k[0] === 'd' && !a.sentado) paseo++; bajo = Math.max(bajo, a.y - (base - 25 - Math.abs(a.x - 966) * 0.56)) }
        expect(paseo).toBeLessThanOrEqual(3) }
      expect(peor).toBeLessThan(8); expect(bajo).toBeLessThan(0); expect(pasos.fijo).toBe(0); for (const k in pasos) if (k !== 'fijo') expect(pasos[k], k).toBeGreaterThan(500); expect([...salio].filter(k => k[0] === 'p').length).toBe(lugar === LU.SUPERMERCADO ? 2 : lugar.metas.cliente ? 1 : 0)
    }
  })
  it('en el supermercado se paga solo en cajas atendidas, y nadie sale repetido', () => {
    const l = Array.from({ length: 22 }, (_, i) => ({ id: i, nombre: i % 2 ? 'Rosa Uc' : 'Noé Uc', oficio: i ? 'ventas' : 'encargado' }) as R.Empleado), { gente, fuera } = reparteSuper(l)
    expect(gente.length + fuera).toBe(22); expect(gente.filter(p => p.abre).map(p => p.abre)).toEqual(['caja1', 'caja2', 'caja3', 'caja4'])
    const fijos = gente.filter(p => p.papel === 'quieto').map(p => String(p.en)); expect(fijos).not.toContain('undefined'); expect(new Set(fijos).size).toBe(8)
    for (const id of [1, 7, 74]) { const c = compradores({ id } as M.Empresa, 99); expect(new Set(c.map(p => p.id)).size).toBe(16); expect(c.some(p => p.img.endsWith('c'))).toBe(true) }
    const q: Quien[] = [...reparteSuper(l.slice(1, 2)).gente, ...compradores({ id: 1 } as M.Empresa, 16)], s = new Escena(LU.SUPERMERCADO); s.pon(q)
    const van = new Set<string>(); for (let i = 0; i < 6000; i++) { s.avanza(q, 0.05); for (const [k, a] of s.actores) if (i > 3000 && !k.startsWith('bolsas') && a.meta?.startsWith('caja')) van.add(a.meta) }
    expect([...van]).toEqual(['caja1'])
  })
  it('en el taller y la granja cada quien tiene su lugar', () => {
    const l = Array.from({ length: 12 }, (_, i) => ({ id: i, nombre: i % 2 ? 'Rosa Uc' : 'Noé Uc', oficio: i ? 'obrero' : 'encargado' }) as R.Empleado)
    for (const cuarto of ['pan', 'botanas', 'masa', 'lacteos', 'salsas', 'ropa']) for (const falla of [true, false]) { const { gente, fuera } = reparteTaller(l, cuarto, falla), f = gente.filter(p => p.papel === 'quieto').map(p => String(p.en))
      expect(gente.length + fuera).toBe(12); expect(new Set(f).size).toBe(f.length); expect(gente.some(p => p.img.includes('manto'))).toBe(falla); for (const p of gente) if (p.papel !== 'quieto') expect(LU.TALLER.pan.metas[p.papel]).toBeTruthy() }
    expect(reparteTaller(l.slice(1, 2), 'pan', true).gente[0].img).toContain('manto')
    const r = reparteGranja(l); expect(r.gente.length + r.fuera).toBe(12); for (const p of r.gente) expect(LU.GRANJA.metas[p.papel]).toBeTruthy()
  })
  it('la fábrica muestra lo que pasa: produce, se descompone o se queda sin materia prima', () => {
    for (const [p, giro] of [['pan', 'pan'], ['botanas', 'botanas'], ['tortilla', 'masa'], ['queso', 'lacteos'], ['salsa', 'salsas'], ['camiseta', 'ropa'], ['jeans', 'ropa']]) {
      const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja = 5e7; const e = abrir(g, 'fabrica', [p]); expect(marcha(g, e)).toMatchObject({ p, giro, falla: false, anda: false })
      let hizo = false; for (let i = 0; i < 8; i++) { M.dia(g); hizo ||= marcha(g, e).anda } e.mal = []; expect(hizo, p).toBe(true)
      I.golpe(g, e, { ...I.crear(g, e, 'equipo')!, id: 99, dia: g.dia } as any); expect(marcha(g, e).falla).toBe(true)
      g.co[0].caja = 0; for (const u of e.u) if (u?.t === 'compra') u.s.q = 0; const c = g.co[0]; for (let i = 0; i < 2; i++) { c.caja = 0; M.dia(g) } expect(marcha(g, e).anda, p).toBe(false)
    }
  })
  it('ninguna receta cuesta más que lo que vale el producto terminado', () => { for (const p of [...EN_FABRICA, ...EN_TALLER]) expect(proceso(p), p.id).toBeGreaterThan(0) })
  it('en la fábrica y el centro cada quien tiene un solo lugar y alguien revisa la avería', () => {
    const l = Array.from({ length: 16 }, (_, i) => ({ id: i, nombre: i % 2 ? 'Rosa Uc' : 'Noé Uc', oficio: i ? 'obrero' : 'encargado' }) as R.Empleado)
    for (const r of [reparteFabrica(l, false), reparteFabrica(l, true), reparteCedis(l)]) {
      expect(r.gente.length + r.fuera).toBe(16); expect(new Set(r.gente.map(p => p.id)).size).toBe(r.gente.length); const en = r.gente.filter(p => p.en).map(p => p.en!.join()); expect(new Set(en).size).toBe(en.length)
      for (const p of r.gente) { expect(DIBUJOS).toContain(`../src/interior/${p.img}.webp`); if (p.atras) expect(DIBUJOS).toContain(`../src/interior/${p.atras}.webp`) }
    }
    expect(reparteFabrica(l, true).gente.filter(p => p.img.includes('manto')).length).toBe(1); expect(reparteFabrica(l, false).gente.some(p => p.img.includes('manto'))).toBe(false)
  })
  it('los auxiliares se eligen entre candidatos, cambian de gerencia, renuncian y se despiden por nombre', () => {
    const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja += 5e6; g.co[0].capital += 5e6; for (let i = 0; i < 3; i++) abrir(g, 'tienda', ['pan', 'granos']); const p: R.Puesto = 'ger:operaciones', o: R.Puesto = 'ger:finanzas', jefe = () => ({ nombre: 'Lucía Uc', foto: -1, hab: 60, sueldo: 3e4, desde: 0, quejas: 0 })
    expect(R.publicarAux(g, p)).toBe(false); g.rh.ej[p] = jefe(); g.rh.ej[o] = jefe(); g.rh.creados.push(p, o); expect(R.publicarAux(g, p)).toBe(true); expect(g.rh.candAux![p]).toHaveLength(3)
    const c = g.rh.candAux![p]![1]; c.nombre = 'Ana Ku'; c.img = 'data:z'; c.hab = 90; const q = R.elegirAux(g, p, 1)!; expect(q).toMatchObject({ nombre: 'Ana Ku', img: 'data:z', fijo: true, oficio: 'aux', sueldo: c.pide }); expect(g.rh.candAux![p]).toHaveLength(2); const mas = R.ayuda(g, p); q.hab = 20; expect(R.ayuda(g, p)).toBeLessThan(mas)
    const otro = R.contratarAux(g, p)!; expect(R.moverAux(g, q, o)).toBe(true); expect(R.gerenciaDe(g, q)).toBe(o); expect(R.auxTotal(g)).toBe(2); const n = g.rh.gente.length; R.despedirEmpleado(g, q); expect(g.rh.bajas[0]).toMatchObject({ nombre: 'Ana Ku', motivo: 'despido' }); expect(R.auxiliares(g)).toEqual([otro]); expect(g.rh.gente.length).toBe(n)
    while (R.contratarAux(g, p)); g.rh.reponer = false; g.rh.clima = 5; for (let i = 0; i < 24 && R.auxTotal(g) === 5; i++) { g.rh.clima = 5; correr(g, 30) } expect(R.auxTotal(g)).toBeLessThan(5); cuadra(g)
    g.rh.aux = { [p]: [{ nombre: 'Viejo Uc' }, { nombre: 'Nuevo Ku' }] } as never; arreglar(g); const [a, b] = R.auxDe(g, p); expect(a).toMatchObject({ nombre: 'Viejo Uc', hab: 50, oficio: 'aux' }); expect(a.id).not.toBe(b.id); expect(a.sueldo).toBeGreaterThan(5000); const z = JSON.stringify(g.rh.aux); arreglar(g); expect(JSON.stringify(g.rh.aux)).toBe(z)
  })
  it('los conflictos entre auxiliares los ve su gerente, con actas, cambio de gerencia y reemplazo', () => {
    const p: R.Puesto = 'ger:operaciones', o: R.Puesto = 'ger:finanzas', jefe = (n: string) => ({ nombre: n, foto: -1, hab: 70, sueldo: 3e4, desde: 0, quejas: 0 })
    const con = () => { const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja += 5e6; g.co[0].capital += 5e6; abrir(g, 'tienda', ['pan']); g.rh.ej = { [p]: jefe('Gerente Uno'), [o]: jefe('Gerente Dos') } as never; g.rh.creados.push(p, o); const a = R.contratarAux(g, p)!, b = R.contratarAux(g, p)!; return { g, a, b } }
    const mete = (g: M.Estado, x: object) => { const c = { id: ++g.rh.numCaso, dia: g.dia, emp: -1, ger: p, justo: false, txt: '', ...x } as C.Caso; g.rh.casos = [c]; return c }
    { const { g, a, b } = con(), c = mete(g, { tipo: 'pleito', a: a.id, b: b.id }); expect(C.empresaDe(g, c)!.nombre).toBe('Gerencia de Operaciones'); expect(C.delegados(g, c).map(j => j.nombre)).toEqual(['Gerente Uno', 'Gerente Dos']); C.decidir(g, c, 'separar'); expect(R.gerenciaDe(g, b)).toBe(o); expect(R.auxTotal(g)).toBe(2); cuadra(g) }
    { const { g, a } = con(); for (let i = 0; i < 3; i++) expect(C.decidir(g, mete(g, { tipo: 'insubordinacion', a: a.id }), 'acta')).toBeTruthy(); expect(R.actas(g, a)).toBe(3); expect(a.hist).toHaveLength(3); expect(R.costoDespido(g, a)).toBe(R.finiquito(g, a)); C.decidir(g, mete(g, { tipo: 'retardo', a: a.id }), 'despedir'); expect(R.auxTotal(g)).toBe(1); expect(g.rh.bajas[0].motivo).toBe('causa'); cuadra(g) }
    { const { g, a } = con(), antes = R.ayuda(g, p); a.ausente = g.dia + 1; expect(R.ayuda(g, p)).toBeLessThan(antes); a.ausente = undefined; a.seVa = g.dia + 1; g.rh.reponer = false; for (let i = 0; i < 2; i++) M.dia(g); const c = g.rh.casos.find(x => x.tipo === 'abandono'); expect(R.alguien(g, a.id)).toBeUndefined(); if (c) { expect(c.ger).toBe(p); expect(C.opciones(g, c).map(x => x.id)).toEqual(['candidatos', 'reemplazar', 'dejar']); C.decidir(g, c, 'reemplazar'); expect(R.auxTotal(g)).toBe(2) } cuadra(g) }
    { const { g, a, b } = con(), c = mete(g, { tipo: 'romance', a: a.id, b: b.id, evid: true }); expect(L.opciones(g, c).find(x => x.id === 'separar')!.no).toBeUndefined(); C.decidir(g, c, 'separar'); expect(R.gerenciaDe(g, a)).not.toBe(R.gerenciaDe(g, b)); const d = mete(g, { tipo: 'romance', a: a.id, pu: p, nombre: 'Gerente Uno', evid: true }); expect(C.delegados(g, d)).toEqual([]) }
    // En el juego normal aparecen y nadie se pierde.
    const { g } = con(); while (R.contratarAux(g, p)); while (R.contratarAux(g, o)); g.rh.clima = 40; const vistos = new Set<string>()
    for (let i = 0; i < 1100; i++) { M.dia(g); for (const r of g.rh.resueltos) if (r.quien.startsWith('Gerente')) { vistos.add('gerente'); vistos.add(r.tipo) }; if (i % 7 === 0) C.atender(g); g.co[0].caja = Math.max(g.co[0].caja, 1e5) }
    expect(vistos.has('gerente')).toBe(true); expect(vistos.size).toBeGreaterThan(2); expect(new Set(R.auxiliares(g).map(q => q.id)).size).toBe(R.auxTotal(g))
  })
  it('los auxiliares cuestan sueldo, bajan el estrés de su gerente y tienen límite', () => {
    const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja = 5e6; for (let i = 0; i < 12; i++) abrir(g, 'tienda', ['pan', 'granos'])
    expect(R.contratarAux(g, 'ger:personal' as R.Puesto)).toBeNull()
    const p = (Object.keys(R.PUESTOS).length ? 'ger:operaciones' : '') as R.Puesto; g.rh.ej[p] = { nombre: 'Lucía Uc', foto: -1, hab: 60, sueldo: 30000, desde: 0 } as R.Ejecutivo
    const antes = E.metaPuesto(g, p, g.rh.ej[p]!), ideal = E.auxIdeal(g, p), n = R.nominaDireccion(g), t = R.plantillaTotal(g); expect(ideal).toBeGreaterThanOrEqual(1); expect(ideal).toBeLessThanOrEqual(5)
    const caja = g.co[0].caja; expect(R.contratarAux(g, p)).toBeTruthy(); expect(g.co[0].caja).toBeLessThan(caja); expect(R.nominaDireccion(g)).toBeCloseTo(n + R.auxDe(g, p)[0].sueldo * 1.25, 4); expect(R.plantillaTotal(g)).toBe(t + 1); expect(E.metaPuesto(g, p, g.rh.ej[p]!)).toBeLessThan(antes)
    while (R.contratarAux(g, p)); expect(R.auxDe(g, p).length).toBe(5); R.despedirEmpleado(g, R.auxDe(g, p)[1]); expect(R.auxDe(g, p).length).toBe(4)
    expect(pisos(g)).toEqual(['gerencias']); const r = reparteOficina(g, 'gerencias'); expect(r.gente.length).toBe(5); expect(new Set(r.gente.map(x => x.id)).size).toBe(5); expect(r.gente.some(x => x.id === 'tu')).toBe(false)
  })
})

describe('supermercado', () => {
  const con = (n = 10, ci = 'merida') => { const g = M.nuevaPartida(ci, 'X', 5); g.modo = 'experto'; for (let i = 0; i < n; i++) abrir(g, 'tienda', ['pan', 'granos', 'refresco']).hist = [9e3, 9e3, 9e3 + i]; const c = abrir(g, 'cedis', []); g.co[0].caja += 3e7; g.co[0].capital += 3e7; correr(g, 5); return { g, c, s: M.sitio(g, 'tienda', false)! } }
  const cinco = (g: M.Estado) => M.entregables(g).slice(0, 5).map(e => e.id)
  it('pide un centro de distribución con personal, cinco tiendas y terreno propio', () => {
    const { g, c, s } = con(), l = cinco(g); expect(M.requisitosSuper(g).every(r => r.ok)).toBe(true)
    expect(M.abrirSuper(g, s.x, s.y, l.slice(0, 4), 0)).toBeNull(); const r = M.sitio(g, 'tienda')!; expect(M.abrirSuper(g, r.x, r.y, l, 0)).toBeNull()
    const gente = g.rh.gente; g.rh.gente = gente.filter(q => q.emp !== c.id); expect(M.abrirSuper(g, s.x, s.y, l, 0)).toBeNull(); g.rh.gente = gente
    g.co[0].caja = 1e5; expect(M.abrirSuper(g, s.x, s.y, l, 0)).toBeNull()
  })
  it('pasa a la gente y la mercancía, cuenta como cinco y las cuentas cuadran', () => {
    const { g, s } = con(), l = cinco(g), gente = g.rh.gente.length, suyos = g.rh.gente.filter(q => l.includes(q.emp)).length, bajas = g.rh.bajas.length, caja = g.co[0].caja, inv = M.inventario(g, 0), locales = M.tiendasDe(g, 0).filter(e => l.includes(e.id))
    g.rh.dueno = l[0]; const q = M.cotizarSuper(g, s.x, s.y, locales, 0), e = M.abrirSuper(g, s.x, s.y, l, 0)!
    expect(g.co[0].caja).toBeCloseTo(caja - q.contado, 0); expect(M.inventario(g, 0)).toBeCloseTo(inv, 0); expect(g.rh.gente.length).toBe(gente); expect(g.rh.bajas.length).toBe(bajas); expect(R.enEmpresa(g, e).length).toBe(suyos); expect(g.rh.dueno).toBe(e.id)
    expect(e.rentado).toBe(false); expect(M.tiendasDe(g, 0).length).toBe(6); expect(M.cuantas(g, 0)).toBe(10); expect(M.sanas(g, 0)).toBe(10); expect(locales.every(t => M.permitido(g, 'tienda', t.x, t.y))).toBe(true); cuadra(g)
    for (const u of e.u) if (u!.p) u!.modo = 'gerente'; correr(g, 100); cuadra(g); expect(e.u.filter(u => u!.p && u!.sal > 0).length).toBe(EN_SUPER.length); e.u.forEach((_, i) => expect(M.problema(e, i)).toBeNull()); expect(EST.razones(g)).not.toBeNull()
  })
  it('el crédito de la obra se paga solo en ocho años y se puede adelantar', () => {
    const { g, s } = con(), l = cinco(g), e = M.abrirSuper(g, s.x, s.y, l, 0.5)!, k = g.obras![0], monto = k.monto; expect(M.balance(g, 0).deuda).toBe(monto); cuadra(g)
    g.co[0].caja += 5e7; g.co[0].capital += 5e7; correr(g, 175); expect(k.saldo).toBe(monto); correr(g, 30); expect(k.saldo).toBeLessThan(monto); expect(EST.porVencer(g)).toBeGreaterThan(k.cuota * 3)
    expect(M.adelantarObra(g, 0, 1e6)).toBe(1e6); expect(M.adelantarObra(g, 0, 1e9)).toBeGreaterThan(0); expect(g.obras).toHaveLength(0); expect(k.de).toBe(e.nombre); cuadra(g)
    const o = con(), z = M.abrirSuper(o.g, o.s.x, o.s.y, cinco(o.g), 0.3)!; expect(z).not.toBeNull(); o.g.co[0].caja += 5e7; o.g.co[0].capital += 5e7; const cu = o.g.obras![0]; for (let m = 0; m < 96; m++) { const p = M.pagoDe(cu, m + 1); cu.saldo -= p.capital } expect(cu.saldo).toBeLessThan(1)
  })
  it('el banco no presta a quien ya debe demasiado', () => { const { g, s } = con(); g.co[0].deuda = 9e7; g.co[0].caja += 9e7; expect(M.cotizarSuper(g, s.x, s.y, M.entregables(g).slice(0, 5), 0.7).presta).toBe(false); expect(M.abrirSuper(g, s.x, s.y, cinco(g), 0.7)).toBeNull(); expect(M.cotizarSuper(g, s.x, s.y, M.entregables(g).slice(0, 5), 0).presta).toBe(true) })
  it('la estimación se parece a lo que de verdad deja, y avisa lo que quita a tus otras tiendas', () => {
    const { g, s } = con(); for (const p of R.PUESTOS) R.contratar(g, p.id, 1); correr(g, 30); const l = M.entregables(g).slice(0, 5), z = M.estimarSuper(g, s.x, s.y, l), e = M.abrirSuper(g, s.x, s.y, l.map(q => q.id), 0)!; g.rh.reponer = true; expect(z.quita).toBeGreaterThanOrEqual(0); const o = con(); expect(M.estimarSuper(o.g, o.s.x, o.s.y, []).quita).toBeGreaterThan(0); expect(z.deja).toBeGreaterThan(0)
    for (const u of e.u) if (u!.p) u!.modo = 'gerente'; R.ascender(g, R.enEmpresa(g, e)[0]); for (let d = 0; d < 360; d++) { if (d % 10 === 0) { E.atender(g); R.ponerPolitica(g, 1); for (const t of g.emp.filter(q => q.co === 0)) { const f = R.necesita(g, t) - R.enEmpresa(g, t).length; if (f > 0) R.contratarVarios(g, t, f); if (!R.conMando(g, t)) R.ascender(g, R.enEmpresa(g, t)[0]) } for (const p of R.PUESTOS) R.contratar(g, p.id, 1) } M.dia(g); C.atender(g) } expect(g.emp).toContain(e)
    const v = e.hist.slice(-12).reduce((a, b) => a + b, 0) / 12; expect(v).toBeGreaterThan(z.deja * 0.5); expect(v).toBeLessThan(z.deja * 2)
  })
  it('dos personas que supervisan no se pueden separar', () => {
    const { g, s } = con(), e = M.abrirSuper(g, s.x, s.y, cinco(g), 0)!, [a, b] = R.enEmpresa(g, e); a.oficio = b.oficio = 'encargado'
    const c = { id: 9, tipo: 'pleito', emp: e.id, a: a.id, b: b.id, dia: g.dia, txt: '', justo: false, nombre: a.nombre, veces: 0 } as any; g.rh.casos = [c]; expect(C.opciones(g, c).find(o => o.id === 'separar')!.no).toBeTruthy()
  })
})
describe('giros', () => {
  it('cada negocio ofrece lo suyo', () => {
    const id = (l: { id: string }[]) => l.map(p => p.id); expect(id(EN_TALLER).sort()).toEqual(['botanas', 'camiseta', 'pan', 'queso', 'salsa', 'tortilla']); expect(new Set(Object.values(FABRICAS)).size).toBe(6)
    for (const p of ['zapatos', 'bolso']) for (const l of [EN_TIENDA, EN_SUPER, EN_FABRICA]) expect(id(l)).not.toContain(p)
    for (const p of ['camiseta', 'jeans']) { expect(id(EN_TIENDA)).not.toContain(p); expect(id(EN_SUPER)).toContain(p) } expect(EN_SUPER.length).toBe(15); expect(SUPER.tiendas).toBe(5)
  })
  it('la granja surte verdura a tus tiendas, más barata, y no le vende a nadie más', () => {
    const g = M.nuevaPartida('merida', 'X', 5); g.co[0].caja = g.co[0].capital = 9e7; const t = abrir(g, 'tienda', ['verdura']); correr(g, 60); const antes = t.u[1]!.s.c, f = abrir(g, 'granja', ['verdura']); correr(g, 60)
    expect(t.u[1]!.s.c).toBeLessThan(antes); expect(f.u[3]!.interno).toBe(true); expect(f.u[3]!.sal).toBeGreaterThan(0); expect(f.u[3]!.sal).toBeLessThan(t.u[1]!.sal * 1.5); cuadra(g); expect(EN_GRANJA[0].id).toBe('verdura')
  })
  it('una partida anterior conserva lo que vendía y conoce los productos nuevos', () => {
    const g = M.nuevaPartida('merida', 'X', 5); abrir(g, 'tienda', ['zapatos', 'camiseta', 'pan']); correr(g, 40); for (const m of [g.mkt, ...Object.values(g.plazas).map(p => p.mkt)]) { delete m.salsa; delete m.verdura }
    const h = arreglar(JSON.parse(JSON.stringify(g))); expect(h.mkt.salsa.pm).toBeGreaterThan(0); expect(h.plazas.cancun.mkt.verdura).toBeTruthy(); correr(h, 60); expect(h.emp[0].u.find(u => u?.t === 'venta' && u.p === 'zapatos')!.sal).toBeGreaterThan(0); cuadra(h)
  })
})
describe('ingeniería industrial', () => {
  const planta = (tipo: 'taller' | 'fabrica' | 'granja', p: string, dias = 180) => { const g = M.nuevaPartida('merida', 'X', 7); g.co[0].caja = g.co[0].capital = 5e7; const e = abrir(g, tipo, [p]); for (const u of e.u) if (u?.t === 'venta') u.modo = 'gerente'; correr(g, dias); return { g, e } }
  it('la capacidad se reparte completa entre lo producido y sus pérdidas', () => {
    for (const [t, p] of [['taller', 'pan'], ['fabrica', 'queso'], ['granja', 'maiz']] as const) {
      const { g, e } = planta(t, p, 90); if (t === 'granja') abrir(g, 'taller', ['botanas']); correr(g, 90); const x = IND.lectura(e, 6)!; expect(e.indH).toHaveLength(6)
      expect(x.q + Object.values(x.perdida).reduce((a, v) => a + v, 0)).toBeCloseTo(x.cap, 0); for (const v of [x.uso, x.disp, x.rend, x.cal, x.oee]) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(1.0001) }
      const u = IND.unitario(g, e)!; expect(u.total).toBeCloseTo(u.materia + u.proceso + u.fijo, 6); expect(IND.indicadores(e).length).toBeGreaterThan(3); expect(IND.pareto(x).at(-1)?.acumulado ?? 1).toBeCloseTo(1, 1); cuadra(g)
      expect(IND.tabla(e, ',').split('\r\n')).toHaveLength(7)
    }
  })
  it('sin personal, el cuello de botella es la gente; con la máquina parada, la máquina', () => {
    const { g, e } = planta('taller', 'pan', 30); g.rh.gente = []; correr(g, 60); expect(IND.lectura(e, 1)!.limite).toBe('gente')
    const b = planta('taller', 'pan', 30); b.e.mal = [{ k: 'produccion', m: 0.2, hasta: 999, txt: '' }]; correr(b.g, 90); expect(IND.lectura(b.e, 1)!.limite).toBe('maquina'); expect(IND.lectura(b.e, 1)!.disp).toBeLessThan(0.7)
  })
  it('cada mejora cambia lo que promete y se puede comparar', () => {
    const { g, e } = planta('taller', 'pan'), d = IND.defectos(g, e), pr = e.u.find(u => u?.t === 'produccion')!, cap = M.capacidad(e, pr); for (const m of IND.mejorasDe(e)) expect(IND.mejorar(g, e, m)).toBe(true); expect(IND.mejorar(g, e, 'calidad')).toBe(false)
    expect(IND.defectos(g, e)).toBeLessThan(d); expect(M.capacidad(e, pr)).toBeCloseTo(cap * 1.1); expect(IND.previene(g, e)).toBeLessThan(1); expect(IND.comparar(e, 'calidad')).toBeNull(); correr(g, 150); expect(IND.comparar(e, 'calidad')).toBeTruthy(); cuadra(g)
    expect(IND.dejar(g, e, 'metodos')).toBe(false); expect(IND.dejar(g, e, 'calidad')).toBe(true); expect(IND.mejorasDe(abrir(g, 'granja', ['verdura']))).not.toContain('calidad')
  })
  it('el VPN es cero cuando la tasa es la TIR, y crece con las ventas', () => {
    const g = M.nuevaPartida('merida', 'X', 7), s = M.sitio(g, 'fabrica', false)!, q = M.cotizarFabrica(g, s.x, s.y, 'pan', 0.5), v = [0.5, 0.7, 0.9].map(u => IND.evaluar(g, 'pan', q, u)); expect(v[0].vpn).toBeLessThan(v[1].vpn); expect(v[1].vpn).toBeLessThan(v[2].vpn)
    const i = (1 + v[2].tir!) ** (1 / 12) - 1; expect((v[2].flujo * (1 - (1 + i) ** -IND.HORIZONTE)) / i / v[2].inversion).toBeCloseTo(1, 4); expect(Math.abs(IND.evaluar(g, 'pan', q, v[0].equilibrio).flujo)).toBeLessThan(1)
  })
  it('una partida anterior sigue y empieza a medirse', () => { const { g, e } = planta('taller', 'pan', 60); delete e.ind; delete e.indH; const h = arreglar(JSON.parse(JSON.stringify(g))), f = h.emp.find(q => q.id === e.id)!; expect(IND.lectura(f)).toBeNull(); correr(h, 30); expect(IND.lectura(f)).toBeTruthy() })
  it('la clase puede empezar con taller y los códigos anteriores no cambian', () => {
    const a: CL.Actividad = { s: 5, ci: 'merida', propio: 1, meses: 12, modo: 'aprendiz', titulo: 'T', nota: '' }, b = CL.gemela(a); expect(b.negocio).toBe('taller'); expect(CL.leer(CL.codigo(a))).toEqual(a); expect(CL.leer(CL.codigo(b))).toEqual(b); expect(CL.gemela(b)).toEqual(a); expect(CL.idDe(a)).not.toBe(CL.idDe(b))
    const g = CL.empezar(b, 'X', 'Y', 0, 1, 'z'); expect(g.inicio).toBe('taller'); expect(g.clase!.id).toBe(CL.idDe(b)); const s = M.sitio(g, 'taller')!; const e = M.construir(g, 0, 'taller', s.x, s.y, ['pan'])!; R.contratarVarios(g, e, 1); correr(g, 90)
    const r = CL.resultado(g, 'Ana'); expect(r.talleres).toBe(1); expect(r.oee).toBeGreaterThan(0); expect(CL.leerResultados(CL.codigoResultado(r)).bien[0]).toEqual(r)
    const v = CL.resultado(CL.empezar(a, 'X', 'Y', 0, 1, 'z'), 'Ana'); expect(v.talleres).toBeUndefined(); expect(CL.leerResultados(CL.codigoResultado(v)).bien[0]).toEqual(v); for (const f of CL.tabla([r, v], ',').split('\r\n')) expect(f.split(',')).toHaveLength(20)
  })
  it('el reporte incluye la planta', () => { const { g } = planta('taller', 'pan'); expect(reporte(g, { nombre: '', grupo: '', materia: '', texto: '' }, new Date()).length).toBeGreaterThan(5000) })
})
it('en el taller se ven el dueño y su personal, haya o no clientes', () => {
  const g = M.nuevaPartida('merida', 'X', 7); M.empezarTaller(g); const s = M.sitio(g, 'taller')!, e = M.construir(g, 0, 'taller', s.x, s.y, ['pan'])!; g.rh.dueno = e.id; R.contratarVarios(g, e, 1); const v = e.u.find(u => u?.t === 'venta')!, q = R.enEmpresa(g, e)[0]
  for (const hoy of [0, 50]) { v.hoy = hoy; const h = renderToStaticMarkup(createElement(Planta, { g, e })); expect(h).toContain('data-id="tu"'); expect(h).toContain(`data-id="t${q.id}"`); expect(h).toContain(`>${q.nombre.split(' ')[0]}</b>`) }
})
it('la merma cuenta las piezas malas de un taller, sin cobrarlas dos veces', () => {
  const g = M.nuevaPartida('merida', 'X', 7), e = abrir(g, 'taller', ['pan']); correr(g, 90); const h = g.co[0].hist.at(-1)!, i = A.indicadores(g), x = IND.lectura(e, 1)!
  const falto = e.ctl!.actas.filter(a => a.tipo === 'total' && a.dia > g.dia - 30).reduce((t, a) => t + a.dif, 0); expect(h.merma).toBeCloseTo(falto); expect(h.desecho).toBeGreaterThan(0); expect(i.merma).toBeCloseTo(h.desecho! + falto); expect(i.mermaPct).toBeLessThan(0.1); expect(x.valor).toBeCloseTo(h.desecho!); cuadra(g); correr(g, 10); expect(A.indicadores(g).merma).toBeGreaterThan(0)
})
it('con supervisor te vas a la oficina; sin él atiendes la caja o el mostrador', () => {
  for (const p of ['tortilla', 'queso', 'salsa', 'camiseta', 'pan', 'botanas']) {
    const g = M.nuevaPartida('merida', 'X', 7); g.co[0].caja = 5e6; const e = abrir(g, 'taller', [p]); g.rh.dueno = e.id; const giro = marcha(g, e).giro, en = LU.PUESTOS[giro], ver = () => renderToStaticMarkup(createElement(Planta, { g, e }))
    const l = R.enEmpresa
    R.contratarVarios(g, e, 2); expect(tuLugar(giro, l(g, e).slice(0, 1)).en).toBe(en.cobra); expect(tuLugar(giro, l(g, e)).en).toBe(en.entrega)
    l(g, e)[0].oficio = 'encargado'; expect(tuLugar(giro, l(g, e)).en).toBe(en.oficina)
    expect(ver()).toContain('Tú'); { const [x, y] = en.oficina; expect(y).toBeLessThan(1691 - Math.abs(x - 966) * 0.56) }
  }
})

describe('cambio de puesto', () => {
  const base = () => { const g = M.nuevaPartida('merida', 'X', 9); g.co[0].caja += 9e6; g.co[0].capital += 9e6
    const abre = () => { const s = M.sitio(g, 'tienda')!; return M.construir(g, 0, 'tienda', s.x, s.y, ['pan'])! }, a = abre(), b = abre(); R.contratarVarios(g, a, 4)
    g.rh.ej.finanzas = { nombre: 'F', foto: -1, hab: 70, sueldo: 3e4, desde: 0, quejas: 0 }; g.rh.abiertos.push('finanzas'); g.rh.creados.push('ger:finanzas'); g.rh.ej['ger:finanzas'] = { nombre: 'G', foto: -1, hab: 70, sueldo: 2e4, desde: 0, quejas: 0 }
    return { g, a, b, q: R.enEmpresa(g, a)[0] } }
  /** Busca un caso en el que opine así. */
  const caso = (como: CP.Opinion['como'], clima: number) => { for (let k = 0; k < 60; k++) { const x = base(); x.g.rh.clima = clima; x.q.id = 5000 + k; const d = CP.destinos(x.g, x.q).find(y => y.e === x.b)!; if (CP.opinion(x.g, x.q, d).como === como) return { ...x, d } } throw new Error('sin caso ' + como) }
  it('con gusto mejora el clima y de mala gana lo baja', () => {
    const x = caso('gusto', 80), c = x.g.rh.clima, o = CP.opinion(x.g, x.q, x.d); expect(CP.opinion(x.g, x.q, x.d)).toEqual(o); expect(o.renuncia).toBe(0); const r = CP.cambiar(x.g, x.q, x.d.id)!; expect(r).toMatchObject({ renuncio: false, bien: true }); expect(x.g.rh.clima).toBeGreaterThan(c); expect(x.q.emp).toBe(x.b.id); expect(x.q.hist![0].tit).toBe('Cambio de puesto')
    // otro cambio enseguida ya no le gusta
    const de = CP.destinos(x.g, x.q).find(y => y.e === x.a)!; expect(CP.opinion(x.g, x.q, de).como).not.toBe('gusto')
    const y = caso('acepta', 45), k = y.g.rh.clima; expect(CP.cambiar(y.g, y.q, y.d.id)).toMatchObject({ renuncio: false, bien: false }); expect(y.g.rh.clima).toBeLessThan(k); expect(y.q.emp).toBe(y.b.id); expect(y.q.tenso).toBeGreaterThan(y.g.dia)
  })
  it('si no quiere puede renunciar con finiquito, o quedarse a disgusto', () => {
    let fue = 0, queda = 0; for (let k = 0; k < 40; k++) { const x = caso('no', 15); x.g.semilla = k * 7919 + 1; for (let j = 0; j < k; j++) R.dado(x.g); const o = CP.opinion(x.g, x.q, x.d), caja = x.g.co[0].caja, f = R.finiquito(x.g, x.q), n = x.g.rh.gente.length, c = x.g.rh.clima; expect(o.renuncia).toBeGreaterThan(0.3); expect(o.demanda).toBeGreaterThan(0)
      const r = CP.cambiar(x.g, x.q, x.d.id)!; expect(x.g.rh.clima).toBeLessThan(c); if (r.renuncio) { fue++; expect(x.g.rh.gente).toHaveLength(n - 1); expect(x.g.co[0].caja).toBeCloseTo(caja - f, 0) } else { queda++; expect(x.q.emp).toBe(x.b.id) } }
    expect(fue).toBeGreaterThan(0); expect(queda).toBeGreaterThan(0)
  })
  it('pasa de tienda a gerencia y de regreso sin perder a nadie ni bajar sueldo', () => {
    const { g, a, q } = base(), n = g.rh.gente.length, s = q.sueldo; g.rh.clima = 100; let d = CP.destinos(g, q).find(x => x.id === 'ger:finanzas')!; expect(d).toBeTruthy()
    for (let k = 0; k < 400 && CP.opinion(g, q, d).renuncia > 0; k++) q.id++; expect(CP.cambiar(g, q, d.id)!.renuncio).toBe(false); expect(R.auxDe(g, 'ger:finanzas')).toEqual([q]); expect(g.rh.gente).toHaveLength(n - 1); expect(q.sueldo).toBeGreaterThanOrEqual(s)
    g.dia += 400; d = CP.destinos(g, q).find(x => x.e === a)!; for (let k = 0; k < 400 && CP.opinion(g, q, d).renuncia > 0; k++) q.id++; expect(CP.cambiar(g, q, d.id)!.renuncio).toBe(false); expect(q).toMatchObject({ oficio: 'ventas', emp: a.id }); expect(R.auxDe(g, 'ger:finanzas')).toHaveLength(0); expect(g.rh.gente).toHaveLength(n); expect(CP.cambiar(g, q, 'nada')).toBeNull()
  })
  it('en el corporativo se intercambia con recepción y asistente', () => {
    for (const de of ['limpieza', 'aux', 'asistente'] as const) { let bien = 0, fue = 0; for (let k = 0; k < 30; k++) {
      const { g, a } = base(), o: M.Empresa = { ...JSON.parse(JSON.stringify(a)), id: 901, tipo: 'oficina', nombre: 'Corporativo', u: Array(9).fill(null) }; g.emp.push(o); R.contratarVarios(g, o, 8); R.publicarAux(g, 'ger:finanzas'); R.contratarAux(g, 'ger:finanzas'); g.rh.clima = k % 2 ? 90 : 20; for (let j = 0; j < k; j++) R.dado(g)
      const q = de === 'aux' ? R.auxDe(g, 'ger:finanzas')[0] : R.enEmpresa(g, o).find(x => x.oficio === de)!, r = R.enEmpresa(g, o).find(x => x.oficio === 'recepcion')!, d = CP.destinos(g, q).find(x => x.id === 'orecepcion')!; expect(d.con).toBe(r); expect(CP.destinos(g, q).some(x => x.id === 'oasistente')).toBe(de !== 'asistente')
      const n = R.plantillaTotal(g), z = CP.cambiar(g, q, d.id)!; if (z.renuncio) { fue++; expect(R.plantillaTotal(g)).toBe(n - 1); expect(R.enEmpresa(g, o).filter(x => x.oficio === 'recepcion')).toHaveLength(1); continue }
      bien++; expect(q).toMatchObject({ oficio: 'recepcion', emp: 901 }); expect(r.oficio).toBe(de); expect(R.plantillaTotal(g)).toBe(n); if (de === 'aux') expect(R.auxDe(g, 'ger:finanzas')).toEqual([r]); else expect(R.huecos(g, o)).toEqual([]) }
      expect(bien).toBeGreaterThan(0); expect(fue).toBeGreaterThan(0) }
    const { g, q } = base(); expect(CP.destinos(g, q).some(x => x.grupo === 'Corporativo')).toBe(false)
  })
})

describe('relaciones del dueño', () => {
  const base = (k: number) => { const g = M.nuevaPartida('merida', 'X', 9), s = M.sitio(g, 'tienda')!; g.co[0].caja += 9e6; g.co[0].capital += 9e6; const e = M.construir(g, 0, 'tienda', s.x, s.y, ['pan'])!, o: M.Empresa = { ...JSON.parse(JSON.stringify(e)), id: 901, tipo: 'oficina', nombre: 'Corporativo', u: Array(9).fill(null) }; g.emp.push(o); R.contratarVarios(g, e, 2); R.contratarVarios(g, o, 8); g.rh.clima = 70; for (let j = 0; j < k; j++) R.dado(g); return { g, o, q: R.enEmpresa(g, o).find(x => x.oficio === 'asistente')! } }
  it('dice que sí 8 de cada 10 veces y pesa en toda la empresa', () => {
    let si = 0, fue = 0; for (let k = 0; k < 400; k++) { const { g, q } = base(k), meta = R.climaMeta(g), n = g.rh.gente.length, r = AM.declararse(g, q)!
      if (r.si) { si++; expect(g.rh.clima).toBe(58); expect(meta - R.climaMeta(g)).toBeCloseTo(24); expect(R.conDueno(g)).toEqual([q]); q.oficio = 'limpieza'; expect(R.pesoAmor(g)).toBe(12) } else { expect(g.rh.clima).toBe(65); expect(R.conDueno(g)).toEqual([]); expect(AM.puede(g, q)).toBe(false); if (r.fue) { fue++; expect(g.rh.gente).toHaveLength(n - 1) } } }
    expect(si / 400).toBeGreaterThan(0.74); expect(si / 400).toBeLessThan(0.86); expect(fue).toBeGreaterThan(0)
  })
  const jefe = (n: string): R.Ejecutivo => ({ nombre: n, foto: -1, hab: 70, sueldo: 2e4, desde: 0, quejas: 0 })
  it('con cualquiera, varias a la vez, y cada una empeora más', () => {
    const { g, q, o } = base(0), limpia = R.enEmpresa(g, o).find(x => x.oficio === 'limpieza')!, vende = g.rh.gente.find(x => x.oficio === 'ventas')!; g.rh.ej.finanzas = jefe('Dir'); g.rh.ej['ger:finanzas'] = jefe('Ger'); const l = [q, limpia, vende, g.rh.ej.finanzas, g.rh.ej['ger:finanzas']!], pesos: number[] = [], golpes: number[] = []
    for (const x of l) { expect(AM.puede(g, x)).toBe(true); golpes.push(AM.golpe(g)); x.dueno = 'si'; pesos.push(R.pesoAmor(g)) } expect(golpes).toEqual([12, 18, 24, 30, 36]); expect(pesos).toEqual([24, 45, 72, 126, 192]); expect(R.conDueno(g)).toHaveLength(5); expect(R.climaMeta(g)).toBe(5)
    expect(L.crear(g, { ...o } as never, q)).toBeNull(); R.salir(g, limpia, 'renuncia'); R.despedir(g, 'finanzas'); expect(R.conDueno(g)).toHaveLength(3)
  })
  it('al terminar se recupera; un directivo también puede irse y demandar', () => {
    let fue = 0, queda = 0, dem = 0; for (let k = 0; k < 120; k++) { const { g, q } = base(k), p: R.Puesto = 'finanzas', e = (g.rh.ej[p] = jefe('Dir')), x = k % 2 ? e : q, r0 = AM.declararse(g, x)!; if (!r0.si) { if (x === e) expect(!!g.rh.ej[p]).toBe(!r0.fue); continue }
      const r = AM.terminar(g, x)!; r.fue ? fue++ : queda++; if (x === e) { expect(!!g.rh.ej[p]).toBe(!r.fue); dem += g.rh.demandas.length } expect(R.pesoAmor(g)).toBe(0); expect(AM.terminar(g, x)).toBeNull(); expect(AM.declararse(g, x)).toBeNull() } expect(fue).toBeGreaterThan(0); expect(queda).toBeGreaterThan(0); expect(dem).toBeGreaterThan(0)
    const { g, q } = base(0); g.rh.amor = { id: q.id, desde: 0 }; arreglar(g); expect(q.dueno).toBe('si'); expect(g.rh.amor).toBeUndefined(); q.dueno = undefined; for (let d = 0; d < 90; d++) M.dia(g)
  })
  it('lleva el registro de activas, rechazos y terminadas, aunque la persona se vaya', () => {
    const vistos = new Set<string>(); for (let k = 0; k < 120; k++) { const { g, q } = base(k), r = AM.declararse(g, q)!, l = AM.registro(g); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ nombre: q.nombre, estado: r.si ? 'si' : 'no', dia: g.dia }); expect(l[0].puesto).toContain('Corporativo'); expect(!!l[0].q).toBe(!r.fue); vistos.add(`${r.si}${r.fue}`)
      if (r.si) { g.dia += 40; const t = AM.terminar(g, q)!, z = AM.registro(g); expect(z).toHaveLength(1); expect(z[0]).toMatchObject({ estado: 'fin', dia: g.dia - 40, fin: g.dia }); expect(!!z[0].q).toBe(!t.fue) } else if (!r.fue) { const v = AM.insistir(g, q, 'sueldo')!, z = AM.registro(g); expect(z).toHaveLength(1); expect(z[0]).toMatchObject({ estado: v.si ? 'si' : 'no', n: 1 }) } }
    expect(vistos.size).toBe(3)
    const { g, q, o } = base(0), v = R.enEmpresa(g, o).find(x => x.oficio === 'limpieza')!; v.dueno = 'si'; expect(AM.registro(g)[0]).toMatchObject({ estado: 'si', dia: -1 }); AM.terminar(g, v); expect(AM.registro(g)).toHaveLength(1); expect(AM.registro(g)[0]).toMatchObject({ estado: 'fin', dia: -1, fin: g.dia })
    for (let j = 0; j < 40 && q.dueno !== 'si'; j++) { delete q.dueno; delete q.lazo; g.rh.lazos = []; if (!g.rh.gente.includes(q)) g.rh.gente.push(q); AM.declararse(g, q) } g.dia += 10; R.salir(g, q, 'renuncia'); const ido = AM.registro(g).find(x => x.nombre === q.nombre)!; expect(ido).toMatchObject({ estado: 'fin', fin: g.dia }); expect(ido.q).toBeUndefined()
    const a = base(0), w = a.g.rh.gente.find(x => x.oficio === 'ventas')!; w.oficio = 'encargado'; w.lazo = 4; w.dueno = 'si'; a.g.rh.lazos = [{ id: 4, nombre: w.nombre, puesto: '', estado: 'si', dia: 3 }]; a.g.rh.creados.push('jef:operaciones'); const e = R.promover(a.g, w); if (e) { expect(e.lazo).toBe(4); expect(AM.registro(a.g)).toHaveLength(1) }
  })
  it('las vacantes del tablero dicen dónde falta gente', () => {
    const { g } = base(0), cuenta = () => { const d = A.dondeFalta(g); return d.negocios.reduce((a, x) => a + x.n, 0) + d.puestos.length }; g.rh.gente.splice(0, 3); g.rh.abiertos.push('operaciones'); expect(cuenta()).toBeGreaterThan(0); expect(cuenta()).toBe(A.indicadores(g).vacantes)
    const { e, n } = A.dondeFalta(g).negocios[0]; R.contratarVarios(g, e, n); expect(A.dondeFalta(g).negocios.some(x => x.e === e)).toBe(false); expect(cuenta()).toBe(A.indicadores(g).vacantes)
  })
  it('la ficha completa se arma para cualquiera: empleado, auxiliar o directivo', () => {
    const { g, q } = base(0); g.rh.ej.finanzas = jefe('Dora Ek Pat'); g.rh.creados.push('ger:finanzas'); g.rh.ej['ger:finanzas'] = jefe('Gil Uc Chi'); R.contratarAux(g, 'ger:finanzas'); const x = R.auxDe(g, 'ger:finanzas')[0], nada = () => {}
    const ve = (p: AM.Persona) => renderToStaticMarkup(createElement(Ficha, { g, q: p, volver: nada, ver: nada, cambio: nada, abrir: nada, aviso: nada, cerrar: nada }))
    for (const p of [...g.rh.gente, x, g.rh.ej.finanzas!, g.rh.ej['ger:finanzas']!]) { const h = ve(p); for (const t of [p.nombre, AM.cargo(g, p), 'Habilidad', 'Sueldo mensual', 'Perfil personal', 'Edad', 'Estado civil', 'Educación', 'Historial de reportes y actas', 'Despedir']) expect(h).toContain(t); if ('id' in p) expect(h).toContain('Antigüedad') }
    expect(AM.vigente(g, q)).toBe(q); R.salir(g, q, 'renuncia'); expect(AM.vigente(g, q)).toBeUndefined(); g.rh.creados.push('jef:finanzas'); x.dueno = 'no'; const e = R.promover(g, x)!; expect(AM.vigente(g, x)).toBe(e)
  })
  it('insistir tras un no: 5 % más, clima peor y demanda si se va', () => {
    let si = 0, fue = 0, n = 0; for (let k = 0; k < 400; k++) { const { g, q } = base(k); q.dueno = 'no'; expect(AM.probFavor(q)).toBeCloseTo(0.85); const s = q.sueldo, c = g.rh.clima, r = AM.insistir(g, q, 'sueldo')!; n++; expect(q.sueldo).toBeGreaterThan(s); expect(R.pesoFavores(g)).toBe(r.fue ? 0 : 6); expect(g.rh.clima).toBe(c - 8 - (r.si ? 12 : 5))
      if (r.si) { si++; expect(R.pesoDueno(g)).toBe(30) } else if (r.fue) { fue++; expect(g.rh.demandas).toHaveLength(1) } else { expect(AM.probFavor(q)).toBeCloseTo(0.9); expect(AM.riesgoFavor(q)).toBeGreaterThan(0.5) } }
    expect(si / n).toBeGreaterThan(0.79); expect(si / n).toBeLessThan(0.91); expect(fue).toBeGreaterThan(0)
  })
  it('promover de empleado a supervisor, de auxiliar a jefatura y de gerencia a dirección', () => {
    const { g, q, o } = base(3), v = g.rh.gente.find(x => x.oficio === 'ventas')!; expect(R.ascensoDe(g, q)).toBeNull(); q.dueno = 'no'; expect(AM.insistir(g, q, 'puesto')).toBeNull(); v.dueno = 'no'; AM.insistir(g, v, 'puesto'); expect(v.oficio).toBe('encargado')
    g.rh.abiertos.push('finanzas'); g.rh.creados.push('ger:finanzas', 'jef:finanzas'); g.rh.ej['ger:finanzas'] = jefe('Ger'); const a = R.contratarAux(g, 'ger:finanzas')!, x = R.auxDe(g, 'ger:finanzas')[0], n = R.plantillaTotal(g), s = x.sueldo; expect(a).toBeTruthy(); x.dueno = 'no'; expect(R.ascensoDe(g, x)).toBe('jef:finanzas')
    const e = R.promover(g, x)!; expect(g.rh.ej['jef:finanzas']).toBe(e); expect(e).toMatchObject({ nombre: x.nombre, dueno: 'no', desde: x.desde }); expect(e.sueldo).toBeGreaterThanOrEqual(s); expect(R.auxDe(g, 'ger:finanzas')).toHaveLength(0); expect(R.plantillaTotal(g)).toBe(n)
    const ger = g.rh.ej['ger:finanzas']!; expect(R.ascensoDe(g, ger)).toBe('finanzas'); R.promover(g, ger); expect(g.rh.ej.finanzas).toBe(ger); expect(g.rh.ej['ger:finanzas']).toBeUndefined(); expect(R.ascensoDe(g, e)).toBe('ger:finanzas'); arreglar(g); for (let d = 0; d < 60; d++) M.dia(g); expect(o.id).toBe(901)
  })
  it('quien tiene permiso resuelve sin preguntar, y solo avisa lo que no pudo', () => {
    const { g } = base(3), e = g.emp.find(x => x.co === 0 && x.tipo === 'tienda')!; g.co[0].caja = 5e6; R.contratarVarios(g, e, 7 - R.enEmpresa(g, e).length); for (const q of R.enEmpresa(g, e)) q.oficio = 'ventas'; R.ponerJefe(g, e)
    const s = R.supervisorDe(g, e)!, j = R.jefeDe(g, e)!, c = { id: 0, tipo: 'cliente', emp: e.id, a: -1, dia: g.dia, txt: '', justo: true } as C.Caso; g.rh.ej['jef:compras'] = jefe('Compra'); g.rh.creados.push('jef:compras')
    expect(C.responsable(g, c)!.nombre).toBe(j.nombre); s.solo = true; expect(C.responsable(g, c)!.nombre).toBe(s.nombre); expect(C.responsable(g, { ...c, tipo: 'proveedor', sub: 'impuntual' } as C.Caso)!.nombre).toBe(s.nombre)
    const corre = (hab: number) => { let casos = 0, avisos = 0, mal = 0; for (let k = 0; k < 40; k++) { s.hab = hab; s.estres = 10; g.dia += 30; g.rh.casos = []; g.avisos = []; delete g.rh.ultimoFallo; const n = g.rh.resueltos.length; C.dificil(g, e); casos += g.rh.casos.filter(x => !C.estrategico(g, x)).length; avisos += g.avisos.filter(a => a.txt.includes('no pudo resolver')).length; mal += g.rh.resueltos.slice(0, g.rh.resueltos.length - n).filter(x => !x.ok).length ? 1 : 0; g.rh.resueltos = [] } return { casos, avisos, mal } }
    for (const hab of [20, 90]) { const x = corre(hab); expect(x.casos).toBe(0); expect(x.avisos).toBeLessThanOrEqual(x.mal); expect(x.mal - x.avisos).toBeLessThanOrEqual(2) }
    g.rh.creados.push('jef:operaciones'); expect(AS.subir(g, s, 'jef:operaciones')!.solo).toBe(true)
  })
  it('cada director presenta su plan si el problema es de toda la compañía, y solo se aplica lo autorizado', () => {
    const DIR = { finanzas: 'finanzas', clima: 'rh', ventas: 'operaciones', merma: 'control', margen: 'compras', produccion: 'produccion' } as Record<PL.Problema, R.Puesto>
    const con = () => { const g = M.nuevaPartida('merida', 'X', 9); g.co[0].caja += 2e7; g.co[0].capital += 2e7; for (let i = 0; i < 4; i++) abrir(g, 'tienda', ['pan', 'granos', 'botanas']); abrir(g, 'taller', ['pan']); correr(g, 30); g.rh.clima = 70
      const mes = (mes: number): M.Mes => ({ mes, l: { ...M.libro0(), ventas: 5e5, costo: 3.5e5, nomina: 6e4, renta: 2e4, operacion: 2e4 }, neta: 5e4, caja: 1e6, inv: 1e5, fijo: 1e6, deuda: 0, patrimonio: 2e6, dCaja: 0, dInv: 0, capex: 0, dDeuda: 0, dSocio: 0, merma: 1000 }); g.dia = 18 * 30 + 1; g.co[0].hist = Array.from({ length: 18 }, (_, i) => mes(i)); g.rh.ej = {}; return g }
    const rompe: Record<PL.Problema, (g: M.Estado) => void> = { finanzas: g => { for (const h of g.co[0].hist.slice(-12)) h.neta = -9e4; g.co[0].caja = 3e4; g.rh.dir.ahorro = 2e5 }, clima: g => { g.rh.clima = 30 }, ventas: g => { for (const h of g.co[0].hist.slice(-3)) { h.l.ventas *= 0.7; h.l.costo *= 0.7 } }, merma: g => { for (const h of g.co[0].hist.slice(-3)) h.merma = 6e4 }, margen: g => { for (const h of g.co[0].hist.slice(-3)) h.l.costo *= 1.1 }, produccion: () => {} }
    const sano = con(); for (const p of Object.values(DIR)) sano.rh.ej[p] = jefe(p); for (const pr of Object.keys(DIR) as PL.Problema[]) if (pr !== 'produccion') expect(PL.hay(sano, pr), pr).toBe(false)
    for (const pr of Object.keys(DIR) as PL.Problema[]) { if (pr === 'produccion') continue
      const g = con(); rompe[pr](g); expect(PL.hay(g, pr), pr).toBe(true); g.dia = 18 * 30 + 6; PL.dia(g); expect(g.planes?.pend, 'sin director nadie lo presenta').toBeUndefined()
      g.rh.ej[DIR[pr]] = jefe('Ana Ku'); PL.dia(g); expect(g.planes!.pend).toBe(pr); const p = PL.pendiente(g)!; expect(p.quien).toBe('Ana Ku'); expect(JSON.stringify(p)).not.toMatch(/NaN|undefined|Infinity/); expect(p.datos.length).toBeGreaterThan(1); expect(p.causa).toBeTruthy(); expect(p.medidas.some(m => m.va)).toBe(true)
      // Ver el plan no cambia nada; posponerlo tampoco, y no insiste hasta que toca.
      const h = JSON.parse(JSON.stringify(g)) as M.Estado, caja = h.co[0].caja; PL.posponer(h, pr, false); expect(h.co[0].caja).toBe(caja); expect(PL.pendiente(h)).toBeNull(); PL.dia(h); expect(h.planes!.pend).toBeUndefined(); h.dia += 30; if (pr !== 'margen' && pr !== 'ventas') { PL.dia(h); expect(h.planes!.pend).toBe(pr) }
      // Solo lo marcado, al costo anunciado.
      const m = p.medidas.find(x => x.va)!, antes = g.co[0].caja, r = PL.autorizar(g, p, [m.id]); expect(r.hecho).toHaveLength(1); expect(r.no).toHaveLength(0); expect(antes - g.co[0].caja).toBeCloseTo(m.costo - (m.entra ?? 0), -3); expect(g.planes!.pend).toBeUndefined(); expect(g.planes!.hechos![0]).toMatchObject({ pr, quien: 'Ana Ku', medidas: [m.nombre] })
      g.avisos = []; g.dia += PL.SEGUIR; PL.dia(g); expect(g.planes!.hechos![0].fin).toBeTruthy(); expect(g.avisos.some(a => a.txt.startsWith('Ana Ku reporta su plan'))).toBe(true) }
    // La Dirección General suple a quien falta, y el recorte a tu sueldo termina solo.
    const g = con(); rompe.finanzas(g); g.rh.ej.dg = jefe('Gral'); g.rh.dir.auto = true; g.rh.dir.energia = 90; const de = R.sueldoDirector(g); g.planes = { pend: 'finanzas' }; const p = PL.pendiente(g)!; expect(p.quien).toBe('Gral'); PL.autorizar(g, p, ['sueldo']); expect(R.sueldoDirector(g)).toBeLessThan(de); g.dia += PL.SEGUIR; PL.dia(g); expect(g.rh.dir.auto).toBe(true); expect(g.planes!.sueldo).toBeUndefined()
    // Producción se mide con el OEE real de las plantas.
    const f = con(); f.co[0].hist = []; f.dia = 0; const t = f.emp.find(e => e.tipo === 'taller')!; for (const x of R.enEmpresa(f, t).slice(1)) R.despedirEmpleado(f, x); f.rh.reponer = false; for (let i = 0; i < 400; i++) { M.dia(f); f.rh.casos = []; t.mal = [] } f.rh.ej.produccion = jefe('Ing. Ku'); const w = PL.armar(f, 'produccion'); expect(PL.hay(f, 'produccion')).toBe(!!w); expect(w!.medidas.length).toBeGreaterThan(0); expect(JSON.stringify(w)).not.toMatch(/NaN|undefined|Infinity/); expect(PL.autorizar(f, w!, w!.medidas.filter(m => m.va).map(m => m.id)).hecho.length).toBeGreaterThan(0)
    // Lo que no alcanza a pagarse no se aplica.
    const q = con(); rompe.clima(q); q.rh.ej.rh = jefe('Ana Ku'); q.planes = { pend: 'clima' }; const z = PL.pendiente(q)!; q.co[0].caja = 10; expect(PL.autorizar(q, z, ['capacitacion']).no).toHaveLength(1); expect(q.co[0].caja).toBe(10)
  })
  it('en el corporativo resuelve a quien le reportan, y el dueño solo ve pleitos entre direcciones', () => {
    const { g } = base(3); g.co[0].caja += 1e8; g.co[0].capital += 1e8; const pon = (...l: R.Puesto[]) => { g.rh.ej = {}; for (const p of l) { g.rh.ej[p] = jefe(p); if (!g.rh.creados.includes(p)) g.rh.creados.push(p) } }
    const aux = (p: R.Puesto) => R.contratarAux(g, p)!, caso = (ger: R.Puesto, a: number, x: object = {}) => ({ id: 0, tipo: 'retardo', emp: -1, ger, a, dia: g.dia, txt: '', justo: false, ...x }) as C.Caso, quien = (c: C.Caso) => C.responsable(g, c)?.nombre
    pon('ger:mantenimiento', 'finanzas', 'dg', 'rh'); const q = aux('ger:mantenimiento'), c = caso('ger:mantenimiento', q.id); expect(C.delegados(g, c).slice(0, 3).map(j => j.nombre)).toEqual(['ger:mantenimiento', 'finanzas', 'dg']); g.rh.ej['ger:mantenimiento']!.estres = 95; expect(quien(c)).toBe('finanzas')
    delete g.rh.ej['ger:mantenimiento']; expect(quien(c)).toBe('finanzas'); delete g.rh.ej.finanzas; expect(quien(c)).toBe('dg'); delete g.rh.ej.dg; expect(quien(c)).toBe('rh')
    expect(C.arribaDe('ger:auditoria')).toEqual(['control', 'dg']); expect(C.arribaDe('jef:compras')).toEqual(['ger:compras', 'compras', 'dg'])
    pon('ger:operaciones', 'operaciones', 'ger:rh'); const r = caso('ger:operaciones', aux('ger:operaciones').id, { tipo: 'romance', evid: true, pu: 'ger:operaciones', nombre: 'ger:operaciones' }); expect(quien(r)).toBe('operaciones'); r.pu = 'operaciones'; expect(quien(r)).toBeUndefined()
    // Dos años con oficina llena: al dueño solo le llegan pleitos entre direcciones.
    pon('operaciones', 'finanzas', 'rh', 'ger:operaciones', 'ger:finanzas'); g.rh.aux = {}; for (const p of ['ger:operaciones', 'ger:finanzas'] as R.Puesto[]) while (R.contratarAux(g, p)); let dir = 0, otros = 0, suyos = 0; const antes = new Set<object>()
    for (let i = 0; i < 1400; i++) { g.rh.clima = 50; for (const e of R.ejes(g)) e.estres = 40; M.dia(g); for (const x of g.rh.casos) { if (x.tipo === 'directores') dir++; else if (C.corporativo(g, x)) otros++ } for (const x of g.rh.resueltos) if (!antes.has(x)) { antes.add(x); if (/Gerencia/.test(x.quien)) suyos++ } C.atender(g) }
    expect(otros).toBe(0); expect(dir).toBeGreaterThan(0); expect(dir).toBeLessThan(14); expect(suyos).toBeGreaterThan(5)
    // Cada salida del pleito funciona y queda en el expediente de los dos.
    for (const id of ['hablar', 'reglas', 'razon0', 'razon1', 'dejar']) { g.rh.casos = []; const x = { ...C.crearDirectores(g)!, id: 7, dia: g.dia } as C.Caso, [a, b] = [g.rh.ej[x.pu!]!, g.rh.ej[x.pu2!]!]; expect(a).not.toBe(b); g.rh.casos.push(x); expect(C.delegados(g, x)).toEqual([]); a.estres = b.estres = 40; const cl = g.rh.clima = 50; expect(C.decidir(g, x, id)).toBeTruthy(); expect(g.rh.casos.length).toBe(0); expect(a.hist![0].tit).toBe('Conflicto entre direcciones'); expect(b.hist![0].dia).toBe(g.dia)
      if (id === 'razon0') { expect(b.estres).toBeGreaterThan(50); expect(a.estres).toBeLessThan(40) } if (id === 'dejar') { expect(g.rh.clima).toBe(cl - 5); expect(g.rh.roce).toBeTruthy() } }
  })
  it('Recursos Humanos cubre vacantes y pide visto bueno para gerencias y direcciones', () => {
    const { g } = base(0), e = g.emp.find(x => x.co === 0 && x.tipo === 'tienda')!, pasa = (n: number) => { for (let i = 0; i < n; i++) { g.co[0].caja = Math.max(g.co[0].caja, 5e6); M.dia(g) } }; g.rh.reponer = false; e.pot = 40000
    g.rh.gente = g.rh.gente.filter(q => q.emp !== e.id); g.rh.dueno = -1; g.dia = Math.floor(g.dia / 5) * 5; const k0 = g.rh.gente.length; SE.dia(g); expect(g.rh.gente).toHaveLength(k0)
    g.rh.creados.push('jef:rh', 'jef:operaciones', 'ger:operaciones'); g.rh.ej['jef:rh'] = jefe('Erre'); g.co[0].caja = 0; SE.dia(g); expect(g.rh.gente).toHaveLength(k0)
    g.co[0].caja = 5e6; SE.dia(g); expect(R.enEmpresa(g, e).length).toBeGreaterThanOrEqual(R.necesita(g, e)); expect(R.conMando(g, e)).toBe(true); expect(R.incompleta(g, e)).toBe(false)
    for (const q of g.rh.gente) q.hab = 30; pasa(16); expect(g.rh.ej['jef:operaciones']).toBeTruthy(); expect(g.rh.ej['ger:operaciones']).toBeTruthy(); expect(g.rh.propone ?? []).toHaveLength(0)
    delete g.rh.ej['ger:operaciones']; g.rh.ej['jef:operaciones']!.hab = 70; const j = g.rh.ej['jef:operaciones']!; pasa(20); expect(g.rh.ej['ger:operaciones']).toBeUndefined(); expect(SE.propuesta(g)).toBe('ger:operaciones')
    const o = SE.prospectos(g, 'ger:operaciones')[0]; expect(o.q).toBe(j); SE.aprobar(g, 'ger:operaciones', o); expect(g.rh.ej['ger:operaciones']!.nombre).toBe(j.nombre); expect(SE.propuesta(g)).toBeUndefined(); for (const q of g.rh.gente) q.hab = 30; pasa(20); expect(g.rh.ej['jef:operaciones']).toBeTruthy()
    if (!g.rh.abiertos.includes('operaciones')) g.rh.abiertos.push('operaciones'); g.rh.ej['ger:operaciones']!.hab = 75; pasa(30); expect(g.rh.ej.operaciones).toBeUndefined(); expect(SE.propuesta(g)).toBe('operaciones'); SE.dejar(g, 'operaciones'); pasa(40); expect(SE.propuesta(g)).not.toBe('operaciones'); expect(g.rh.ej.operaciones).toBeUndefined()
    g.rh.aMano = true; g.rh.gente = g.rh.gente.filter(q => q.emp !== e.id); g.dia = Math.floor(g.dia / 5) * 5; SE.dia(g); expect(R.enEmpresa(g, e)).toHaveLength(0)
  })
  it('con cinco empleados la tienda lleva jefe de sucursal además de supervisor', () => {
    const { g } = base(0), e = g.emp.find(x => x.co === 0 && x.tipo === 'tienda')!; g.rh.dueno = -1; g.co[0].caja = 2e6; while (R.enEmpresa(g, e).length < 4) R.contratarVarios(g, e, 1)
    for (const q of R.enEmpresa(g, e).slice(4)) g.rh.gente.splice(g.rh.gente.indexOf(q), 1); for (const q of R.enEmpresa(g, e)) q.oficio = 'ventas'; R.ascender(g, R.enEmpresa(g, e)[0]); expect(R.cabeJefe(g, e)).toBe(false); expect(R.nombrarJefe(g, R.enEmpresa(g, e)[0])).toBe(false); const bien = R.mando(g, e), me = R.merma(g, e)
    R.contratarVarios(g, e, 1); expect(R.incompleta(g, e)).toBe(true); expect(R.mando(g, e)).toBeCloseTo(bien * 0.95, 3); expect(R.merma(g, e)).toBeGreaterThan(me); g.rh.dueno = e.id; expect(R.incompleta(g, e)).toBe(false); g.rh.dueno = -1
    const s = R.supervisorDe(g, e)!, x = R.ponerJefe(g, e); expect(x.jefe).toBe(s); expect(R.jefeDe(g, e)).toBe(s); expect(R.supervisorDe(g, e)).toBe(x.supervisor); expect(R.incompleta(g, e)).toBe(false); expect(s.sueldo).toBeGreaterThan(x.supervisor!.sueldo * 0.99); expect(R.cabeJefe(g, e)).toBe(false); expect(R.publicarJefe(g, e)).toBe(false)
    const c = { id: 0, tipo: 'cliente', emp: e.id, a: -1, dia: g.dia, txt: '', justo: true } as C.Caso; expect(C.delegados(g, c).slice(0, 2).map(j => j.nombre)).toEqual([s.nombre, x.supervisor!.nombre]); expect(reparte(R.enEmpresa(g, e)).some(p => p.q === s)).toBe(false)
    g.rh.gente.splice(g.rh.gente.indexOf(s), 1); R.contratarVarios(g, e, 1); expect(R.publicarJefe(g, e)).toBe(true); const l = R.aspirantes(g, e).filter(a => a.ofi === 'jefe'); expect(l).toHaveLength(3); expect(R.contratarAspirante(g, e, g.rh.aspira!.indexOf(l[0]))).toBe(true); expect(R.jefeDe(g, e)!.nombre).toBe(l[0].nombre); expect(R.aspirantes(g, e).some(a => a.ofi === 'jefe')).toBe(false)
    const otro = R.enEmpresa(g, e).find(q => q.oficio === 'ventas')!; otro.oficio = 'jefe'; R.unSoloJefe(g, e); expect(R.enEmpresa(g, e).filter(q => q.oficio === 'jefe')).toHaveLength(1); arreglar(g); for (let d = 0; d < 40; d++) M.dia(g)
  })
  it('un jefe asciende a la gerencia vacante, sin relación de por medio', () => {
    const { g } = base(3), c = g.rh.clima = 50; g.rh.creados.push('jef:operaciones'); const j = g.rh.ej['jef:operaciones'] = { ...jefe('Jefa'), desde: 3 }; expect(AS.paraPersona(g, j).map(o => [o.p, o.crea])).toEqual([['ger:operaciones', true]])
    R.crearPuesto(g, 'ger:operaciones'); const l = AS.paraPuesto(g, 'ger:operaciones'); expect(l[0].q).toBe(j); expect(AS.puede(g, j, 'ger:finanzas')).toBe(false); expect(AS.puede(g, j, 'dg')).toBe(false)
    const e = AS.subir(g, j, 'ger:operaciones')!; expect(g.rh.ej['ger:operaciones']).toBe(e); expect(e.sueldo).toBe(l[0].sueldo); expect(e).toMatchObject({ nombre: 'Jefa', desde: 3, sube: g.dia }); expect(g.rh.ej['jef:operaciones']).toBeUndefined(); expect(g.rh.cand['jef:operaciones']).toHaveLength(3); expect(g.rh.cand['ger:operaciones']).toBeUndefined(); expect(g.rh.clima).toBeGreaterThan(c)
    const v = g.rh.gente.find(x => x.oficio === 'ventas')!, n = g.rh.gente.length; expect(AS.paraPersona(g, v)).toHaveLength(0); R.ascender(g, v); expect(AS.paraPuesto(g, 'jef:operaciones').map(o => o.q)).toContain(v); expect(AS.subir(g, v, 'jef:operaciones')).toBeTruthy(); expect(g.rh.gente).toHaveLength(n - 1); arreglar(g); for (let d = 0; d < 40; d++) M.dia(g); expect(AS.subir(g, e, 'ger:operaciones')).toBeNull()
  })
  it('solo la política de sueldos contrarresta el daño, y cuesta', () => {
    const { g, q } = base(0); const sin = R.climaMeta(g); g.rh.ej.rh = jefe('Per'); expect(R.climaMeta(g)).toBeGreaterThan(sin); q.dueno = 'si'; expect(R.climaMeta(g)).toBeCloseTo(sin - 24); const v = R.POLITICAS.at(-1)!.v, x = R.efectoPolitica(g, v), m = R.climaMeta(g), s = g.rh.gente.reduce((a, y) => a + y.sueldo, 0)
    expect(x.costo).toBeGreaterThan(0); R.ponerPolitica(g, v); expect(R.climaMeta(g) - m).toBeCloseTo(x.puntos); expect((g.rh.gente.reduce((a, y) => a + y.sueldo, 0) - s) * 1.25).toBeCloseTo(x.costo)
    q.dueno = undefined; q.favores = { n: 2, dia: g.dia }; expect(R.pesoDueno(g)).toBe(12); g.dia += 360; expect(R.pesoDueno(g)).toBe(0)
  })
})

it('oficina pequeña: alcanza para pocas gerencias, avisa cuando ya no caben y se amplía', () => {
  const nueva = () => { const g = M.nuevaPartida('merida', 'X', 9), s = M.sitio(g, 'tienda')!; g.co[0].caja += 9e6; g.co[0].capital += 9e6; M.construir(g, 0, 'tienda', s.x, s.y, ['pan']); return g }
  const pon = (g: M.Estado, p: R.Puesto) => { g.rh.ej[p] = { nombre: p, foto: -1, hab: 60, sueldo: 1e4, desde: 0, quejas: 0 } }
  const g = nueva(); pon(g, 'ger:finanzas'); const s = M.sitio(g, 'oficina')!, o = M.construir(g, 0, 'oficina', s.x, s.y, [])!
  expect(o.chica).toBe(true); expect(o.nombre).toBe('Oficina 1'); expect(o.obra).toBe(Math.round(D.OFICINA_CHICA.costo * g.pl)); expect(R.necesita(g, o)).toBe(2); expect(R.huecos(g, o)).toEqual(['recepcion', 'limpieza'])
  expect(COR.apoyo(g)).toBe(0); R.contratarVarios(g, o, 2); expect(R.huecos(g, o)).toEqual([]); const bien = COR.apoyo(g); expect(bien).toBeGreaterThan(0.2); expect(bien).toBeLessThanOrEqual(0.4)
  pon(g, 'ger:rh'); expect(pisos(g)).toEqual(['chica']); { const q = reparteOficina(g, 'chica').gente; expect(q).toHaveLength(5); expect(new Set(q.map(x => x.id)).size).toBe(5) }
  expect(COR.faltaEspacio(g)).toBe(false); pon(g, 'ger:compras'); expect(COR.faltaEspacio(g)).toBe(true); expect(COR.apoyo(g)).toBeCloseTo(bien / 2); expect(reparteOficina(g, 'chica').gente).toHaveLength(6)
  const avisos = () => g.avisos.filter(a => a.txt.startsWith('Ya no caben')).length; M.dia(g); M.dia(g); expect(avisos()).toBe(1)
  const caja = g.co[0].caja, k = COR.costoAmpliar(g); g.co[0].caja = 0; expect(COR.ampliar(g)).toBe(false); g.co[0].caja = caja; expect(COR.ampliar(g)).toBe(true); expect(g.co[0].caja).toBeCloseTo(caja - k); expect(o.chica).toBeUndefined(); expect(o.nombre).toBe('Corporativo 1'); expect(R.necesita(g, o)).toBe(8); expect(pisos(g)).not.toContain('chica'); expect(COR.ampliar(g)).toBe(false)
  // Con una dirección, desde el principio se abre la corporativa.
  const h = nueva(); pon(h, 'finanzas'); const z = M.sitio(h, 'oficina')!, c = M.construir(h, 0, 'oficina', z.x, z.y, [])!; expect(c.chica).toBeUndefined(); expect(c.nombre).toBe('Corporativo 1'); expect(c.obra).toBe(Math.round(D.TIPOS.oficina.costo * h.pl))
})

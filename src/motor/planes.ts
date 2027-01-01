// Planes de dirección: cuando un problema afecta a toda la compañía, el director del área
// presenta un diagnóstico con sus medidas y espera autorización. Lo de un solo local no llega aquí.
import * as CT from './control'
import * as D from './datos'
import * as E from './estres'
import * as IND from './industrial'
import * as M from './motor'
import type { Empresa, Estado, Mes } from './motor'
import { pesos } from './bitacora'
import * as RE from './reinversion'
import * as R from './rh'
import type { Puesto } from './rh'

export type Problema = 'finanzas' | 'clima' | 'ventas' | 'merma' | 'margen' | 'produccion'
export interface Medida { id: string; nombre: string; efecto: string; /** pago único */ costo: number; /** cambio en el gasto de cada mes */ mes: number; /** dinero que entra hoy */ entra?: number; /** el director la recomienda */ va: boolean; /** devuelve qué se hizo, o null si no se pudo */ hacer: () => string | null }
export interface Plan { pr: Problema; quien: string; puesto: Puesto; titulo: string; datos: [string, string][]; causa: string; medidas: Medida[] }
/** `fin`: resultado a los tres meses. */
export interface Hecho { pr: Problema; dia: number; quien: string; antes: number; medidas: string[]; fin?: { dia: number; v: number; bien: boolean } }
export interface Planes { pend?: Problema; /** hasta qué día no se vuelve a proponer */ espera?: Partial<Record<Problema, number>>; hechos?: Hecho[]; /** tu sueldo de antes, mientras dura el recorte */ sueldo?: { dia: number; auto: boolean; de: number; a: number } }

/** Quién lo presenta: la dirección del área; si está vacante, la Dirección General. */
const AREA: Record<Problema, Puesto[]> = { finanzas: ['finanzas', 'dg'], clima: ['rh', 'dg'], ventas: ['operaciones', 'marketing', 'dg'], merma: ['control', 'dg'], margen: ['compras', 'dg'], produccion: ['produccion', 'dg'] }
const ORDEN = Object.keys(AREA) as Problema[]
export const NOMBRE: Record<Problema, string> = { finanzas: 'Problemas de dinero', clima: 'Mal clima laboral', ventas: 'Bajan las ventas', merma: 'Demasiada merma', margen: 'Cada venta deja menos', produccion: 'Las plantas rinden poco' }
/** Días para medir el resultado, para volver a pedirlo y para respetar un rechazo. */
export const SEGUIR = 90, LUEGO = 30, NUNCA = 180
const encargado = (g: Estado, pr: Problema) => AREA[pr].find(p => g.rh.ej[p])

const mias = (g: Estado) => g.emp.filter(e => e.co === 0)
const tiendas = (g: Estado) => mias(g).filter(e => e.tipo === 'tienda')
const activos = (g: Estado) => g.co[0].hist.filter(h => h.l.ventas > 0)
const prom = (h: Mes[], f: (m: Mes) => number) => (h.length ? h.reduce((a, m) => a + f(m), 0) / h.length : 0)
const pct = (v: number, d = 1) => `${(v * 100).toFixed(d)} %`
const cuantos = (n: number, uno: string, varios: string) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`)
const epoca = (g: Estado, m: Mes) => M.en(g, g.sede, () => M.temporada(g, m.mes % 12))
/** Últimos tres meses y los mismos del año anterior; sin un año de historia, los tres previos, sin el efecto de la temporada. */
function comparados(g: Estado) {
  const h = g.co[0].hist, a = h.slice(-3), ano = h.slice(-15, -12), t = (m: Mes[]) => prom(m, x => epoca(g, x))
  if (ano.length === 3 && ano.every(x => x.l.ventas > 0)) return { a, b: ano, k: 1, que: 'los mismos meses del año pasado' }
  const b = h.slice(-6, -3); return b.length === 3 && b.every(x => x.l.ventas > 0) ? { a, b, k: t(a) / t(b), que: 'los tres meses anteriores, ya sin el efecto de la temporada' } : null
}
const baja = (g: Estado) => { const q = comparados(g); return q ? prom(q.a, m => m.l.ventas) / (prom(q.b, m => m.l.ventas) * q.k) - 1 : 0 }
const bruta = (h: Mes[]) => { const v = prom(h, m => m.l.ventas); return v ? 1 - prom(h, m => m.l.costo) / v : 0 }
const perdida = (g: Estado) => { const h = g.co[0].hist.slice(-3), v = prom(h, m => m.l.ventas); return v ? prom(h, m => m.merma ?? 0) / v : 0 }
/** Merma que se tolera en promedio en los negocios que tienes. */
const tolera = (g: Estado) => { const l = mias(g).filter(CT.seCuenta), w = (e: Empresa) => (CT.grande(e) ? 5 : 1); return l.length ? l.reduce((a, e) => a + CT.tolMerma(e) * w(e), 0) / l.reduce((a, e) => a + w(e), 0) : 1 }
function dinero(g: Estado) {
  const c = g.co[0], h = c.hist.slice(-3), pago = M.pagoCredito(g), neto = prom(h, m => m.neta)
  return { h, neto, libre: neto + prom(h, m => m.l.depreciacion) - pago.capital, fijos: prom(h, m => m.l.nomina + m.l.renta + m.l.operacion + m.l.central + m.l.ejecutivos) + pago.capital + pago.interes, caja: c.caja }
}
const salidas12 = (g: Estado) => g.rh.bajas.filter(b => b.dia > g.dia - 360).length / Math.max(1, R.plantillaTotal(g) - 1)

/** ¿Afecta hoy a toda la compañía? */
export function hay(g: Estado, pr: Problema): boolean {
  if (activos(g).length < 3) return false
  if (pr === 'finanzas') { const d = dinero(g); return d.libre < 0 && (d.caja < d.fijos * 0.5 || d.caja < -d.libre * 12 || prom(activos(g).slice(-12), m => m.neta) < 0) }
  if (pr === 'clima') return g.rh.gente.length >= 5 && g.rh.clima < 45
  if (pr === 'ventas') return tiendas(g).length > 0 && baja(g) < -0.08
  if (pr === 'merma') return mias(g).filter(CT.seCuenta).length > 1 && perdida(g) > tolera(g) * 1.25
  if (pr === 'margen') { const q = comparados(g); return !!q && bruta(q.a) < bruta(q.b) - 0.025 }
  return IND.plantas(g).some(e => IND.lectura(e, 12)) && IND.oeeTotal(g) < 0.6
}
/** El número con el que se juzga cada plan. */
export const medir = (g: Estado, pr: Problema) => (pr === 'finanzas' ? dinero(g).neto : pr === 'clima' ? g.rh.clima : pr === 'ventas' ? prom(g.co[0].hist.slice(-3), m => m.l.ventas / epoca(g, m)) : pr === 'merma' ? perdida(g) : pr === 'margen' ? bruta(g.co[0].hist.slice(-3)) : IND.oeeTotal(g))
export const QUE: Record<Problema, string> = { finanzas: 'La utilidad por mes', clima: 'El clima laboral', ventas: 'La venta por mes, sin el efecto de la temporada,', merma: 'La merma', margen: 'El margen bruto', produccion: 'El rendimiento de las plantas' }
export const ver = (pr: Problema, v: number) => (pr === 'finanzas' || pr === 'ventas' ? (v < 0 ? '-' : '') + pesos(Math.abs(v)) : pr === 'clima' ? String(Math.round(v)) : pct(v))

// ---------- Medidas ----------
function precios(g: Estado): Medida | null {
  const l = tiendas(g).flatMap(e => e.u.flatMap(u => (u?.t === 'venta' && u.p && u.modo !== 'gerente' && u.s.q > 0 && Math.abs(u.precio / M.precioSugerido(g, e, u) - 1) > 0.07 ? [u] : [])))
  return l.length ? { id: 'precios', nombre: 'Ajustar precios en todas las tiendas', efecto: `${cuantos(l.length, 'precio está', 'precios están')} fuera de lo que conviene. Los gerentes los ajustarán cada mes.`, costo: 0, mes: 0, va: true, hacer: () => { for (const u of l) u.modo = 'gerente'; return `Los gerentes ya ajustan ${cuantos(l.length, 'precio', 'precios')}.` } } : null
}
function reinvierte(g: Estado, k: RE.Mejora, efecto: string): Medida | null {
  const p = RE.propuesta(g, k); return p && p.tipo !== 'renovar' ? { id: k, nombre: RE.MEJORAS[k].nombre, efecto, costo: p.costo, mes: 0, va: true, hacer: () => (RE.hacer(g, k) ? `${RE.MEJORAS[k].nombre}: en marcha.` : null) } : null
}
function vacantes(g: Estado, l: Empresa[]): Medida | null {
  const f = l.map(e => [e, R.necesita(g, e) - R.enEmpresa(g, e).length] as const).filter(x => x[1] > 0), n = f.reduce((a, x) => a + x[1], 0), k = n * (R.costoVacante(g) + R.costoAlta(g))
  return n ? { id: 'vacantes', nombre: `Contratar a ${cuantos(n, 'persona que falta', 'personas que faltan')}`, efecto: `En ${cuantos(f.length, 'negocio', 'negocios')} no se alcanza a atender o producir todo.`, costo: k, mes: f.reduce((a, [e, q]) => a + q * R.sueldoOficio(g, R.oficioDe(e), e.ci), 0) * g.rh.politica * (1 + D.CARGA), va: true, hacer: () => { const t = f.reduce((a, [e, q]) => a + R.contratarVarios(g, e, q), 0); return t ? `Entraron ${cuantos(t, 'persona', 'personas')}.` : null } } : null
}
function deFinanzas(g: Estado): Medida[] {
  const c = g.co[0], d = g.rh.dir, { libre, fijos } = dinero(g), r: (Medida | null)[] = [], sueldo = R.sueldoDirector(g), sug = R.sueldoSugerido(g)
  const nuevo = Math.round(Math.max(sug * 0.7, sueldo + libre * 1.1) / 500) * 500
  if (nuevo < sueldo && !g.planes?.sueldo) r.push({ id: 'sueldo', nombre: 'Bajar tu sueldo tres meses', efecto: `Pasa de ${pesos(sueldo)} a ${pesos(nuevo)} al mes y luego vuelve solo. Te cansa más, pero le da aire a la empresa.`, costo: 0, mes: nuevo - sueldo, va: E.de(d) < 75 && d.energia > 40, hacer: () => { (g.planes ??= {}).sueldo = { dia: g.dia, auto: d.auto, de: d.sueldo, a: nuevo }; d.auto = false; d.sueldo = nuevo; return `Tu sueldo ahora es de ${pesos(nuevo)}.` } })
  const ads = mias(g).flatMap(e => e.u.filter(u => u?.t === 'publicidad' && u.gasto > 0)), gasta = ads.reduce((a, u) => a + u!.gasto, 0) * 30
  if (gasta > fijos * 0.02) r.push({ id: 'publicidad', nombre: 'Recortar la publicidad a la mitad', efecto: 'Ahorra desde hoy. Si dura mucho, tu marca se debilita.', costo: 0, mes: -gasta / 2, va: gasta > prom(activos(g).slice(-3), m => m.l.ventas) * 0.04, hacer: () => { for (const u of ads) u!.gasto = Math.round(u!.gasto / 2); return 'La publicidad quedó a la mitad en todos tus negocios.' } })
  r.push(precios(g))
  const falta = Math.ceil((fijos * 1.2 - c.caja) / 1000) * 1000, banco = Math.min(falta, Math.floor(M.disponible(g, 0) / 1000) * 1000), mio = Math.min(falta, Math.floor(d.ahorro / 1000) * 1000)
  if (banco >= 10_000) r.push({ id: 'prestamo', nombre: 'Pedir un préstamo puente', efecto: 'Da tiempo para que lo demás funcione. No arregla la pérdida y paga intereses.', costo: 0, mes: 0, entra: banco, va: c.caja < fijos, hacer: () => { const m = M.prestamo(g, 0, banco); return m > 0 ? `El banco prestó ${pesos(m)}.` : null } })
  if (mio >= 5000) r.push({ id: 'aportar', nombre: 'Aportar de tus ahorros', efecto: 'No paga intereses, pero es dinero tuyo que se arriesga.', costo: 0, mes: 0, entra: mio, va: c.caja < fijos && banco < 10_000, hacer: () => { const m = R.aportar(g, mio); return m > 0 ? `Aportaste ${pesos(m)}.` : null } })
  const t = tiendas(g), v6 = (e: Empresa) => e.hist.slice(-6).reduce((a, v) => a + v, 0) / 6, peor = t.filter(e => !e.sup && e.hist.length >= 9 && e.hist.slice(-6).every(v => v < 0)).sort((a, b) => v6(a) - v6(b))[0]
  if (peor && t.length > 2) r.push({ id: 'cerrar', nombre: `Cerrar ${peor.nombre}`, efecto: `Lleva seis meses perdiendo cerca de ${pesos(-v6(peor))} al mes. Se liquida a su personal y no se puede deshacer.`, costo: 0, mes: v6(peor), va: c.caja < 0, hacer: () => { if (!g.emp.includes(peor)) return null; M.venderEmpresa(g, peor); return `${peor.nombre} cerró.` } })
  return r.filter(x => !!x)
}
function deClima(g: Estado): Medida[] {
  const p = R.POLITICAS.find(q => q.v > g.rh.politica), n = R.plantillaTotal(g) - 1, k = Math.round((180 * n * g.pl) / 100) * 100, r: (Medida | null)[] = []
  if (p) { const x = R.efectoPolitica(g, p.v); r.push({ id: 'politica', nombre: `Pasar a sueldos «${p.n.toLowerCase()}»`, efecto: `Es lo que más dura, pero es un gasto fijo para siempre.${R.pagoRelativo(g) < 0.97 ? '' : ' Ya pagas lo que paga el mercado: primero prueba lo demás.'}`, costo: 0, mes: x.costo, va: R.pagoRelativo(g) < 0.97 && x.costo < dinero(g).libre * 0.4, hacer: () => { R.ponerPolitica(g, p.v); return `Ya pagas sueldos «${p.n.toLowerCase()}».` } }) }
  r.push({ id: 'escuchar', nombre: 'Juntas y encuesta con todo el personal', efecto: 'Dicen qué les molesta y se atiende. Anima pronto, pero sola no dura.', costo: k, mes: 0, va: true, hacer: () => { if (g.co[0].caja < k) return null; R.gasto(g, k); g.rh.clima = Math.min(100, g.rh.clima + 6); return 'Todo el personal fue escuchado y el clima mejoró.' } })
  if (!R.pesoDueno(g)) r.push(reinvierte(g, 'bienestar', 'Comedor, uniformes y seguro médico básico: mejora el clima y renuncia menos gente.'))
  r.push(reinvierte(g, 'capacitacion', 'La gente discute menos y trabaja mejor.'))
  return r.filter(x => !!x)
}
function deVentas(g: Estado): Medida[] {
  const t = tiendas(g), ps = [...new Set(t.flatMap(e => e.u.flatMap(u => (u?.t === 'venta' && u.p ? [u.p] : []))))], c = g.co[0], k = Math.round((t.reduce((a, e) => a + (e.sup ? 5 : 1), 0) * 5000 * g.pl) / 100) * 100
  return [vacantes(g, t), precios(g),
    { id: 'campana', nombre: 'Campaña de promoción en todas tus ciudades', efecto: 'Volantes, perifoneo y redes durante un mes: más gente conoce tu marca.', costo: k, mes: 0, va: true, hacer: () => { if (c.caja < k) return null; c.caja -= k; c.l.publicidad += k; for (const p of ps) c.marca[p] = (c.marca[p] ?? 0) + 8 * (1 - (c.marca[p] ?? 0) / 100); return 'La campaña ya está en la calle.' } },
    reinvierte(g, 'imagen', 'Pintura, letreros y exhibidores nuevos: entran más clientes.')].filter(x => !!x)
}
function deMerma(g: Estado): Medida[] {
  const sin = tiendas(g).filter(e => !e.seguro), k = Math.round(D.SEGURIDAD.costo * g.pl) * sin.length
  return [sin.length ? { id: 'seguridad', nombre: `Cámaras y control en ${cuantos(sin.length, 'tienda', 'tiendas')}`, efecto: 'Baja el robo y los errores al contar.', costo: k, mes: 0, va: true, hacer: () => { const n = sin.filter(e => M.asegurar(g, e)).length; return n ? `Seguridad instalada en ${cuantos(n, 'tienda', 'tiendas')}.` : null } } : null,
    reinvierte(g, 'tecnologia', 'Punto de venta y control de inventario: se pierde menos y bajan los gastos.'), reinvierte(g, 'capacitacion', 'El personal maneja mejor la mercancía y se echa a perder menos.')].filter(x => !!x)
}
function deMargen(g: Estado): Medida[] {
  const l = tiendas(g).filter(e => !e.empaca && e.u.some(u => u?.t === 'venta' && u.p && D.EMPACAR.productos.includes(u.p))), k = Math.round(D.EMPACAR.costo * g.pl) * l.length
  return [precios(g), l.length ? { id: 'empacar', nombre: `Empacar en ${cuantos(l.length, 'trastienda', 'trastiendas')}`, efecto: 'Granos y botanas a granel, empacados por ti, cuestan 5 % menos.', costo: k, mes: 0, va: true, hacer: () => { const n = l.filter(e => M.empacar(g, e)).length; return n ? `Ya se empaca en ${cuantos(n, 'tienda', 'tiendas')}.` : null } } : null].filter(x => !!x)
}
function deProduccion(g: Estado): Medida[] {
  const r: (Medida | null)[] = [vacantes(g, IND.plantas(g))], l = new Map<IND.Mejora, Empresa[]>()
  for (const e of IND.plantas(g)) for (const m of IND.mejorasDe(e)) if (e.mej?.[m] === undefined && (IND.beneficio(g, e, m) ?? 0) > 0) l.set(m, [...(l.get(m) ?? []), e])
  for (const [m, es] of l) { const q = D.MEJORAS[m], k = es.reduce((a, e) => a + IND.costoMejora(g, e, m), 0), b = es.reduce((a, e) => a + IND.beneficio(g, e, m)!, 0); r.push({ id: m, nombre: `${q.nombre} en ${cuantos(es.length, 'planta', 'plantas')}`, efecto: `${q.texto} Deja cerca de ${pesos(b)} al mes.`, costo: q.mensual ? 0 : k, mes: q.mensual ? k : 0, va: q.mensual ? b > k : b * 24 > k, hacer: () => { const n = es.filter(e => IND.mejorar(g, e, m)).length; return n ? `${q.nombre}: en marcha.` : null } }) }
  return r.filter(x => !!x)
}

// ---------- Diagnóstico ----------
function explica(g: Estado, pr: Problema): Pick<Plan, 'titulo' | 'datos' | 'causa'> {
  const titulo = NOMBRE[pr], q = comparados(g)
  if (pr === 'finanzas') {
    const d = dinero(g), v = Math.max(1, prom(d.h, m => m.l.ventas)), f = (k: (m: Mes) => number) => prom(d.h, k) / v
    const l: [string, number][] = [['los sueldos', f(m => m.l.nomina + m.l.ejecutivos + m.l.personal)], ['las rentas', f(m => m.l.renta)], ['la operación y el gasto central', f(m => m.l.operacion + m.l.central)], ['la publicidad', f(m => m.l.publicidad)], ['los intereses', f(m => m.l.interes)]], [a, b] = l.sort((x, y) => y[1] - x[1]), queda = bruta(d.h)
    const meses = Math.max(0, d.caja / -d.libre)
    return { titulo, datos: [['Utilidad por mes', ver('finanzas', d.neto)], ['Caja', ver('finanzas', d.caja)], ['Gastos fijos por mes', pesos(d.fijos)], ['A este paso, la caja dura', d.caja <= 0 ? 'ya se acabó' : meses < 1 ? 'menos de un mes' : meses > 36 ? 'más de 3 años' : cuantos(Math.floor(meses), 'mes', 'meses')]],
      causa: `De cada $100 que vendes, la mercancía te deja $${Math.round(queda * 100)}. Lo que más pesa son ${a[0]}, con $${Math.round(a[1] * 100)}, y ${b[0]}, con $${Math.round(b[1] * 100)}. ${d.neto < 0 ? 'Lo que queda no alcanza para todo lo demás.' : 'Ganas, pero los pagos del crédito se llevan más de lo que entra.'}` }
  }
  if (pr === 'clima') {
    const pago = R.pagoRelativo(g), tensos = [g.rh.dir, ...R.ejes(g)].filter(x => E.de(x) >= E.ALTO).length, casos = g.rh.resueltos.filter(x => x.dia > g.dia - 180 && !x.ok).length
    const por = [R.pesoDueno(g) > 0 && 'Tus relaciones con gente de la empresa se comentan en todos lados, y mientras sigan nada compensa del todo.', pago < 0.95 && `Pagas ${Math.round(pago * 100)} % de lo que paga el mercado, y eso es lo que más se oye.`, tensos > 0 && `${cuantos(tensos, 'persona que dirige pasa', 'personas que dirigen pasan')} de 85 % de estrés y contagian su mal humor.`, casos > 1 && `En seis meses, ${casos} problemas terminaron mal.`].filter(x => !!x)
    return { titulo, datos: [['Clima laboral', `${Math.round(g.rh.clima)} de 100`], ['Sueldos contra el mercado', `${Math.round(pago * 100)} %`], ['Salidas en 12 meses', pct(salidas12(g), 0)]], causa: por.join(' ') || 'No hay una sola causa: se juntaron varios roces y nadie los ha hablado con el personal.' }
  }
  if (pr === 'ventas') {
    const t = tiendas(g), falta = t.filter(e => R.enEmpresa(g, e).length < R.necesita(g, e)).length, marca = Object.values(g.co[0].marca), m = marca.length ? marca.reduce((a, v) => a + v, 0) / marca.length : 0, caen = t.filter(e => e.hist.length >= 6 && prom3(e, -3) < prom3(e, -6, -3)).length
    const por = [falta > 0 && `A ${cuantos(falta, 'tienda le', 'tiendas les')} falta personal y no se atiende a todos.`, !!precios(g) && 'Hay precios fuera de lo que conviene.', g.rh.clima < 45 && 'El mal clima se nota en el trato a los clientes.', m < 25 && 'Poca gente reconoce tu marca.'].filter(x => !!x)
    return { titulo, datos: [['Venta por mes', pesos(prom(q!.a, x => x.l.ventas))], ['Cambio', `${pct(baja(g))}`], ['Tiendas que ganan menos que antes', `${caen} de ${t.length}`]], causa: `Se compara con ${q!.que}. ${por.join(' ') || 'La competencia se lleva clientes: hay que darles una razón para volver.'}` }
  }
  if (pr === 'merma') { const t = tiendas(g), sin = t.filter(e => !e.seguro).length, h = g.co[0].hist.slice(-3); return { titulo, datos: [['Merma', `${pct(perdida(g))} de la venta`], ['Lo tolerable', pct(tolera(g))], ['Cuesta por mes', pesos(prom(h, m => m.merma ?? 0))]], causa: `Pasa en toda la compañía, no en un solo local. ${[sin > 0 && `${cuantos(sin, 'tienda no tiene', 'tiendas no tienen')} cámaras ni control de inventario.`, g.rh.clima < 50 && 'Con mal clima la gente cuida menos la mercancía.'].filter(x => !!x).join(' ') || 'El personal necesita mejores controles y práctica.'}` } }
  if (pr === 'margen') return { titulo, datos: [['Margen bruto', pct(bruta(q!.a))], ['Antes', pct(bruta(q!.b))], ['Dejas de ganar por mes', pesos((bruta(q!.b) - bruta(q!.a)) * prom(q!.a, m => m.l.ventas))]], causa: `Se compara con ${q!.que}. La mercancía te cuesta más en relación con lo que cobras: subió el costo, se quedaron atrás los precios o vendes más productos que dejan poco.` }
  const ps = IND.plantas(g), x = ps.flatMap(e => { const y = IND.lectura(e, 12); return y ? [IND.cuello(e, y)] : [] })[0]
  return { titulo, datos: [['OEE de todas tus plantas', pct(IND.oeeTotal(g), 0)], ['Plantas', String(ps.length)]], causa: `El OEE mide cuánto produces bien contra lo que podrías; arriba de 60 % es aceptable y 85 % es de clase mundial. ${x ?? ''}` }
}
const prom3 = (e: Empresa, a: number, b?: number) => e.hist.slice(a, b).reduce((x, v) => x + v, 0) / 3
const MEDIDAS: Record<Problema, (g: Estado) => Medida[]> = { finanzas: deFinanzas, clima: deClima, ventas: deVentas, merma: deMerma, margen: deMargen, produccion: deProduccion }

/** El plan completo, o null si ya no hace falta, no hay quién lo presente o no hay nada que proponer. */
export function armar(g: Estado, pr: Problema): Plan | null {
  const p = encargado(g, pr); if (!p || !hay(g, pr)) return null
  const medidas = MEDIDAS[pr](g); if (!medidas.length) return null
  // Recomienda hasta donde alcanza sin dejar la caja en ceros.
  const d = dinero(g); let queda = g.co[0].caja + medidas.reduce((a, m) => a + (m.va ? m.entra ?? 0 : 0), 0) - d.fijos * 0.5
  for (const m of medidas) if (m.va && m.costo > 0) { if (m.costo <= Math.max(queda, g.co[0].caja * 0.1)) queda -= m.costo; else m.va = false }
  // Sin nada que recomendar no interrumpe, salvo que el dinero esté en riesgo.
  if (pr !== 'finanzas' && !medidas.some(m => m.va)) return null
  return { pr, quien: g.rh.ej[p]!.nombre, puesto: p, ...explica(g, pr), medidas }
}
export const pendiente = (g: Estado): Plan | null => (g.planes?.pend ? armar(g, g.planes.pend) : null)

// ---------- Decidir ----------
const cierra = (g: Estado, pr: Problema, dias: number) => { const x = (g.planes ??= {}); delete x.pend; (x.espera ??= {})[pr] = g.dia + dias }
/** Aplica lo autorizado; primero lo que trae dinero. Devuelve lo que se hizo y lo que no se pudo. */
export function autorizar(g: Estado, plan: Plan, ids: string[]): { hecho: string[]; no: string[] } {
  const antes = medir(g, plan.pr), hecho: string[] = [], no: string[] = [], si: string[] = []
  for (const m of plan.medidas.filter(x => ids.includes(x.id)).sort((a, b) => (b.entra ?? 0) - (a.entra ?? 0))) { const t = m.costo > g.co[0].caja ? null : m.hacer(); if (t) { hecho.push(t); si.push(m.nombre) } else no.push(m.nombre) }
  cierra(g, plan.pr, si.length ? SEGUIR : LUEGO)
  if (si.length) { const x = g.planes!; x.hechos = [{ pr: plan.pr, dia: g.dia, quien: plan.quien, antes, medidas: si }, ...(x.hechos ?? [])].slice(0, 20) }
  return { hecho, no }
}
/** «Después» lo vuelve a presentar en un mes; «no», en medio año si el problema sigue. */
export const posponer = (g: Estado, pr: Problema, no: boolean) => cierra(g, pr, no ? NUNCA : LUEGO)

/** Revisa dos veces al mes, con el cierre ya hecho. Un plan a la vez; no usa el azar. */
export function dia(g: Estado) {
  const x = g.planes, toca = g.dia % 30 === 6 || g.dia % 30 === 18
  for (const h of x?.hechos ?? []) if (!h.fin && g.dia >= h.dia + SEGUIR) {
    const v = medir(g, h.pr), bien = h.pr === 'merma' ? v < h.antes : v > h.antes; h.fin = { dia: g.dia, v, bien }
    M.avisar(g, `${h.quien} reporta su plan: ${QUE[h.pr].toLowerCase()} pasó de ${ver(h.pr, h.antes)} a ${ver(h.pr, v)}. ${bien ? 'El plan funcionó.' : 'No funcionó como se esperaba.'}`, bien ? 'bien' : 'mal')
  }
  const s = x?.sueldo, d = g.rh.dir
  // El recorte termina solo, salvo que ya hayas cambiado tu sueldo.
  if (s && g.dia >= s.dia + SEGUIR) { delete x!.sueldo; if (!d.auto && d.sueldo === s.a) { d.auto = s.auto; d.sueldo = s.de; M.avisar(g, `Terminó el recorte a tu sueldo: vuelve a ${pesos(R.sueldoDirector(g))} al mes.`, 'info') } }
  if (!toca || !R.ejes(g).length) return
  if (x?.pend) { if (armar(g, x.pend)) return; delete x.pend }
  const pr = ORDEN.find(p => encargado(g, p) && (x?.espera?.[p] ?? 0) <= g.dia && armar(g, p)); if (pr) (g.planes ??= {}).pend = pr
}

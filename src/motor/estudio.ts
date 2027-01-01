// Lo didáctico: razones financieras, por qué cambió la utilidad y glosario.
import * as M from './motor'
import type { Estado, Mes } from './motor'

const pesos = (v: number) => `${v < -0.5 ? '−' : ''}$${Math.round(Math.abs(v)).toLocaleString('es-MX')}`
const pc = (v: number, d = 1) => `${(v * 100).toLocaleString('es-MX', { maximumFractionDigits: d })} %`
const nu = (v: number, d = 1) => v.toLocaleString('es-MX', { maximumFractionDigits: d })
const suma = (h: Mes[], f: (m: Mes) => number) => h.reduce((a, m) => a + f(m), 0)

// ---------- Razones financieras ----------
export type Nivel = 'bien' | 'regular' | 'mal'
export interface Razon { id: Termino; valor: string; n: number; nivel: Nivel; lectura: string; /** la fórmula en palabras y con sus números */ formula: string; cuenta: string }
/** Gastos que se pagan aunque no se venda nada, en un mes. */
const fijos = (h: Mes) => { const l = h.l; return l.nomina + l.renta + (l.operacion - (h.merma ?? 0)) + l.central + l.ejecutivos + l.personal + l.publicidad + l.depreciacion + l.interes }
/** Lo que vence en los próximos 12 meses: el préstamo abierto y los abonos a capital del crédito inicial. */
export function porVencer(g: Estado) {
  let s = g.co[0].deuda; const mes = Math.floor(g.dia / 30)
  for (const k of [g.credito, ...(g.obras ?? [])]) if (k) {
    let saldo = k.saldo
    for (let i = 1; i <= 12 && saldo > 0.5; i++) if (mes + i > k.gracia) { const a = Math.min(saldo, k.cuota - (saldo * k.tasa) / 12); saldo -= a; s += a }
  }
  return s
}
/** Con los últimos 12 meses cerrados, o los que haya. Necesita al menos uno con ventas. */
export function razones(g: Estado): { meses: number; r: Razon[] } | null {
  const h = g.co[0].hist.slice(-12), ventas = suma(h, m => m.l.ventas); if (ventas <= 0) return null
  const n = h.length, u = h[n - 1], costo = suma(h, m => m.l.costo), merma = suma(h, m => m.merma ?? 0), neta = suma(h, m => m.neta), ventaMes = ventas / n, fijo = suma(h, fijos) / n
  const activos = u.patrimonio + u.deuda, bruto = (ventas - costo) / ventas, margen = neta / ventas, contrib = (ventas - costo - merma) / ventas, r: Razon[] = []
  const pon = (id: Termino, v: number, valor: string, bien: boolean, regular: boolean, textos: [string, string, string], formula: string, cuenta: string) => { const i = bien ? 0 : regular ? 1 : 2; r.push({ id, n: v, valor, nivel: (['bien', 'regular', 'mal'] as const)[i], lectura: textos[i], formula, cuenta }) }
  pon('bruto', bruto, pc(bruto), bruto >= 0.18, bruto >= 0.13, ['De cada $100 que vendes te queda lo suficiente para cubrir gastos.', 'Te queda poco de cada venta. Revisa precios y compra por volumen.', 'Casi todo se va en pagar la mercancía. Revisa tus precios.'], '(Ventas − costo de ventas) ÷ ventas', `(${pesos(ventas)} − ${pesos(costo)}) ÷ ${pesos(ventas)}`)
  pon('neto', margen, pc(margen), margen >= 0.05, margen >= 0, ['Después de pagar todo, te queda una utilidad sana.', 'Ganas, pero con poco margen de error.', 'Estás perdiendo dinero con cada mes que pasa.'], 'Utilidad neta ÷ ventas', `${pesos(neta)} ÷ ${pesos(ventas)}`)
  if (contrib > 0) { const pe = fijo / contrib, x = ventaMes / pe; pon('equilibrio', pe, `${pesos(pe)} al mes`, x >= 1.1, x >= 1, [`Vendes ${pesos(ventaMes)}: puedes bajar ${pc(1 - 1 / x, 0)} antes de empezar a perder.`, `Vendes ${pesos(ventaMes)}: apenas lo superas. Un mal mes te pone en pérdida.`, `Vendes ${pesos(ventaMes)}: te faltan ${pesos(pe - ventaMes)} al mes para no perder.`], 'Gastos fijos ÷ margen de contribución', `${pesos(fijo)} ÷ ${pc(contrib)}`) }
  const salida = Math.max(1, fijo - suma(h, m => m.l.depreciacion) / n), res = u.caja / salida
  pon('reserva', res, `${nu(res)} ${Math.abs(res - 1) < 0.05 ? 'mes' : 'meses'}`, res >= 3, res >= 1, ['Aguantarías una mala temporada sin pedir prestado.', 'Un imprevisto grande te dejaría corto. Junta un poco más.', 'Casi no tienes colchón: cualquier tropiezo te deja sin caja.'], 'Caja ÷ gastos fijos en efectivo de un mes', `${pesos(u.caja)} ÷ ${pesos(salida)}`)
  const corto = porVencer(g), b = M.balance(g, 0)
  if (corto > 0.5) { const q = (b.caja + b.inv) / corto; pon('liquidez', q, `${nu(q, 2)} veces`, q >= 1.5, q >= 1, ['Tienes con qué pagar lo que vence este año.', 'Alcanza justo para lo que vence este año.', 'Lo que vence este año es más que tu caja y tu inventario juntos.'], '(Caja + inventario) ÷ deudas que vencen en un año', `(${pesos(b.caja)} + ${pesos(b.inv)}) ÷ ${pesos(corto)}`) }
  if (activos > 0) { const e = u.deuda / activos; pon('endeudamiento', e, pc(e), e <= 0.5, e <= 0.7, [e < 0.005 ? 'No le debes a nadie.' : 'La mayor parte de la compañía es tuya, no del banco.', 'Más de la mitad se pagó con dinero prestado. Cuida tu caja.', 'Casi todo se debe. Un mal año puede quebrarte.'], 'Deuda total ÷ activo total', `${pesos(u.deuda)} ÷ ${pesos(activos)}`) }
  if (u.inv > 0) { const a = (costo / n) * 12, t = a / u.inv; pon('rotacion', t, `${nu(t)} veces al año`, t >= 12, t >= 6, [`Tu mercancía se vende en unos ${nu(360 / t, 0)} días: el dinero no se queda parado.`, `Tu mercancía tarda unos ${nu(360 / t, 0)} días en venderse.`, `Tu mercancía tarda unos ${nu(360 / t, 0)} días en venderse: hay dinero dormido en los estantes.`], 'Costo de ventas de un año ÷ inventario', `${pesos(a)} ÷ ${pesos(u.inv)}`) }
  if (u.patrimonio > 0) {
    const a = (neta / n) * 12, e = a / u.patrimonio, i = M.sede(g).interes
    pon('roe', e, `${pc(e)} al año`, e >= i * 1.5, e >= i, [`Rinde más que el ${pc(i)} que cobra el banco: vale la pena reinvertir.`, `Rinde parecido al ${pc(i)} que cobra el banco.`, `Rinde menos que el ${pc(i)} que cobra el banco por prestar.`], 'Utilidad neta de un año ÷ capital contable', `${pesos(a)} ÷ ${pesos(u.patrimonio)}`)
    const v = (ventas / n) * 12, ult = r[r.length - 1]; ult.cuenta += `. Análisis DuPont: margen ${pc(margen)} × rotación del activo ${nu(v / activos, 2)} × apalancamiento ${nu(activos / u.patrimonio, 2)}`
  }
  return { meses: n, r }
}

// ---------- ¿Por qué cambió? ----------
const LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export interface Causa { txt: string; v: number; id: Termino; /** hecho del juego que lo explica */ nota?: string }
export interface Cambio { mes: string; antes: number; ahora: number; titular: string; causas: Causa[]; /** suma de los cambios menores */ resto: number }
/** Explica el último mes cerrado contra el anterior. Los efectos suman exactamente la diferencia. */
export function porque(g: Estado): Cambio | null {
  const [a, b] = g.co[0].hist.slice(-2); if (!b || a.l.ventas <= 0 || b.l.ventas <= 0) return null
  const fin = b.mes * 30, x = a.l, y = b.l, mb = (l: M.Libro) => (l.ventas - l.costo) / l.ventas, mes = (m: number) => LARGOS[(m - 1) % 12], mias = g.emp.filter(e => e.co === 0)
  const nuevas = mias.filter(e => e.tipo === 'tienda' && e.hist.length <= 2).length, altas = g.rh.gente.filter(q => q.desde >= fin - 60 && q.desde < fin).length, idas = g.rh.bajas.filter(q => q.dia > fin - 30 && q.dia <= fin)
  const t0 = M.en(g, g.sede, () => M.temporada(g, (a.mes - 1) % 12)), t1 = M.en(g, g.sede, () => M.temporada(g, (b.mes - 1) % 12)), dv = y.ventas - x.ventas
  const notaVentas = nuevas && dv > 0 ? (nuevas === 1 ? 'Tienes una tienda recién abierta.' : `Tienes ${nuevas} tiendas recién abiertas.`) : Math.abs(t1 / t0 - 1) > 0.02 && t1 > t0 === dv > 0 ? `En ${M.sede(g).nombre}, ${mes(b.mes)} es un mes más ${t1 > t0 ? 'fuerte' : 'flojo'} que ${mes(a.mes)}.` : undefined
  const pagos = idas.reduce((s, q) => s + q.pago, 0), sube = (k: keyof M.Libro) => y[k] > x[k], c: Causa[] = [
    { id: 'ventas', v: dv * mb(x), txt: dv >= 0 ? 'Vendiste más' : 'Vendiste menos', nota: notaVentas },
    { id: 'bruto', v: (mb(y) - mb(x)) * y.ventas, txt: mb(y) >= mb(x) ? 'Ganaste más por cada venta' : 'Ganaste menos por cada venta', nota: `Tu margen bruto pasó de ${pc(mb(x))} a ${pc(mb(y))}.` },
    { id: 'nomina', v: x.nomina - y.nomina, txt: sube('nomina') ? 'Subió la nómina' : 'Bajó la nómina', nota: sube('nomina') && altas ? `Entraron ${altas === 1 ? 'una persona' : `${altas} personas`} en los últimos dos meses.`.replace('Entraron una', 'Entró una') : !sube('nomina') && idas.length ? `Se ${idas.length === 1 ? 'fue una persona' : `fueron ${idas.length} personas`} este mes.` : undefined },
    { id: 'renta', v: x.renta - y.renta, txt: sube('renta') ? 'Pagaste más renta' : 'Pagaste menos renta' },
    { id: 'merma', v: (a.merma ?? 0) - (b.merma ?? 0), txt: (b.merma ?? 0) > (a.merma ?? 0) ? 'Perdiste más mercancía por merma' : 'Perdiste menos mercancía por merma' },
    { id: 'fijos', v: x.operacion - (a.merma ?? 0) - y.operacion + (b.merma ?? 0), txt: y.operacion - (b.merma ?? 0) > x.operacion - (a.merma ?? 0) ? 'Subieron luz, servicios y reparaciones' : 'Bajaron luz, servicios y reparaciones' },
    { id: 'fijos', v: x.central - y.central, txt: sube('central') ? 'Subió la administración central' : 'Bajó la administración central' },
    { id: 'direccion', v: x.ejecutivos - y.ejecutivos, txt: sube('ejecutivos') ? 'Subieron los sueldos de dirección' : 'Bajaron los sueldos de dirección' },
    { id: 'liquidacion', v: x.personal - y.personal, txt: sube('personal') ? 'Gastaste más en contratar o liquidar' : 'Gastaste menos en contratar o liquidar', nota: sube('personal') && pagos > 0 ? `Pagaste ${pesos(pagos)} a quien${idas.length === 1 ? '' : 'es'} se ${idas.length === 1 ? 'fue' : 'fueron'}.` : undefined },
    { id: 'publicidad', v: x.publicidad - y.publicidad, txt: sube('publicidad') ? 'Invertiste más en publicidad' : 'Invertiste menos en publicidad' },
    { id: 'depreciacion', v: x.depreciacion - y.depreciacion, txt: sube('depreciacion') ? 'Subió la depreciación' : 'Bajó la depreciación' },
    { id: 'interes', v: x.interes - y.interes, txt: sube('interes') ? 'Pagaste más intereses' : 'Pagaste menos intereses' },
    { id: 'impuesto', v: x.impuesto - y.impuesto, txt: sube('impuesto') ? 'Pagaste más impuestos' : 'Pagaste menos impuestos' },
    { id: 'otros', v: y.otros - x.otros, txt: y.otros < x.otros ? 'Tuviste más gastos fuera de lo normal' : 'Tuviste menos gastos fuera de lo normal' },
  ]
  // Las partidas anteriores no guardaban la merma por mes: se explica junto con los servicios.
  if (a.merma === undefined || b.merma === undefined) { const m = c.findIndex(q => q.id === 'merma'); c.splice(m, 1); c[m] = { id: 'fijos', v: x.operacion - y.operacion, txt: sube('operacion') ? 'Subieron luz, servicios y merma' : 'Bajaron luz, servicios y merma' } }
  const total = b.neta - a.neta, orden = c.filter(q => Math.abs(q.v) >= 1).sort((p, q) => Math.abs(q.v) - Math.abs(p.v)), causas = orden.slice(0, 4), resto = total - causas.reduce((s, q) => s + q.v, 0)
  const pv = dv / x.ventas, v = Math.abs(pv) < 0.01 ? 'Vendiste casi lo mismo' : `Vendiste ${pc(Math.abs(pv), 0)} ${pv > 0 ? 'más' : 'menos'}`
  const u = Math.abs(total) < Math.max(200, Math.abs(a.neta) * 0.02) ? 'tu resultado casi no cambió' : b.neta < 0 ? (a.neta < 0 ? (total > 0 ? 'perdiste menos' : 'perdiste más') : 'pasaste de ganar a perder') : a.neta < 0 ? 'pasaste de perder a ganar' : total > 0 ? 'ganaste más' : 'ganaste menos'
  const otro = total > 0 ? pv < -0.01 : pv > 0.01, peso = causas.find(q => q.v > 0 === total > 0), culpa = peso?.id === 'ventas' ? undefined : peso
  return { mes: mes(b.mes), antes: a.neta, ahora: b.neta, titular: `${v}${otro ? ', pero' : ' y'} ${u}.${culpa ? ` Lo que más pesó: ${culpa.txt.toLowerCase()}.` : ''}`, causas, resto }
}

// ---------- Glosario ----------
export type Termino = 'ventas' | 'costo' | 'bruta' | 'bruto' | 'contribucion' | 'operacion' | 'neta' | 'neto' | 'fijos' | 'nomina' | 'renta' | 'direccion' | 'liquidacion' | 'publicidad' | 'depreciacion' | 'interes' | 'impuesto' | 'merma' | 'proyeccion' | 'vacantes' | 'equilibrio' | 'activo' | 'inventario' | 'inventarioFisico' | 'arqueo' | 'pasivo' | 'capital' | 'acumuladas' | 'flujo' | 'inversion' | 'reserva' | 'liquidez' | 'endeudamiento' | 'rotacion' | 'roe' | 'dupont' | 'inflacion' | 'elasticidad' | 'clima' | 'personal' | 'otros' | 'rotacionPersonal' | 'diversificacion' | 'bursatil' | 'integracion' | 'capacidad' | 'oee' | 'takt' | 'productividad' | 'defectos' | 'flujoPlanta' | 'cuello' | 'pareto' | 'unitario' | 'hacerComprar' | 'mrp' | 'phva' | 'preventivo' | 'calidadControl' | 'smed' | 'economias' | 'vpn' | 'tir'
interface Ficha { nombre: string; def: string; /** con los números del jugador; vacío si aún no hay */ ej?: (g: Estado) => string | false | undefined }
const ult = (g: Estado) => { const h = g.co[0].hist.at(-1); return h && h.l.ventas > 0 ? h : undefined }
const linea = (k: keyof M.Libro, t: (v: string, parte: string) => string) => (g: Estado) => { const h = ult(g); return !!h && h.l[k] > 0.5 && t(pesos(h.l[k]), pc(h.l[k] / h.l.ventas)) }
const razon = (id: Termino) => (g: Estado) => { const q = razones(g)?.r.find(z => z.id === id); return q && `El tuyo: ${q.valor}. ${q.lectura}` }
export const GLOSARIO: Record<Termino, Ficha> = {
  ventas: { nombre: 'Ventas', def: 'Todo lo que cobraste por la mercancía, antes de restar cualquier gasto. También se llaman ingresos.', ej: g => { const h = ult(g); return h && `El mes pasado vendiste ${pesos(h.l.ventas)}. No es lo que ganaste: te quedaron ${pesos(h.neta)}.` } },
  costo: { nombre: 'Costo de ventas', def: 'Lo que te costó la mercancía que vendiste. La que sigue en el estante no cuenta: es inventario.', ej: linea('costo', (v, p) => `El mes pasado fue de ${v}, el ${p} de tus ventas.`) },
  bruta: { nombre: 'Utilidad bruta', def: 'Ventas menos el costo de la mercancía. De aquí salen la renta, los sueldos y todo lo demás.', ej: g => { const h = ult(g); return h && `${pesos(h.l.ventas)} − ${pesos(h.l.costo)} = ${pesos(h.l.ventas - h.l.costo)} el mes pasado.` } },
  bruto: { nombre: 'Margen bruto', def: 'Qué parte de cada venta te queda después de pagar la mercancía. En abarrotes suele andar entre 16 % y 25 %.', ej: razon('bruto') },
  contribucion: { nombre: 'Margen de contribución', def: 'Lo que deja cada venta después de los costos que suben y bajan con ella. Con eso se pagan los gastos fijos.' },
  operacion: { nombre: 'Utilidad de operación', def: 'Lo que gana el negocio por sí mismo, antes de intereses, impuestos y ventas de activos. Sirve para comparar negocios con distinta deuda.' },
  neta: { nombre: 'Utilidad neta', def: 'Lo que queda después de restar todo: mercancía, gastos, intereses e impuestos. Si es negativa, es una pérdida.', ej: g => { const h = ult(g); return h && `El mes pasado ${h.neta < 0 ? 'perdiste' : 'ganaste'} ${pesos(Math.abs(h.neta))}.` } },
  neto: { nombre: 'Margen neto', def: 'Cuántos pesos de utilidad quedan por cada $100 vendidos, ya con todo pagado.', ej: razon('neto') },
  fijos: { nombre: 'Gastos fijos', def: 'Los que pagas aunque no vendas nada: renta, nómina, luz e intereses. Los variables cambian con lo que vendes.', ej: g => { const h = ult(g); return h && `El mes pasado sumaron unos ${pesos(fijos(h))}.` } },
  nomina: { nombre: 'Nómina', def: 'Sueldos de tus empleados más seguro social, aguinaldo y otras prestaciones. Una persona cuesta más que su sueldo.', ej: linea('nomina', (v, p) => `El mes pasado fue de ${v}, el ${p} de tus ventas.`) },
  renta: { nombre: 'Renta', def: 'Lo que pagas por usar un local ajeno. Es un gasto fijo: un local caro solo conviene si trae más clientes.', ej: linea('renta', (v, p) => `El mes pasado pagaste ${v}, el ${p} de tus ventas.`) },
  direccion: { nombre: 'Sueldos de dirección', def: 'Tu sueldo y el de tus directivos. Tu sueldo es un gasto del negocio; la utilidad es aparte.', ej: linea('ejecutivos', v => `El mes pasado fueron ${v}.`) },
  personal: { nombre: 'Reclutamiento', def: 'Lo que cuesta anunciar una vacante y dar de alta a alguien. Con mucha rotación se paga una y otra vez.' },
  liquidacion: { nombre: 'Finiquito y liquidación', def: 'El finiquito paga aguinaldo y vacaciones pendientes a quien se va. La liquidación agrega una indemnización si lo despides sin causa, y por eso cuesta más.', ej: linea('personal', v => `Entre contratar y liquidar gastaste ${v} el mes pasado.`) },
  rotacionPersonal: { nombre: 'Rotación de personal', def: 'Qué parte de tu gente se va en un año. Cada salida cuesta finiquito, reclutamiento y semanas de aprendizaje. Suele bajar con mejor sueldo y buen trato.', ej: g => { const n = g.rh.bajas.filter(b => b.dia > g.dia - 360).length; return g.rh.gente.length > 0 && `En el último año se ${n === 1 ? 'fue 1 persona' : `fueron ${n} personas`}, y hoy son ${g.rh.gente.length}.` } },
  publicidad: { nombre: 'Publicidad', def: 'Lo que inviertes en que te conozcan. Se paga hoy, pero su efecto llega poco a poco.' },
  depreciacion: { nombre: 'Depreciación', def: 'El desgaste de tu equipo y edificios, repartido mes a mes. Baja tu utilidad, pero no sale dinero de la caja: ya lo pagaste al comprarlos.', ej: linea('depreciacion', v => `El mes pasado fue de ${v}.`) },
  interes: { nombre: 'Intereses', def: 'El costo de un crédito: lo que cobra el banco por prestarte. Es distinto del abono a capital, que baja tu deuda y no es un gasto.', ej: linea('interes', v => `El mes pasado pagaste ${v} de intereses.`) },
  otros: { nombre: 'Otros ingresos y gastos', def: 'Lo que no es de todos los días: vender un local o equipo, rematar mercancía, daños por un huracán, multas o trámites. Van aparte para no confundirlos con la operación.' },
  impuesto: { nombre: 'Impuestos', def: 'Una parte de tu utilidad. En el juego se cobran cada mes si ganaste, y las pérdidas anteriores se descuentan. En la vida real hay más reglas.', ej: linea('impuesto', v => `El mes pasado fueron ${v}.`) },
  merma: { nombre: 'Merma', def: 'Mercancía que se echa a perder, se rompe o se roban. En un taller o una fábrica son las piezas que salen mal. Ya la pagaste y no la vas a vender.', ej: g => { const h = ult(g), t = h?.merma ?? 0, d = h?.desecho ?? 0; return h && t + d > 0 ? `El mes pasado perdiste ${pesos(t + d)}, el ${pc((t + d) / h.l.ventas)} de tus ventas.${d > 0 ? ` De eso, ${pesos(d)} son piezas malas de tus plantas, que ya van dentro del costo de producción.` : ''}` : false } },
  proyeccion: { nombre: 'Proyección de ventas', def: 'Una estimación de cómo cerrará el mes, según lo que llevas vendido y la temporada. No es una promesa.' },
  vacantes: { nombre: 'Vacantes y plantilla', def: 'La plantilla es la gente que necesitas; las vacantes, los lugares sin ocupar. Si faltan manos, se pierden ventas.' },
  equilibrio: { nombre: 'Punto de equilibrio', def: 'Cuánto debes vender al mes para no ganar ni perder. Abajo de esa cifra pierdes; arriba, cada venta deja utilidad.', ej: razon('equilibrio') },
  activo: { nombre: 'Activo', def: 'Todo lo que tiene la compañía: caja, inventario, locales y equipo.', ej: g => `Hoy suma ${pesos(M.balance(g, 0).activos)}.` },
  inventario: { nombre: 'Inventario', def: 'La mercancía que ya pagaste y todavía no vendes. Muy poca pierde ventas; demasiada deja el dinero parado.', ej: g => { const v = M.balance(g, 0).inv; return v > 0 && `Hoy tienes ${pesos(v)} en mercancía.` } },
  inventarioFisico: { nombre: 'Inventario físico y tolerancia', def: 'Contar lo que hay en el estante y compararlo con lo que dicen los registros. La diferencia es el faltante: robo, errores de captura o entregas incompletas. Se acepta un margen pequeño; lo que lo rebasa se investiga. Con el análisis ABC se cuentan más seguido los pocos productos que juntan casi todo el valor.', ej: g => { const a = g.emp.filter(e => e.co === 0).flatMap(e => e.ctl?.actas ?? []).filter(x => x.eri !== undefined).sort((x, y) => y.dia - x.dia)[0]; return !!a && `En tu último conteo faltaron ${pesos(a.dif)}, el ${(a.pct * 100).toFixed(2)} % de la venta. El registro coincidió en ${(a.eri! * 100).toFixed(1)} %.` } },
  arqueo: { nombre: 'Arqueo de caja chica', def: 'Contar por sorpresa el dinero y los comprobantes del fondo para gastos menores. Juntos deben sumar siempre el monto del fondo.' },
  pasivo: { nombre: 'Pasivo', def: 'Lo que la compañía debe. Siempre se cumple: activo = pasivo + capital contable.', ej: g => { const b = M.balance(g, 0); return `${pesos(b.activos)} = ${pesos(b.deuda)} + ${pesos(b.patrimonio)}.` } },
  capital: { nombre: 'Capital contable', def: 'Lo que quedaría para los dueños si se pagaran todas las deudas. En el juego también le decimos patrimonio.', ej: g => `Hoy es de ${pesos(M.balance(g, 0).patrimonio)}.` },
  acumuladas: { nombre: 'Utilidades acumuladas', def: 'La suma de todo lo que has ganado y perdido, menos lo repartido a los dueños. No es dinero en caja: quizá ya lo convertiste en tiendas.' },
  flujo: { nombre: 'Flujo de caja', def: 'El dinero que de verdad entra y sale. Puedes tener utilidad y quedarte sin caja, por ejemplo al comprar mucha mercancía.', ej: g => { const h = ult(g); return h && `El mes pasado tu utilidad fue de ${pesos(h.neta)} y tu caja cambió ${pesos(h.dCaja)}.` } },
  inversion: { nombre: 'Inversión', def: 'Dinero para comprar algo que servirá varios años, como equipo o un local. No es un gasto del mes: se reparte con la depreciación.' },
  reserva: { nombre: 'Reserva de caja', def: 'Cuántos meses podrías pagar tus gastos fijos si no vendieras nada. Con tres meses se duerme mejor.', ej: razon('reserva') },
  liquidez: { nombre: 'Razón de liquidez', def: 'Si tu caja y tu inventario alcanzan para lo que vence en un año. Arriba de 1, alcanza.', ej: razon('liquidez') },
  endeudamiento: { nombre: 'Nivel de endeudamiento', def: 'Qué parte de la compañía se pagó con dinero prestado. La deuda acelera el crecimiento, y también las caídas.', ej: razon('endeudamiento') },
  rotacion: { nombre: 'Rotación de inventario', def: 'Cuántas veces al año vendes y repones toda tu mercancía. En abarrotes debe ser alta, porque el margen es bajo.', ej: razon('rotacion') },
  roe: { nombre: 'Retorno sobre el capital (ROE)', def: 'Cuánto rinde al año el dinero de los dueños. Si rinde menos que el banco, conviene preguntarse por qué arriesgarlo.', ej: razon('roe') },
  dupont: { nombre: 'Análisis DuPont', def: 'Separa el ROE en tres partes: cuánto ganas por venta, cuánto vendes con lo que tienes y cuánta deuda usas. Así ves de dónde viene el rendimiento.' },
  inflacion: { nombre: 'Inflación', def: 'La subida general de precios. Con el mismo dinero compras menos, y por eso los rangos descuentan su efecto.', ej: g => `Desde que empezaste, los precios han subido ${pc(g.pl - 1)}.` },
  elasticidad: { nombre: 'Elasticidad del precio', def: 'Qué tanto cambian tus ventas cuando mueves el precio. En productos básicos, que hay en todos lados, la gente se va pronto a otra tienda.' },
  diversificacion: { nombre: 'Diversificación', def: 'Repartir el negocio entre varias ciudades o productos para que un problema en uno no lo tumbe todo. A cambio, cuesta más coordinarlo.', ej: g => { const n = g.abiertas.length; return `Hoy operas en ${n === 1 ? '1 ciudad' : `${n} ciudades`}.` } },
  bursatil: { nombre: 'Oferta pública y gobierno corporativo', def: 'La oferta pública vende una parte de la compañía a inversionistas en la Bolsa. El gobierno corporativo son los consejeros, auditores y reportes que protegen a esos nuevos dueños.' },
  integracion: { nombre: 'Integración vertical', def: 'Ser dueño de varios pasos de la cadena, desde la materia prima hasta la venta. Ganas el margen de cada paso y dependes menos de otros, pero cargas con más gastos fijos.' },
  // Ingeniería industrial
  capacidad: { nombre: 'Utilización de la capacidad', def: 'Qué parte de lo que la planta puede producir se produce de verdad. La capacidad instalada se paga completa aunque no se use.' },
  oee: { nombre: 'OEE, eficiencia general del equipo', def: 'Multiplica tres cosas: disponibilidad (el equipo pudo trabajar), rendimiento (trabajó a buen ritmo) y calidad (las piezas salieron bien). Desde 85 % se considera de clase mundial.' },
  takt: { nombre: 'Takt time y tiempo de ciclo', def: 'El takt es cada cuánto debe salir una unidad para cumplir con lo que se vende. El ciclo es cada cuánto puede salir. Si el ciclo es mayor que el takt, no alcanzas a cumplir.' },
  productividad: { nombre: 'Productividad de la mano de obra', def: 'Unidades que se obtienen por cada hora de trabajo. Sube con mejor método, equipo y capacitación, no solo con más prisa.' },
  defectos: { nombre: 'Tasa de defectos', def: 'Parte de lo producido que sale mal. Cada pieza mala ya gastó materia prima, tiempo y energía.' },
  flujoPlanta: { nombre: 'Tiempo de flujo y ley de Little', def: 'Cuántos días tarda el material en cruzar la planta. La ley de Little dice que es el inventario dividido entre lo que sale cada día.' },
  cuello: { nombre: 'Cuello de botella', def: 'El paso que limita a todo el sistema. La teoría de restricciones dice que mejorar cualquier otro paso no aumenta lo que vendes.' },
  pareto: { nombre: 'Diagrama de Pareto', def: 'Ordena las causas de mayor a menor. Suele pasar que unas pocas explican casi todo el problema: empieza por ellas.' },
  unitario: { nombre: 'Costo unitario', def: 'Lo que cuesta hacer una unidad: materia prima, proceso y la parte que le toca de los gastos fijos. Si produces más, los fijos se reparten entre más unidades y el costo baja.' },
  hacerComprar: { nombre: 'Hacer o comprar', def: 'Comparar lo que cuesta producir algo con lo que cobra un proveedor. A corto plazo se usan solo los costos que evitarías; los fijos que seguirías pagando no cuentan.' },
  mrp: { nombre: 'Explosión de materiales (MRP)', def: 'Calcular cuánta materia prima hace falta a partir de lo que vas a producir y de la receta, y compararla con lo que hay en almacén.' },
  phva: { nombre: 'Mejora continua: ciclo PHVA', def: 'Planear, hacer, verificar y actuar. Mides, eliges una mejora, la aplicas, comparas antes y después, y la conservas o la corriges.' },
  preventivo: { nombre: 'Mantenimiento preventivo', def: 'Dar servicio al equipo antes de que falle. Cuesta poco cada mes y evita paros y reparaciones de emergencia.' },
  calidadControl: { nombre: 'Control estadístico de calidad', def: 'Medir muestras del proceso para notar cuándo se sale de lo normal y corregirlo a tiempo, en vez de revisar todo al final.' },
  smed: { nombre: 'Estudio de métodos, 5S y SMED', def: 'Las 5S ordenan el lugar de trabajo; el estudio de métodos quita movimientos inútiles; SMED acorta los cambios de un producto a otro.' },
  economias: { nombre: 'Economías de escala', def: 'Al producir más, cada unidad cuesta menos porque los gastos fijos se reparten. Por eso una fábrica solo conviene con mucho volumen.' },
  vpn: { nombre: 'VPN, valor presente neto', def: 'Lo que gana un proyecto en pesos de hoy, después de recuperar la inversión y pagar el costo del dinero. Si es positivo, conviene.' },
  tir: { nombre: 'TIR, tasa interna de retorno', def: 'El rendimiento anual que da el proyecto. Conviene si es mayor que lo que cuesta el dinero.' },
  clima: { nombre: 'Clima laboral', def: 'Cómo se siente la gente en su trabajo. Con mal clima hay más faltas, conflictos y renuncias, y todo eso cuesta.', ej: g => `El tuyo está en ${Math.round(g.rh.clima)} de 100.` },
}

// ---------- Estados financieros ----------
export type Renglon = [string, number, boolean?]
export type Flujos = Pick<Mes, 'dInv' | 'capex' | 'dDeuda' | 'dSocio' | 'dCaja'>
export const resultados = (l: M.Libro): Renglon[] => { const n = M.neta(l); return [['Ventas', l.ventas], ['Costo de ventas', -l.costo], ['Utilidad bruta', l.ventas - l.costo, true], ['Nómina y prestaciones', -l.nomina], ['Rentas', -l.renta], ['Luz, servicios y merma', -l.operacion], ['Reparto y administración central', -l.central], ['Sueldos de dirección', -l.ejecutivos], ['Reclutamiento y liquidaciones', -l.personal], ['Publicidad', -l.publicidad], ['Depreciación', -l.depreciacion], ['Utilidad de operación', n - l.otros + l.interes + l.impuesto, true], ['Otros ingresos y gastos', l.otros], ['Intereses', -l.interes], ['Impuestos', -l.impuesto], ['Utilidad neta', n, true]] }
export const situacion = (b: ReturnType<typeof M.balance>): Renglon[] => [['Caja', b.caja], ['Inventario', b.inv], ['Terrenos, locales y depósitos', b.suelo], ['Edificios y equipo', b.obra], ['Activo total', b.activos, true], ['Préstamos (pasivo)', b.deuda], ['Capital aportado', b.capital], ['Utilidades acumuladas', b.retenidas], ['Pasivo más capital contable', b.deuda + b.capital + b.retenidas, true]]
export const flujo = (l: M.Libro, f: Flujos): Renglon[] => { const n = M.neta(l); return [['Utilidad neta', n], ['Depreciación', l.depreciacion], ['Cambio en inventario', -f.dInv], ['Flujo de operación', n + l.depreciacion - f.dInv, true], ['Inversión neta', -f.capex, true], ['Préstamos netos', f.dDeuda, true], ['Dueños: aportes menos pagos', f.dSocio, true], ['Cambio en caja', f.dCaja, true]] }
/** Suma varios meses en un solo estado de resultados y un solo flujo. */
export function sumar(h: Mes[]): { l: M.Libro; f: Flujos } {
  const l: M.Libro = { ventas: 0, costo: 0, nomina: 0, renta: 0, operacion: 0, central: 0, ejecutivos: 0, personal: 0, publicidad: 0, depreciacion: 0, interes: 0, impuesto: 0, otros: 0 }, f: Flujos = { dInv: 0, capex: 0, dDeuda: 0, dSocio: 0, dCaja: 0 }
  for (const m of h) { for (const k in l) l[k as keyof M.Libro] += m.l[k as keyof M.Libro]; for (const k in f) f[k as keyof Flujos] += m[k as keyof Flujos] }
  return { l, f }
}

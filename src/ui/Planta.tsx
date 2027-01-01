import { useState, type CSSProperties } from 'react'
import * as D from '../motor/datos'
import type { Empresa, Estado } from '../motor/motor'
import * as R from '../motor/rh'
import type { Empleado } from '../motor/rh'
import { Escenario, type Persona } from './Escenario'
import { Icono } from './iconos'
import { compradores, sexo, tu } from './Interior'
import { CEDIS, EMPACA, FABRICA, GRANJA, OPERA, PUESTOS, RECIBE, SIN_ENTRADA, TALLER, TRAMOS, type Lugar, type Punto } from './lugares'

const GIRO: Record<string, string> = { pan: 'pan', galletas: 'pan', botanas: 'botanas', tortilla: 'masa', queso: 'lacteos', helado: 'lacteos', salsa: 'salsas', camiseta: 'ropa', jeans: 'ropa' }
/** Qué hace la fábrica: su producto, si ayer usó materia prima y si tiene una máquina descompuesta. */
export function marcha(g: Estado, e: Empresa) {
  const p = e.u.find(u => u?.t === 'produccion' && u.p)?.p ?? null, receta = p ? Object.keys(D.P[p].receta ?? {}) : []
  return { p, giro: GIRO[p ?? ''] ?? 'base', insumo: receta[0], falla: !!e.mal?.some(x => x.k === 'produccion' && x.caso && x.hasta >= g.dia), anda: e.u.some(u => u?.t === 'compra' && u.hoy > 0),
    /** hay materia prima y producto guardado: no se fabrica más porque no se vende */ sobra: receta.every(m => e.u.some(u => u?.t === 'compra' && u.p === m && u.s.q > 0)) && e.u.some(u => u?.t === 'produccion' && u.p === p && u.s.q > 0) }
}
type Reparto = { gente: Persona[]; fuera: number }
const mandos = (l: Empleado[]) => { const m = l.find(q => q.oficio === 'encargado'); return { m, resto: l.filter(q => q !== m) } }

/** Primero las máquinas y el empaque; con una avería, alguien del personal la revisa. */
export function reparteFabrica(l: Empleado[], falla: boolean): Reparto {
  const { m, resto } = mandos(l), gente: Persona[] = []
  const anda = (q: Empleado, papel: string) => gente.push({ id: `t${q.id}`, papel, mira: -1, img: `${sexo(q)}f${papel}`, atras: `${sexo(q)}f${papel}b`, nombre: q.nombre })
  const fijo = (q: Empleado, que: string, en: Persona['en'], lado: 1 | -1) => gente.push({ id: `t${q.id}`, papel: 'quieto', mira: 1, lado, en, img: `${sexo(q)}f${que}b`, nombre: q.nombre })
  if (m) anda(m, 'manda')
  const puestos: ((q: Empleado) => void)[] = [
    q => fijo(q, falla ? 'manto' : 'opera', OPERA[1], -1), q => fijo(q, 'empaca', EMPACA[0], 1), q => fijo(q, 'opera', OPERA[0], -1), q => anda(q, 'carga'), q => fijo(q, 'opera', OPERA[2], -1), q => anda(q, 'calidad'), q => fijo(q, 'empaca', EMPACA[1], 1), q => anda(q, 'carga'), q => anda(q, 'carga'), q => anda(q, 'carga'),
  ]
  resto.slice(0, puestos.length).forEach((q, i) => puestos[i](q)); return { gente, fuera: Math.max(0, resto.length - puestos.length) }
}
const TAREAS = { h: [['caja', 'carga'], ['chofer', 'chofer'], ['patin', 'rueda'], ['lector', 'lector']], m: [['caja', 'carga'], ['chofer', 'chofer'], ['diablo', 'rueda'], ['lector', 'lector']] } as const
export function reparteCedis(l: Empleado[]): Reparto {
  const { m, resto } = mandos(l), gente: Persona[] = [], LUGARES = 10; let recibe = false
  if (m) gente.push({ id: `t${m.id}`, papel: 'manda', mira: -1, img: sexo(m) + 'cmanda', nombre: m.nombre })
  resto.slice(0, LUGARES).forEach((q, i) => { const s = sexo(q)
    // Recibir mercancía solo tiene dibujo de mujer; lo toma la tercera persona en adelante.
    if (s === 'm' && i > 1 && !recibe) { recibe = true; gente.push({ id: `t${q.id}`, papel: 'quieto', mira: -1, en: RECIBE, img: 'mcrecibe', nombre: q.nombre }); return }
    const [img, papel] = TAREAS[s][i % 4]; gente.push({ id: `t${q.id}`, papel, mira: -1, img: `${s}c${img}`, nombre: q.nombre }) })
  return { gente, fuera: Math.max(0, resto.length - LUGARES) }
}

/** En el taller, primero quien prepara; luego caja, horno o freidora, máquina, acarreo y entrega. Con una avería, alguien revisa la máquina. */
export function reparteTaller(l: Empleado[], cuarto: string, falla: boolean): Reparto {
  const { m, resto } = mandos(l), gente: Persona[] = [], en = PUESTOS[cuarto], hace = (q: Empleado) => sexo(q) + (cuarto === 'pan' ? 'span' : cuarto === 'botanas' ? 'scarne' : 'caja')
  const pon = (q: Empleado, x: Omit<Persona, 'id' | 'nombre'>) => gente.push({ id: `t${q.id}`, nombre: q.nombre, ...x })
  if (m) pon(m, { papel: 'manda', mira: -1, img: sexo(m) + 'manda' })
  const maquina = (q: Empleado) => pon(q, { papel: 'quieto', mira: 1, lado: -1, en: en.maquina, img: `${sexo(q)}f${falla ? 'manto' : 'opera'}b` })
  const prepara = (n: number) => (q: Empleado) => pon(q, { papel: 'quieto', mira: -1, lado: 1, en: en.amasa[n], img: hace(q) })
  const puestos: ((q: Empleado) => void)[] = [
    falla ? maquina : prepara(0), q => pon(q, { papel: 'quieto', mira: 1, en: en.cobra, img: sexo(q) + 'caja' }), q => pon(q, { papel: 'hornea', mira: -1, img: hace(q) }), falla ? prepara(0) : maquina,
    q => pon(q, { papel: 'carga', mira: -1, img: sexo(q) + 'fcarga', atras: sexo(q) + 'fcargab' }), prepara(1), q => pon(q, { papel: 'quieto', mira: 1, lado: -1, en: en.entrega, img: sexo(q) + 'caja' }),
  ]
  resto.slice(0, puestos.length).forEach((q, i) => puestos[i](q)); return { gente, fuera: Math.max(0, resto.length - puestos.length) }
}
export function tuLugar(cuarto: string, hoy: Empleado[]): { en: Punto; lado: 1 | -1; oficina: boolean } {
  const { m, resto } = mandos(hoy), p = PUESTOS[cuarto]
  return m && p.oficina ? { en: p.oficina, lado: 1, oficina: true } : resto.length > 1 ? { en: p.entrega, lado: -1, oficina: false } : { en: p.cobra, lado: 1, oficina: false }
}
export function reparteGranja(l: Empleado[]): Reparto {
  const { m, resto } = mandos(l), LUGARES = 10
  return { gente: [...(m ? [{ id: `t${m.id}`, papel: 'manda', mira: -1, img: sexo(m) + 'cmanda', nombre: m.nombre } as Persona] : []), ...resto.slice(0, LUGARES).map((q, i): Persona => ({ id: `t${q.id}`, papel: i % 2 ? 'cosecha' : 'riega', mira: -1, img: sexo(q) + (i % 2 ? 'gsaco' : 'gcubeta'), nombre: q.nombre }))], fuera: Math.max(0, resto.length - LUGARES) }
}

/** Lo que va sobre la banda: materia prima al entrar, producto al salir. */
function Banda({ l, p, insumo, sola, paso }: { l: Lugar; p: string; insumo?: string; sola: boolean; paso: 'anda' | 'lenta' | 'parada' }) {
  const [x0, y0, w, h] = l.caja, u = (v: number) => `${((v / w) * 100).toFixed(2)}cqw`
  return <>{TRAMOS.flatMap(([a, b, z], i) => (i === 0 && sola ? [] : [0, 1].map(k => <span key={`${i}${k}`} className={`bulto ${paso}`} aria-hidden="true" style={{ left: `${((a[0] - x0) / w) * 100}%`, top: `${((a[1] - y0) / h) * 100}%`, zIndex: z, width: u(50), '--x': u(b[0] - a[0]), '--y': u(b[1] - a[1]), animationDelay: `${-k * (paso === 'lenta' ? 5 : 2) - i * 0.7}s` } as CSSProperties}><Icono p={i || !insumo ? p : insumo} /></span>)))}</>
}

/** Fábrica, taller, granja o centro de distribución por dentro, con quienes trabajan hoy. */
export function Planta({ g, e }: { g: Estado; e: Empresa }) {
  const [ver, setVer] = useState<string | null>(null), todos = R.enEmpresa(g, e), hoy = todos.filter(q => !R.ausente(g, q)), faltan = todos.filter(q => R.ausente(g, q)), fab = e.tipo === 'fabrica', soy = e.tipo === 'taller' && g.rh.dueno === e.id
  const m = marcha(g, e), tal = e.tipo === 'taller', gra = e.tipo === 'granja', cuarto = TALLER[m.giro] ? m.giro : 'botanas'
  const { gente: equipo, fuera } = fab ? reparteFabrica(hoy, m.falla) : tal ? reparteTaller(hoy, cuarto, m.falla) : gra ? reparteGranja(hoy) : reparteCedis(hoy), l = fab ? FABRICA[m.giro] : tal ? TALLER[cuarto] : gra ? GRANJA : CEDIS
  // En el taller cada quien lleva su nombre: son pocos y la mesa los tapa a medias.
  if (tal) for (const p of equipo) p.cara = <b className={equipo.length > 4 ? 'nombre chico' : 'nombre'}>{p.nombre!.split(' ')[0]}</b>
  // Con alguien que supervise, te vas a la oficina; si no, atiendes el mostrador, o la caja si nadie cobra.
  const { m: jefe } = mandos(hoy), yo = tuLugar(cuarto, hoy), oficina = soy && yo.oficina
  if (soy) equipo.push(tu(g, yo.en, yo.lado))
  // Los abarrotes vecinos vienen a comprar si el taller les vende.
  const vende = tal && (soy || hoy.length > 0) && e.u.some(u => u?.t === 'venta' && u.p && !u.interno && u.hoy > 0), gente = vende ? [...compradores(e, 16).filter(p => p.papel === 'cliente' && p.talla === 1).slice(0, 3), ...equipo] : equipo, q = todos.find(p => `t${p.id}` === ver), anda = m.anda && hoy.length > 0
  const estado = gra ? (!hoy.length ? 'La granja está sola: nadie siembra ni cosecha.' : !m.p ? 'Falta elegir qué cultivar.' : m.falla ? 'Hay un equipo descompuesto: se cosecha menos hasta que lo resuelvas.' : `Producción de la granja: ${D.P[m.p].nombre.toLowerCase()}.`)
    : tal ? (!hoy.length && !soy ? 'El taller está solo: nadie produce.' : !m.p ? 'Falta elegir qué producir.' : m.falla ? 'Hay un equipo descompuesto: se produce menos hasta que lo resuelvas.' : !m.anda ? m.sobra ? 'Ayer no se produjo: ya hay producto de sobra sin vender.' : 'Ayer no se produjo. Revisa que haya materia prima y dinero.' : '')
    : !fab ? (hoy.length ? '' : 'El centro está solo: nadie recibe ni reparte.') : !hoy.length ? 'La fábrica está sola: nadie produce.' : m.falla ? (anda ? 'Hay una máquina descompuesta: la banda avanza despacio hasta que lo resuelvas.' : 'Hay una máquina descompuesta y la banda está parada.') : !m.p ? 'La banda está parada: falta elegir qué producir.' : !anda ? m.sobra ? 'La banda está parada: ya hay producto de sobra sin vender.' : 'La banda está parada: ayer no se produjo. Revisa que haya materia prima y dinero.' : ''
  return <div className="interior">
    <Escenario key={m.giro} lugar={l} fondo={fab ? 'f-' + m.giro : tal ? 't-' + cuarto : gra ? 'granja' : 'cedis'} gente={gente} ver={ver} tocar={id => setVer(ver === id ? null : id)} alt={`Interior de ${e.nombre}: ${hoy.length} ${hoy.length === 1 ? 'persona trabajando' : 'personas trabajando'}.`}>
      {fab && m.p && <Banda l={l} p={m.p} insumo={m.insumo} sola={SIN_ENTRADA.includes(m.giro)} paso={!anda ? 'parada' : m.falla ? 'lenta' : 'anda'} />}
    </Escenario>
    <p aria-live="polite">{ver === 'tu' && soy ? oficina ? <>Estás en tu oficina: {jefe!.nombre.split(' ')[0]} supervisa el taller.</> : <>Aquí trabajas tú: ahorras un sueldo.</> : q ? <><b>{q.nombre}</b>, {D.OFICIOS[q.oficio].nombre.toLowerCase()}. Habilidad {Math.round(q.hab)} de 100{(q.tenso ?? 0) > g.dia ? '. Sigue de malas' : ''}.</> : <>{estado}{hoy.length > 0 && ' Toca a alguien de tu personal para ver quién es.'}
      {fuera > 0 && ` Hay ${fuera} más que no se ven aquí.`}{faltan.length > 0 && ` No vino hoy: ${faltan.map(p => p.nombre.split(' ')[0]).join(', ')}.`}</>}</p>
  </div>
}

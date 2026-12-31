import { useState, type CSSProperties } from 'react'
import fondo from '../interior/tienda.webp'
import * as D from '../motor/datos'
import type { Empresa, Estado } from '../motor/motor'
import * as C from '../motor/conflictos'
import * as R from '../motor/rh'
import type { Empleado } from '../motor/rh'
import { Iniciales } from './Personas'

const DIBUJOS = Object.fromEntries(Object.entries(import.meta.glob<string>('../interior/*.webp', { eager: true, import: 'default' })).map(([k, v]) => [k.split('/').pop()!.replace('.webp', ''), v]))
type Lugar = [x: number, y: number, volteado?: boolean]
/** Dónde pisa cada quien, en puntos del dibujo original. Nadie queda detrás de un mueble. */
const PUESTOS: [pose: string, lugar: Lugar][] = [['caja', [306, 1226]], ['surte', [890, 1278]], ['barre', [800, 1500]], ['surte', [704, 1122]], ['surte', [1395, 1122]], ['barre', [1075, 1572]], ['caja', [1000, 1395]]]
const MANDO: Lugar = [585, 1398]
const LUGARES: Lugar[] = [[735, 1305], [642, 1036], [1010, 1500, true], [1120, 968], [1592, 1272], [900, 1440], [700, 1450]]
const GENTE = ['senora', 'estudiante', 'joven', 'senor', 'oficina', 'obrero', 'enfermera']
const pon = ([x, y]: Lugar): CSSProperties => ({ left: `${(x - 142) / 16.48}%`, bottom: `${(1676 - y) / 14.19}%`, zIndex: y })

/** Clientes a la vista: más si la tienda tiene más demanda. */
export const clientela = (g: Estado, e: Empresa) => (e.u.some(u => u?.t === 'venta' && u.p) && e.pot > 0 ? Math.max(1, Math.min(GENTE.length, Math.round((e.pot / (D.VENTA_PERSONA * g.pl)) * 2.2))) : 0)
/** Reparte a los trabajadores sin repetir dibujo mientras se pueda. */
export function reparte(l: Empleado[]) {
  const libres = [...PUESTOS], usados = new Set<string>(); let mando = false
  return l.flatMap(q => {
    const s = R.esMujer(q) ? 'm' : 'h'
    if (q.oficio === 'encargado' && !mando) { mando = true; return [{ q, img: s + 'manda', en: MANDO }] }
    if (!libres.length) return []
    const k = Math.max(0, libres.findIndex(([p]) => !usados.has(s + p))), [[pose, en]] = libres.splice(k, 1); usados.add(s + pose); return [{ q, img: s + pose, en }]
  })
}

/** La tienda por dentro, con quienes trabajan hoy y algunos clientes. */
export function Interior({ g, e }: { g: Estado; e: Empresa }) {
  const [ver, setVer] = useState<number | null>(null), todos = R.enEmpresa(g, e), hoy = todos.filter(q => !R.ausente(g, q)), faltan = todos.filter(q => R.ausente(g, q))
  const l = reparte(hoy), soy = g.rh.dueno === e.id, queja = g.rh.casos.some(c => c.tipo === 'cliente' && c.emp === e.id), hay = todos.length || soy ? Math.max(clientela(g, e), queja ? 1 : 0) : 0
  // Cambian con los días, sin tocar el azar de la partida.
  const vez = Math.floor(g.dia / 2) + e.id, q = todos.find(p => p.id === ver)
  const sale = LUGARES.slice(0, hay).map((en, i) => ({ en, img: i === 0 && queja ? 'molesto' : GENTE[(vez + i) % GENTE.length], k: i }))
  return <div className="interior">
    <div className="local"><img className="piso" src={fondo} alt={`Interior de ${e.nombre}: ${hoy.length} ${hoy.length === 1 ? 'persona trabajando' : 'personas trabajando'}${soy ? ' y tú' : ''}, ${hay} ${hay === 1 ? 'cliente' : 'clientes'}.`} draggable={false} />
      {sale.map(c => <img key={`${c.k}${c.img}`} className={`cliente${c.en[2] ? ' volteado' : ''}`} style={{ ...pon(c.en), animationDelay: `${c.k * -0.7}s` }} src={DIBUJOS[c.img]} alt="" draggable={false} />)}
      {l.map(({ q, img, en }) => <button key={q.id} style={pon(en)} aria-pressed={ver === q.id} aria-label={`Ver a ${q.nombre}`} onClick={() => setVer(ver === q.id ? null : q.id)}><img src={DIBUJOS[img]} alt="" draggable={false} /></button>)}
      {soy && <span className="tu" style={pon([268, 935])}><Iniciales n={g.rh.dir.nombre} x={g.rh.dir} /><b>Tú</b></span>}
    </div>
    <p aria-live="polite">{q ? <><b>{q.nombre}</b>, {D.OFICIOS[q.oficio].nombre.toLowerCase()}. Habilidad {Math.round(q.hab)} de 100{(q.tenso ?? 0) > g.dia ? '. Sigue de malas' : ''}{R.ausente(g, q) ? '. Hoy no vino' : ''}.</> : !todos.length && !soy ? 'La tienda está sola: nadie atiende.' : hoy.length ? 'Toca a alguien de tu personal para ver quién es.' : soy ? 'Hoy atiendes sin ayuda.' : 'Hoy no vino nadie a trabajar.'}
      {l.length < hoy.length && ` Hay ${hoy.length - l.length} más en la bodega.`}{faltan.length > 0 && !q && ` No vino hoy: ${faltan.map(p => p.nombre.split(' ')[0]).join(', ')}.`}{queja && !q && ' Un cliente espera que resuelvas su queja.'}</p>
  </div>
}

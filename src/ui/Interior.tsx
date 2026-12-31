import { useState } from 'react'
import * as D from '../motor/datos'
import type { Empresa, Estado } from '../motor/motor'
import * as R from '../motor/rh'
import type { Empleado } from '../motor/rh'
import { Escenario, type Persona } from './Escenario'
import { COBRA, DE_PIE, JEFE, JUNTO, RECLAMA, TIENDA } from './lugares'
import { Iniciales } from './Personas'

const POSES = ['caja', 'surte', 'barre', 'surte', 'surte', 'barre', 'surte'] as const
const GENTE = ['senora', 'abuelo', 'estudiante', 'mama', 'joven', 'canastah', 'senor', 'deporte', 'oficina', 'papa', 'obrero', 'abuela', 'enfermera', 'musica', 'canastam'], CABEN = 7
/** Clientes a la vista: más si la tienda tiene más demanda. */
export const clientela = (g: Estado, e: Empresa) => (e.u.some(u => u?.t === 'venta' && u.p) && e.pot > 0 ? Math.max(1, Math.min(CABEN, Math.round((e.pot / (D.VENTA_PERSONA * g.pl)) * 2.2))) : 0)
export const sexo = (q: Parameters<typeof R.esMujer>[0]) => (R.esMujer(q) ? 'm' : 'h')
/** Reparte las tareas sin repetir dibujo mientras se pueda. La primera persona cobra. */
export function reparte(l: Empleado[]) {
  const libres: string[] = [...POSES], usados = new Set<string>(); let mando = false
  return l.flatMap(q => {
    const s = sexo(q)
    if (q.oficio === 'encargado' && !mando) { mando = true; return [{ q, img: s + 'manda', papel: 'manda' }] }
    if (!libres.length) return []
    const [pose] = libres.splice(Math.max(0, libres.findIndex(p => !usados.has(s + p))), 1); usados.add(s + pose); return [{ q, img: s + pose, papel: pose === 'caja' ? 'quieto' : pose }]
  })
}
/** Tu dibujo, con tu retrato encima para que te encuentres. */
export const tu = (g: Estado, en: Persona['en'], lado: 1 | -1 = 1): Persona => ({ id: 'tu', papel: 'quieto', mira: 1, lado, en, img: sexo(g.rh.dir) + 'dueno', cara: <><Iniciales n={g.rh.dir.nombre} x={g.rh.dir} /><b>Tú</b></> })
/** Quien lleva la jefatura comercial ocupa la oficina de tu tienda o, si no atiendes ninguna, la de la primera. */
export const jefeEn = (g: Estado, e: Empresa) => { const j = g.rh.ej['jef:comercial'], t = g.emp.filter(x => x.co === 0 && x.tipo === 'tienda'); return j && (t.find(x => x.id === g.rh.dueno) ?? t[0])?.id === e.id ? j : undefined }

/** La tienda por dentro, con quienes trabajan hoy y algunos clientes. */
export function Interior({ g, e }: { g: Estado; e: Empresa }) {
  const [ver, setVer] = useState<string | null>(null), todos = R.enEmpresa(g, e), hoy = todos.filter(q => !R.ausente(g, q)), faltan = todos.filter(q => R.ausente(g, q))
  const l = reparte(hoy), soy = g.rh.dueno === e.id, jefe = jefeEn(g, e), queja = g.rh.casos.some(c => c.tipo === 'cliente' && c.emp === e.id), hay = todos.length || soy ? Math.max(clientela(g, e), queja ? 1 : 0) : 0, q = todos.find(p => `t${p.id}` === ver)
  const sale = [...(queja ? ['molesto'] : []), ...GENTE.map((_, i) => GENTE[(i + e.id * 4) % GENTE.length])].slice(0, hay), cobra = l.some(p => p.papel === 'quieto')
  const gente: Persona[] = [
    ...sale.map((n): Persona => ({ id: n, papel: n === 'molesto' ? 'quieto' : 'cliente', mira: -1, en: n === 'molesto' ? RECLAMA : undefined, img: n })),
    ...l.map(({ q, img, papel }): Persona => ({ id: `t${q.id}`, papel, mira: papel === 'manda' ? -1 : 1, en: papel === 'quieto' ? COBRA : undefined, img, nombre: q.nombre })),
    ...(jefe ? [{ id: 'jefe', papel: 'quieto', mira: 1, en: JEFE, img: sexo(jefe) + 'auxs', sentado: true, nombre: jefe.nombre } as Persona] : []),
    ...(soy ? [tu(g, !cobra ? COBRA : jefe ? JUNTO : DE_PIE, cobra && jefe ? -1 : 1)] : []),
  ]
  return <div className="interior">
    <Escenario lugar={TIENDA} fondo="tienda" gente={gente} ver={ver} tocar={id => setVer(ver === id ? null : id)} alt={`Interior de ${e.nombre}: ${hoy.length} ${hoy.length === 1 ? 'persona trabajando' : 'personas trabajando'}${soy ? ' y tú' : ''}, ${hay} ${hay === 1 ? 'cliente' : 'clientes'}.`} />
    <p aria-live="polite">{ver === 'jefe' && jefe ? <><b>{jefe.nombre}</b>, jefatura comercial. Habilidad {jefe.hab} de 100.</> : q ? <><b>{q.nombre}</b>, {D.OFICIOS[q.oficio].nombre.toLowerCase()}. Habilidad {Math.round(q.hab)} de 100{(q.tenso ?? 0) > g.dia ? '. Sigue de malas' : ''}{R.ausente(g, q) ? '. Hoy no vino' : ''}.</> : <>{!todos.length && !soy ? 'La tienda está sola: nadie atiende.' : hoy.length ? 'Toca a alguien de tu personal para ver quién es.' : soy ? 'Hoy atiendes sin ayuda.' : 'Hoy no vino nadie a trabajar.'}
      {l.length < hoy.length && ` Hay ${hoy.length - l.length} más que no se ven aquí.`}{faltan.length > 0 && ` No vino hoy: ${faltan.map(p => p.nombre.split(' ')[0]).join(', ')}.`}{queja && ' Un cliente espera que resuelvas su queja.'}</>}</p>
  </div>
}

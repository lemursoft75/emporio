import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import fondo from '../interior/tienda.webp'
import * as D from '../motor/datos'
import type { Empresa, Estado } from '../motor/motor'
import * as R from '../motor/rh'
import type { Empleado } from '../motor/rh'
import { Escena, MUEBLES, type Papel, type Punto, type Quien } from './andar'
import { Iniciales } from './Personas'

const DIBUJOS = Object.fromEntries(Object.entries(import.meta.glob<string>('../interior/*.webp', { eager: true, import: 'default' })).map(([k, v]) => [k.split('/').pop()!.replace('.webp', ''), v]))
const CAJA: Punto = [306, 1226], RECLAMO: Punto = [735, 1305]
const POSES = ['caja', 'surte', 'barre', 'surte', 'surte', 'barre', 'surte'] as const
const GENTE = ['senora', 'estudiante', 'joven', 'senor', 'oficina', 'obrero', 'enfermera']
/** Del dibujo original a porcentajes del recorte. */
const X = (x: number) => (x - 142) / 16.48, Y = (y: number) => (y - 257) / 16.48
const recorte = (p: Punto[]) => `polygon(${p.map(([x, y]) => `${X(x).toFixed(2)}% ${((y - 257) / 14.19).toFixed(2)}%`).join(',')})`

/** Clientes a la vista: más si la tienda tiene más demanda. */
export const clientela = (g: Estado, e: Empresa) => (e.u.some(u => u?.t === 'venta' && u.p) && e.pot > 0 ? Math.max(1, Math.min(GENTE.length, Math.round((e.pot / (D.VENTA_PERSONA * g.pl)) * 2.2))) : 0)
/** Reparte las tareas sin repetir dibujo mientras se pueda. La primera persona cobra. */
export function reparte(l: Empleado[]) {
  const libres: string[] = [...POSES], usados = new Set<string>(); let mando = false
  return l.flatMap(q => {
    const s = R.esMujer(q) ? 'm' : 'h'
    if (q.oficio === 'encargado' && !mando) { mando = true; return [{ q, img: s + 'manda', papel: 'manda' as Papel }] }
    if (!libres.length) return []
    const [pose] = libres.splice(Math.max(0, libres.findIndex(p => !usados.has(s + p))), 1); usados.add(s + pose); return [{ q, img: s + pose, papel: (pose === 'caja' ? 'quieto' : pose) as Papel }]
  })
}

/** La tienda por dentro, con quienes trabajan hoy y algunos clientes. */
export function Interior({ g, e }: { g: Estado; e: Empresa }) {
  const [ver, setVer] = useState<number | null>(null), todos = R.enEmpresa(g, e), hoy = todos.filter(q => !R.ausente(g, q)), faltan = todos.filter(q => R.ausente(g, q))
  const l = reparte(hoy), soy = g.rh.dueno === e.id, queja = g.rh.casos.some(c => c.tipo === 'cliente' && c.emp === e.id), hay = todos.length || soy ? Math.max(clientela(g, e), queja ? 1 : 0) : 0, q = todos.find(p => p.id === ver)
  const sale = [...(queja ? ['molesto'] : []), ...GENTE.map((_, i) => GENTE[(i + e.id) % GENTE.length])].slice(0, hay), cobra = l.some(p => p.papel === 'quieto')
  const gente: Quien[] = [...l.map(p => ({ id: `t${p.q.id}`, papel: p.papel, mira: (p.papel === 'manda' ? -1 : 1) as -1 | 1, en: p.papel === 'quieto' ? CAJA : undefined })), ...sale.map(n => ({ id: n, papel: (n === 'molesto' ? 'quieto' : 'cliente') as Papel, mira: -1 as const, en: n === 'molesto' ? RECLAMO : undefined }))]
  const local = useRef<HTMLDivElement>(null), escena = useRef<Escena>(null), vivos = useRef(gente); escena.current ??= new Escena(); vivos.current = gente
  const pinta = () => { for (const p of vivos.current) { const a = escena.current!.actores.get(p.id), n = local.current?.querySelector<HTMLElement>(`[data-id="${p.id}"]`); if (!a || !n) continue
    const anda = a.ruta.length > 0, b = anda ? Math.sin(a.paso) : 0; n.style.transform = `translate(calc(${X(a.x).toFixed(3)}cqw - 50%),calc(${(Y(a.y) - Math.abs(b) * 0.45).toFixed(3)}cqw - 100%)) rotate(${(b * 1.6).toFixed(2)}deg)${p.papel !== 'quieto' && a.dir !== p.mira ? ' scaleX(-1)' : ''}`
    const z = String(Math.round(a.y)), o = a.ve.toFixed(2); if (n.style.zIndex !== z) n.style.zIndex = z; if (n.style.opacity !== o) n.style.opacity = o } }
  const quienes = gente.map(p => p.id + p.papel).join()
  useLayoutEffect(() => { const s = escena.current!; for (const p of vivos.current) { const a = s.actores.get(p.id); if (a && p.en && (a.x !== p.en[0] || a.y !== p.en[1])) s.actores.delete(p.id) } s.pon(vivos.current); pinta() }, [quienes])
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    let id = 0, antes = 0; const paso = (t: number) => { const dt = Math.min(0.1, (t - (antes || t)) / 1000); antes = t; escena.current!.avanza(vivos.current, dt); pinta(); id = requestAnimationFrame(paso) }
    id = requestAnimationFrame(paso); return () => cancelAnimationFrame(id)
  }, [])
  return <div className="interior">
    <div className="local" ref={local}><img className="piso" src={fondo} alt={`Interior de ${e.nombre}: ${hoy.length} ${hoy.length === 1 ? 'persona trabajando' : 'personas trabajando'}${soy ? ' y tú' : ''}, ${hay} ${hay === 1 ? 'cliente' : 'clientes'}.`} draggable={false} />
      {MUEBLES.map(m => <img key={m.z} className="mueble" src={fondo} alt="" draggable={false} style={{ zIndex: m.z, clipPath: recorte(m.p) }} />)}
      {sale.map(n => <img key={n} data-id={n} className="cliente" src={DIBUJOS[n]} alt="" draggable={false} />)}
      {l.map(({ q, img }) => <button key={q.id} data-id={`t${q.id}`} aria-pressed={ver === q.id} aria-label={`Ver a ${q.nombre}`} onClick={() => setVer(ver === q.id ? null : q.id)}><img src={DIBUJOS[img]} alt="" draggable={false} /></button>)}
      {soy && <span className={`tu${cobra ? ' pared' : ''}`}><Iniciales n={g.rh.dir.nombre} x={g.rh.dir} /><b>Tú</b></span>}
    </div>
    <p aria-live="polite">{q ? <><b>{q.nombre}</b>, {D.OFICIOS[q.oficio].nombre.toLowerCase()}. Habilidad {Math.round(q.hab)} de 100{(q.tenso ?? 0) > g.dia ? '. Sigue de malas' : ''}{R.ausente(g, q) ? '. Hoy no vino' : ''}.</> : !todos.length && !soy ? 'La tienda está sola: nadie atiende.' : hoy.length ? 'Toca a alguien de tu personal para ver quién es.' : soy ? 'Hoy atiendes sin ayuda.' : 'Hoy no vino nadie a trabajar.'}
      {l.length < hoy.length && ` Hay ${hoy.length - l.length} más en la bodega.`}{faltan.length > 0 && !q && ` No vino hoy: ${faltan.map(p => p.nombre.split(' ')[0]).join(', ')}.`}{queja && !q && ' Un cliente espera que resuelvas su queja.'}</p>
  </div>
}

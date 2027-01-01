import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Escena, type Quien } from './andar'
import type { Lugar, Punto } from './lugares'
import { MAX, useZoom } from './zoom'

const DIBUJOS = Object.fromEntries(Object.entries(import.meta.glob<string>('../interior/*.webp', { eager: true, query: '?no-inline', import: 'default' })).map(([k, v]) => [k.split('/').pop()!.replace('.webp', ''), v]))
export interface Persona extends Quien {
  /** dibujo de frente */ img: string; /** de espaldas, si hay */ atras?: string; /** en su escritorio, y hacia dónde mira ese dibujo */ silla?: string
  /** con nombre se puede tocar */ nombre?: string; /** lo que dice su letrero */ rotulo?: string; /** letrero o retrato que lo acompaña */ cara?: ReactNode; sentado?: boolean; /** cuánto más alto es su dibujo, por ejemplo con carrito */ talla?: number
}
/** Un local visto desde arriba con su gente caminando. */
export function Escenario({ lugar: l, fondo, alt, gente, ver, tocar, children }: { lugar: Lugar; fondo: string; alt: string; gente: Persona[]; ver?: string | null; tocar?: (id: string) => void; /** lo que se mueve sin ser gente */ children?: ReactNode }) {
  const [x0, y0, w, h] = l.caja, u = (v: number) => `${((v / w) * 100).toFixed(2)}cqw`
  const recorte = (p: Punto[]) => `polygon(${p.map(([x, y]) => `${(((x - x0) / w) * 100).toFixed(2)}% ${(((y - y0) / h) * 100).toFixed(2)}%`).join(',')})`
  const lupa = useRef<HTMLDivElement>(null), local = useRef<HTMLDivElement>(null), escena = useRef<Escena>(null), vivos = useRef(gente); if (escena.current?.l !== l) escena.current = new Escena(l); vivos.current = gente
  const pinta = () => { for (const p of vivos.current) { const a = escena.current!.actores.get(p.id), n = local.current?.querySelector<HTMLElement>(`[data-id="${p.id}"]`); if (!a || !n) continue
    const b = a.ruta.length ? Math.sin(a.paso) : 0; n.style.transform = `translate(calc(${u(a.x - x0)} - 50%),calc(${u(a.y - y0 - Math.abs(b) * l.alto * 0.03)} - 100%)) rotate(${(b * 1.6).toFixed(2)}deg)`
    const pon = (k: 'zIndex' | 'opacity', v: string) => { if (n.style[k] !== v) n.style[k] = v }; pon('zIndex', String(Math.round(a.y))); pon('opacity', a.ve.toFixed(2))
    // Los dibujos de espaldas miran a la derecha; los de escritorio, a la izquierda.
    const c = n.firstElementChild as HTMLElement, m = p.silla && a.sentado ? 'silla' : p.atras && a.sube ? 'atras' : 'frente', mira = m === 'atras' ? 1 : m === 'silla' ? -1 : p.mira, v = a.dir !== mira ? '-1 1' : '1 1'
    if (c.dataset.modo !== m) c.dataset.modo = m; if (c.style.scale !== v) c.style.scale = v } }
  // La gente aparece cuando ya llegó el dibujo del local.
  const [llego, setLlego] = useState(''), [mal, setMal] = useState(''), [vez, setVez] = useState(0)
  useEffect(() => { const f = () => { setMal(''); setVez(v => v + 1); for (const i of local.current?.querySelectorAll('img') ?? []) if (i.complete && !i.naturalWidth) i.src = i.src }; addEventListener('online', f); return () => removeEventListener('online', f) }, [])
  const quienes = gente.map(p => p.id + p.papel + p.en).join()
  useLayoutEffect(() => { escena.current!.pon(vivos.current); pinta() }, [quienes, l])
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    let id = 0, antes = 0; const paso = (t: number) => { const dt = Math.min(0.1, (t - (antes || t)) / 1000); antes = t; escena.current!.avanza(vivos.current, dt); pinta(); id = requestAnimationFrame(paso) }
    id = requestAnimationFrame(paso); return () => cancelAnimationFrame(id)
  }, [])
  const { nivel, acerca, aleja } = useZoom(lupa, local)
  // Cada quien lleva su nombre: en letra chica si son muchos, y normal al acercarse o al tocar a alguien.
  const muchos = gente.filter(p => p.nombre).length > 4 && nivel < 1.5, letrero = (p: Persona) => p.cara ?? (p.nombre && <b className={muchos && ver !== p.id ? 'nombre chico' : 'nombre'}>{p.rotulo ?? p.nombre.split(' ')[0]}</b>)
  const alto = (s?: boolean, t = 1) => ({ height: u(l.alto * t * (s ? 0.913 : 1)) })
  return <div className="marco"><div className={nivel > 1 ? 'lupa cerca' : 'lupa'} ref={lupa}><div className={llego === fondo ? 'local' : 'local espera'} ref={local} style={{ aspectRatio: `${w}/${h}` }}><img key={mal ? 'mal' : vez} className="piso" src={DIBUJOS[fondo]} alt={alt} draggable={false} onLoad={() => setLlego(fondo)} onError={() => setMal(fondo)} />{llego !== fondo && <p className="llega" role="status">{mal === fondo ? 'Este dibujo todavía no se descarga. Aparecerá cuando tengas internet; el juego sigue funcionando.' : 'Cargando el local…'}</p>}
    {l.muebles.map((m, i) => <img key={fondo + i} className="mueble" src={DIBUJOS[fondo]} alt="" draggable={false} style={{ zIndex: m.z, clipPath: recorte(m.p) }} />)}
    {children}
    {gente.map(p => { const cuerpo = <><span className="cuerpo"><img className="frente" style={alto(p.sentado, p.talla)} src={DIBUJOS[p.img]} alt="" draggable={false} />{p.atras && <img className="atras" style={alto()} src={DIBUJOS[p.atras]} alt="" draggable={false} />}{p.silla && <img className="silla" style={alto(true)} src={DIBUJOS[p.silla]} alt="" draggable={false} />}</span>{letrero(p) && <span className="cara">{letrero(p)}</span>}</>
      return p.nombre && tocar ? <button key={p.id} data-id={p.id} className="gente" aria-pressed={ver === p.id} aria-label={`Ver a ${p.nombre}`} onClick={() => tocar(p.id)}>{cuerpo}</button> : <span key={p.id} data-id={p.id} className="gente">{cuerpo}</span> })}
  </div></div>
    {llego === fondo && <div className="zoom"><button aria-label="Alejar" disabled={nivel <= 1} onClick={aleja}>−</button><button aria-label="Acercar" disabled={nivel >= MAX} onClick={acerca}>+</button></div>}
  </div>
}

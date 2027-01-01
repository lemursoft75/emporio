import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Estado } from '../motor/motor'
import { VerLogo } from './Logo'
import { musicaEnEspera, musicaEncendida } from './Musica'

/** Video de apertura: sale al empezar cada partida nueva y se puede saltar. */
const ARCHIVO = './inicio.mp4', LETRERO = 6.7
const cargas = new Map<string, Promise<string>>()
/** Baja el video completo antes de mostrarlo; si falla, se intenta directo y la próxima vez se vuelve a bajar. */
export function preparaVideo(a: string) {
  let c = cargas.get(a)
  if (!c) cargas.set(a, c = fetch(a).then(r => { if (!r.ok) throw 0; return r.blob() }).then(b => URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))).catch(() => { cargas.delete(a); return a }))
  return c
}
export const preparaIntro = () => preparaVideo(ARCHIVO)

export function Intro({ g, fin }: { g: Estado | null; fin: () => void }) {
  return <Video archivo={ARCHIVO} titulo="Video de inicio" texto="Una persona llega de noche a su local, abre los candados, sube la cortina y mira su negocio" desde={LETRERO} fin={fin}>{g && <VerLogo l={g.logo} s={56} />}<b>{g ? g.co[0].nombre : 'Emporio'}</b></Video>
}
/** Video a pantalla completa que se puede saltar. `children` es el letrero que sale desde el segundo `desde`. */
export function Video({ archivo, titulo, texto, desde = Infinity, fin, children }: { archivo: string; titulo: string; texto: string; desde?: number; fin: () => void; children?: ReactNode }) {
  const v = useRef<HTMLVideoElement>(null), acaba = useRef(fin), [cierre, setCierre] = useState(false), [listo, setListo] = useState(false); acaba.current = fin
  useEffect(() => {
    let vivo = true; const e = v.current!, sale = () => { if (vivo) { vivo = false; acaba.current() } }
    musicaEnEspera(true); e.muted = !musicaEncendida()
    // Si el video no arranca (sin conexión, formato no admitido), se entra al juego sin esperar más.
    const limite = setTimeout(() => { if (e.currentTime === 0) sale() }, 8000)
    const toca = () => e.play().catch(() => { if (!vivo || document.hidden) return; e.muted = true; e.play().catch(() => { if (vivo && !document.hidden && e.readyState >= 2) sale() }) })
    preparaVideo(archivo).then(u => { if (vivo) { e.src = u; toca() } })
    const oculta = () => { if (document.hidden) e.pause(); else if (e.src) toca() }, tecla = (k: KeyboardEvent) => { if (k.key === 'Escape') sale() }
    e.onended = sale; e.onerror = sale; document.addEventListener('visibilitychange', oculta); addEventListener('keydown', tecla)
    return () => { vivo = false; clearTimeout(limite); e.onended = e.onerror = null; e.pause(); document.removeEventListener('visibilitychange', oculta); removeEventListener('keydown', tecla); musicaEnEspera(false) }
  }, [])
  return <div className="intro" role="dialog" aria-modal="true" aria-label={titulo}>
    <div className={'cuadro' + (listo ? ' listo' : '')}><video ref={v} playsInline preload="auto" onPlaying={() => setListo(true)} onTimeUpdate={e => setCierre(e.currentTarget.currentTime >= desde)} aria-label={texto} />
      {children && <div className={'rotulo' + (cierre ? ' ver' : '')}>{children}</div>}</div>
    <button type="button" autoFocus onClick={() => acaba.current()}>Saltar</button></div>
}

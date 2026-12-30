import { useEffect, useRef, useState } from 'react'
import type { Estado } from '../motor/motor'
import { VerLogo } from './Logo'
import { musicaEnEspera, musicaEncendida } from './Musica'

/** Video de apertura: solo en la primera partida de cada dispositivo. */
const CLAVE = 'emporio.intro', ARCHIVO = './inicio.mp4', LETRERO = 6.7
let visto = false
try { visto = localStorage.getItem(CLAVE) === '1' } catch { /* sin almacenamiento */ }
export const introVista = () => visto
let carga: Promise<string> | null = null
export const preparaIntro = () => carga ??= fetch(ARCHIVO).then(r => { if (!r.ok) throw 0; return r.blob() }).then(b => URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))).catch(() => ARCHIVO)

export function Intro({ g, fin }: { g: Estado | null; fin: () => void }) {
  const v = useRef<HTMLVideoElement>(null), acaba = useRef(fin), [cierre, setCierre] = useState(false), [listo, setListo] = useState(false); acaba.current = fin
  useEffect(() => {
    let vivo = true; const e = v.current!, sale = () => { if (vivo) { vivo = false; acaba.current() } }
    visto = true; try { localStorage.setItem(CLAVE, '1') } catch { /* sin almacenamiento */ }
    musicaEnEspera(true); e.muted = !musicaEncendida()
    // Si el video no arranca (sin conexión, formato no admitido), se entra al juego sin esperar más.
    const limite = setTimeout(() => { if (e.currentTime === 0) sale() }, 8000)
    const toca = () => e.play().catch(() => { if (!vivo || document.hidden) return; e.muted = true; e.play().catch(() => { if (vivo && !document.hidden && e.readyState >= 2) sale() }) })
    preparaIntro().then(u => { if (vivo) { e.src = u; toca() } })
    const oculta = () => { if (document.hidden) e.pause(); else if (e.src) toca() }, tecla = (k: KeyboardEvent) => { if (k.key === 'Escape') sale() }
    e.onended = sale; e.onerror = sale; document.addEventListener('visibilitychange', oculta); addEventListener('keydown', tecla)
    return () => { vivo = false; clearTimeout(limite); e.onended = e.onerror = null; e.pause(); document.removeEventListener('visibilitychange', oculta); removeEventListener('keydown', tecla); musicaEnEspera(false) }
  }, [])
  return <div className="intro" role="dialog" aria-modal="true" aria-label="Video de inicio">
    <div className={'cuadro' + (listo ? ' listo' : '')}><video ref={v} playsInline preload="auto" onPlaying={() => setListo(true)} onTimeUpdate={e => setCierre(e.currentTarget.currentTime >= LETRERO)} aria-label="Una persona llega de noche a su local, abre los candados, sube la cortina y mira su negocio" />
      <div className={'rotulo' + (cierre ? ' ver' : '')}>{g && <VerLogo l={g.logo} s={56} />}<b>{g ? g.co[0].nombre : 'Emporio'}</b></div></div>
    <button type="button" autoFocus onClick={() => acaba.current()}>Saltar</button></div>
}

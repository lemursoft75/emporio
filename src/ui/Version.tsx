import { useEffect, useState } from 'react'
import nov from '../novedades.json'
import { propia } from './Instalar'
import { cargar } from './partidas'

declare const __VERSION__: string
interface Nueva { version: string; lista: string[] }
const VISTA = 'emporio.novedades'
/** ¿Hay novedades que esta persona no ha visto? A quien llega por primera vez no se le muestran. */
export function hayNovedades() { try { const v = localStorage.getItem(VISTA); if (v === nov.id) return false; if (v || cargar()) return true; localStorage.setItem(VISTA, nov.id) } catch { /* sin almacenamiento */ } return false }
export function Novedades({ cerrar }: { cerrar: () => void }) {
  useEffect(() => { try { localStorage.setItem(VISTA, nov.id) } catch { /* sin almacenamiento */ } }, [])
  return <div className="velo"><div className="copia" role="dialog" aria-modal="true" aria-labelledby="t-nov"><h2 id="t-nov">Novedades</h2><ul className="novedades">{nov.lista.map(t => <li key={t}>{t}</li>)}</ul><button className="principal" autoFocus onClick={cerrar}>Entendido</button></div></div>
}

/** Pregunta si se publicó otra versión: al abrir, al regresar al juego y cada media hora. */
export function AvisoVersion() {
  const [n, setN] = useState<Nueva | null>(null), [omitida, setOmitida] = useState(''), [baja, setBaja] = useState(false), [mal, setMal] = useState(false)
  useEffect(() => {
    if (!propia) return
    let vivo = true, ultima = 0
    const mira = async () => { if (document.hidden || Date.now() - ultima < 60000) return; ultima = Date.now(); try { const r = await fetch('./version.json', { cache: 'no-store' }); if (!r.ok) return; const x = await r.json(); if (vivo && typeof x?.version === 'string') setN(x.version !== __VERSION__ ? { version: x.version, lista: Array.isArray(x.lista) ? x.lista : [] } : null) } catch { /* sin conexión */ } }
    mira(); document.addEventListener('visibilitychange', mira); const t = setInterval(mira, 18e5)
    return () => { vivo = false; document.removeEventListener('visibilitychange', mira); clearInterval(t) }
  }, [])
  if (!n || omitida === n.version) return null
  // Se descarga completa y se guarda antes de recargar; así nunca se recarga con la anterior. La partida se guarda sola al salir de la página.
  const actualiza = async () => {
    setBaja(true); setMal(false)
    try {
      const r = await fetch(`./index.html?v=${n.version}`, { cache: 'no-store' }), copia = r.clone()
      if (!r.ok || !(await r.text()).includes(n.version)) throw new Error('todavía no')
      if ('caches' in window) for (const k of await caches.keys()) if (k.startsWith('emporio-juego-')) await (await caches.open(k)).put('./', copia.clone())
      location.reload()
    } catch { setBaja(false); setMal(true) }
  }
  return <div className="version" role="status"><p><b>Hay una versión nueva de Emporio.</b> {mal ? 'No se pudo descargar. Revisa tu conexión e inténtalo otra vez.' : 'Tu partida se conserva.'}</p><div className="fila"><button className="principal" disabled={baja} onClick={actualiza}>{baja ? 'Actualizando…' : 'Actualizar'}</button><button disabled={baja} onClick={() => setOmitida(n.version)}>Después</button></div></div>
}

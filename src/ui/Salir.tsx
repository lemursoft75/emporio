import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { musicaEnEspera } from './Musica'

export function SeguroSalir({ guardada, si, no }: { guardada: boolean; si: () => void; no: () => void }) {
  return <div className="velo encima"><div role="alertdialog" aria-modal="true" aria-labelledby="t-salir"><h2 id="t-salir">¿Seguro que quieres salir?</h2>{guardada && <p>Tu partida se guarda.</p>}<div className="fila"><button className="principal" onClick={si}>Sí, salir</button><button autoFocus onClick={no}>Cancelar</button></div></div></div>
}
/** Cierra la app o la pestaña. Si el navegador no deja cerrarla, sale del juego a una página en blanco.
    Instalada en iPhone no hay forma de cerrarse sola: una página en blanco la dejaría atorada, así que se dice cómo. */
export function Saliendo({ volver }: { volver: () => void }) {
  const [sigue, setSigue] = useState(false)
  useEffect(() => {
    musicaEnEspera(true); const app = Capacitor.isNativePlatform()
    if (app) import('@capacitor/app').then(({ App }) => App.exitApp()).catch(() => {}); else window.close()
    const instalada = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
    const t = setTimeout(() => { if (app || instalada) setSigue(true); else location.href = 'about:blank' }, 250)
    // Si regresa con el botón «atrás» del navegador, vuelve al menú.
    const regresa = (e: PageTransitionEvent) => { if (e.persisted) volver() }; addEventListener('pageshow', regresa)
    return () => { clearTimeout(t); removeEventListener('pageshow', regresa); musicaEnEspera(false) }
  }, [])
  return <div className="despedida">{sigue && <><p>Desliza hacia arriba para cerrar la app.</p><button className="principal" autoFocus onClick={volver}>Volver al juego</button></>}</div>
}

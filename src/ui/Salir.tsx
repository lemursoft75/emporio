import { useEffect } from 'react'
import { Capacitor } from '@capacitor/core'
import { musicaEnEspera } from './Musica'

/** Un sitio web no siempre puede cerrarse solo: se intenta, y si no, se explica cómo. La partida ya está guardada. */
export function Despedida({ guardada, volver }: { guardada: boolean; volver: () => void }) {
  useEffect(() => {
    musicaEnEspera(true)
    if (Capacitor.isNativePlatform()) import('@capacitor/app').then(({ App }) => App.exitApp()).catch(() => {}); else window.close()
    return () => musicaEnEspera(false)
  }, [])
  const app = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  return <div className="despedida"><h1>¡Hasta pronto!</h1>{guardada && <p>Tu partida quedó guardada.</p>}<p>{app ? 'Ya puedes cerrar la app: desliza hacia arriba desde el borde inferior de la pantalla.' : 'Ya puedes cerrar esta pestaña.'}</p><button className="principal" autoFocus onClick={volver}>Volver al juego</button></div>
}

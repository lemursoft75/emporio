import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'

declare const __VERSION__: string
/** Instalar desde el navegador y abrir sin conexión. Solo en la web propia: ni en el visor de Claude ni en la app de Android. */
interface Aviso extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
export const propia = import.meta.env.PROD && window.self === window.top && isSecureContext && 'serviceWorker' in navigator && !Capacitor.isNativePlatform()
const instalada = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
let aviso: Aviso | null = null, lista = false
const oyentes = new Set<() => void>(), avisa = () => oyentes.forEach(f => f())
if (propia) {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); aviso = e as Aviso; avisa() })
  addEventListener('appinstalled', () => { aviso = null; avisa() })
  navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'lista') { lista = true; avisa() } })
  navigator.serviceWorker.startMessages()
  // Al publicarse otra versión, el guardián nuevo toma el control a media partida: también hay que pedirle que guarde.
  navigator.serviceWorker.addEventListener('controllerchange', () => navigator.serviceWorker.controller?.postMessage({ guarda: __VERSION__ }))
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(r => r.active?.postMessage({ guarda: __VERSION__ })).catch(() => { /* sigue funcionando con internet */ }))
  if (instalada) navigator.storage?.persist?.().catch(() => {})
}
export function Instalar() {
  const [, tic] = useState(0)
  useEffect(() => { const f = () => tic(t => t + 1); oyentes.add(f); return () => { oyentes.delete(f) } }, [])
  if (!propia) return null
  const pide = async () => { const a = aviso!; aviso = null; await a.prompt(); await a.userChoice.catch(() => {}); avisa() }
  return <>
    {aviso && !instalada && <button type="button" className="suave" onClick={pide}>Instalar en este dispositivo</button>}
    {iphone && !instalada && <p className="nota">Para instalarlo en iPhone o iPad: toca Compartir y luego «Agregar a inicio». La app instalada empieza sin partidas: exporta la tuya aquí e impórtala allá.</p>}
    {lista && <p className="nota" role="status">Listo: ya puedes abrirlo sin conexión.</p>}
  </>
}

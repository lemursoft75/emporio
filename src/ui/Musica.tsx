import { useEffect, useRef, useState } from 'react'
import { Glifo } from './iconos'

/** Música de fondo. La preferencia es del dispositivo, no de la partida. */
const CLAVE = 'emporio.musica', ARCHIVO = './musica.mp3'
interface Pref { on: boolean; vol: number }
let pref: Pref = { on: true, vol: 40 }
try { const p = JSON.parse(localStorage.getItem(CLAVE) ?? ''); if (typeof p.on === 'boolean' && p.vol >= 0 && p.vol <= 100) pref = { on: p.on, vol: p.vol } } catch { /* sin preferencia guardada */ }

const audio = new Audio(); audio.loop = true; audio.preload = 'none'
// En iPhone no se puede cambiar audio.volume: ahí el volumen pasa por Web Audio.
audio.volume = 0.5
const fijo = audio.volume !== 0.5
let ganancia: GainNode | null = null, ctx: AudioContext | null = null, carga: Promise<void> | null = null, lista = false, tocado = false, espera = false
const oyentes = new Set<() => void>()

/** Se descarga entera antes de sonar: así se repite sin volver a pedirla y arranca justo al tocar la pantalla. */
const prepara = () => carga ??= fetch(ARCHIVO).then(r => { if (!r.ok) throw 0; return r.blob() }).then(b => URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }))).catch(() => ARCHIVO).then(u => { audio.src = u; lista = true; if (tocado) aplica() })
function aplica() {
  const v = (pref.vol / 100) ** 2 // el oído percibe el volumen de forma no lineal
  if (!fijo) audio.volume = v
  else if (tocado && !ctx) { try { ctx = new AudioContext(); ganancia = ctx.createGain(); ctx.createMediaElementSource(audio).connect(ganancia).connect(ctx.destination) } catch { /* sonará al volumen del teléfono */ } }
  if (ganancia) ganancia.gain.value = v
  if (!pref.on || pref.vol === 0 || document.hidden || espera) { audio.pause(); return }
  prepara()
  if (tocado && lista) { ctx?.resume(); audio.play().catch(() => {}) }
}
function cambia(p: Partial<Pref>) { pref = { ...pref, ...p }; try { localStorage.setItem(CLAVE, JSON.stringify(pref)) } catch { /* sin almacenamiento */ } aplica(); oyentes.forEach(f => f()) }

export const musicaEncendida = () => pref.on && pref.vol > 0
/** Calla la música mientras suena un video. */
export const musicaEnEspera = (si: boolean) => { espera = si; aplica() }

// Los navegadores solo dejan sonar algo después de que la persona toca la pantalla.
const toque = () => { tocado = true; if (audio.paused) aplica() }
addEventListener('click', toque); addEventListener('keydown', toque)
document.addEventListener('visibilitychange', aplica)
if (pref.on && pref.vol > 0) addEventListener('load', () => setTimeout(prepara, 300))

export function Musica() {
  const [, tic] = useState(0), [ver, setVer] = useState(false), caja = useRef<HTMLDivElement>(null)
  useEffect(() => { const f = () => tic(t => t + 1); oyentes.add(f); return () => { oyentes.delete(f) } }, [])
  useEffect(() => {
    if (!ver) return
    const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !caja.current?.contains(e.target as Node)) setVer(false) }
    addEventListener('pointerdown', f); addEventListener('keydown', f); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f) }
  }, [ver])
  const suena = pref.on && pref.vol > 0
  return <div className="musica" ref={caja}>
    {ver && <div role="group" aria-label="Música"><label htmlFor="volumen">Volumen de la música <b>{suena ? `${pref.vol} %` : 'apagada'}</b></label>
      <input id="volumen" type="range" min={0} max={100} step={5} value={pref.on ? pref.vol : 0} onChange={e => cambia({ vol: +e.target.value, on: +e.target.value > 0 })} />
      <button type="button" onClick={() => cambia(suena ? { on: false } : { on: true, vol: pref.vol || 40 })}>{suena ? 'Apagar música' : 'Encender música'}</button></div>}
    <button type="button" aria-label={`Música: ${suena ? 'encendida' : 'apagada'}`} aria-expanded={ver} onClick={() => setVer(!ver)}><Glifo n={suena ? 'sonido' : 'silencio'} s={22} /></button></div>
}

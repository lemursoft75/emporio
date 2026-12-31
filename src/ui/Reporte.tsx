import { useEffect, useState } from 'react'
import type { Estado } from '../motor/motor'
import { modoBajar, type Bajar } from './Copia'
import { hayReporte, nombreReporte, reporte, type Alumno } from './hojas'

const K = 'emporio.alumno', VACIO: Alumno = { nombre: '', grupo: '', materia: '', texto: '' }
/** La reflexión se conserva al cerrar la ventana, mientras el juego siga abierto. */
let borrador = ''
const lee = (): Alumno => { try { const a = JSON.parse(localStorage.getItem(K) ?? '{}'), s = (v: unknown) => (typeof v === 'string' ? v : ''); return { nombre: s(a.nombre), grupo: s(a.grupo), materia: s(a.materia), texto: borrador } } catch { return VACIO } }
const archivo = (n: string, t: string) => new File([t], n, { type: 'application/pdf' })
const sePuede = () => { try { return !!navigator.canShare?.({ files: [archivo('a.pdf', '%PDF-1.4')] }) } catch { return false } }

export function Reporte({ g, cerrar }: { g: Estado; cerrar: () => void }) {
  const [a, setA] = useState(lee), [bajar, setBajar] = useState<Bajar | null>(null), [listo, setListo] = useState(false), [comparte] = useState(sePuede), [msg, setMsg] = useState(''), [mal, setMal] = useState('')
  useEffect(() => { let vivo = true; modoBajar().then(b => { if (vivo) { setBajar(() => b); setListo(true) } }); return () => { vivo = false } }, [])
  const pon = (k: keyof Alumno) => (e: { target: { value: string } }) => { if (k === 'texto') borrador = e.target.value; setA({ ...a, [k]: e.target.value }) }, hay = hayReporte(g), movil = comparte && matchMedia('(pointer:coarse)').matches
  const hacer = () => { setMsg(''); setMal(''); try { localStorage.setItem(K, JSON.stringify({ nombre: a.nombre, grupo: a.grupo, materia: a.materia })) } catch { /* sin espacio: el reporte sale igual */ } return reporte(g, a, new Date()) }
  const guardar = async () => { try { await bajar!(nombreReporte(g), hacer(), 'application/pdf'); setMsg('Listo. Busca el PDF en tus descargas.') } catch (e) { if ((e as { code?: string }).code !== 'declined') setMal('No se pudo guardar el PDF aquí.') } }
  const compartir = async () => { try { await navigator.share({ files: [archivo(nombreReporte(g), hacer())] }); setMsg('Listo.') } catch (e) { if ((e as Error).name !== 'AbortError') setMal('No se pudo compartir. Prueba con «Guardar PDF».') } }
  const bs = [comparte && <button key="c" className={movil ? 'principal' : ''} onClick={compartir}>Compartir o guardar en Archivos</button>, bajar && <button key="g" className={movil ? '' : 'principal'} onClick={guardar}>Guardar PDF</button>]
  return <div className="velo encima"><div className="copia" role="dialog" aria-modal="true" aria-labelledby="t-rep"><h2 id="t-rep">Reporte en PDF</h2>
    {!hay ? <p>Aparece al cerrar tu primer mes con ventas. Juega un poco más y vuelve.</p> : <>
      <p>Incluye estados financieros, razones, gráficas y tus decisiones clave. Llena lo que te pida tu maestro o maestra.</p>
      <label htmlFor="rep-nombre">Tu nombre completo</label><input id="rep-nombre" className="campo borde" autoComplete="name" maxLength={80} value={a.nombre} onChange={pon('nombre')} />
      <div className="dos-campos"><div><label htmlFor="rep-grupo">Grupo</label><input id="rep-grupo" className="campo borde" autoComplete="off" maxLength={40} value={a.grupo} onChange={pon('grupo')} /></div><div><label htmlFor="rep-materia">Materia</label><input id="rep-materia" className="campo borde" autoComplete="off" maxLength={60} value={a.materia} onChange={pon('materia')} /></div></div>
      <label htmlFor="rep-texto">Tu reflexión</label><textarea id="rep-texto" className="libre" rows={4} maxLength={3000} placeholder="Qué decidiste, qué pasó y qué harías distinto" value={a.texto} onChange={pon('texto')} />
      <p className="nota">Si la dejas vacía, el PDF trae preguntas con espacio para contestar a mano. Tus datos no salen de este dispositivo hasta que tú compartas el archivo.</p>
      {movil ? bs : bs.reverse()}{listo && !bajar && !comparte && <p className="mal">Aquí no se pueden guardar archivos. Abre el juego en tu navegador para hacer el reporte.</p>}</>}
    <div role="status">{msg && <p className="bien">{msg}</p>}</div>{mal && <p role="alert" className="mal">{mal}</p>}
    <button onClick={cerrar}>Cerrar</button></div></div>
}

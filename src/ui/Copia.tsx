import { useEffect, useMemo, useRef, useState } from 'react'
import * as M from '../motor/motor'
import type { Estado } from '../motor/motor'
import { misionDe } from '../motor/campana'
import { aCodigo, aTexto, deTexto, nombreArchivo } from './formato'
import { cargar, cargarClase, cargarMision, corta, guardar } from './util'

export type Bajar = (nombre: string, texto: string, tipo?: string) => Promise<unknown>
type Claude = { use?: (n: string) => Promise<{ save: (r: { filename: string; data: string }) => Promise<unknown> } | null> }
const claude = (globalThis as unknown as { claude?: Claude }).claude
/** Cómo guardar un archivo aquí: enlace normal en la web, permiso de Claude en su visor. `null`: no se puede. */
export async function modoBajar(): Promise<Bajar | null> {
  const { Capacitor } = await import('@capacitor/core'); if (Capacitor.isNativePlatform()) return null
  if (claude?.use) { const d = await claude.use('downloads').catch(() => null); return d ? (filename, data) => d.save({ filename, data }) : null }
  if (window.self !== window.top) return null
  return async (nombre, texto, type = 'application/json') => { const u = URL.createObjectURL(new Blob([texto], { type })), a = document.createElement('a'); a.href = u; a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000) }
}
const Resumen = ({ g }: { g: Estado }) => <><b>{g.co[0].nombre}</b>{g.clase ? `, clase «${g.clase.titulo}»` : g.mision ? `, misión «${misionDe(g)!.nombre}»` : ''}, {M.sede(g).nombre}: {corta(g.co[0].caja)} en caja, {M.fecha(g.dia)}</>

export function Exportar({ g, cerrar }: { g: Estado; cerrar: () => void }) {
  const [bajar, setBajar] = useState<Bajar | null>(null), [cod, setCod] = useState(''), [msg, setMsg] = useState(''), [mal, setMal] = useState(''), caja = useRef<HTMLTextAreaElement>(null)
  // El código se prepara antes del toque: algunos navegadores solo dejan copiar en ese instante.
  useEffect(() => { let vivo = true; modoBajar().then(b => { if (vivo) setBajar(() => b) }); aCodigo(g).then(c => { if (vivo) setCod(c) }, () => { if (vivo) setCod(aTexto(g)) }); return () => { vivo = false } }, [g])
  const archivo = async () => { setMal(''); setMsg(''); try { await bajar!(nombreArchivo(g), aTexto(g)); setMsg('Listo. Busca el archivo en tus descargas.') } catch (e) { if ((e as { code?: string }).code !== 'declined') setMal('No se pudo guardar el archivo aquí. Usa el código.') } }
  const copiar = async () => { setMal(''); setMsg(''); try { await navigator.clipboard.writeText(cod); setMsg('Código copiado. Pégalo en «Importar una partida», o guárdalo en una nota.') } catch { caja.current?.focus(); caja.current?.select(); setMal('No se pudo copiar solo. El código ya está seleccionado: cópialo a mano.') } }
  return <div className="velo"><div className="copia" role="dialog" aria-modal="true" aria-labelledby="t-sale"><h2 id="t-sale">Exportar partida</h2>
    <p><Resumen g={g} /></p><p>Llévala a otro dispositivo o a otra dirección del juego, y ábrela ahí con «Importar una partida». Aquí sigue igual.</p>
    {bajar && <button className="principal" onClick={archivo}>Guardar archivo</button>}
    <button className={bajar ? '' : 'principal'} disabled={!cod} onClick={copiar}>Copiar código</button>
    <label htmlFor="cod-sale">Código de tu partida</label><textarea id="cod-sale" ref={caja} readOnly rows={3} value={cod} onFocus={e => e.target.select()} />
    <div role="status">{msg && <p className="bien">{msg}</p>}</div>{mal && <p role="alert" className="mal">{mal}</p>}
    <p className="nota">Incluye los nombres y las fotos que hayas puesto. Es una copia de este momento: lo que juegues después no se agrega.</p>
    <button autoFocus onClick={cerrar}>Cerrar</button></div></div>
}

export function Importar({ listo, cerrar }: { listo: (g: Estado) => void; cerrar: () => void }) {
  const [g, setG] = useState<Estado | null>(null), [mal, setMal] = useState(''), [lee, setLee] = useState(false), caja = useRef<HTMLTextAreaElement>(null)
  // Cada modo tiene su lugar: solo se reemplaza la partida del mismo modo.
  const previa = useMemo(() => (!g ? null : g.clase ? cargarClase() : g.mision ? cargarMision() : cargar()), [g])
  const abre = async (t: () => Promise<string> | string) => { setMal(''); setLee(true); try { const r = await deTexto(await t()); if (typeof r === 'string') setMal(r); else setG(r) } catch { setMal('No se pudo leer ese archivo.') } setLee(false) }
  const usar = () => { if (guardar(g!)) listo(g!); else setMal('Tu navegador no dejó guardarla: no hay espacio o el almacenamiento está bloqueado. No se cambió nada.') }
  return <div className="velo"><div className="copia" role="dialog" aria-modal="true" aria-labelledby="t-entra"><h2 id="t-entra">Importar partida</h2>
    {g ? <><p>Vas a abrir <Resumen g={g} />.</p>
      {previa && <><p>Tienes guardada <Resumen g={previa} />.</p><p className="mal"><b>La importada va a reemplazarla.</b> Si quieres conservarla, cancela y expórtala primero.</p></>}
      {mal && <p role="alert" className="mal">{mal}</p>}
      <div className="fila"><button className={previa ? 'peligro' : 'principal'} onClick={usar}>{previa ? 'Reemplazar y jugar' : 'Jugar esta partida'}</button><button autoFocus onClick={cerrar}>Cancelar</button></div></>
      : <><p>Elige el archivo que exportaste, o pega el código.</p>
      <label className="subir"><input id="arch-entra" type="file" accept=".json,.txt,application/json,text/plain" disabled={lee} onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) abre(() => f.size > 20e6 ? 'x'.repeat(20e6 + 1) : f.text()) }} /><span>Elegir archivo</span></label>
      <label htmlFor="cod-entra">Código de la partida</label><textarea id="cod-entra" ref={caja} rows={4} placeholder="Pega aquí el código" autoComplete="off" spellCheck={false} />
      {mal && <p role="alert" className="mal">{mal}</p>}
      <div className="fila"><button className="principal" disabled={lee} onClick={() => abre(() => caja.current!.value)}>{lee ? 'Revisando…' : 'Abrir código'}</button><button onClick={cerrar}>Cancelar</button></div></>}
  </div></div>
}

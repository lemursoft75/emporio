import { useState, type ReactNode } from 'react'
import { efecto } from '../motor/perfil'
import type { Candidato } from '../motor/rh'
import type { Estado } from '../motor/motor'
import { guardar, plata } from './util'

const letras = (n: string) => n.split(' ').map(p => p[0]).slice(0, 2).join('')
/** Foto que subió el jugador o, si no hay, las iniciales. */
export const Iniciales = ({ n, img }: { n: string; img?: string }) => img ? <img className="inic" src={img} width={42} height={42} alt="" draggable={false} /> : <span className="inic" aria-hidden="true">{letras(n)}</span>

/** Recorta al centro y reduce a 160 px. No sale del dispositivo: se guarda dentro de la partida. */
async function leerFoto(f: File): Promise<string> {
  const u = URL.createObjectURL(f)
  try {
    const i = new Image(); i.src = u; await i.decode()
    const w = i.naturalWidth || 160, h = i.naturalHeight || 160, m = Math.min(w, h), c = document.createElement('canvas'); c.width = c.height = 160
    const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, 160, 160); x.imageSmoothingQuality = 'high'
    // En las fotos verticales la cara suele estar arriba del centro.
    x.drawImage(i, (w - m) / 2, (h - m) * 0.3, m, m, 0, 0, 160, 160); return c.toDataURL('image/jpeg', 0.82)
  } finally { URL.revokeObjectURL(u) }
}
const signo = (v: number) => `${Math.abs(Math.round((v - 1) * 100))} % más ${v > 1 ? 'rápido' : 'lento'}`
/** Lo que aportan los estudios a esa persona. */
export const ventaja = (edu: string, dir?: boolean) => { const x = efecto(edu); return dir ? `Cada curso le suma ${x.curso} puntos de habilidad.` : `${x.ritmo === 1 ? 'Aprende a ritmo normal' : `Aprende ${signo(x.ritmo)}`}${x.asc ? ` y gana ${x.asc} puntos de habilidad si asciende a supervisor` : ''}.` }

/** Botón para poner, cambiar o quitar la foto de alguien. */
export function SubirFoto({ g, q, id, cambio, puesta }: { g: Estado; q: { img?: string }; id: string; cambio: () => void; puesta?: () => void }) {
  const [mal, setMal] = useState('')
  const sube = async (f?: File) => {
    if (!f) return
    const antes = q.img
    try { q.img = await leerFoto(f); setMal('') } catch { return setMal('No pude abrir esa imagen. Prueba con un archivo PNG o JPG.') }
    if (guardar(g)) puesta?.()
    else { if (antes) q.img = antes; else delete q.img; guardar(g); setMal('Ya no hay espacio en este navegador para guardar más fotos.') }
    cambio()
  }
  return <><div className="fila"><label className="subir"><input id={id} type="file" accept="image/*" onChange={e => { sube(e.target.files?.[0]); e.target.value = '' }} /><span>{q.img ? 'Subir otra foto' : 'Subir una foto'}</span></label>{q.img && <button type="button" onClick={() => { delete q.img; cambio() }}>Quitar foto</button>}</div>
    {mal && <p role="alert" className="mal">{mal}</p>}</>
}
/** Nombre y foto. Si el nombre se deja vacío, vuelve el que tenía. */
export function Retoque({ g, q, id, cambio, nombra, children }: { g: Estado; q: { nombre: string; img?: string }; id: string; cambio: () => void; nombra: (n: string) => void; children?: ReactNode }) {
  const [abre, setAbre] = useState(false), [orig] = useState(q.nombre), [t, setT] = useState(q.nombre)
  return <><button className="retoca" aria-expanded={abre} onClick={() => setAbre(!abre)}>{abre ? 'Listo' : 'Cambiar nombre o foto'}</button>
    {abre && <div className="cambia"><label className="et" htmlFor={id}>Nombre</label><input id={id} className="campo borde" maxLength={40} autoComplete="off" placeholder={orig} value={t} onChange={e => { setT(e.target.value); nombra(e.target.value.trim().replace(/\s+/g, ' ') || orig); cambio() }} />
      <SubirFoto g={g} q={q} id={id + '-foto'} cambio={cambio} />{children}</div>}</>
}
/** Quien pide trabajo: antes de contratar se le puede cambiar el nombre y poner una foto. */
export function Aspira({ g, q, id, dir, no, cambio, contratar }: { g: Estado; q: Candidato; id: string; dir?: boolean; no?: boolean; cambio: () => void; contratar: () => void }) {
  return <div className="aspira"><Iniciales n={q.nombre} img={q.img} />
    <div><b>{q.nombre}</b><small>Habilidad {q.hab} · {dir ? '' : 'pide '}{plata(q.pide)} al mes</small>{q.edu && <small>{q.edu}</small>}<i className="barra ancha"><i style={{ width: q.hab + '%' }} /></i></div>
    <button disabled={no} onClick={contratar}>Contratar</button>
    <Retoque g={g} q={q} id={id} cambio={cambio} nombra={n => { q.nombre = n }}>{q.edu && <p className="nota">{ventaja(q.edu, dir)}</p>}</Retoque>
  </div>
}

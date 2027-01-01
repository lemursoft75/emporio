import { useState } from 'react'
import f1 from '../retratos/1.jpg'
import f2 from '../retratos/2.jpg'
import f3 from '../retratos/3.jpg'
import f4 from '../retratos/4.jpg'
import f5 from '../retratos/5.jpg'
import { OFICIOS } from '../motor/datos'
import { efecto } from '../motor/perfil'
import * as R from '../motor/rh'
import type { Candidato, Dueno, Ejecutivo, Empleado } from '../motor/rh'
import type { Estado } from '../motor/motor'
import { plata } from './util'
import { guardar } from './partidas'

const letras = (n: string) => n.split(' ').map(p => p[0]).slice(0, 2).join('')
const FOTOS = [f1, f2, f3, f4, f5]
const DESC = ['con lentes y sonrisa', 'con barba y cabello ondulado', 'de cabello largo peinado de lado', 'con lentes y expresión seria', 'calvo con barba de candado']
export const Retrato = ({ n, de, s = 64, img }: { n: number; de: string; s?: number; img?: string }) => !FOTOS[n] && !img ? <span className="retrato letras" style={{ width: s, height: s, fontSize: s * 0.36 }} aria-hidden="true">{letras(de)}</span> : <img className="retrato" src={FOTOS[n] ?? img} width={s} height={s} alt="" draggable={false} />
/** Retrato elegido o, si no, la foto que se subió. */
const cara = (x: { foto?: number; img?: string }) => FOTOS[x.foto ?? -1] ?? x.img
export const ElegirRetrato = ({ id, valor, elegir, img, ocupados = [], sin }: { id: string; /** iniciales, para quedarse sin foto */ sin?: string; valor: number; img?: string; ocupados?: number[]; elegir: (n: number) => void }) =>
  <fieldset className="retratos"><legend>Retrato</legend><div>{FOTOS.map((f, i) => <label key={i} className={ocupados.includes(i) ? 'ocupado' : ''}><input id={`${id}-foto-${i}`} type="radio" name={`${id}-foto`} disabled={ocupados.includes(i)} checked={valor === i} onChange={() => elegir(i)} /><img src={f} alt={`Retrato ${i + 1}, ${DESC[i]}${ocupados.includes(i) ? ', ya lo usa otra persona' : ''}`} /></label>)}{!img && sin && <label><input id={`${id}-foto-sin`} aria-label="Sin foto, con sus iniciales" type="radio" name={`${id}-foto`} checked={valor < 0} onChange={() => elegir(-1)} /><span className="sin" aria-hidden="true">{sin}</span></label>}{img && <label><input id={`${id}-foto-propia`} type="radio" name={`${id}-foto`} checked={valor < 0} onChange={() => elegir(-1)} /><img src={img} alt="La foto que subiste" /></label>}</div></fieldset>
/** Foto que subió el jugador o, si no hay, las iniciales. */
export const Iniciales = ({ n, x, img = x && cara(x) }: { n: string; x?: { foto?: number; img?: string }; img?: string }) => img ? <img className="inic" src={img} width={42} height={42} alt="" draggable={false} /> : <span className="inic" aria-hidden="true">{letras(n)}</span>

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

/** Botón para poner, cambiar o quitar una foto. `poner` devuelve un aviso si no se pudo. */
export function SubirFoto({ id, img, poner }: { id: string; img?: string; poner: (img?: string) => string | void }) {
  const [mal, setMal] = useState('')
  const sube = async (f?: File) => { if (!f) return; let i; try { i = await leerFoto(f) } catch { return setMal('No pude abrir esa imagen. Prueba con un archivo PNG o JPG.') } setMal(poner(i) || '') }
  return <><div className="fila"><label className="subir"><input id={id} type="file" accept="image/*" onChange={e => { sube(e.target.files?.[0]); e.target.value = '' }} /><span>{img ? 'Subir otra foto' : 'Subir una foto'}</span></label>{img && <button type="button" onClick={() => { setMal(''); poner() }}>Quitar foto</button>}</div>
    {mal && <p role="alert" className="mal">{mal}</p>}</>
}
/** Cómo se dibuja en el interior de la tienda. */
export const ComoSeVe = ({ id, m, pon }: { id: string; m: boolean; pon: (g: 'm' | 'h') => void }) => <fieldset className="seve"><legend>En el dibujo se ve como</legend>{([['m', 'Mujer'], ['h', 'Hombre']] as const).map(([v, t]) => <label key={v}><input type="radio" name={`${id}-gen`} checked={m === (v === 'm')} onChange={() => pon(v)} />{t}</label>)}</fieldset>
const LLENO = 'Ya no hay espacio en este navegador para guardar más fotos.'

/** Nombre y foto de quien ya trabaja aquí y todavía no los tiene fijos. Se eligen una sola vez. */
export function Identidad({ g, q, id, cambio, aviso }: { g: Estado; q: Empleado | Ejecutivo | Dueno; id: string; cambio: () => void; aviso: (t: string) => void }) {
  const [abre, setAbre] = useState(false), [t, setT] = useState(q.nombre), [img, setImg] = useState(q.img), manda = 'foto' in q ? q : null, [gen, setGen] = useState<'m' | 'h' | undefined>(), [foto, setFoto] = useState(manda?.foto ?? -1), [mal, setMal] = useState('')
  if (q.fijo) return null
  const guarda = () => {
    const antes = { ...q }, propia = foto < 0 ? img : undefined; if (!R.fijar(g, q, { nombre: t, img: propia, foto: manda ? foto : undefined, gen })) return
    if (propia && !guardar(g)) { for (const k of Object.keys(q)) delete (q as unknown as Record<string, unknown>)[k]; Object.assign(q, antes); guardar(g); return setMal(LLENO) }
    cambio(); aviso(`${q.nombre}: nombre y foto guardados.`)
  }
  return <><button className="retoca" aria-expanded={abre} onClick={() => setAbre(!abre)}>{abre ? 'Cancelar' : 'Elegir nombre y foto'}</button>
    {abre && <div className="cambia"><label className="et" htmlFor={id}>Nombre</label><input id={id} className="campo borde" maxLength={manda ? 26 : 40} autoComplete="off" value={t} onChange={e => setT(e.target.value)} />
      {manda ? <ElegirRetrato id={id} valor={foto} img={img} sin={'oficio' in q || q === g.rh.dir ? undefined : letras(t || q.nombre)} ocupados={R.ocupados(g, manda)} elegir={setFoto} /> : img && <img className="inic grande" src={img} width={72} height={72} alt="Foto elegida" />}
      <SubirFoto id={id + '-foto'} img={img} poner={i => { setImg(i); setFoto(-1) }} />
      <ComoSeVe id={id} m={gen ? gen === 'm' : R.esMujer(q)} pon={setGen} />
      <p className="nota">Solo se eligen una vez: después no se podrán cambiar.</p>{mal && <p role="alert" className="mal">{mal}</p>}
      <button className="principal" disabled={!t.trim()} onClick={guarda}>Guardar nombre y foto</button></div>}</>
}

/** Quien pide trabajo: antes de contratar se le puede cambiar el nombre y poner una foto. */
export function Aspira({ g, q, id, dir, no, cambio, contratar }: { g: Estado; q: Candidato; id: string; dir?: boolean; no?: boolean; cambio: () => void; contratar: () => void }) {
  const [abre, setAbre] = useState(false), [orig] = useState(q.nombre), [t, setT] = useState(q.nombre)
  const pon = (img?: string) => { const antes = { img: q.img, foto: q.foto }; q.img = img; delete q.foto; if (img && !guardar(g)) { Object.assign(q, antes); guardar(g); cambio(); return LLENO } cambio() }
  return <div className="aspira"><Iniciales n={q.nombre} x={q} />
    <div><b>{q.nombre}</b>{q.ofi && <small><b>{OFICIOS[q.ofi].nombre}</b></small>}<small>Habilidad {q.hab} · {dir ? '' : 'pide '}{plata(q.pide)} al mes</small><i className="barra ancha"><i style={{ width: q.hab + '%' }} /></i>{q.edu && <small><b>{q.edu}.</b> {ventaja(q.edu, dir)}</small>}</div>
    <button disabled={no} onClick={contratar}>Contratar</button>
    <button className="retoca" aria-expanded={abre} onClick={() => setAbre(!abre)}>{abre ? 'Listo' : 'Cambiar nombre o foto'}</button>
    {abre && <div className="cambia"><label className="et" htmlFor={id}>Nombre</label><input id={id} className="campo borde" maxLength={dir ? 26 : 40} autoComplete="off" placeholder={orig} value={t} onChange={e => { setT(e.target.value); q.gen ??= R.esMujer({ nombre: orig }) ? 'm' : 'h'; q.nombre = e.target.value.trim().replace(/\s+/g, ' ') || orig; cambio() }} />
      {dir && <ElegirRetrato id={id} valor={q.foto ?? (q.img ? -1 : -2)} img={q.img} ocupados={R.ocupados(g)} elegir={n => { if (n < 0) delete q.foto; else q.foto = n; cambio() }} />}
      <SubirFoto id={id + '-foto'} img={q.img} poner={pon} />
      <ComoSeVe id={id} m={R.esMujer(q)} pon={v => { q.gen = v; cambio() }} />
      <p className="nota">Al contratar quedan fijos: después no se podrán cambiar.{dir && !cara(q) && ' Si no eliges foto, entra con sus iniciales y se la puedes poner después.'}</p></div>}
  </div>
}

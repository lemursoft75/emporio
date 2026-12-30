import { useState } from 'react'
import * as M from '../motor/motor'
import type { Estado, Logo } from '../motor/motor'

const L = Object.entries(import.meta.glob('../logos/*.webp', { eager: true, query: '?inline', import: 'default' }) as Record<string, string>).sort(([a], [b]) => a.localeCompare(b)).map(([, u]) => u)
const NOMBRES = ['bolsas de compra', 'etiqueta', 'canasta', 'carrito', 'engranes', 'cubo', 'tuerca', 'vigas', 'caja abierta', 'tazón caliente', 'tacos', 'charola']
export type Eleccion = Pick<Logo, 'n' | 'img'>
export const srcLogo = (l: Eleccion | null) => (l ? l.img ?? L[l.n] : undefined)
export const VerLogo = ({ l, s, className = '' }: { l: Eleccion | null; s: number; className?: string }) => { const u = srcLogo(l); return u ? <img className={'logo ' + className} src={u} width={s} height={s} alt="" draggable={false} /> : null }

/** Reduce la imagen a 144 px. No sale del dispositivo: se guarda dentro de la partida. */
async function leer(f: File): Promise<string> {
  const u = URL.createObjectURL(f)
  try {
    const i = new Image(); i.src = u; await i.decode()
    const w = i.naturalWidth || 144, h = i.naturalHeight || 144, k = 144 / Math.max(w, h), c = document.createElement('canvas'); c.width = c.height = 144
    const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(i, (144 - w * k) / 2, (144 - h * k) / 2, w * k, h * k)
    return c.toDataURL('image/webp', 0.9)
  } finally { URL.revokeObjectURL(u) }
}
export function ElegirLogo({ id, valor, elegir }: { id: string; valor: Eleccion | null; elegir: (l: Eleccion) => void }) {
  const [propia, setPropia] = useState(valor?.img), [mal, setMal] = useState('')
  const sube = async (f?: File) => { if (!f) return; try { const img = await leer(f); setPropia(img); setMal(''); elegir({ n: -1, img }) } catch { setMal('No pude abrir esa imagen. Prueba con un archivo PNG o JPG.') } }
  return <fieldset className="logos"><legend>Logo de tu compañía</legend><div>
    {L.map((u, i) => <label key={i}><input id={`${id}-logo-${i}`} type="radio" name={`${id}-logo`} checked={!!valor && !valor.img && valor.n === i} onChange={() => elegir({ n: i })} /><img src={u} alt={`Logo ${i + 1}, ${NOMBRES[i]}`} /></label>)}
    {propia && <label><input id={`${id}-logo-propio`} type="radio" name={`${id}-logo`} checked={valor?.img === propia} onChange={() => elegir({ n: -1, img: propia })} /><img src={propia} alt="Tu imagen" /></label>}</div>
    <label className="subir"><input id={`${id}-subir`} type="file" accept="image/*" onChange={e => { sube(e.target.files?.[0]); e.target.value = '' }} /><span>{propia ? 'Subir otra imagen' : 'Subir mi propia imagen'}</span></label>
    {mal && <p role="alert">{mal}</p>}</fieldset>
}
export function MiLogo({ g, cambio, aviso }: { g: Estado; cambio: () => void; aviso: (t: string) => void }) {
  const [v, setV] = useState<Eleccion | null>(null), falta = M.esperaLogo(g)
  return <><h3>Logo</h3>{falta > 0 ? <div className="fila izq con-logo"><VerLogo l={g.logo} s={64} /><p>Podrás cambiarlo el {M.fecha(g.dia + falta)}. Una marca necesita tiempo para que la gente la reconozca.</p></div>
    : <><p>{g.logo ? 'Ya puedes cambiarlo si quieres.' : 'Todavía no tienes logo.'} Después tendrás que esperar tres años.</p><ElegirLogo id="metas" valor={v ?? g.logo} elegir={setV} /><button disabled={!v} onClick={() => { if (v && M.ponerLogo(g, v.n, v.img)) { setV(null); cambio(); aviso('Tu compañía estrena logo.') } }}>Usar este logo</button></>}</>
}

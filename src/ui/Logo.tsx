import { useState } from 'react'
import { CAMBIO_LOGO, IMPULSO_LOGO } from '../motor/datos'
import * as M from '../motor/motor'
import type { Estado, Logo } from '../motor/motor'
import { pct, plata } from './util'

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
  const [v, setV] = useState<Eleccion | null>(null), falta = M.esperaLogo(g), k = M.costoLogo(g), caja = g.co[0].caja, raro = M.extraneza(g), queda = Math.ceil(M.impulsoLogo(g) / 30), n = M.tiendasDe(g, 0).length, otro = v && srcLogo(v) !== srcLogo(g.logo)
  return <><h3>Logo</h3>{falta > 0 ? <><div className="fila izq con-logo"><VerLogo l={g.logo} s={64} /><p>Podrás cambiarlo el {M.fecha(g.dia + falta)}.</p></div>
    {raro > 0 && <p className="nota">La gente todavía se acostumbra al logo nuevo: tus tiendas atraen {pct(raro * CAMBIO_LOGO.clientes)} menos y tu marca pesa {pct(raro * CAMBIO_LOGO.marca)} menos. Se recupera en {Math.ceil((raro * CAMBIO_LOGO.dias) / 30)} {Math.ceil((raro * CAMBIO_LOGO.dias) / 30) === 1 ? 'mes' : 'meses'}.{g.logo?.impulso && ' Después tendrás un año de impulso.'}</p>}
    {queda > 0 && <p className="nota">Tu imagen renovada gusta: tus tiendas atraen {pct(IMPULSO_LOGO.clientes)} más y tu marca pesa {pct(IMPULSO_LOGO.marca)} más. {queda === 1 ? 'Queda 1 mes' : `Quedan ${queda} meses`}.</p>}</>
    : <><p>{g.logo ? `Cambiarlo cuesta ${plata(k)}: diseño, letreros y bolsas nuevas en todas tus empresas. Al principio la gente no te reconoce: tus tiendas atraen ${pct(CAMBIO_LOGO.clientes)} menos y tu marca pesa ${pct(CAMBIO_LOGO.marca)} menos. Se recupera poco a poco en seis meses.` : 'Todavía no tienes logo. El primero es gratis.'} Después tendrás que esperar tres años.</p>
      {g.logo && <p className="nota">{n >= IMPULSO_LOGO.tiendas ? `Como tienes ${n} tiendas, renovar tu imagen se nota: pasados esos seis meses, durante un año atraerás ${pct(IMPULSO_LOGO.clientes)} más y tu marca pesará ${pct(IMPULSO_LOGO.marca)} más.${n < 10 ? ' Con diez tiendas o más suele pagarse solo.' : ''}` : `Con ${IMPULSO_LOGO.tiendas} tiendas o más, el cambio también daría un impulso después de esos seis meses. Tienes ${n}.`}</p>}
      <ElegirLogo id="metas" valor={v ?? g.logo} elegir={setV} /><button disabled={!otro || (k > 0 && caja < k)} onClick={() => { if (v && M.ponerLogo(g, v.n, v.img)) { setV(null); cambio(); aviso('Tu compañía estrena logo.') } }}>{k ? `Cambiar logo por ${plata(k)}` : 'Usar este logo'}</button>{otro && k > 0 && caja < k && <p className="mal">Te faltan {plata(k - caja)}.</p>}</>}</>
}

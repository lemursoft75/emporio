import { useEffect, useState } from 'react'
import * as E from '../motor/estres'
import * as M from '../motor/motor'
import type { Estado } from '../motor/motor'
import * as R from '../motor/rh'
import type { Puesto } from '../motor/rh'

/** Barra con el número a la vista: el color solo refuerza. */
export function BarraEstres({ x, corta }: { x?: { estres?: number }; corta?: boolean }) {
  const v = Math.round(E.de(x)), n = v >= E.ALTO ? ' alto' : v >= 65 ? ' medio' : ''
  return <span className={'estres' + n + (corta ? ' corta' : '')}><span>{corta ? '' : 'Estrés '}{v} %</span><i aria-hidden="true"><i style={{ width: v + '%' }} /></i></span>
}
const Botones = ({ l, hacer, ver }: { l: E.Salida[]; hacer: (s: E.Salida) => void; ver: (p: Puesto) => void }) =>
  <div className="opciones">{l.map(s => <button key={s.id} disabled={!!s.no} onClick={() => (s.ver ? ver(s.ver) : hacer(s))}><b>{s.nombre}</b><small>{s.no ?? s.efecto}</small></button>)}</div>

/** Con el juego en pausa: alguien rebasó el límite y hay que decidir. */
export function AvisoEstres({ g, cambio, ver, seguir }: { g: Estado; cambio: () => void; ver: (p: Puesto) => void; seguir: () => void }) {
  const [q] = useState(() => g.rh.alertas[0]), [res, setRes] = useState(''), x = q && E.persona(g, q)
  const nada = !q || (!x && !res); useEffect(() => { if (nada) seguir() }, [nada, seguir])
  if (nada) return null
  const yo = q === 'dir', v = Math.round(E.de(x)), grave = v >= E.GRAVE
  return <div className="velo"><div className="consejos" role="dialog" aria-modal="true" aria-labelledby="t-estres"><h2 id="t-estres">{yo ? (grave ? 'Estás al límite' : 'Tienes demasiado estrés') : 'Alguien de tu equipo no puede más'}</h2><p className="nota">{M.fecha(g.dia)}. El juego está en pausa.</p>
    <section>{res ? <p role="status">{res}</p> : <>
      {!yo && <h3>{(x as R.Ejecutivo).nombre}, {R.datosPuesto(q).nombre}</h3>}<BarraEstres x={x} />
      <p>{yo ? (grave ? 'Tu equipo ya no aguanta tu mal humor y los clientes lo notan. Mientras sigas arriba de 95 %, cada día se vende menos: así quiebran los negocios.' : 'Contagias tu mal humor: baja el clima laboral y todos rinden menos. Es momento de delegar.') : `Rinde menos y contagia su mal humor. ${E.causa(g, q).t}`}</p>
      <Botones l={E.salidas(g, q)} ver={ver} hacer={s => { setRes(s.hacer!()); cambio() }} /></>}</section>
    <button className={res ? 'principal' : 'todo'} onClick={seguir}>{res ? 'Seguir jugando' : 'Seguir así por ahora'}</button></div></div>
}
/** Lo mismo, dentro de Equipo y sin esperar a que haya una crisis. */
export function PanelEstres({ g, q, cambio, aviso, ver }: { g: Estado; q: E.Quien; cambio: () => void; aviso: (t: string) => void; ver: (p: Puesto) => void }) {
  const x = E.persona(g, q); if (!x) return null
  const meta = q === 'dir' ? E.metaDueno(g) : E.metaPuesto(g, q, x as R.Ejecutivo), v = E.de(x), l = E.salidas(g, q).filter(s => s.id !== 'curso' && s.id !== 'despedir')
  return <><h3>{q === 'dir' ? 'Tu estrés' : 'Estrés'}</h3><BarraEstres x={x} corta />
    <p className="nota">{Math.abs(meta - v) < 3 ? 'Se mantiene estable.' : meta > v ? `Va subiendo hacia ${Math.round(meta)} % con la carga actual.` : `Va bajando hacia ${Math.round(meta)} %.`} {q === 'dir' ? 'Sube con cada problema que resuelves y con cada empresa que diriges sin ayuda.' : v >= 65 || meta >= 60 ? E.causa(g, q).t : 'Puede con su trabajo.'}</p>
    {l.length > 0 && (v >= 60 || meta >= 60 || q !== 'dir') && <Botones l={l} ver={ver} hacer={s => { aviso(s.hacer!()); cambio() }} />}</>
}

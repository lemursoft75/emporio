import { useEffect, useRef, useState } from 'react'
import * as M from '../motor/motor'
import type { Estado } from '../motor/motor'
import * as R from '../motor/rh'
import * as S from '../motor/seleccion'
import { plata } from './util'

/** Recursos Humanos propone ascender a alguien a una gerencia o dirección: decide el dueño. */
export function VistoBueno({ g, cambio, seguir }: { g: Estado; cambio: () => void; seguir: () => void }) {
  const [res, setRes] = useState(''), [n, setN] = useState(0), ahora = useRef(S.propuesta(g)), p = ahora.current
  useEffect(() => { if (!p && !res) seguir() }, [p, res, seguir])
  if (!p) return null
  const d = R.datosPuesto(p), l = res ? [] : S.prospectos(g, p), gerencia = R.nivel(p) === 1, listo = (t: string) => { setRes(t); cambio() }
  const sigue = () => { const q = S.propuesta(g); if (q) { ahora.current = q; setRes(''); setN(n + 1) } else seguir() }
  return <div className="velo"><div className="consejos" role="dialog" aria-modal="true" aria-labelledby="t-visto"><h2 id="t-visto">Visto bueno para un ascenso</h2><p className="nota">{M.fecha(g.dia)}. El juego está en pausa.</p>
    <section key={n}>{res ? <p role="status">{res}</p> : <><h3>{d.nombre}</h3><p>{S.quien(g)}, de Recursos Humanos, propone cubrirla con gente de casa. {d.texto}</p>
      <div className="opciones">{l.map((o, i) => <button key={i} onClick={() => listo(S.aprobar(g, p, o))}><b>Ascender a {o.q.nombre}</b><small>{o.cargo}. Habilidad {Math.round(o.q.hab)}. {o.sueldo > o.q.sueldo ? `Su sueldo sube de ${plata(o.q.sueldo)} a ${plata(o.sueldo)}.` : `Conserva su sueldo de ${plata(o.q.sueldo)}.`} Su puesto de hoy queda vacante.</small></button>)}
        {gerencia && <button onClick={() => listo(S.buscarFuera(g, p))}><b>Contratar a alguien de fuera</b><small>Recursos Humanos elige al mejor candidato.</small></button>}
        <button onClick={() => listo(S.dejar(g, p))}><b>Dejarla vacante</b><small>No te vuelven a preguntar en un año.</small></button></div></>}</section>
    {res && <button className="principal" autoFocus onClick={sigue}>{S.propuesta(g) ? 'Ver la siguiente propuesta' : 'Seguir jugando'}</button>}</div></div>
}

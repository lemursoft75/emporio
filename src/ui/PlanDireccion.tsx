import { useEffect, useRef, useState } from 'react'
import * as M from '../motor/motor'
import type { Estado } from '../motor/motor'
import * as P from '../motor/planes'
import * as R from '../motor/rh'
import { plata } from './util'

/** Un director presenta su diagnóstico y pide autorización. */
export function PlanDireccion({ g, cambio, seguir }: { g: Estado; cambio: () => void; seguir: () => void }) {
  const plan = useRef(P.pendiente(g)).current, [si, setSi] = useState(() => plan?.medidas.filter(m => m.va).map(m => m.id) ?? []), [res, setRes] = useState<{ hecho: string[]; no: string[] } | null>(null)
  useEffect(() => { if (!plan) seguir() }, [plan, seguir])
  if (!plan) return null
  const l = plan.medidas.filter(m => si.includes(m.id)), costo = l.reduce((a, m) => a + m.costo, 0), entra = l.reduce((a, m) => a + (m.entra ?? 0), 0), mes = l.reduce((a, m) => a + m.mes, 0), falta = costo > 0 && costo > g.co[0].caja + entra
  const despues = (no: boolean) => { P.posponer(g, plan.pr, no); cambio(); seguir() }
  return <div className="velo"><div className="consejos plan" role="dialog" aria-modal="true" aria-labelledby="t-plan"><h2 id="t-plan">{plan.titulo}</h2><p className="nota">{M.fecha(g.dia)}. El juego está en pausa.</p>
    {res ? <section role="status">{res.hecho.length > 0 && <><h3>Plan autorizado</h3><ul>{res.hecho.map(t => <li key={t}>{t}</li>)}</ul><p>{plan.quien} te reportará el resultado en tres meses.</p></>}{res.no.length > 0 && <p className="mal">No se pudo aplicar: {res.no.join(', ')}. Cambió la situación o no alcanzó la caja.</p>}</section>
      : <section><p><b>{plan.quien}</b>, de la {R.datosPuesto(plan.puesto).nombre}, te presenta su diagnóstico.</p>
        <dl>{plan.datos.map(([a, b]) => <div key={a} style={{ display: 'contents' }}><dt>{a}</dt><dd>{b}</dd></div>)}</dl><h3>Por qué pasa</h3><p>{plan.causa}</p>
        <h3>Medidas que propone</h3><p className="nota">Vienen marcadas las que recomienda. Puedes quitar o agregar.</p>
        <div className="medidas">{plan.medidas.map(m => <label key={m.id}><input type="checkbox" checked={si.includes(m.id)} onChange={e => setSi(e.target.checked ? [...si, m.id] : si.filter(x => x !== m.id))} /><span><b>{m.nombre}</b><small>{m.efecto}</small><small className="pesos">{[m.entra && `Entran ${plata(m.entra)}`, m.costo > 0 && `Cuesta ${plata(m.costo)}`, Math.abs(m.mes) >= 1 && (m.mes > 0 ? `${plata(m.mes)} más al mes` : `Ahorra ${plata(-m.mes)} al mes`)].filter(Boolean).join('. ') || 'Sin costo'}</small></span></label>)}</div>
        <dl><dt>Pago hoy</dt><dd className={falta ? 'mal' : ''}>{plata(costo)}</dd>{entra > 0 && <><dt>Entra a la caja</dt><dd>{plata(entra)}</dd></>}{Math.abs(mes) >= 1 && <><dt>{mes > 0 ? 'Gasto extra al mes' : 'Ahorro al mes'}</dt><dd>{plata(Math.abs(mes))}</dd></>}<dt>En caja hoy</dt><dd className={g.co[0].caja < 0 ? 'mal' : ''}>{plata(g.co[0].caja)}</dd></dl>{falta && <p className="mal">No alcanza la caja: quita alguna medida.</p>}</section>}
    {res ? <button className="principal" autoFocus onClick={seguir}>Seguir jugando</button> : <><button className="principal" disabled={!si.length || falta} onClick={() => { setRes(P.autorizar(g, plan, si)); cambio() }}>Autorizar el plan</button><button className="todo" onClick={() => despues(false)}>Preguntarme en un mes</button><button className="todo" onClick={() => despues(true)}>No autorizar</button></>}</div></div>
}
/** Lo autorizado y cómo resultó. */
export function PlanesHechos({ g }: { g: Estado }) {
  const l = g.planes?.hechos ?? []; return l.length ? <><h3>Planes de tus directores</h3><ul className="not">{l.slice(0, 8).map((h, i) => <li key={i}><small>{M.fecha(h.dia)}, {P.NOMBRE[h.pr].toLowerCase()}</small>{h.medidas.join(', ')}.<small>{h.fin ? <span className={h.fin.bien ? 'bien' : 'mal'}>{P.QUE[h.pr]} pasó de {P.ver(h.pr, h.antes)} a {P.ver(h.pr, h.fin.v)}</span> : 'Resultado a los tres meses'}. Presentó {h.quien}</small></li>)}</ul></> : null
}

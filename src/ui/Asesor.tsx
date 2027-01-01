import { useState } from 'react'
import { indicadores, omitir, type Consejo, type Destino } from '../motor/asesor'
import * as M from '../motor/motor'
import type { Estado } from '../motor/motor'
import { Que } from './Estudio'
import { porque } from '../motor/estudio'
import { corta, pct } from './util'
import { BarraEstres } from './Estres'

export type Fallo = Record<string, string>
/** Consejos con el juego en pausa. */
export function Consejos({ g, lista, hechos, cambio, ir, seguir }: { g: Estado; lista: Consejo[]; hechos: Fallo; cambio: () => void; ir: (d: Destino, id: string) => void; seguir: () => void }) {
  const [, otra] = useState(0), pon = (id: string, t: string) => { hechos[id] = t; otra(n => n + 1); cambio() }, faltan = lista.filter(c => !hechos[c.id]).length, [cambioMes] = useState(() => porque(g))
  return <div className="velo"><div className="consejos" role="dialog" aria-modal="true" aria-labelledby="t-consejos"><h2 id="t-consejos">{lista.length === 1 ? 'Un consejo' : `${lista.length} consejos`}</h2><p className="nota">{M.fecha(g.dia)}. El juego está en pausa.</p>
    {cambioMes && <section className="resumen"><h3>Cómo te fue en {cambioMes.mes}</h3><p>{cambioMes.titular}</p><p className="nota">El detalle está en Finanzas, en Análisis.</p></section>}
    {lista.map(c => <section key={c.id} className={hechos[c.id] ? 'visto' : ''}><h3>{c.titulo}</h3>
      {hechos[c.id] ? <p role="status">{hechos[c.id]}</p> : <><p>{c.texto}</p>{c.accion && <p className="hara">Si aceptas: {c.accion.replace(/^./, l => l.toLowerCase())}.</p>}<div className="fila"><button className="acepta" onClick={() => { if (c.ir) return ir(c.ir, c.id); const t = c.hacer!(); if (t) omitir(g, c.id); pon(c.id, t ?? 'Ya no se pudo: cambió la situación.') }}>Aceptar</button><button onClick={() => { omitir(g, c.id); pon(c.id, 'Omitido.') }}>Omitir</button></div></>}</section>)}
    <button className={faltan ? 'todo' : 'principal'} onClick={() => { for (const c of lista) if (!hechos[c.id]) omitir(g, c.id); seguir() }}>{faltan === 0 ? 'Seguir jugando' : lista.length === 1 ? 'Omitir y seguir jugando' : 'Omitir lo demás y seguir jugando'}</button></div></div>
}
export function Tablero({ g, vacantes }: { g: Estado; /** lleva a donde falta gente */ vacantes?: () => void }) {
  const i = indicadores(g)
  return <dl className="tablero" aria-label="Indicadores del mes">
    <div><dt><Que id="ventas">Ventas {i.mes}</Que></dt><dd>{corta(i.ventas)}</dd></div><div><dt><Que id="proyeccion">Proyección {i.mesProyeccion}</Que></dt><dd>{corta(i.proyeccion)}</dd></div><div><dt><Que id="neta">Utilidad neta</Que></dt><dd className={i.neta < -0.5 ? 'mal' : ''}>{corta(i.neta)}</dd></div>
    <div><dt>Empleados</dt><dd>{i.empleados}</dd></div><div><dt>{i.vacantes && vacantes ? <button type="button" className="que" aria-label={`Vacantes: ${i.vacantes}. Ver dónde falta gente`} onClick={vacantes}>Vacantes</button> : <Que id="vacantes">Vacantes</Que>}</dt><dd className={i.vacantes ? 'mal' : ''}>{i.vacantes} de {i.plantilla}</dd></div><div><dt><Que id="merma">Merma</Que></dt><dd>{corta(i.merma)}{i.ventas > 0 && <small> {pct(i.mermaPct)}</small>}</dd></div>
    <div className="mio"><dt>Tu estrés</dt><dd><BarraEstres x={g.rh.dir} corta /></dd></div></dl>
}

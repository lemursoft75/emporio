import { createContext, useContext, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Estado } from '../motor/motor'
import { GLOSARIO, porque, razones, type Nivel, type Razon, type Termino } from '../motor/estudio'
import { plata } from './util'

/** Partida abierta, para que cada término ponga un ejemplo con sus números. */
export const Partida = createContext<Estado | null>(null)
function Ficha({ id, cerrar }: { id: Termino; cerrar: () => void }) {
  const g = useContext(Partida), t = GLOSARIO[id], ej = g && t.ej?.(g)
  return createPortal(<div className="velo encima" onClick={e => { if (e.target === e.currentTarget) cerrar() }} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); cerrar() } }}><div role="dialog" aria-modal="true" aria-labelledby="t-term"><h2 id="t-term">{t.nombre}</h2><p>{t.def}</p>{ej && <p className="tuyo"><b>En tu negocio:</b> {ej}</p>}<button className="principal" autoFocus onClick={cerrar}>Entendido</button></div></div>, document.body)
}
/** Palabra que explica su significado al tocarla. */
export function Que({ id, children }: { id: Termino; children?: ReactNode }) {
  const [ve, setVe] = useState(false)
  return <><button type="button" className="que" aria-haspopup="dialog" onClick={() => setVe(true)}>{children ?? GLOSARIO[id].nombre}</button>{ve && <Ficha id={id} cerrar={() => setVe(false)} />}</>
}
const con = (v: number) => (v > 0 ? '+' : '') + plata(v)
export function PorQue({ g }: { g: Estado }) {
  const p = porque(g); if (!p) return <p>Al cerrar dos meses con ventas verás aquí qué hizo subir o bajar tu utilidad.</p>
  return <><p><b>{p.titular}</b></p><table className="porque"><tbody>
    <tr><th scope="row">Utilidad del mes anterior</th><td className={p.antes < -0.5 ? 'mal' : ''}>{plata(p.antes)}</td></tr>
    {p.causas.map(c => <tr key={c.txt}><th scope="row"><Que id={c.id}>{c.txt}</Que>{c.nota && <small>{c.nota}</small>}</th><td className={c.v < 0 ? 'mal' : 'bien'}>{con(c.v)}</td></tr>)}
    {Math.abs(p.resto) >= 1 && <tr><th scope="row">Otros cambios</th><td className={p.resto < 0 ? 'mal' : 'bien'}>{con(p.resto)}</td></tr>}
    <tr className="total"><th scope="row">Utilidad de {p.mes}</th><td className={p.ahora < -0.5 ? 'mal' : ''}>{plata(p.ahora)}</td></tr></tbody></table></>
}
const NIVEL: Record<Nivel, string> = { bien: 'Bien', regular: 'Cuidado', mal: 'Mal' }
export const Razones = ({ l }: { l: Razon[] }) => <ul className="razones">{l.map(r => <li key={r.id}><div><Que id={r.id} /><b>{r.valor}</b></div><p><span className={'nivel ' + r.nivel}>{NIVEL[r.nivel]}</span> {r.lectura}</p><details><summary>Cómo se calcula</summary><p>{r.formula}</p><p>{r.cuenta}.</p></details></li>)}</ul>
export function Analisis({ g }: { g: Estado }) {
  const x = razones(g)
  return <><h3>¿Por qué cambió tu utilidad?</h3><PorQue g={g} />
    <h3>Tus razones financieras</h3>{!x ? <p>Aparecen al cerrar tu primer mes con ventas.</p> : <><p className="nota">{x.meses === 1 ? 'Con un solo mes: tómalas como una primera idea.' : `Con tus últimos ${x.meses} meses cerrados.`} Son guías, no reglas: lo sano cambia según el giro.</p>
      <Razones l={x.r} /></>}
    <Glosario /></>
}
const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
function Glosario() {
  const [q, setQ] = useState(''), ids = (Object.keys(GLOSARIO) as Termino[]).filter(i => llano(GLOSARIO[i].nombre + ' ' + GLOSARIO[i].def).includes(llano(q.trim()))).sort((a, b) => GLOSARIO[a].nombre.localeCompare(GLOSARIO[b].nombre, 'es'))
  return <><h3>Glosario</h3><label htmlFor="busca-term">Busca un concepto</label><input id="busca-term" className="campo borde" type="search" autoComplete="off" placeholder="Por ejemplo, deuda" value={q} onChange={e => setQ(e.target.value)} />
    <div className="terminos">{ids.map(i => <Que key={i} id={i} />)}</div>{!ids.length && <p>No hay ningún concepto con esa palabra.</p>}
    <p className="nota">El juego simplifica la realidad: no maneja IVA ni cuentas por cobrar o por pagar, y los impuestos son aproximados.</p></>
}

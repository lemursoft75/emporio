import * as CA from '../motor/campana'
import type { Avance, Mision } from '../motor/campana'
import type { Estado } from '../motor/motor'
import { ciudadId } from '../motor/motor'
import { GLOSARIO } from '../motor/estudio'
import { Que } from './Estudio'
import oficina from '../final/oficina.webp?inline'

export const Estrella = ({ si, s = 22 }: { si: boolean; s?: number }) => <svg className={'estrella' + (si ? ' si' : '')} width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z" strokeWidth="1.8" strokeLinejoin="round" /></svg>
const Estrellas = ({ e, s }: { e?: readonly boolean[]; s?: number }) => <span className="estrellas" role="img" aria-label={`${CA.contar(e)} de 3 estrellas`}>{[0, 1, 2].map(i => <Estrella key={i} si={!!e?.[i]} s={s} />)}</span>
const premios = (m: Mision) => ['Cumple la misión', `Termínala en ${m.pronto} meses o menos`, m.reto]

/** Lista para elegir misión en la pantalla de inicio. */
export function ElegirMision({ avance, valor, elegir }: { avance: Avance; valor: string; elegir: (id: string) => void }) {
  return <>{([1, 2, 3] as const).map(cap => <fieldset key={cap}><legend>Capítulo {cap}: {CA.CAPITULOS[cap]}</legend>{CA.CAMPANA.map((m, i) => { if (m.cap !== cap) return null; const si = CA.abierta(avance, i); return <label key={m.id} className={'ciudad' + (si ? '' : ' cerrada')}><input id={'mi-' + m.id} type="radio" name="mision" disabled={!si} checked={valor === m.id} onChange={() => elegir(m.id)} /><span><b>{i + 1}. {m.nombre}</b><em>{ciudadId(m.ciudad).nombre}, {m.limite} meses</em>
    {si ? <><small>{m.meta}</small><small>Practicas: <b>{GLOSARIO[m.tema].nombre.toLowerCase()}</b></small><Estrellas e={avance[m.id]} /></> : <small>Se abre al cumplir «{CA.CAMPANA[i - 1].nombre}».</small>}</span></label> })}</fieldset>)}
    <p className="nota">La campaña se guarda aparte: tu partida libre no se toca. Llevas {CA.CAMPANA.reduce((a, m) => a + CA.contar(avance[m.id]), 0)} de {CA.CAMPANA.length * 3} estrellas.</p></>
}
const Premios = ({ m, e }: { m: Mision; e?: readonly boolean[] }) => <ul className="premios">{premios(m).map((t, i) => <li key={t}><Estrella si={!!e?.[i]} /><span>{t}</span></li>)}</ul>
export function Encargo({ g, empezar }: { g: Estado; empezar: () => void }) {
  const m = CA.misionDe(g)!
  return <div className="velo"><div className="copia" role="dialog" aria-modal="true" aria-labelledby="t-enc"><h2 id="t-enc">{m.nombre}</h2><p>{m.historia}</p><p><b>Tu meta:</b> {m.meta} Tienes {m.limite} meses.</p><p><b>Vas a practicar:</b> <Que id={m.tema} /></p><Premios m={m} /><button className="principal" autoFocus onClick={empezar}>Aceptar la misión</button></div></div>
}
export function PanelMision({ g }: { g: Estado }) {
  const m = CA.misionDe(g)!, mes = Math.floor(g.dia / 30)
  return <><h2>{m.nombre}</h2><p>{m.historia}</p>
    <h3>Metas</h3><ol className="obj">{m.metas(g).map(q => <li key={q.txt} className={q.ok ? 'hecho' : ''}>{q.txt}: <b>{q.va}</b></li>)}</ol>
    <p>{mes === 0 ? `Tienes ${m.limite} meses.` : `Han pasado ${mes} de ${m.limite} meses.`}</p>
    <p>Practicas: <Que id={m.tema} /></p><h3>Estrellas</h3><Premios m={m} /><details><summary>Ver una pista</summary><p>{m.pista}</p></details></>
}
export const pendiente = (g: Estado) => { const q = CA.misionDe(g)!.metas(g).find(x => !x.ok); return q ? `${q.txt}: ${q.va}` : 'Meta cumplida' }
export function Resultado({ g, avance, otra, reporte, menu }: { g: Estado; avance: Avance; otra: (id: string) => void; reporte: () => void; menu: () => void }) {
  const m = CA.misionDe(g)!, e = g.mision!, bien = e.fin === 'bien', sig = CA.CAMPANA[CA.CAMPANA.indexOf(m) + 1], n = CA.contar(e.estrellas), t = Math.ceil(g.dia / 30)
  return <div className="velo"><div className="copia" role="dialog" aria-modal="true" aria-labelledby="t-res">{bien && !sig && <img className="final" src={oficina} alt="El director general sonríe en su oficina, con la ciudad al atardecer detrás" />}<h2 id="t-res">{bien ? sig ? '¡Misión cumplida!' : '¡Terminaste la campaña!' : 'No se logró'}</h2>
    {bien ? <><Estrellas e={e.estrellas} s={46} /><p>{m.final}</p><p>Lo hiciste en {t === 1 ? '1 mes' : `${t} meses`}.</p><Premios m={m} e={e.estrellas} /><p className="tuyo"><b>Lo que aprendiste.</b> {m.leccion(g)} <Que id={m.tema}>Repasa el concepto</Que></p>{sig?.cap !== m.cap && <p><b>Terminaste el capítulo {m.cap}: {CA.CAPITULOS[m.cap]}.</b>{!sig && ` Juntaste ${CA.CAMPANA.reduce((a, q) => a + CA.contar(q.id === m.id ? (avance[m.id] ?? []).map((x, i) => x || !!e.estrellas?.[i]).concat(avance[m.id] ? [] : e.estrellas ?? []) : avance[q.id]), 0)} de ${CA.CAMPANA.length * 3} estrellas.`}</p>}</> : <><p>{e.motivo}</p><p><b>Pista:</b> {m.pista}</p></>}
    {bien && sig && <button className="principal" onClick={() => otra(sig.id)}>Siguiente: {sig.nombre}</button>}
    <button className={bien && sig ? '' : 'principal'} onClick={() => otra(m.id)}>{!bien ? 'Intentar otra vez' : n < 3 ? 'Repetir por las estrellas que faltan' : 'Jugarla otra vez'}</button>
    <button onClick={reporte}>Hacer reporte en PDF</button>
    <button onClick={menu}>Ir al menú</button></div></div>
}

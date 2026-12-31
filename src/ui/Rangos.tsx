import { useState } from 'react'
import type { Estado } from '../motor/motor'
import { RANGOS, RECORDS, patrimonioReal, rangoDe, superar, type Records } from '../motor/rangos'
import { cargarRecords, corta } from './util'

const millones = (v: number) => `$${(v / 1e6).toLocaleString('es-MX')} millones`
export const Marcas = ({ r }: { r: Records }) => <ul className="mejores">{RECORDS.filter(q => r[q.id]).map(q => <li key={q.id}><span>{q.txt}<small>{r[q.id]!.quien}</small></span><b>{q.id === 'patrimonio' || q.id === 'mes' ? corta(r[q.id]!.v) : r[q.id]!.v}</b></li>)}</ul>
export function Rango({ g }: { g: Estado }) {
  const v = patrimonioReal(g), n = g.rango ?? rangoDe(v), sig = RANGOS[n + 1], [r] = useState(cargarRecords)
  return <><h3>Tu rango: {RANGOS[n].nombre}</h3>
    {sig ? <><div className="avance" role="progressbar" aria-label={`Avance a ${sig.nombre}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.max(0, Math.min(1, v / sig.desde)) * 100)}><i style={{ width: `${Math.max(0, Math.min(1, v / sig.desde)) * 100}%` }} /></div><p>Llevas {corta(v)} de {millones(sig.desde)} para ser <b>{sig.nombre}</b>.</p></> : <p>Es el rango más alto. Tu patrimonio es de {corta(v)}.</p>}
    <ol className="rangos">{RANGOS.map((q, i) => <li key={q.nombre} className={i <= n ? 'hecho' : ''} aria-current={i === n || undefined}>{q.nombre}<span>{i ? millones(q.desde) : 'Al empezar'}</span></li>)}</ol>
    <p className="nota">Cuenta tu patrimonio sin la inflación. No tiene límite de tiempo: llega lo más lejos que puedas.</p>
    <h3>Tus récords</h3><Marcas r={superar(r, g)} /><p className="nota">Se guardan en este dispositivo aunque elimines la partida.</p></>
}
/** Lo que sigue después de cumplir todos los objetivos. */
export const metaLibre = (g: Estado) => { const s = RANGOS[(g.rango ?? 0) + 1]; return s ? `Llega a ${millones(s.desde)} y sé ${s.nombre}` : `Eres ${RANGOS.at(-1)!.nombre}. Supera tu récord` }

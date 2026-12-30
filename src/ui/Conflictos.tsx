import { useState } from 'react'
import * as C from '../motor/conflictos'
import type { Caso } from '../motor/conflictos'
import * as M from '../motor/motor'
import type { Estado } from '../motor/motor'
import * as R from '../motor/rh'
import { pct } from './util'

const VECES = (p: number) => `Funciona ${Math.round(p * 10)} de cada 10 veces.`
function Persona({ g, id }: { g: Estado; id?: number }) {
  const q = g.rh.gente.find(x => x.id === id); if (!q) return null
  const n = R.actas(g, q), m = Math.floor((g.dia - q.desde) / 30)
  return <li><b>{q.nombre}</b><span>Habilidad {Math.round(q.hab)}, {m < 12 ? `${m} ${m === 1 ? 'mes' : 'meses'}` : `${Math.floor(m / 12)} ${m < 24 ? 'año' : 'años'}`} contigo{(q.inc ?? 0) > 1 && `, ${q.inc} incidentes`}{n > 0 && `, ${n} ${n === 1 ? 'acta' : 'actas'}`}</span></li>
}
export function VerCaso({ g, c, hecho }: { g: Estado; c: Caso; hecho: (t: string) => void }) {
  const queda = C.PLAZO - (g.dia - c.dia)
  return <><h3>{C.TITULO[c.tipo]}</h3><p>{c.txt}</p>
    {c.tipo !== 'abandono' && <ul className="quienes"><Persona g={g} id={c.a} /><Persona g={g} id={c.b} /></ul>}
    <div className="opciones">{C.opciones(g, c).map(o => <button key={o.id} className={o.peligro ? 'borrar' : ''} disabled={!!o.no} onClick={() => hecho(C.decidir(g, c, o.id) ?? 'Ya no hizo falta: la situación cambió.')}><b>{o.nombre}</b><small>{o.no ?? o.efecto}{!o.no && o.prob !== undefined && ` ${VECES(o.prob)}`}</small></button>)}</div>
    <p className="nota">{queda <= 1 ? 'Es el último día para decidir.' : `Tienes ${queda} días para decidir.`} Después cuenta como dejarlo pasar.</p></>
}
/** Aviso con el juego en pausa: solo sale cuando nadie más puede atenderlo. */
export function Conflicto({ g, cambio, seguir }: { g: Estado; cambio: () => void; seguir: () => void }) {
  const [c, setC] = useState(() => g.rh.casos[0]), [res, setRes] = useState<{ t: string; antes: number } | null>(null), e = c && C.empresaDe(g, c)
  if (!c) return null
  const antes = Math.round(g.rh.clima), ahora = Math.round(g.rh.clima), otro = g.rh.casos.find(x => x.id !== c.id)
  return <div className="velo"><div className="consejos" role="dialog" aria-modal="true" aria-labelledby="t-conf"><h2 id="t-conf">{e?.nombre ?? 'Personal'}</h2><p className="nota">{M.fecha(g.dia)}. El juego está en pausa.</p>
    <section>{res ? <><p role="status">{res.t}</p><p>Clima laboral: <b className={ahora < res.antes ? 'mal' : ahora > res.antes ? 'bien' : ''}>{ahora === res.antes ? `sigue en ${ahora}` : `de ${res.antes} a ${ahora}`}</b></p></> : <VerCaso g={g} c={c} hecho={t => { setRes({ t, antes }); cambio() }} />}</section>
    {res ? <>{otro && <button className="todo" onClick={() => { setC(otro); setRes(null) }}>Ver otro conflicto</button>}<button className="principal" onClick={seguir}>Seguir jugando</button></> : <button className="todo" onClick={seguir}>Decidir después</button>}</div></div>
}
export function Conflictos({ g, cambio, aviso }: { g: Estado; cambio: () => void; aviso: (t: string) => void }) {
  const r = g.rh, ano = r.resueltos.filter(x => x.dia > g.dia - 360), bien = ano.filter(x => x.ok).length, tensos = r.gente.filter(q => (q.tenso ?? 0) > g.dia).length, faltan = r.gente.filter(q => R.ausente(g, q))
  const sin = g.emp.filter(e => e.co === 0 && R.enEmpresa(g, e).length > 0 && !C.responsable(g, { id: 0, tipo: 'retardo', emp: e.id, a: -1, dia: 0, txt: '', justo: false }))
  return <>
    {r.casos.length > 0 ? r.casos.map(c => <section className="editor" key={c.id}><VerCaso g={g} c={c} hecho={t => { cambio(); aviso(t) }} /></section>) : <p>No tienes conflictos por atender.</p>}
    <dl><dt>Casos en 12 meses</dt><dd>{ano.length}</dd>{ano.length > 0 && <><dt>Terminaron bien</dt><dd>{pct(bien / ano.length)}</dd></>}<dt>Personas molestas, rinden 10 % menos</dt><dd className={tensos ? 'mal' : ''}>{tensos}</dd><dt>No vinieron hoy</dt><dd className={faltan.length ? 'mal' : ''}>{faltan.length}</dd></dl>
    <h3>Quién los atiende</h3><p className="nota">Primero, quien esté a cargo del local. La insubordinación sube a Comercial si es tienda, o a Operaciones si es taller, fábrica o granja; si no hay nadie ahí, a la dirección regional o a Recursos Humanos. Con más habilidad, resuelven mejor.</p>
    {sin.length > 0 && <p><b>Te llegan a ti los de {sin.length > 4 ? `${sin.length} empresas` : new Intl.ListFormat('es').format(sin.map(e => e.nombre))}</b>, porque no hay nadie más a cargo. Asciende a alguien en Nómina para delegarlos.</p>}
    {r.resueltos.length > 0 && <><h3>Historial</h3><ul className="not">{r.resueltos.slice(0, 15).map((x, i) => <li key={i}><small>{M.fecha(x.dia)}, {C.TITULO[x.tipo].toLowerCase()}</small>{x.txt}<small>Lo atendió {x.quien}</small></li>)}</ul></>}
  </>
}

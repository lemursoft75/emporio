import { Fragment, useEffect, useState } from 'react'
import * as C from '../motor/conflictos'
import type { Caso, Jefe } from '../motor/conflictos'
import * as M from '../motor/motor'
import type { Estado } from '../motor/motor'
import * as R from '../motor/rh'
import { Glifo } from './iconos'
import { PlanesHechos } from './PlanDireccion'
import { pct } from './util'

const VECES = (p: number) => `Funciona ${Math.round(p * 10)} de cada 10 veces.`
type Abre = (q: R.Empleado | R.Ejecutivo) => void
function Persona({ g, id, ficha }: { g: Estado; id?: number; ficha?: Abre }) {
  const q = R.alguien(g, id); if (!q) return null
  const n = R.actas(g, q), m = Math.floor((g.dia - q.desde) / 30)
  return <li><b>{q.nombre}</b><span>Habilidad {Math.round(q.hab)}, {m < 12 ? `${m} ${m === 1 ? 'mes' : 'meses'}` : `${Math.floor(m / 12)} ${m < 24 ? 'año' : 'años'}`} contigo{(q.inc ?? 0) > 1 && `, ${q.inc} incidentes`}{n > 0 && `, ${n} ${n === 1 ? 'acta' : 'actas'}`}</span>{ficha && <button onClick={() => ficha(q)}>Ver ficha</button>}</li>
}
/** Con quién puedes dejar el asunto y qué tan arriesgado es. */
function Delegar({ g, c, hecho }: { g: Estado; c: Caso; hecho: (t: string, j?: Jefe) => void }) {
  const l = C.delegados(g, c).slice(0, 2), alta = C.estrategico(g, c)
  if (c.tipo === 'directores') return <p className="nota">Entre direcciones solo decides tú: nadie más está por encima de las dos.</p>
  if (!l.length) return <p className="nota">{alta ? 'Es un tema estratégico: lo puedes delegar cuando tengas una gerencia o dirección de esa área.' : c.ger ? 'Aquí no hay a quién delegarle: contrata a alguien para esa gerencia o crea una jefatura en Organigrama.' : `Aquí no hay a quién delegarle: ${g.emp.find(e => e.id === c.emp)?.tipo === 'oficina' ? 'contrata la Gerencia de Mantenimiento o crea la jefatura de Personal' : 'asciende a un supervisor en Nómina o crea una jefatura'} en Organigrama.${R.ejes(g).length ? ' Las gerencias y direcciones solo ven temas estratégicos.' : ''}`}</p>
  return <><h4>Delegarlo</h4><div className="opciones">{l.map(j => { const p = C.acierto(g, c, j), s = Math.round(j.quien.estres ?? 25)
    return <button key={j.cargo + j.nombre} className="delega" onClick={() => { const r = C.delegar(g, c, j); hecho(`${j.nombre} ${r.bien ? 'lo resolvió' : 'no lo manejó bien'}. ${r.t}`, j) }}><b>Delegar a {j.nombre}</b><small>{j.cargo[0].toUpperCase() + j.cargo.slice(1)}, habilidad {Math.round(j.hab)}{s >= 85 ? `, con ${s} % de estrés` : ''}. <b>Riesgo {C.riesgo(p)}</b>: le sale bien {Math.round(p * 10)} de cada 10 veces. Si no, {C.siFalla(c)}.</small></button> })}</div><h4>Resolverlo tú</h4></>
}
export function VerCaso({ g, c, hecho, ficha }: { g: Estado; c: Caso; ficha?: Abre; hecho: (t: string, j?: Jefe) => void }) {
  const queda = C.PLAZO - (g.dia - c.dia), hay = !!C.responsable(g, c)
  return <><h3>{C.titulo(c)}</h3><p>{c.txt}</p>
    {c.tipo !== 'abandono' && c.tipo !== 'demanda' && !C.externo(c) && <ul className="quienes"><Persona g={g} id={c.a} ficha={ficha} /><Persona g={g} id={c.b} ficha={ficha} />{[c.pu, c.pu2].map(p => p && g.rh.ej[p] && <li key={p}><b>{g.rh.ej[p]!.nombre}</b><span>{R.datosPuesto(p).nombre}, habilidad {Math.round(g.rh.ej[p]!.hab)}, estrés {Math.round(g.rh.ej[p]!.estres ?? 25)} %</span>{ficha && <button onClick={() => ficha(g.rh.ej[p]!)}>Ver ficha</button>}</li>)}</ul>}{c.tipo === 'romance' && <p className="nota"><b>{c.evid ? 'Hay evidencia.' : 'No hay evidencia.'}</b> {c.evid ? 'Lo que cuenta es el conflicto de intereses en el trabajo, no su vida privada.' : 'Es solo un rumor.'}</p>}
    <Delegar g={g} c={c} hecho={hecho} />
    <div className="opciones">{C.opciones(g, c).filter(o => o.id !== 'reemplazar').map((o, i, l) => <Fragment key={o.id}>{o.grupo && o.grupo !== l[i - 1]?.grupo && <h5>{o.grupo}</h5>}<button className={o.peligro ? 'borrar' : ''} disabled={!!o.no} onClick={() => hecho(C.decidir(g, c, o.id) ?? 'Ya no hizo falta: la situación cambió.')}><b>{o.nombre}</b><small>{o.no ?? o.efecto}{!o.no && o.prob !== undefined && ` ${VECES(o.prob)}`}</small></button></Fragment>)}</div>
    <p className="nota">{queda <= 1 ? 'Es el último día para decidir.' : `Tienes ${queda} días para decidir.`} {hay ? 'Después lo atiende tu equipo.' : 'Después cuenta como no hacer nada.'}</p></>
}
/** Aviso con el juego en pausa: tú decides si lo resuelves o lo delegas. */
export function Conflicto({ g, cambio, seguir }: { g: Estado; cambio: () => void; seguir: () => void }) {
  const [c, setC] = useState(() => g.rh.casos[0]), [res, setRes] = useState<{ t: string; antes: number; j?: Jefe } | null>(null), e = c && C.empresaDe(g, c)
  // Sin nada que mostrar, el juego sigue: nunca se queda en pausa por una ventana vacía.
  useEffect(() => { if (!c) seguir() }, [c, seguir])
  if (!c) return null
  const antes = Math.round(g.rh.clima), ahora = Math.round(g.rh.clima), otro = g.rh.casos.find(x => x.id !== c.id) ?? g.rh.casos.find(x => x.id === c.id), dificil = g.rh.racha === g.dia
  return <div className="velo"><div className="consejos" role="dialog" aria-modal="true" aria-labelledby="t-conf"><h2 id="t-conf">{e?.nombre ?? 'Personal'}</h2><p className="nota">{M.fecha(g.dia)}. El juego está en pausa.</p>{dificil && !res && g.rh.casos.length > 1 && <p><b>Día difícil: se juntaron {g.rh.casos.length} problemas.</b></p>}
    <section>{res ? <><p role="status">{res.t}</p>{(!C.externo(c) || ahora !== res.antes) && <p>Clima laboral: <b className={ahora < res.antes ? 'mal' : ahora > res.antes ? 'bien' : ''}>{ahora === res.antes ? `sigue en ${ahora}` : `de ${res.antes} a ${ahora}`}</b></p>}{res.j && (res.j.quien.solo ? <p className="nota">{res.j.nombre} resolverá sin preguntarte y solo sabrás de lo que no pueda resolver. Lo cambias en Equipo, Problemas.</p> : g.rh.delega ? <p className="nota">Todo tu equipo resolverá sin preguntarte y solo sabrás de lo que no pueda resolver. Lo cambias en Equipo, Problemas.</p> : <div className="opciones"><button onClick={() => { res.j!.quien.solo = true; cambio() }}><b>Que {res.j.nombre} resuelva sin preguntarme</b><small>Solo te avisa lo que no pueda resolver.</small></button><button onClick={() => { g.rh.delega = true; cambio() }}><b>Que todo mi equipo resuelva sin preguntarme</b><small>Vale para todos los supervisores y jefaturas, también los que contrates después.</small></button></div>)}</> : <VerCaso g={g} c={c} hecho={(t, j) => { setRes({ t, antes, j }); cambio() }} />}</section>
    {res ? <>{otro && <button className="todo" onClick={() => { setC(otro); setRes(null) }}>{otro.id === c.id ? 'Decidir otra vez' : g.rh.casos.length === 1 ? 'Ver el que falta' : `Ver el siguiente, faltan ${g.rh.casos.length}`}</button>}<button className="principal" onClick={seguir}>Seguir jugando</button></> : <button className="todo" onClick={seguir}>Decidir después</button>}</div></div>
}
/** Buzón de la barra superior: parpadea mientras haya problemas sin resolver. */
export function Buzon({ n, abrir }: { n: number; abrir: () => void }) {
  return <button className={'buzon' + (n ? ' lleno' : '')} aria-label={n ? `Buzón: ${n === 1 ? '1 problema' : `${n} problemas`} sin resolver` : 'Buzón sin problemas'} onClick={abrir}><Glifo n="buzon" s={24} />{n > 0 && <i>{n}</i>}</button>
}
export function Conflictos({ g, cambio, aviso, ficha }: { g: Estado; cambio: () => void; aviso: (t: string) => void; ficha?: Abre }) {
  const r = g.rh, ano = r.resueltos.filter(x => x.dia > g.dia - 360), bien = ano.filter(x => x.ok).length, todos = [...r.gente, ...R.auxiliares(g)], tensos = todos.filter(q => (q.tenso ?? 0) > g.dia).length, faltan = todos.filter(q => R.ausente(g, q))
  const mias = g.emp.filter(e => e.co === 0), tuyos = (tipo: C.TipoCaso) => mias.filter(e => (tipo === 'cliente' ? e.tipo === 'tienda' : tipo !== 'retardo' || R.enEmpresa(g, e).length > 0) && !C.responsable(g, { id: 0, tipo, emp: e.id, a: -1, dia: 0, txt: '', justo: false }))
  const areas = ([['Personal', 'retardo'], ['Proveedores', 'proveedor'], ['Equipo descompuesto', 'equipo'], ['Quejas de clientes', 'cliente']] as const).map(([n, t]) => [n, tuyos(t)] as const)
  const confia = [...r.gente, ...R.ejes(g)].filter(x => x.solo)
  return <>
    {r.casos.length > 0 ? r.casos.map(c => <section className="editor" key={c.id}><VerCaso g={g} c={c} ficha={ficha} hecho={t => { cambio(); aviso(t) }} /></section>) : <p>No tienes problemas por atender.</p>}
    <dl><dt>Casos en 12 meses</dt><dd>{ano.length}</dd>{ano.length > 0 && <><dt>Terminaron bien</dt><dd>{pct(bien / ano.length)}</dd></>}<dt>Personas molestas, rinden 10 % menos</dt><dd className={tensos ? 'mal' : ''}>{tensos}</dd><dt>No vinieron hoy</dt><dd className={faltan.length ? 'mal' : ''}>{faltan.length}</dd></dl>
    <h3>A quién delegar</h3><p className="nota">Lo operativo lo puedes delegar a quien supervise el local o a la jefatura del área. En el corporativo, cada problema lo resuelve sin preguntarte la gerencia o dirección a la que reporta esa persona; tú solo decides los conflictos entre direcciones. En tus negocios, gerencias y direcciones solo ven lo estratégico: demandas laborales, reparaciones muy caras y relaciones que involucran a un directivo. Delegar tiene riesgo: entre más habilidad y menos estrés tenga esa persona, mejor le sale. Cada caso le suma estrés.</p>
    <label className="op"><input type="checkbox" checked={!!r.delega} onChange={e => { r.delega = e.target.checked || undefined; cambio() }} /> Delegar siempre, sin preguntarme</label><p className="nota">Lo que tu equipo resuelve queda en el historial, sin avisos. Solo te avisa lo que no pudo resolver. Te sigue tocando lo que nadie de tu equipo puede atender.</p>
    {!r.delega && confia.length > 0 && <div className="lista">{confia.map(x => <div className="reg" key={x.nombre}><span className="g1">{x.nombre}<small className="bloque">Resuelve sin preguntarte</small></span><button onClick={() => { delete x.solo; cambio() }}>Volver a preguntarme</button></div>)}</div>}
    <dl>{areas.map(([n, l]) => <Fragment key={n}><dt>{n}</dt><dd>{!mias.length ? 'Sin empresas' : !l.length ? 'Lo puedes delegar' : l.length === mias.length ? 'Tú' : `Tú, en ${l.length} de ${mias.length}`}</dd></Fragment>)}</dl>
    {areas.some(a => a[1].length) && <p>Para delegar, asciende a un supervisor en Nómina o crea una jefatura en Organigrama.</p>}
    <PlanesHechos g={g} />
    {r.resueltos.length > 0 && <><h3>Historial</h3><ul className="not">{r.resueltos.slice(0, 15).map((x, i) => <li key={i}><small>{M.fecha(x.dia)}, {(x.tit ?? C.TITULO[x.tipo]).toLowerCase()}</small>{x.txt}<small>Lo atendió {x.quien}</small></li>)}</ul></>}
  </>
}

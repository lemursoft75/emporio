import * as CT from '../motor/control'
import * as M from '../motor/motor'
import type { Empresa, Estado } from '../motor/motor'
import * as R from '../motor/rh'
import { p1 } from './Control'
import { corta, plata } from './util'

type Fila = { e: Empresa; i: CT.Acta; q?: CT.Acta }
const Negocio = ({ e, i, q }: Fila) => { const mal = CT.mal(i), caja = !!q && CT.mal(q)
  return <li><div><b>{e.nombre}</b><b className={mal || caja ? 'mal' : 'bien'}>{mal ? 'Fuera de tolerancia' : caja ? 'Falta en caja chica' : 'Bien'}</b></div>
    <p>Faltaron {plata(i.dif)}: {p1(i.pct)} de la venta. Se permite {p1(i.tol)}.{i.tipo === 'rapido' && ' Conteo rápido de lo más valioso.'}</p>
    {q && <p>Caja chica: {q.dif < 1 ? 'cuadró.' : <span className={CT.mal(q) ? 'mal' : ''}>faltaron {plata(q.dif)}.</span>}</p>}
    {i.cobro + (q?.cobro ?? 0) >= 1 && <p>Se cobran {plata(i.cobro + (q?.cobro ?? 0))} al personal.</p>}</li> }

/** Enfoca la ventana, no el botón: así empieza por el resumen aunque la lista sea larga. */
const enfoca = (e: HTMLElement | null) => e?.focus({ preventScroll: true })
/** Lo que salió en el último conteo, con el juego en pausa. */
export function AvisoInventario({ g, control, seguir }: { g: Estado; control: () => void; seguir: () => void }) {
  const l: Fila[] = CT.resultado(g).sort((a, b) => b.i.pct / b.i.tol - a.i.pct / a.i.tol), mal = l.filter(f => CT.mal(f.i) || (f.q && CT.mal(f.q))), bien = l.filter(f => !mal.includes(f))
  const d = g.ctl!.ver!, total = CT.tocaTotal(d) && l.some(f => f.e.sup), falta = l.reduce((t, f) => t + f.i.dif + (f.q?.dif ?? 0), 0), cobro = l.reduce((t, f) => t + f.i.cobro + (f.q?.cobro ?? 0), 0), yo = CT.contralor(g).dueno, solos = mal.filter(f => !R.conMando(g, f.e)).length
  const causa = !mal.length ? '' : g.rh.clima < 50 ? `El clima laboral está en ${Math.round(g.rh.clima)}: con la gente a disgusto se pierde más. Mejorarlo es lo que más ayuda.` : solos ? `${solos === 1 ? 'Un negocio con faltante no tiene' : `${solos} negocios con faltante no tienen`} supervisor que vigile. Asciende a alguien en su nómina.` : yo ? 'Crear la jefatura de Contraloría o la Gerencia de Auditoría ayuda a controlar los faltantes.' : 'Revisa el próximo conteo: si se repite en el mismo negocio, ahí está el problema.'
  const inv = mal.filter(f => CT.mal(f.i)).length, caja = mal.length - inv, n = (k: number) => (k === 1 ? '1 negocio' : `${k} negocios`)
  const dice = !mal.length ? (l.length === 1 ? 'Todo quedó dentro de lo permitido.' : `Los ${l.length} negocios quedaron dentro de lo permitido.`)
    : l.length === 1 ? (inv ? 'El faltante rebasó lo permitido.' : 'La mercancía salió bien, pero faltó dinero en la caja chica.')
    : inv ? `El faltante rebasó lo permitido en ${n(inv)} de ${l.length}.${caja ? ` En ${caja === 1 ? 'otro' : `otros ${caja}`} faltó dinero en la caja chica.` : ''}`
    : `La mercancía salió bien, pero en ${n(caja)} faltó dinero en la caja chica.`
  return <div className="velo"><div className="consejos" tabIndex={-1} ref={enfoca} role="dialog" aria-modal="true" aria-labelledby="t-inv"><h2 id="t-inv">{total ? 'Resultado del inventario total' : 'Resultado del inventario'}</h2>
    <p className="nota">{M.fecha(d)}. {yo ? 'Contaste tú' : `Contó ${l[0]?.i.quien}`}. El juego está en pausa.</p>
    <p className={mal.length ? 'mal' : 'bien'}><b>{dice}</b></p>
    <div className="cifras"><div><b>{corta(falta)}</b><span>faltante</span></div><div><b>{corta(cobro)}</b><span>se cobra al personal</span></div><div><b>{corta(g.ctl!.extra ?? 0)}</b><span>tiempo extra</span></div></div>
    {causa && <p>{causa}</p>}
    {(mal.length > 0 || bien.length <= 4) && <ul className="conteo">{[...mal, ...(bien.length <= 4 ? bien : [])].map(f => <Negocio key={f.e.id} {...f} />)}</ul>}
    {bien.length > 4 && <details className="conteo"><summary>Ver los {bien.length} que salieron bien</summary><ul className="conteo">{bien.map(f => <Negocio key={f.e.id} {...f} />)}</ul></details>}
    <button className="principal" onClick={seguir}>Seguir jugando</button><button className="ancho" onClick={control}>Ver Control en Finanzas</button></div></div>
}

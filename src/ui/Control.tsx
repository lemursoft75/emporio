import * as CT from '../motor/control'
import { CONTROL } from '../motor/datos'
import * as M from '../motor/motor'
import type { Empresa, Estado } from '../motor/motor'
import * as R from '../motor/rh'
import { Que } from './Estudio'
import { plata } from './util'

export const p1 = (v: number) => (v * 100).toFixed(v > 0.1 ? 0 : 2) + ' %'
const TIPO: Record<CT.Revision, string> = { total: 'Inventario total', rapido: 'Inventario rápido', merma: 'Merma del mes', arqueo: 'Arqueo de caja chica' }
const estado = (a?: CT.Acta) => (!a ? <small>Pendiente</small> : <b className={CT.mal(a) ? 'mal' : 'bien'}>{p1(a.pct)}</b>)
const quien = (r: CT.Revisor) => (r.dueno ? 'Tú' : r.nombre)

/** Lo que se revisó en un negocio y cuánto se permite. */
export function ControlEmpresa({ g, e }: { g: Estado; e: Empresa }) {
  if (!CT.seCuenta(e)) return null
  const q = R.enEmpresa(g, e), l = e.ctl?.actas ?? [], r = CT.responsable(g, e), debe = q.reduce((a, x) => a + (x.debe ?? 0), 0), n = CT.ayudan(q.length)
  return <section className="editor"><h3>Inventario y caja chica</h3>
    <dl><dt>Próximo conteo</dt><dd>{M.fecha(CT.proximo(g.dia))}</dd><dt>Ayudan</dt><dd>{n} de {q.length}, {CT.horas(e)} horas</dd><dt>Tiempo extra</dt><dd>{plata(CT.costoExtra(g, e))}</dd><dt>Responde por los faltantes</dt><dd>{r ? r.nombre : 'Tú'}</dd><dt>Faltante permitido</dt><dd>{p1(CT.tolInventario(e))} de la venta</dd><dt>Merma permitida</dt><dd>{p1(CT.tolMerma(e))} de la venta</dd><dt>Fondo de caja chica</dt><dd>{plata(CT.fondo(g, e))}</dd>{debe >= 1 && <><dt>Por descontar al personal</dt><dd>{plata(debe)}</dd></>}</dl>
    {l.length > 0 ? <ul className="not">{l.slice(0, 6).map((a, i) => <li key={i}><small>{M.fecha(a.dia)}, {TIPO[a.tipo].toLowerCase()}</small>{a.tipo === 'arqueo' ? (a.dif < 1 ? 'La caja cuadró.' : `Faltaron ${plata(a.dif)}.`) : <>{a.tipo === 'merma' ? 'Se perdieron' : 'Faltaron'} {plata(a.dif)}, {p1(a.pct)} de la venta. <b className={CT.mal(a) ? 'mal' : 'bien'}>{CT.mal(a) ? 'Fuera de tolerancia' : 'Dentro de tolerancia'}</b>.</>}{a.cobro >= 1 && ` Se cobran ${plata(a.cobro)} al personal.`}{a.eri !== undefined && <small>Exactitud del inventario: {p1(a.eri)}. Contó {a.quien}.</small>}</li>)}</ul> : <p className="nota">Todavía no hay conteos aquí.</p>}
  </section>
}
/** Contraloría de toda la compañía. */
export function Control({ g, cambio }: { g: Estado; cambio: () => void }) {
  const es = g.emp.filter(CT.seCuenta), c = CT.contralor(g), a = CT.auditor(g), debe = g.rh.gente.reduce((t, q) => t + (q.debe ?? 0), 0), extra = es.reduce((t, e) => t + CT.costoExtra(g, e), 0), sup = es.some(e => e.sup)
  return <>
    <dl><dt><Que id="inventarioFisico">Próximo inventario</Que></dt><dd>{M.fecha(CT.proximo(g.dia))}</dd>{sup && <><dt>Total en supermercados</dt><dd>{M.fecha(CT.proximo(g.dia, CT.tocaTotal))}</dd></>}<dt><Que id="arqueo">Próximo arqueo</Que></dt><dd>{M.fecha(CT.proximo(g.dia, CT.tocaArqueo))}</dd><dt>Hace los inventarios</dt><dd>{quien(c)}</dd><dt>Hace los arqueos</dt><dd>{quien(a)}</dd><dt>Tiempo extra por conteo</dt><dd>{plata(extra)}</dd><dt>Por descontar al personal</dt><dd>{plata(debe)}</dd></dl>
    {(c.dueno || a.dueno) && <p className="nota">{c.dueno && a.dueno ? 'Sin Contraloría ni Auditoría' : c.dueno ? 'Sin Contraloría' : 'Sin Auditoría'} te toca a ti, y cada revisión te suma estrés. En Equipo, Organigrama, toca Contraloría: ahí puedes crear su jefatura o la Gerencia de Auditoría.</p>}
    {g.rh.clima < 50 && <p className="mal">Con el clima laboral en {Math.round(g.rh.clima)} se pierde más mercancía y falta más dinero en caja.</p>}
    <h3>Resultados en pantalla</h3>
    <div className="seg" role="group" aria-label="Cuándo mostrar los resultados">{[['Cada mes', false], ['Solo con desviaciones', true]].map(([t, v]) => <button key={t as string} aria-pressed={!!g.ctl?.solo === v} onClick={() => { (g.ctl ??= {}).solo = (v as boolean) || undefined; cambio() }}>{t}</button>)}</div>
    <p className="nota">{g.ctl?.solo ? 'El juego se pausa solo si el inventario, la caja chica o la merma rebasan lo permitido. Lo demás se queda anotado aquí.' : 'El juego se pausa después de cada inventario y al cierre de cada mes para mostrarte cómo salieron.'}</p>
    <h3>Últimos resultados</h3>{es.length ? <div className="ancha"><table className="control"><thead><tr><th>Negocio</th><th>Faltante</th><th>Merma</th><th>Caja</th></tr></thead><tbody>{es.map(e => { const q = CT.ultima(e, 'arqueo'); return <tr key={e.id}><td>{e.nombre}</td><td>{estado(CT.ultima(e, 'total', 'rapido'))}</td><td>{estado(CT.ultima(e, 'merma'))}</td><td>{!q ? <small>Pendiente</small> : <b className={CT.mal(q) ? 'mal' : 'bien'}>{q.dif < 1 ? 'Cuadró' : `−${plata(q.dif)}`}</b>}</td></tr> })}</tbody></table></div> : <p className="nota">Abre un negocio para empezar a contar.</p>}
    <p className="nota">Faltante y merma van como parte de la venta. En rojo, lo que rebasa la tolerancia. Toca el negocio en el mapa para ver el detalle.</p>
    <h3>Quién paga el excedente</h3>
    <label className="op"><input id="cobrar" type="checkbox" checked={!g.ctl?.absorbe} onChange={e => { (g.ctl ??= {}).absorbe = e.target.checked ? undefined : true; cambio() }} /> Cobrar al personal lo que rebase la tolerancia</label>
    <p className="nota">Del faltante, quien responde por el negocio paga {CONTROL.responsable.inventario * 100} % y el resto se reparte entre los demás. De la merma paga {CONTROL.responsable.merma * 100} %. Si respondes tú, tu parte la paga la empresa. Cobrar baja el clima laboral.</p>
    <p className="nota">En el juego nadie debe más de un mes de sueldo y se descuenta hasta {CONTROL.descuento * 100} % cada mes. En la vida real, la Ley Federal del Trabajo limita estos descuentos (artículo 110) y prohíbe las multas (artículo 107): consulta antes de aplicarlos.</p>
  </>
}

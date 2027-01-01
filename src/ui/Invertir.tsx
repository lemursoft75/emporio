import { useState } from 'react'
import * as GU from '../motor/gustos'
import * as M from '../motor/motor'
import type { Estado } from '../motor/motor'
import * as P from '../motor/posada'
import * as RE from '../motor/reinversion'
import { corta, plata } from './util'

const tiempo = (d: number) => { const m = Math.ceil(d / 30); return m >= 24 ? `${Math.round(m / 12)} años` : m === 1 ? '1 mes' : `${m} meses` }
const ACCION = { nueva: 'Invertir', renovar: 'Renovar por', ampliar: 'Ampliar por' }

/** De dónde sale el dinero y qué se deja de ganar. */
function Cuenta({ g, k }: { g: Estado; k: GU.Gusto }) {
  const p = GU.pago(g, k), o = GU.oportunidad(g, k), x = GU.GUSTOS[k]
  return <><dl><dt>Precio</dt><dd>{plata(p.precio)}</dd>{p.ahorro >= 1 && <><dt>Sale de tus ahorros</dt><dd>{plata(p.ahorro)}</dd></>}{p.retiro >= 1 && <><dt>Retiras de la compañía</dt><dd>{plata(p.retiro)}</dd><dt>Impuesto por retirar, 10 %</dt><dd>{plata(p.isr)}</dd></>}{p.otros >= 1 && <><dt>Parte de tus socios</dt><dd>{plata(p.otros)}</dd></>}{x.mes > 0 && <><dt>Mantenerlo cada mes</dt><dd>{plata(x.mes * g.pl)}</dd></>}</dl>
    <p className="hara">Siempre conviene más reinvertir que gastar.{o >= 1000 && ` Dentro de tu compañía, ese dinero dejaría cerca de ${corta(o)} al año.`}</p>
    {GU.ofende(g) && <p className="mal">A tu gente le va a molestar: {g.posada?.hecho === 'nada' ? 'no tuvieron posada ni bono' : 'ganan menos que en otros lugares'}. El clima laboral bajaría.</p>}</>
}

export function Invertir({ g, cambio, aviso }: { g: Estado; cambio: () => void; aviso: (t: string) => void }) {
  const caja = g.co[0].caja, [ve, setVe] = useState<GU.Gusto | null>(null), bienes = GU.bienes(g)
  return <><h3>Reinvertir en tu compañía</h3><p>Hoy tienes {corta(caja)} en caja. Deja siempre un colchón para imprevistos.</p>
    <div className="inversiones">{RE.TODAS.map(k => { const m = RE.MEJORAS[k], p = RE.propuesta(g, k), q = RE.queda(g, k), a = RE.alcance(g, k), b = RE.beneficio(g, k), total = p && b !== null && b > 0 && p.tipo !== 'ampliar' ? p.costo / b : 0
      return <section key={k}><h4>{m.nombre}</h4><p>{m.texto}</p>
        <p className="nota">{q > 0 ? `Vigente: le quedan ${tiempo(q)}.${a < 0.99 ? ` Creciste y ya solo alcanza al ${Math.round(a * 100)} %.` : ''}` : `Dura ${tiempo(m.dias)}.`}{b !== null && b > 0 ? ` Con tus números deja cerca de ${corta(b)} al mes${total ? total > m.dias / 30 ? ': hoy no se paga sola' : ` y se paga en unos ${tiempo(total * 30)}` : ''}.` : k === 'bienestar' ? ' No se mide en ventas: evita renuncias, conflictos y mal servicio.' : ''}</p>
        {p ? <button disabled={caja < p.costo} onClick={() => { if (RE.hacer(g, k)) { cambio(); aviso(`${m.nombre}: listo. Invertiste ${plata(p.costo)}.`) } }}>{ACCION[p.tipo]} {plata(p.costo)}</button> : q <= 0 && <p className="nota">{m.por === 'gente' ? 'Primero contrata a alguien.' : 'Primero abre un negocio.'}</p>}</section> })}</div>
    <h3>Deseos personales</h3><p>Puedes gastar hasta {corta(GU.recursos(g))} en ti: tus ahorros y las utilidades que puedes retirar sin dejar a la compañía en riesgo.</p>
    <div className="inversiones">{GU.TODOS.map(k => { const x = GU.GUSTOS[k], t = GU.espera(g, k), si = GU.alcanza(g, k)
      return <section key={k}><h4>{x.nombre}</h4><p>{x.texto}</p>
        {ve === k && si && !t ? <><Cuenta g={g} k={k} /><div className="fila"><button className="principal" onClick={() => { const r = GU.darse(g, k); setVe(null); cambio(); aviso(r ?? 'Ya no se pudo: cambió la situación.') }}>Sí, gastar</button><button onClick={() => setVe(null)}>Cancelar</button></div></>
          : t > 0 ? <p className="nota">Ya te lo diste. Podrás repetirlo en {tiempo(t)}.</p> : <button disabled={!si} onClick={() => setVe(k)}>{si ? 'Ver cuánto cuesta de verdad' : 'Todavía no te alcanza'}, {corta(GU.precio(g, k))}</button>}</section> })}</div>
    {bienes.length > 0 && <><h3>Tus bienes</h3><p className="nota">Mantenerlos te cuesta {plata(GU.mantener(g))} al mes de tus ahorros.</p><div className="inversiones">{bienes.map(b => <section key={`${b.k}${b.dia}`}><h4>{GU.GUSTOS[b.k].nombre}</h4><p>Te costó {plata(b.costo)} y hoy vale {plata(b.valor)}.</p><button onClick={() => { const v = GU.vender(g, b); cambio(); aviso(`Lo vendiste. Entraron ${plata(v)} a tus ahorros.`) }}>Vender por {plata(GU.alVender(b))}</button></section>)}</div></>}
  </>
}

export function AvisoPosada({ g, cambio, seguir }: { g: Estado; cambio: () => void; seguir: () => void }) {
  const [res, setRes] = useState(''), n = P.invitados(g), caja = g.co[0].caja
  const op: [P.Festejo, string, string][] = [['posada', 'Hacer posada y rifar regalos', 'Cena, música y un regalo por persona. Es lo que más mejora el clima laboral.'], ['bono', 'Dar un bono extra', 'Tres días de sueldo, aparte del aguinaldo. Mejora el clima, pero menos.'], ['nada', 'No hacer nada', 'No gastas, pero el clima laboral baja.']]
  return <div className="velo"><div className="consejos" role="dialog" aria-modal="true" aria-labelledby="t-posada"><h2 id="t-posada">Llegó diciembre</h2><p className="nota">{M.fecha(g.dia)}. El juego está en pausa.</p>
    <section>{res ? <p role="status">{res}</p> : <><p>Tus {n} empleados preguntan si habrá festejo. El aguinaldo ya está cubierto; esto es aparte. Tienes {corta(caja)} en caja.</p>
      {P.cambioClima(g, 'posada') === 0 && <p className="mal">Tu gente sigue molesta por tus relaciones en la empresa: el festejo evita que el clima baje más, pero no lo mejora.</p>}
      <div className="opciones">{op.map(([f, t, d]) => { const k = P.costo(g, f); return <button key={f} disabled={k > 0 && caja < k} onClick={() => { setRes(P.festejar(g, f) ?? 'Ya no se pudo: cambió la situación.'); cambio() }}><b>{t}{k ? `, ${plata(k)}` : ''}</b><small>{k > 0 && caja < k ? 'No te alcanza en caja.' : d}</small></button> })}</div></>}</section>
    {res && <button className="principal" autoFocus onClick={seguir}>Seguir jugando</button>}</div></div>
}

export function AvisoGusto({ g, k, cambio, invertir, seguir }: { g: Estado; k: GU.Gusto; cambio: () => void; invertir: () => void; seguir: () => void }) {
  const [res, setRes] = useState(''), x = GU.GUSTOS[k]
  return <div className="velo"><div className="consejos" role="dialog" aria-modal="true" aria-labelledby="t-gusto"><h2 id="t-gusto">Ya te alcanza para {x.un}</h2><p className="nota">{M.fecha(g.dia)}. El juego está en pausa.</p>
    <section>{res ? <p role="status">{res}</p> : <><p>{x.texto}</p><Cuenta g={g} k={k} /><div className="opciones"><button onClick={invertir}><b>Ver en qué reinvertir</b><small>Capacitación, tecnología y otras mejoras para tu compañía.</small></button><button disabled={!GU.alcanza(g, k)} onClick={() => { setRes(GU.darse(g, k) ?? 'Ya no se pudo: cambió la situación.'); cambio() }}><b>Darme el gusto</b><small>Te baja el estrés, pero ese dinero deja de trabajar.</small></button></div></>}</section>
    <button className={res ? 'principal' : 'todo'} onClick={seguir}>{res ? 'Seguir jugando' : 'Ahora no'}</button></div></div>
}

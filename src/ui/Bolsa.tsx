import { useState } from 'react'
import * as B from '../motor/bolsa'
import * as COR from '../motor/corporativo'
import * as D from '../motor/datos'
import * as M from '../motor/motor'
import type { Empresa, Estado } from '../motor/motor'
import * as RH from '../motor/rh'
import { corta, pct, plata, precio } from './util'

type P = { g: Estado; cambio: () => void; aviso: (t: string) => void }
const Lista = ({ r }: { r: B.Requisito[] }) => <ul className="reqs">{r.map(q => <li key={q.txt} className={q.ok ? 'si' : ''}>{q.txt}</li>)}</ul>
const parte = (v: number) => Math.round(v * 100) + ' %'

export function Bolsa({ g, cambio, aviso, Linea }: P & { Linea: (p: { v: number[]; que?: string; ver?: (n: number) => string }) => React.ReactNode }) {
  const b = g.bolsa, c = b?.cotiza, caja = g.co[0].caja, z = M.tamano(g, 0, false), tam = { ...z, ok: z.ok || M.cuantas(g, 0) >= D.GRANDE }, [pc, setPc] = useState(0.15), [ask, setAsk] = useState(false), [ve, setVe] = useState(false)
  if (!tam.ok && !COR.oficina(g) && !b?.gobierno && !b?.ruta && !c) return <><h3>Cotizar en Bolsa</h3><p>Para preparar la compañía y vender acciones, primero necesitas tamaño:</p><Lista r={[tam]} /><p className="nota">También puedes combinar: por ejemplo, 5 tiendas y 2 supermercados. Después tendrás que cumplir todos los requisitos de ley.</p></>
  const ruta = b?.ruta ?? null, x = ruta && B.RUTAS[ruta], para = B.paraOfrecer(g), listo = para.every(q => q.ok), o = ruta ? B.oferta(g, pc) : null, gob = B.costoGobierno(g)
  const Figura = ({ r }: { r: B.Ruta }) => { const f = B.RUTAS[r], k = B.costoTransformar(g, r), no = B.paraTransformar(g).some(q => !q.ok)
    return <section className="via"><h4>{f.nombre}</h4><p>{r === 'simple' ? `Menos trámites y costos. Le vendes solo a grandes inversionistas y el público puede tener hasta ${parte(f.tope)}.` : `Le vendes a todo el público, hasta ${parte(f.tope)}, y pagan más por tu compañía. Pide capital contable de 20 millones de UDIS (hoy ${corta(f.udis * B.udi(g))}) y vender al menos ${parte(f.minimo)}.`}</p>
      <dl><dt>Figura legal</dt><dd>{f.figura}</dd><dt>Costo legal</dt><dd>{plata(k)}</dd><dt>Auditoría</dt><dd>{f.meses} meses</dd><dt>Gobierno corporativo al mes</dt><dd>{plata(f.gobierno * g.pl)}</dd></dl>
      <button disabled={no || caja < k} onClick={() => { if (B.transformar(g, r)) { cambio(); setVe(false); aviso(`Empezó la transformación a ${f.figura}.`) } }}>Transformar por {corta(k)}</button></section> }
  return <><h3>Cotizar en Bolsa</h3>
    {c ? <>
      <p>{g.co[0].nombre} cotiza desde el {M.fecha(c.dia)} como {B.RUTAS[c.ruta].nombre.toLowerCase()}. {c.suspendida && <b className="mal">Tus acciones están suspendidas hasta que entregues un reporte limpio.</b>}</p>
      <Linea v={c.hist} que="Precio de la acción" ver={precio} />
      <dl><dt>Precio de la acción</dt><dd>{precio(c.precio)}</dd><dt>Valor de la compañía en Bolsa</dt><dd>{corta(c.precio * c.acciones)}</dd><dt>Juntaste con ofertas</dt><dd>{corta(c.levantado)}</dd><dt>Dividendos pagados al público</dt><dd>{corta(c.pagado)}</dd></dl>
    </> : <p>Vender acciones nuevas trae capital sin deuda. A cambio compartes las ganancias y rindes cuentas cada trimestre.</p>}
    {(c || g.soc.socio) && <p>De la compañía, <b>{parte(B.parteTuya(g))} es tuyo</b>{g.soc.socio && <>, {parte(B.parteSocio(g))} de {g.soc.socio.nombre}</>}{c && <> y {parte(B.partePublico(g))} del público</>}.</p>}

    <h4>1. Oficina corporativa</h4><p className={COR.oficina(g) ? 'nota' : ''}>{COR.oficina(g) ? 'Lista.' : `${RH.pideOficina(g) ? '' : 'Primero necesitas a alguien en una gerencia o dirección. '}Renta un local o compra un terreno en el mapa y elige «Oficina corporativa».`}</p>
    <h4>2. Gobierno corporativo</h4><p>Pagas {plata(gob)} al mes por {B.RUTAS[ruta ?? 'simple'].consejo}. Baja {parte(1 - B.RUTAS[ruta ?? 'simple'].merma)} la merma y el robo interno.</p>
    {b?.gobierno ? <><p>Para que tu próximo reporte trimestral salga limpio:</p><Lista r={B.revision(g)} />{!c && <button onClick={() => { B.gobernar(g, false); cambio() }}>Detener y dejar de pagar</button>}{c && <p className="nota">Mientras cotices no se puede detener.</p>}</>
      : <button disabled={!COR.oficina(g)} onClick={() => { if (B.gobernar(g, true)) { cambio(); aviso('Tu consejo ya sesiona. El primer reporte llega al cierre del trimestre.') } }}>Instalar gobierno corporativo</button>}
    <h4>3. Transformar la sociedad</h4>
    {ruta && x ? <><p>{b!.meses >= x.meses ? `Ya eres ${x.figura}.` : `En proceso: ${x.figura}, ${b!.meses} de ${x.meses} meses auditados.${b!.gobierno ? '' : ' Está detenido: falta tu gobierno corporativo.'}`}</p>
      {ruta === 'simple' && !ve && <button onClick={() => setVe(true)}>Ver la oferta clásica</button>}{ve && ruta === 'simple' && <><p className="nota">Cambiar de figura reinicia los meses de auditoría.{c ? ' Tus acciones siguen operando mientras tanto.' : ''}</p><Figura r="clasica" /></>}
      {ruta === 'clasica' && !c && <button disabled={caja < B.costoTransformar(g, 'simple')} onClick={() => { if (B.transformar(g, 'simple')) { cambio(); aviso('Cambiaste a emisora simplificada.') } }}>Cambiar a simplificada por {corta(B.costoTransformar(g, 'simple'))}</button>}</>
      : <><Lista r={B.paraTransformar(g)} /><p className="nota">También cuenta una combinación, por ejemplo 5 tiendas y 2 supermercados.</p><Figura r="simple" /><Figura r="clasica" /></>}
    {ruta && x && o && <><h4>4. {c ? 'Vender más acciones' : 'Salir a Bolsa'}</h4><Lista r={para} />
      <div className="seg" role="group" aria-label="Parte de la compañía que vendes">{[0.05, 0.1, 0.15, 0.25, ...(ruta === 'clasica' ? [0.35] : [])].map(v => <button key={v} aria-pressed={pc === v} onClick={() => { setPc(v); setAsk(false) }}>{parte(v)}</button>)}</div>
      <dl><dt>Pagarían</dt><dd>{plata(o.bruto)}</dd><dt>Casa de bolsa, abogados y registro</dt><dd>{plata(-o.costo)}</dd><dt>Entra a tu caja</dt><dd className={o.neto > 0 ? '' : 'mal'}>{plata(o.neto)}</dd><dt>Te quedas con</dt><dd>{parte(o.tuya)}</dd></dl>
      {o.no && <p className="mal">{o.no}</p>}
      {ask ? <><p>Vas a vender {parte(pc)} de la compañía. {c ? '' : 'Salir a Bolsa no tiene marcha atrás.'}</p><div className="fila"><button className="principal" onClick={() => { if (B.ofrecer(g, pc)) { cambio(); setAsk(false); aviso(`Entraron ${corta(o.neto)} a tu caja.`) } }}>Sí, vender acciones</button><button onClick={() => setAsk(false)}>Cancelar</button></div></>
        : <button className="principal" disabled={!listo || !!o.no} onClick={() => setAsk(true)}>{c ? 'Vender' : 'Salir a Bolsa con'} {parte(pc)}</button>}</>}
    <p className="nota">Las figuras legales, los 20 millones de UDIS, el 15 % mínimo y los consejeros independientes siguen la ley mexicana y el reglamento de la Bolsa. Los costos, plazos y topes de venta son del juego. No es asesoría legal.</p>
  </>
}

/** De oficina pequeña a corporativo, en el mismo lugar. */
function Ampliar({ g, cambio, aviso }: { g: Estado; cambio: () => void; aviso: (t: string) => void }) {
  const [ask, setAsk] = useState(false), no = COR.faltaEspacio(g), k = COR.costoAmpliar(g), falta = k + M.reservaBanco(g) - g.co[0].caja, mas = COR.genteOficina(false) - COR.genteOficina(true)
  return <div className="editor"><h3>{no ? 'Ya no caben: amplía tu oficina' : 'Ampliar a oficina corporativa'}</h3>
    <p className={no ? 'mal' : ''}>{no ? 'Tu equipo creció y la oficina pequeña ayuda la mitad de lo que debería.' : `Todavía caben. Hará falta con ${D.OFICINA_CHICA.gerencias + 1} gerencias, ${D.OFICINA_CHICA.aux + 1} auxiliares o tu primera dirección.`}</p>
    {ask ? <><p>Pagas {plata(k)} de obra y muebles, y después contratas a {mas} personas más: asistente, limpieza y seguridad.</p><div className="fila"><button className="principal" disabled={falta > 0} onClick={() => { if (COR.ampliar(g)) { cambio(); aviso('Oficina ampliada. Falta contratar a su personal.') } }}>Sí, ampliar</button><button onClick={() => setAsk(false)}>Cancelar</button></div></> : <button className={no ? 'principal' : ''} disabled={falta > 0} onClick={() => setAsk(true)}>Ampliar por {corta(k)}</button>}
    {falta > 0 && <p className="mal">Te faltan {corta(falta)}{M.reservaBanco(g) > 0 && ', contando la reserva que pide tu banco'}.</p>}</div>
}

/** Panel de un centro de distribución o del corporativo. */
export function Apoyo({ g, e, cambio, aviso }: { g: Estado; e: Empresa; cambio: () => void; aviso: (t: string) => void }) {
  const r = RH.rendimiento(g, e), gasto = -(e.hist.at(-1) ?? M.resultado(e.mes))
  if (e.tipo === 'oficina') { const k = COR.apoyo(g); return <><p>{e.chica ? D.OFICINA_CHICA.texto : D.TIPOS.oficina.texto}</p><dl><dt>Trabaja al</dt><dd className={r < 0.8 ? 'mal' : ''}>{pct(r)}</dd><dt>Gasto central</dt><dd>−{parte(D.OFICINA.central * k)}</dd><dt>Carga de tus mandos</dt><dd>−{parte(D.OFICINA.carga * k)}</dd><dt>Merma en tus tiendas</dt><dd>−{parte(D.OFICINA.merma * k)}</dd><dt>Cuesta al mes</dt><dd>{plata(gasto)}</dd></dl>{e.chica && <Ampliar g={g} cambio={cambio} aviso={aviso} />}<p className="nota">Los pasos para cotizar están en Finanzas.</p></> }
  const ts = M.tiendasDe(g, 0), aqui = ts.filter(t => t.ci === e.ci), k = aqui.length ? COR.reparto(g, aqui[0]) : 0, h = g.co[0].hist.slice(-1)[0]
  const ahorro = h ? (h.l.costo * D.CEDIS.precio * D.CEDIS.queda * ts.reduce((a, t) => a + COR.reparto(g, t), 0)) / Math.max(1, ts.length) : 0, cs = g.emp.filter(q => q.co === 0 && q.tipo === 'cedis').length
  return <><p>{D.TIPOS.cedis.texto}</p><dl><dt>Trabaja al</dt><dd className={r < 0.8 ? 'mal' : ''}>{pct(r)}</dd><dt>Surtido de tus tiendas en {M.ciudadId(e.ci).nombre}</dt><dd>{pct(k)}</dd><dt>Descuento por camión completo ahí</dt><dd>{pct(D.CEDIS.precio * k)}</dd><dt>Flete ahí</dt><dd>−{parte(D.CEDIS.flete * k)}</dd><dt>{cs > 1 ? 'Tus centros ahorran' : 'Ahorra'} al mes, cerca de</dt><dd>{plata(ahorro)}</dd><dt>Cuesta al mes</dt><dd>{plata(gasto)}</dd></dl>
    <p className="nota">Un centro surte hasta {D.CEDIS.tiendas} tiendas. A las de otra ciudad les ayuda la mitad. Parte del descuento se va en precios más bajos para tus clientes. También evita parte de los pedidos tarde, incompletos o dañados.</p></>
}

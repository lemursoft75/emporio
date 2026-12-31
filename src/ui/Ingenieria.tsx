import { useEffect, useState } from 'react'
import { P } from '../motor/datos'
import * as D from '../motor/datos'
import * as I from '../motor/industrial'
import * as M from '../motor/motor'
import type { Empresa, Estado } from '../motor/motor'
import { modoBajar, type Bajar } from './Copia'
import { Que, Razones } from './Estudio'
import { corta, num, pct, plata } from './util'

const uno = (v: number) => v.toLocaleString('es-MX', { maximumFractionDigits: 1 }), cent = (v: number) => (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
/** Estudio de una planta: indicadores, cuello de botella, costos, materiales y mejoras. */
export function Ingenieria({ g, e, cambio, aviso }: { g: Estado; e: Empresa; cambio: () => void; aviso: (t: string) => void }) {
  const x = I.lectura(e), [ve, setVe] = useState(false)
  return <section className="ing"><button className="abre" aria-expanded={ve} onClick={() => setVe(!ve)}><span>Ingeniería de la planta</span><small>{x ? `Usa ${pct(x.uso)} de su capacidad. OEE de ${pct(x.oee)}.` : 'Aparece al cerrar su primer mes.'}</small></button>
    {ve && (x ? <Estudio g={g} e={e} x={x} cambio={cambio} aviso={aviso} /> : <><p>Al cerrar el mes verás cuánto produjo la planta, qué la limitó y qué puedes mejorar.</p><Mejoras g={g} e={e} cambio={cambio} aviso={aviso} /></>)}</section>
}
function Estudio({ g, e, x, cambio, aviso }: { g: Estado; e: Empresa; x: I.Lectura; cambio: () => void; aviso: (t: string) => void }) {
  const ms = x.meses, l = I.pareto(x), u = I.unitario(g, e), mat = I.materiales(g, e), n = P[x.producto].nombre.toLowerCase(), evita = u && u.materia + u.proceso, [bajar, setBajar] = useState<Bajar | null>(null)
  useEffect(() => { let vivo = true; modoBajar().then(b => { if (vivo) setBajar(() => b) }); return () => { vivo = false } }, [])
  return <><p className="nota">{ms === 1 ? 'Con un solo mes cerrado: es una primera idea.' : `Con los últimos ${ms} meses cerrados.`} Toca lo subrayado para ver qué significa.</p>
    <h3><Que id="cuello" /></h3><p className="tuyo">{I.cuello(e, x)}</p>
    <h3>Indicadores</h3><Razones l={I.indicadores(e)} />
    {l.length > 0 && <><h3><Que id="pareto">Capacidad que no se usa, por causa</Que></h3><table className="pareto"><thead><tr><th scope="col">Causa</th><th scope="col">Parte</th><th scope="col">Suma</th></tr></thead><tbody>{l.map(c => <tr key={c.causa}><th scope="row">{I.NOMBRE_CAUSA[c.causa]}<i style={{ width: `${Math.max(1, c.parte * 100)}%` }} /></th><td>{pct(c.parte)}</td><td>{pct(c.acumulado)}</td></tr>)}</tbody></table><p className="nota">En total no usa {pct(1 - x.uso)} de su capacidad. La falta de ventas no baja el OEE: es un problema del mercado, no de la planta.</p></>}
    {u && evita !== null && <><h3><Que id="unitario">Costo de hacer una unidad</Que></h3><dl>{u.materia > 0 && <><dt>Materia prima, con su desperdicio</dt><dd>{cent(u.materia)}</dd></>}<dt>Proceso</dt><dd>{cent(u.proceso)}</dd><dt>Su parte de los gastos fijos</dt><dd>{cent(u.fijo)}</dd><dt><b>Total</b></dt><dd><b>{cent(u.total)}</b></dd><dt>Comprarla a un mayorista</dt><dd>{cent(u.comprar)}</dd></dl>
      <p><b><Que id="hacerComprar" />.</b> {u.total <= u.comprar ? `Hacerla te cuesta ${cent(u.comprar - u.total)} menos que comprarla, ya con los gastos fijos.` : evita < u.comprar ? `Ya con los gastos fijos te cuesta ${cent(u.total - u.comprar)} más que comprarla. Mientras tengas la planta conviene seguir, porque cada unidad aporta ${cent(u.comprar - evita)} para pagar esos gastos. A la larga necesita más volumen.` : 'Cuesta más hacerla que comprarla, incluso sin contar los gastos fijos. Revisa el precio de tu materia prima.'}</p></>}
    {mat.length > 0 && <><h3><Que id="mrp">Materia prima que necesita</Que></h3><table className="datos"><thead><tr><th scope="col">Material</th><th scope="col">Por unidad</th><th scope="col">Al día</th><th scope="col">Hay</th><th scope="col">Alcanza</th></tr></thead><tbody>{mat.map(m => <tr key={m.p}><th scope="row">{P[m.p].nombre}</th><td>{m.receta}</td><td>{uno(m.diario)}</td><td>{num(m.hay)}</td><td className={m.dias < 2 ? 'mal' : ''}>{uno(m.dias)} días</td></tr>)}</tbody></table><p className="nota">Para producir {num(x.q / x.ref / x.dias)} unidades de {n} al día. El juego reordena solo y guarda varios días de reserva. ¿Es mucha o poca? Compárala con lo que tarda tu proveedor.</p></>}
    <Mejoras g={g} e={e} cambio={cambio} aviso={aviso} />
    {bajar && <button onClick={() => { bajar(`produccion-${e.id}.csv`, '\ufeff' + I.tabla(e, ','), 'text/csv').then(() => aviso('Listo. Busca el archivo en tus descargas.'), () => aviso('No se pudo guardar el archivo.')) }}>Guardar datos de producción para Excel</button>}
    <p className="nota">Son modelos simplificados: un turno de 8 horas, una línea y tiempos parejos. No simula cada máquina ni la variación de cada pieza.</p></>
}
const TERMINO = { calidad: 'calidadControl', preventivo: 'preventivo', metodos: 'smed' } as const
function Mejoras({ g, e, cambio, aviso }: { g: Estado; e: Empresa; cambio: () => void; aviso: (t: string) => void }) {
  return <><h3><Que id="phva" /></h3><ul className="mejoras">{I.mejorasDe(e).map(m => {
    const q = D.MEJORAS[m], k = I.costoMejora(g, e, m), b = I.beneficio(g, e, m), hay = e.mej?.[m], v = I.comparar(e, m), neto = b === null ? null : q.mensual ? b - k : b
    return <li key={m}><b><Que id={TERMINO[m]}>{q.nombre}</Que></b><p>{q.texto}</p>
      {b !== null && neto !== null && <p className="nota">{b < 1 ? 'Con tus ventas de hoy no te dejaría nada: primero necesitas vender más.' : q.mensual ? `Estimado: ahorra ${plata(b)} y cuesta ${plata(k)} al mes. ${neto > 0 ? `Te deja ${plata(neto)}.` : 'Con el volumen de hoy cuesta más de lo que ahorra.'}` : hay === undefined ? `Estimado: deja ${plata(b)} más al mes. Se paga en ${Math.ceil(k / b)} ${Math.ceil(k / b) === 1 ? 'mes' : 'meses'}.` : `Estimado: deja ${plata(b)} al mes.`}</p>}
      {hay === undefined ? <button disabled={g.co[0].caja < k} onClick={() => { if (I.mejorar(g, e, m)) { cambio(); aviso(`${q.nombre} en marcha. Compara el resultado en unos cuatro meses.`) } }}>Aplicar, {corta(k)}{q.mensual ? ' al mes' : ''}</button>
        : <><p className="bien">{q.mensual ? 'En marcha' : 'Aplicada'} desde el mes {Math.floor(hay / 30) + 1}.</p>{v ? <p><b>Verifica.</b> {v.que}: {v.antes} antes, {v.despues} después.</p> : <p className="nota">Para comparar antes y después hacen falta meses cerrados de cada lado.</p>}{q.mensual && <button onClick={() => { I.dejar(g, e, m); cambio() }}>Dejar de pagarla</button>}</>}</li> })}</ul>
    <p className="nota">Aplica una a la vez. Si cambias varias cosas juntas, no sabrás cuál funcionó.</p></>
}
/** Evaluación económica de una fábrica, antes de construirla. */
export function Proyecto({ g, p, q }: { g: Estado; p: string; q: M.CuentaFabrica }) {
  const [uso, setUso] = useState(0), v = I.evaluar(g, p, q, uso || null), si = v.vpn > 0
  return <><h3>¿Conviene el proyecto?</h3><p>Elige cuánto de su capacidad crees que vas a vender.</p><div className="seg">{[0, 0.5, 0.7, 0.9].map(k => <button key={k} aria-pressed={uso === k} onClick={() => setUso(k)}>{k ? pct(k) : `Estimado, ${pct(v.estimado)}`}</button>)}</div>
    <dl><dt>Inversión, con capital de arranque</dt><dd>{plata(v.inversion)}</dd><dt>Ventas al mes</dt><dd>{plata(v.ventas)}</dd><dt>Dinero que deja al mes</dt><dd className={v.flujo < 0 ? 'mal' : ''}>{plata(v.flujo)}</dd><dt>Se recupera en</dt><dd>{v.meses === null ? 'Nunca' : v.meses > 600 ? 'Más de 50 años' : `${uno(v.meses / 12)} años`}</dd><dt><Que id="vpn">VPN a 10 años</Que></dt><dd className={si ? 'bien' : 'mal'}>{plata(v.vpn)}</dd><dt><Que id="tir">TIR</Que></dt><dd>{v.tir === null ? 'Negativa' : `${pct(v.tir)} anual`}</dd><dt><Que id="equilibrio">Para no perder debe vender</Que></dt><dd>{v.equilibrio > 1 ? 'Más que su capacidad' : `${pct(v.equilibrio)} de su capacidad`}</dd></dl>
    <p><b className={si ? 'bien' : 'mal'}>{si ? 'Conviene con estas ventas.' : 'No conviene con estas ventas.'}</b> El dinero cuesta {pct(v.tasa)} al año y el proyecto {v.tir === null ? 'no recupera la inversión' : `rinde ${pct(v.tir)}`}.</p>
    <p className="nota">Cuenta lo que pones tú y lo prestado, para juzgar el proyecto y no cómo se paga. Supone que a los 10 años la fábrica ya no vale nada. No incluye impuestos, inflación ni lo que ya te deja el taller. El estimado es lo que comprarían los mayoristas de tu ciudad; vender más exige otras plazas o tiendas propias.</p></>
}

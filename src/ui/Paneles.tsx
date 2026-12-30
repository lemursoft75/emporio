import { useState } from 'react'
import * as D from '../motor/datos'
import type { Depto, Tipo } from '../motor/datos'
import * as M from '../motor/motor'
import type { Empresa, Estado, Libro, Unidad } from '../motor/motor'
import { efectos } from '../motor/rh'
import { Glifo, Icono } from './iconos'
import { corta, num, pct, plata, precio } from './util'

const { P } = D
export interface Ctx { g: Estado; cambio: () => void; abrir: (e: Empresa) => void; aviso: (t: string) => void; cerrar: () => void }
const signo = (v: number) => (v < -0.5 ? 'mal' : 'bien')

// ---------- Terreno ----------
export function Terreno({ x, y, ...c }: Ctx & { x: number; y: number }) {
  const { g } = c, t = g.mapa[M.idx(x, y)]
  const tipos = (['tienda', 'fabrica', 'granja'] as Tipo[]).filter(k => M.permitido(g, k, x, y))
  const [tipo, setTipo] = useState<Tipo | undefined>(tipos[0]), [ps, setPs] = useState<string[]>([])
  if (!tipos.length || !tipo || !tipos.includes(tipo)) {
    const n = { agua: M.ciudad(g).borde === 'rio' ? 'Río' : 'Mar', selva: 'Selva', via: 'Calle', edificio: 'Edificio ocupado', parque: 'Parque', puerto: M.ciudad(g).llegada.replace(/^./, l => l.toUpperCase()), lote: 'Terreno', campo: 'Campo' }[t.t]
    return <><h2>{n}</h2><p>{t.t === 'puerto' ? 'Aquí llegan las importaciones. Cuanto más cerca estés, menos pagas de flete.' : 'Aquí no se puede construir. Busca un terreno verde con cartel, o el campo del sur para granjas.'}</p></>
  }
  const lista = tipo === 'granja' ? D.MATERIAS : D.CONSUMO, max = M.MAX_PLANTILLA[tipo], total = M.costoTotal(g, tipo, x, y, ps), caja = g.co[0].caja
  const toca = (p: string) => setPs(ps.includes(p) ? ps.filter(q => q !== p) : max === 1 ? [p] : ps.length < max ? [...ps, p] : [...ps.slice(1), p])
  return <>
    <h2>{t.t === 'campo' ? 'Terreno rural' : 'Terreno en venta'}</h2>
    <div className="cifras"><div><b>{corta(M.precioSuelo(g, x, y))}</b><span>precio del suelo</span></div>{t.t === 'lote' && <div><b>{Math.round(M.transito(x, y) * 100)}</b><span>tránsito de clientes</span></div>}<div><b>{M.dist({ x, y }, M.PUERTO)}</b><span>calles {M.ciudad(g).llegada === 'central de carga' ? 'a la' : 'al'} {M.ciudad(g).llegada}</span></div></div>
    <h3>¿Qué construyes?</h3>
    <div className="seg">{tipos.map(k => <button key={k} aria-pressed={tipo === k} onClick={() => { setTipo(k); setPs([]) }}><Glifo n={k} /> {D.TIPOS[k].nombre}</button>)}</div>
    <p>{D.TIPOS[tipo].texto}</p>
    <h3>{max === 1 ? 'Elige el producto' : `Elige hasta ${max} productos`}</h3>
    <div className="prods">{lista.map(p => <button key={p.id} aria-pressed={ps.includes(p.id)} onClick={() => toca(p.id)}><Icono p={p.id} s={32} /><span>{p.nombre}</span></button>)}</div>
    {tipo === 'fabrica' && ps[0] && <p className="receta">Necesita {Object.keys(P[ps[0]].receta!).map(m => P[m].nombre.toLowerCase()).join(', ')}. Lo importará hasta que tengas una granja.</p>}
    <div className="pie"><button className="principal" disabled={!ps.length || caja < total} onClick={() => {
      const e = M.construir(g, 0, tipo, x, y, ps); if (e) { c.cambio(); c.abrir(e); c.aviso(`${e.nombre} lista. Ya empieza a operar.`) }
    }}>Construir por {corta(total)}</button>{caja < total && <p className="mal">Te faltan {corta(total - caja)}. Puedes pedir un préstamo en Finanzas.</p>}</div>
  </>
}

// ---------- Empresa ----------
export function VistaEmpresa({ e, ...c }: Ctx & { e: Empresa }) {
  const { g } = c, mia = e.co === 0, [i, setI] = useState<number | null>(null), [ask, setAsk] = useState(false)
  const ult = e.hist.at(-1), ls = M.enlaces(e), u = i === null ? null : e.u[i]
  return <>
    <h2>{e.nombre}</h2>
    <p>{mia ? `Mes en curso: ` : `De ${g.co[e.co].nombre}. Mes en curso: `}<b className={signo(M.resultado(e.mes))}>{plata(M.resultado(e.mes))}</b>{ult !== undefined && <> · Mes pasado: <b className={signo(ult)}>{plata(ult)}</b></>}</p>
    <div className="plano">
      <svg viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">{ls.map(([a, b]) => <line key={a + '-' + b} x1={(a % 3) * 100 + 50} y1={((a / 3) | 0) * 100 + 50} x2={(b % 3) * 100 + 50} y2={((b / 3) | 0) * 100 + 50} />)}</svg>
      {e.u.map((v, k) => <Celda key={k} e={e} u={v} k={k} on={i === k} mia={mia} tocar={() => setI(i === k ? null : k)} />)}
    </div>
    {i === null && mia && <p className="nota">Toca una casilla para configurarla. Las casillas vecinas, también en diagonal, se pasan la mercancía solas.</p>}
    {i !== null && !u && mia && <><h3>Añadir departamento, {corta(M.costoDepto(g))}</h3><div className="seg">{D.TIPOS[e.tipo].deptos.map(t => <button key={t} disabled={g.co[0].caja < M.costoDepto(g)} onClick={() => { M.ponerDepto(g, e, i, t); c.cambio() }}><Glifo n={t} /> {D.NOMBRE_DEPTO[t]}</button>)}</div></>}
    {i !== null && u && <Editor key={i} {...c} e={e} i={i} u={u} mia={mia} />}
    {mia && <div className="pie">{ask ? <><p>Recibes {corta(M.valorVenta(g, e))} y la mitad del valor de las existencias.</p><div className="fila"><button className="peligro" onClick={() => { M.venderEmpresa(g, e); c.cambio(); c.cerrar(); c.aviso('Empresa vendida.') }}>Sí, vender</button><button onClick={() => setAsk(false)}>Cancelar</button></div></> : <button onClick={() => setAsk(true)}>Vender empresa</button>}</div>}
  </>
}
function Celda({ e, u, k, on, mia, tocar }: { e: Empresa; u: Unidad | null; k: number; on: boolean; mia: boolean; tocar: () => void }) {
  if (!u) return <button className="celda vacia" aria-pressed={on} disabled={!mia} onClick={tocar} aria-label={`Casilla ${k + 1} vacía`}>{mia && <Glifo n="mas" />}</button>
  const mal = M.problema(e, k), cap = M.capacidad(e.tipo, u), uso = cap ? Math.min(1, u.sal / cap) : 0
  return <button className={`celda ${u.t}`} aria-pressed={on} onClick={tocar}>
    <span className="tit"><Glifo n={u.t} s={15} /> {D.NOMBRE_DEPTO[u.t]}</span>
    {u.p ? <Icono p={u.p} s={34} /> : <Glifo n={u.t} s={30} />}
    <span className="nom">{u.p ? P[u.p].nombre : u.t === 'publicidad' ? corta(u.gasto) + ' al día' : 'Sin producto'}</span>
    {u.p && <i className="barra"><i style={{ width: uso * 100 + '%' }} /></i>}
    {mal && <em aria-label="Tiene un problema"><Glifo n="alerta" s={18} /></em>}
  </button>
}
function Editor({ g, cambio, aviso, e, i, u, mia }: Ctx & { e: Empresa; i: number; u: Unidad; mia: boolean }) {
  const mal = M.problema(e, i), cap = M.capacidad(e.tipo, u), [elige, setElige] = useState(!u.p && u.t !== 'publicidad')
  const opciones = e.tipo === 'granja' ? D.MATERIAS : e.tipo === 'fabrica' && u.t === 'compra' ? D.MATERIAS : D.CONSUMO
  const costo = M.costoNivel(g, u), paso = u.precio >= 100 ? 1 : u.precio >= 10 ? 0.1 : 0.01
  const fija = (v: number) => { u.precio = M.redondear(Math.max(0.01, v)); if (u.modo === 'gerente') u.modo = 'inflacion'; cambio() }
  return <section className="editor">
    <h3>{D.NOMBRE_DEPTO[u.t]}{u.p ? `: ${P[u.p].nombre.toLowerCase()}` : ''} <small>nivel {u.nv}</small></h3>
    {mal && <p className="mal">{mal}</p>}
    {u.p && <dl><dt>Existencias</dt><dd>{num(u.s.q)} uds.</dd><dt>{u.t === 'venta' ? 'Vende' : 'Mueve'} al día</dt><dd>{num(u.sal)} de {num(cap)}</dd>{u.s.q > 0 && <><dt>Costo por unidad</dt><dd>{precio(u.s.b)}</dd><dt>Calidad</dt><dd>{Math.round(u.s.ql)} / 100</dd></>}{u.t === 'venta' && e.tipo === 'tienda' && <><dt>Cuota de mercado</dt><dd>{pct(u.cuota)}</dd><dt>Tu marca</dt><dd>{Math.round(g.co[e.co].marca[u.p] ?? 0)} / 100</dd></>}</dl>}
    {mia && u.t === 'venta' && u.p && <>
      <h4>Precio de venta</h4>
      <div className="fila precio"><button aria-label="Bajar 5 %" onClick={() => fija(Math.min(u.precio * 0.95, u.precio - paso))}>−5 %</button><b>{precio(u.precio)}</b><button aria-label="Subir 5 %" onClick={() => fija(Math.max(u.precio * 1.05, u.precio + paso))}>+5 %</button></div>
      <p className="nota">{e.tipo === 'tienda' ? 'Precio medio en la ciudad' : 'Importarlo cuesta'}: {precio(e.tipo === 'tienda' ? g.mkt[u.p].pm : M.precioImportacion(g, u.p))}.{u.s.q > 0 && ` Tu margen: ${pct((u.precio - u.s.b) / u.precio)}.`}</p>
      <div className="fila"><button onClick={() => { fija(M.precioSugerido(g, e, u)); aviso('Precio sugerido aplicado.') }}>Usar precio sugerido</button></div>
      <label className="op"><input id={`ger-${i}`} type="checkbox" checked={u.modo === 'gerente'} onChange={ev => { u.modo = ev.target.checked ? 'gerente' : 'inflacion'; cambio() }} /> Un gerente ajusta el precio cada 10 días</label>
      {u.modo !== 'gerente' && <label className="op"><input id={`inf-${i}`} type="checkbox" checked={u.modo === 'inflacion'} onChange={ev => { u.modo = ev.target.checked ? 'inflacion' : 'manual'; cambio() }} /> Subir con la inflación cada mes</label>}
      {e.tipo !== 'tienda' && <label className="op"><input id={`int-${i}`} type="checkbox" checked={u.interno} onChange={ev => { u.interno = ev.target.checked; cambio() }} /> No venderle a la competencia</label>}
    </>}
    {mia && u.t === 'compra' && u.p && <><h4>Proveedor</h4><div className="lista">
      <button aria-pressed={u.prov === 'auto'} onClick={() => { u.prov = 'auto'; cambio() }}><span>Automático</span><small>primero lo tuyo, luego lo más conveniente</small></button>
      {M.proveedores(g, e, u.p).slice(0, 6).map(o => { const id = o.e ? o.e.id : 'imp' as const; return <button key={id} aria-pressed={u.prov === id} onClick={() => { u.prov = id; cambio() }}><span>{o.e ? o.e.nombre : 'Importador'}</span><small>{precio(o.precio)} más {precio(o.flete)} de flete · {o.u && !o.u.s.q ? 'sin existencias' : `calidad ${Math.round(o.ql)}`}</small></button> })}
    </div></>}
    {mia && u.t === 'publicidad' && <><h4>Gasto diario</h4><div className="fila precio"><button onClick={() => { u.gasto = Math.max(0, Math.round((u.gasto - 100 * g.pl) / 10) * 10); cambio() }} aria-label="Gastar menos">−</button><b>{plata(u.gasto)}</b><button onClick={() => { u.gasto = Math.min(3000 * M.factorNivel(u.nv) * g.pl, Math.round((u.gasto + 100 * g.pl) / 10) * 10); cambio() }} aria-label="Gastar más">+</button></div><p className="nota">Se reparte entre las Ventas vecinas y construye tu marca poco a poco.</p></>}
    {mia && <div className="fila">
      {u.nv < D.NIVEL_MAX && <button disabled={g.co[0].caja < costo} onClick={() => { M.mejorar(g, e, i); cambio() }}>Mejorar por {corta(costo)}</button>}
      {u.t !== 'publicidad' && <button aria-expanded={elige} onClick={() => setElige(!elige)}>Cambiar producto</button>}
      <button onClick={() => { M.quitarDepto(g, e, i); cambio() }}>Quitar</button>
    </div>}
    {mia && elige && <><p className="nota">Las existencias actuales se liquidan a mitad de costo.</p><div className="prods">{opciones.map(p => <button key={p.id} aria-pressed={u.p === p.id} onClick={() => { M.cambiarProducto(g, e, i, p.id); setElige(false); cambio() }}><Icono p={p.id} s={30} /><span>{p.nombre}</span></button>)}</div></>}
  </section>
}

// ---------- Listas ----------
export function Empresas({ g, abrir }: Ctx) {
  const [co, setCo] = useState(0), es = g.emp.filter(e => e.co === co)
  return <><h2>Empresas</h2><div className="seg">{g.co.map(c => <button key={c.id} aria-pressed={co === c.id} onClick={() => setCo(c.id)}>{c.nombre}</button>)}</div>
    {!es.length && <p>{co ? 'Todavía no ha abierto nada.' : 'Aún no tienes empresas. Vuelve al mapa y toca un terreno verde con cartel.'}</p>}
    <div className="lista">{es.map(e => { const v = e.hist.at(-1) ?? M.resultado(e.mes), mal = !co && e.u.some((_, i) => M.problema(e, i)); return <button key={e.id} onClick={() => abrir(e)}><span className="fila izq"><Glifo n={e.tipo} /><span>{e.nombre}</span>{mal && <span className="mal"><Glifo n="alerta" s={18} /></span>}</span><span className="fila izq mini">{[...new Set(e.u.filter(u => u?.t === (e.tipo === 'tienda' ? 'venta' : 'produccion') && u.p).map(u => u!.p!))].map(p => <Icono key={p} p={p} s={24} />)}<b className={signo(v)}>{corta(v)}</b></span></button> })}</div>
    {!!es.length && <p className="nota">Resultado del último mes cerrado, o del mes en curso si es nueva.</p>}</>
}
export function Mercado({ g }: Ctx) {
  const [p, setP] = useState<string | null>(null)
  return <><h2>Mercado</h2><p>Quién le vende a la ciudad. Toca un producto para ver sus números.</p>
    <p className="claves"><i className="yo" /> {g.co[0].nombre} <i className="el" /> {g.co[1].nombre} <i className="lo" /> Comercio local</p>
    <div className="lista">{D.CONSUMO.map(d => { const m = g.mkt[d.id], on = p === d.id; return <div key={d.id}><button aria-expanded={on} onClick={() => setP(on ? null : d.id)}><Icono p={d.id} s={32} /><span className="cuota"><span>{d.nombre}<b>{pct(m.v[0])}</b></span><i><i className="yo" style={{ width: m.v[0] * 100 + '%' }} /><i className="el" style={{ width: m.v[1] * 100 + '%' }} /></i></span></button>
      {on && <dl><dt>Demanda diaria</dt><dd>{num(M.demanda(g, d.id))} uds.</dd><dt>Precio medio</dt><dd>{precio(m.pm)}</dd><dt>Importarlo hecho</dt><dd>{precio(M.precioImportacion(g, d.id))}</dd><dt>Fabricarlo con insumos importados</dt><dd>{precio(Object.entries(d.receta!).reduce((a, [k, n]) => a + M.precioImportacion(g, k) * n, 0) + d.ref * g.pl * D.COSTO_PROCESO * M.ciudad(g).salarios)}</dd><dt>Se hace con</dt><dd>{Object.entries(d.receta!).map(([k, n]) => `${P[k].nombre.toLowerCase()} (${n})`).join(', ')}</dd></dl>}</div> })}</div></>
}

// ---------- Finanzas ----------
function Linea({ v }: { v: number[] }) {
  if (v.length < 2) return <p className="nota">La gráfica aparece al cerrar el segundo mes.</p>
  const max = Math.max(...v), min = Math.min(0, ...v), y = (n: number) => 96 - ((n - min) / (max - min || 1)) * 88, pts = v.map((n, i) => `${(i / (v.length - 1)) * 320},${y(n)}`).join(' ')
  return <figure><svg viewBox="0 0 320 100" preserveAspectRatio="none" role="img" aria-label="Evolución del patrimonio"><polygon points={`0,${y(0)} ${pts} 320,${y(0)}`} /><polyline points={pts} /></svg><figcaption><span>{corta(v[0])}</span><b>{corta(v.at(-1)!)}</b></figcaption></figure>
}
const Tabla = ({ f }: { f: [string, number, boolean?][] }) => <table><tbody>{f.map(([k, v, t]) => <tr key={k} className={t ? 'total' : ''}><th scope="row">{k}</th><td className={v < -0.5 ? 'mal' : ''}>{plata(v)}</td></tr>)}</tbody></table>
export function Finanzas({ g, cambio, aviso }: Ctx) {
  const c = g.co[0], b = M.balance(g, 0), lim = M.limiteCredito(g, 0), [t, setT] = useState(0), [r, setR] = useState(0)
  const mes = r === 0 ? [] : r === 1 ? c.hist.slice(-1) : c.hist.slice(-12)
  const l: Libro = r === 0 ? c.l : mes.reduce((a, h) => { for (const k in a) a[k as keyof Libro] += h.l[k as keyof Libro]; return a }, { ventas: 0, costo: 0, operacion: 0, ejecutivos: 0, publicidad: 0, depreciacion: 0, interes: 0, impuesto: 0, otros: 0 })
  const s = (k: 'dInv' | 'capex' | 'dDeuda' | 'dCaja') => r === 0 ? { dInv: b.inv - c.invIni, capex: c.capexMes, dDeuda: c.deudaMes, dCaja: c.caja - c.cajaIni }[k] : mes.reduce((a, h) => a + h[k], 0)
  const n = M.neta(l), bruta = l.ventas - l.costo, op = n + l.depreciacion - s('dInv'), monto = Math.round(100_000 * g.pl / 10_000) * 10_000
  return <><h2>Finanzas</h2>
    <Linea v={c.hist.map(h => h.patrimonio)} />
    <div className="cifras"><div><b>{corta(b.patrimonio)}</b><span>patrimonio</span></div><div><b>{corta(b.caja)}</b><span>caja</span></div><div><b>{corta(b.deuda)}</b><span>deuda</span></div></div>
    <h3>Crédito</h3><p>Interés del {pct(M.ciudad(g).interes * efectos(g, 0).interes)} al año. El banco te presta hasta {corta(lim)}.</p>
    <div className="fila"><button disabled={c.deuda >= lim} onClick={() => { const m = M.prestamo(g, 0, monto); cambio(); aviso(`Recibiste ${plata(m)}.`) }}>Pedir {corta(monto)}</button><button disabled={c.deuda < 1 || c.caja < 1} onClick={() => { const m = M.prestamo(g, 0, -monto); cambio(); aviso(`Pagaste ${plata(-m)}.`) }}>Pagar {corta(Math.min(monto, c.deuda || monto))}</button></div>
    <h3>Estados financieros</h3>
    <div className="seg">{['Resultados', 'Balance', 'Flujo de caja'].map((x, i) => <button key={x} aria-pressed={t === i} onClick={() => setT(i)}>{x}</button>)}</div>
    {t !== 1 && <div className="seg chico">{['Este mes', 'Mes pasado', '12 meses'].map((x, i) => <button key={x} aria-pressed={r === i} onClick={() => setR(i)}>{x}</button>)}</div>}
    {t === 0 && <Tabla f={[['Ventas', l.ventas], ['Costo de la mercancía', -l.costo], ['Ganancia bruta', bruta, true], ['Salarios y operación', -l.operacion], ['Sueldos de dirección', -l.ejecutivos], ['Publicidad', -l.publicidad], ['Depreciación', -l.depreciacion], ['Liquidaciones y ventas de activos', l.otros], ['Intereses', -l.interes], ['Impuestos', -l.impuesto], ['Ganancia neta', n, true]]} />}
    {t === 1 && <Tabla f={[['Caja', b.caja], ['Existencias', b.inv], ['Terrenos', b.suelo], ['Edificios y equipo', b.obra], ['Activos', b.activos, true], ['Préstamos', b.deuda], ['Capital aportado', b.capital], ['Ganancias acumuladas', b.retenidas], ['Pasivo y patrimonio', b.deuda + b.capital + b.retenidas, true]]} />}
    {t === 2 && <Tabla f={[['Ganancia neta', n], ['Depreciación', l.depreciacion], ['Cambio en existencias', -s('dInv')], ['Flujo de operación', op, true], ['Inversión neta', -s('capex'), true], ['Préstamos netos', s('dDeuda'), true], ['Cambio en caja', s('dCaja'), true]]} />}
  </>
}
export function Objetivos({ g, salir }: Ctx & { salir: () => void }) {
  return <><h2>Objetivos</h2><ol className="obj">{M.MISIONES.map(m => <li key={m.id} className={g.hechas.includes(m.id) ? 'hecho' : ''}>{m.txt}</li>)}</ol>
    <h3>Noticias</h3><ul className="not">{g.avisos.slice(0, 14).map((a, i) => <li key={i} className={a.tono}><small>{M.fecha(a.dia)}</small>{a.txt}</li>)}</ul>
    <div className="pie"><button onClick={salir}>Guardar y salir al inicio</button></div></>
}
export type { Depto }

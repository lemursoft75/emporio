import * as GU from '../motor/gustos'
import { Fragment, useEffect, useRef, useState } from 'react'
import * as AM from '../motor/amor'
import * as AS from '../motor/ascensos'
import * as SE from '../motor/seleccion'
import * as CP from '../motor/cambios'
import * as COR from '../motor/corporativo'
import { CARGA, esPlanta, nombreOficio } from '../motor/datos'
import * as M from '../motor/motor'
import * as R from '../motor/rh'
import type { Puesto } from '../motor/rh'
import { Glifo } from './iconos'
import { Aspirantes, donde, type Ctx } from './Paneles'
import { Conflictos } from './Conflictos'
import { corta, pct, plata } from './util'
import * as E from '../motor/estres'
import { anotar } from '../motor/bitacora'
import { historial, perfil } from '../motor/perfil'
import { BarraEstres, PanelEstres } from './Estres'
import { Oficina } from './Oficina'
import { Aspira, ComoSeVe, Identidad, Iniciales, Retrato, ventaja } from './Personas'

export function Equipo({ ini, pestana = 0, ...c }: Ctx & { ini?: Puesto; pestana?: number }) {
  const { g, cambio, abrir } = c, r = g.rh, [tab, setTab] = useState(pestana), [sel, setSel] = useState<'dir' | Puesto | null>(() => ini ?? R.pendientes(g)[0] ?? null), regs = r.abiertos.filter(p => p.startsWith('reg:'))
  const es = g.emp.filter(e => e.co === 0), nomina = es.reduce((a, e) => a + R.nominaEmpresa(g, e), 0) + R.nominaDireccion(g), meta = R.climaMeta(g)
  const nodo = (id: Puesto) => { const e = r.ej[id]; return <button key={id} className={'puesto' + (e ? '' : ' vacante')} aria-pressed={sel === id} onClick={() => toca(id)}>{e ? <Retrato n={e.foto} de={e.nombre} img={e.img} s={60} /> : <span className="hueco"><Glifo n="mas" s={24} /></span>}<b>{e ? e.nombre : 'Vacante'}</b><span>{R.datosPuesto(id).corto}</span>{e && <BarraEstres x={e} corta />}</button> }
  // Un puesto ocupado abre la ficha de la persona; uno vacante, lo que necesitas para contratar.
  const abajo = useRef<HTMLDivElement>(null), toco = useRef(false), toca = (id: 'dir' | Puesto) => { const e = id !== 'dir' && r.ej[id]; if (e && c.ficha) return c.ficha(e); toco.current = true; setSel(sel === id ? null : id) }
  useEffect(() => { if (toco.current && sel) abajo.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); toco.current = false }, [sel])
  const ver = (p: Puesto) => { R.crearPuesto(g, p); setSel(p); cambio() }
  const plantas = es.filter(e => esPlanta(e.tipo))
  const grupos = [['Tiendas, a cargo de Operaciones', es.filter(e => e.tipo === 'tienda')], [`Talleres, fábricas y granjas, a cargo de ${R.cubierto(g, 'produccion') ? 'Producción' : 'Operaciones'}`, plantas], ['Centros de distribución, a cargo de Logística', es.filter(e => e.tipo === 'cedis')], ['Oficina, a cargo de Dirección General y Mantenimiento', es.filter(e => e.tipo === 'oficina')]] as const
  return <>
    <h2>Recursos humanos</h2>
    <div className="cifras"><div><b>{R.plantillaTotal(g)}</b><span>personas</span></div><div><b>{corta(nomina)}</b><span>nómina al mes</span></div><div><b>{Math.round(r.clima)}</b><span>clima laboral{Math.abs(meta - r.clima) > 1.5 ? (meta > r.clima ? ', subiendo' : ', bajando') : ' de 100'}</span></div></div>
    <Contrapeso g={g} cambio={cambio} aviso={c.aviso} />
    <MisRelaciones g={g} ficha={c.ficha} />
    <div className="seg">{['Organigrama', 'Nómina', `Problemas${r.casos.length ? ` (${r.casos.length})` : ''}`].map((t, i) => <button key={i} aria-pressed={tab === i} onClick={() => setTab(i)}>{t}</button>)}</div>
    {tab === 2 && <Conflictos {...c} />}
    {tab === 1 && <Nomina {...c} />}
    {tab === 0 && <>
    <Corporativo {...c} />
    {COR.oficina(g) && <Oficina g={g} ficha={c.ficha} />}
    <div className="organigrama">
      <button className="puesto jefe" aria-pressed={sel === 'dir'} onClick={() => toca('dir')}><Retrato n={r.dir.foto} img={r.dir.img} de={r.dir.nombre} s={84} /><b>{r.dir.nombre}</b>{r.dir.nombre !== 'Dirección general' && <span>{R.cargoDueno(g)}</span>}<BarraEstres x={r.dir} corta /></button>
      {r.presi && <div className="regs solo">{nodo('dg')}</div>}
      <div className="ramas">{R.PUESTOS.slice(0, 4).map(p => { const e = r.ej[p.id], ab = r.abiertos.includes(p.id); return <div key={p.id}><button className={'puesto' + (e ? '' : ab ? ' vacante' : ' cerrado')} aria-pressed={sel === p.id} onClick={() => toca(p.id)}>
        {e ? <Retrato n={e.foto} de={e.nombre} img={e.img} s={60} /> : <span className="hueco"><Glifo n={ab ? 'mas' : 'equipo'} s={24} /></span>}<b>{e ? e.nombre : ab ? 'Vacante' : `Con ${R.abreCon(p)}`}</b><span>{p.corto}</span>{e && <BarraEstres x={e} corta />}</button></div> })}</div>
      <h4 className="regt">Direcciones de apoyo</h4><div className="regs">{R.PUESTOS.slice(4).map(p => { const e = r.ej[p.id], ab = r.abiertos.includes(p.id); return <button key={p.id} className={'puesto' + (e ? '' : ab ? ' vacante' : ' cerrado')} aria-pressed={sel === p.id} onClick={() => toca(p.id)}>{e ? <Retrato n={e.foto} de={e.nombre} img={e.img} s={60} /> : <span className="hueco"><Glifo n={ab ? 'mas' : 'equipo'} s={24} /></span>}<b>{e ? e.nombre : ab ? 'Vacante' : `Con ${R.abreCon(p)}`}</b><span>{p.corto}</span>{e && <BarraEstres x={e} corta />}</button> })}</div>
      {regs.length > 0 && <><h4 className="regt">Direcciones regionales</h4><div className="regs">{regs.map(id => { const e = r.ej[id], d = R.datosPuesto(id); return <button key={id} className={'puesto' + (e ? '' : ' vacante')} aria-pressed={sel === id} onClick={() => toca(id)}>{e ? <Retrato n={e.foto} de={e.nombre} img={e.img} s={60} /> : <span className="hueco"><Glifo n="mas" s={24} /></span>}<b>{e ? e.nombre : 'Vacante'}</b><span>{d.corto}</span>{e && <BarraEstres x={e} corta />}</button> })}</div></>}
      {[['Gerencias', 1], ['Jefaturas de área', 2]].map(([t, n]) => { const l = r.creados.filter(p => R.nivel(p) === n); return l.length > 0 && <Fragment key={t}><h4 className="regt">{t}</h4><div className="regs">{l.map(nodo)}</div></Fragment> })}
      {plantas.length > 0 && <><h4 className="regt">Supervisión de producción</h4><div className="regs">{plantas.map(e => { const q = R.enEmpresa(g, e).find(x => x.oficio === 'encargado'); return <button key={e.id} className={'puesto' + (q ? '' : ' vacante')} onClick={() => (q && c.ficha ? c.ficha(q) : abrir(e))}>{q ? <Retrato n={-1} de={q.nombre} img={q.img} s={60} /> : <span className="hueco"><Glifo n="mas" s={24} /></span>}<b>{q ? q.nombre : 'Vacante'}</b><span>{e.nombre}</span>{q && <BarraEstres x={q} corta />}</button> })}</div></>}
    </div>
    <div ref={abajo} />{sel === null && <p className="nota">Toca a una persona para ver toda su ficha, o un puesto vacante para contratar.</p>}
    {sel === 'dir' && <section className="editor"><h3>Tú diriges {g.co[0].nombre}</h3><Identidad {...c} q={r.dir} id="ed-dir" />{r.dir.fijo && <ComoSeVe id="ed-dir" m={R.esMujer(r.dir)} pon={v => { r.dir.gen = v; cambio() }} />}<PanelEstres {...c} q="dir" ver={ver} /><MiSueldo {...c} /></section>}
    {sel && sel !== 'dir' && <Direccion key={sel + !!r.ej[sel]} {...c} p={sel} ver={ver} quitar={() => { R.quitarPuesto(g, sel); setSel(null); cambio() }} />}
    <h3>Política salarial</h3>
    <div className="seg chico">{R.POLITICAS.map(p => <button key={p.v} aria-pressed={r.politica === p.v} onClick={() => { R.ponerPolitica(g, p.v); cambio() }}>{p.n}</button>)}</div>
    <p className="nota">Ofreces {Math.round(r.politica * 100)} % del salario de mercado; hoy pagas {Math.round(R.pagoRelativo(g) * 100)} % en promedio. Subirla mejora a todos; bajarla solo cuenta para quien contrates después. Un buen clima hace rendir al personal y evita renuncias.</p>
    <label className="op"><input id="auto-sueldo" type="checkbox" checked={r.auto} onChange={ev => { r.auto = ev.target.checked; cambio() }} /> Ajustar cada trimestre los sueldos de dirección al tamaño del negocio</label>
    <h3>Personal por empresa</h3>
    {!es.length && <p>Estás tú y nadie más. Cuando abras tu primera tienda podrás contratar.</p>}
    {grupos.map(([t, l]) => l.length > 0 && <div key={t}><h4>{t}</h4><div className="lista">{l.map(e => { const q = R.enEmpresa(g, e), k = R.jefeDe(g, e) ?? R.supervisorDe(g, e), j = r.dueno === e.id ? r.dir.nombre : k?.nombre; return <button key={e.id} onClick={() => abrir(e)}><span className="fila izq"><Iniciales n={j ?? '?'} x={r.dueno === e.id ? r.dir : k} /><span>{e.nombre}<small className="bloque">{donde(g, e) && donde(g, e) + '. '}{j ? `A cargo: ${j}` : 'Sin supervisor'}</small>{k && R.incompleta(g, e) && <small className="bloque mal">{R.jefeDe(g, e) ? 'Falta supervisor' : 'Falta jefe de sucursal'}</small>}</span></span><span className="der"><b className={q.length < R.necesita(g, e) ? 'mal' : ''}>{q.length} de {R.necesita(g, e)}</b><small className="bloque">{corta(R.nominaEmpresa(g, e))} al mes</small></span></button> })}</div></div>)}
    </>}
  </>
}
/** El corporativo no aparece solo: con alguien en una gerencia o dirección ya se puede abrir, y de aquí se llega al mapa. */
function Corporativo({ g, abrir, aviso, lote }: Ctx) {
  const o = COR.oficina(g); if (o) return <button className="ancho" onClick={() => abrir(o)}>Ver {o.nombre} en el mapa</button>
  if (!R.pideOficina(g)) return null
  const ve = () => { M.ir(g, g.sede); const s = g.semilla, l = M.sitio(g, 'oficina', true) ?? M.sitio(g, 'oficina', false); g.semilla = s; if (l) lote?.(l.x, l.y, 'oficina'); else aviso('No hay locales ni terrenos libres en tu ciudad.') }
  return <div className="editor"><h3>Ya puedes abrir tu oficina</h3><p>Renta un local o compra un terreno: ahí trabajarán tus gerencias y direcciones. {COR.cabeChica(g) ? 'Por ahora te basta una pequeña, y la amplías cuando crezcas.' : 'Con tu equipo actual necesitas la corporativa.'} Alivia su carga y baja el gasto central, pero necesita {COR.genteOficina(COR.cabeChica(g))} empleados y se paga cada mes.</p><button className="principal" onClick={ve}>Buscar dónde abrirla</button></div>
}
function MiSueldo({ g, cambio, aviso }: Ctx) {
  const d = g.rh.dir, s = R.sueldoDirector(g), sug = R.sueldoSugerido(g), meta = R.energiaMeta(g, s), soc = g.soc.socio, parte = (1 - (soc?.pct ?? 0)) * M.balance(g, 0).patrimonio, [m, setM] = useState('')
  const pon = (v: number) => { const k = g.bitacora?.d.some(q => q.k === 'sueldo' && Math.floor(q.dia / 30) === Math.floor(g.dia / 30)); d.auto = false; d.sueldo = Math.max(0, Math.min(9_999_999, Math.round(v) || 0)); anotar(g, 'Finanzas', 'sueldo', k ? 0 : s, (_, t) => `Tu sueldo mensual: de ${plata(t)} a ${plata(d.sueldo)}`); cambio() }, aporte = Math.min(d.ahorro, Math.max(0, +m || 0))
  return <>
    <h3>Tu sueldo mensual</h3>
    <div className="fila precio"><button aria-label="Bajar mil pesos" onClick={() => pon(s - 1000)}>−1,000</button><input id="mi-sueldo" className="campo borde monto" inputMode="numeric" aria-label="Sueldo mensual en pesos" value={s} onChange={e => pon(+e.target.value.replace(/\D/g, ''))} /><button aria-label="Subir mil pesos" onClick={() => pon(s + 1000)}>+1,000</button></div>
    <label className="op"><input id="sueldo-auto" type="checkbox" checked={d.auto} onChange={e => { d.sueldo = s; d.auto = e.target.checked; cambio() }} /> Usar siempre el sugerido, hoy {plata(sug)}</label>
    <p className={meta < 60 ? 'mal' : 'nota'}>{meta < 60 ? 'Con este sueldo te vas a desgastar y atenderás peor tu tienda.' : s > sug * 1.5 ? 'Cobras bastante más de lo sugerido: baja la ganancia que revisan socios y banco.' : 'Eres el último en cobrar: si no hay caja, ese día no te pagas.'}</p>
    <dl><dt>Tu energía{Math.abs(meta - d.energia) > 2 ? (meta > d.energia ? ', subiendo' : ', bajando') : ''}</dt><dd className={d.energia < 60 ? 'mal' : ''}>{Math.round(d.energia)} / 100</dd><dt>Recibes ya sin impuestos</dt><dd>{plata(R.netoDueno(g, s, sug))}</dd></dl>
    <h3>Tu patrimonio personal</h3>
    <dl><dt>Ahorros</dt><dd>{plata(d.ahorro)}</dd>{GU.bienes(g).length > 0 && <><dt>Tus bienes</dt><dd>{plata(GU.valorBienes(g))}</dd></>}<dt>Tu parte de la compañía{soc ? `, ${Math.round((1 - soc.pct) * 100)} %` : ''}</dt><dd>{plata(parte)}</dd><dt>Total</dt><dd>{plata(d.ahorro + GU.valorBienes(g) + parte)}</dd></dl>
    <label className="et" htmlFor="aporte">Meter ahorros a la compañía</label>
    <div className="fila junta"><input id="aporte" className="campo borde" inputMode="numeric" placeholder="Monto en pesos" value={m} onChange={e => setM(e.target.value.replace(/\D/g, ''))} /><button disabled={d.ahorro < 1} onClick={() => setM(String(Math.floor(d.ahorro)))}>Todo</button><button disabled={aporte < 1} onClick={() => { const k = R.aportar(g, aporte); setM(''); cambio(); aviso(`Aportaste ${plata(k)} a la compañía.`) }}>Aportar</button></div>
    <p className="nota">{d.ahorro < 1 ? 'Tus ahorros crecen con cada sueldo que cobras.' : soc ? 'Al aportar, tu parte de la compañía crece y la de tu socio baja.' : 'Entra como capital, no como ganancia.'}</p>
  </>
}
/** Datos personales e historial de reportes y actas. */
function Expediente({ g, q, p }: { g: M.Estado; q: R.Empleado | R.Ejecutivo; p?: Puesto }) {
  const x = perfil(g, q, p), l = historial(q), n = l.filter(r => r.acta).length, [todo, setTodo] = useState(false)
  return <><h4>Perfil personal</h4>
    <dl><dt>Edad</dt><dd>{x.edad} años</dd><dt>Estado civil</dt><dd>{x.civil}</dd><dt>Hijos</dt><dd>{x.hijos || 'Sin hijos'}</dd><dt>Educación</dt><dd>{x.educacion}</dd></dl><p className="nota">{ventaja(x.educacion, !!p)}</p>
    <h4>Historial de reportes y actas</h4>
    {!l.length ? <p className="nota">Expediente limpio: sin reportes ni actas.</p> : <><p className="nota">{l.length === 1 ? '1 reporte' : `${l.length} reportes`}, {n === 0 ? 'ninguno con acta' : n === 1 ? '1 con acta' : `${n} con acta`}.</p>
      <ul className="not">{(todo ? l : l.slice(0, 4)).map((r, i) => <li key={i}><small>{M.fecha(r.dia)}</small><b>{r.tit}</b>{r.acta && r.tit !== 'Acta levantada' && <span className="mal"> · {r.susp ? 'Acta y suspensión' : 'Acta'}</span>}{r.txt && <span className="bloque">{r.txt}</span>}{r.res && <span className="bloque">{r.res}</span>}{r.quien && <small>Lo atendió {r.quien}</small>}</li>)}</ul>
      {l.length > 4 && !todo && <button onClick={() => setTodo(true)}>Ver los {l.length} reportes</button>}</>}</>
}
const enLista = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l.at(-1)}`)
/** Después de un no: un favor sube la probabilidad, pero tiene costo en clima y riesgo legal. */
function Insistir({ g, q, fin }: { g: M.Estado; q: AM.Persona; fin: (r: AM.Respuesta | null) => void }) {
  const [con, setCon] = useState<'sueldo' | 'puesto' | null>(null), n = q.nombre.split(' ')[0], a = R.ascensoDe(g, q), p100 = (v: number) => `${Math.round(v * 100)} %`, e = 'id' in q ? g.emp.find(x => x.id === q.emp) : undefined
  const nombre = a === 'encargado' ? nombreOficio('encargado', e?.tipo ?? 'tienda') : a && R.datosPuesto(a).nombre
  return <div className="opina op-acepta"><b>{n} te dijo que no</b><p>{q.favores ? `Ya le insististe ${q.favores.n === 1 ? 'una vez' : `${q.favores.n} veces`}. ` : ''}Puedes dejarlo así, o darle un aumento o un ascenso y volver a preguntar.</p>
    {con ? <><ul><li>{con === 'sueldo' ? `Su sueldo sube de ${plata(q.sueldo)} a ${plata(Math.round((q.sueldo * (1 + AM.AMOR.aumento)) / 50) * 50)}.` : `Pasa a ${nombre}, con el sueldo de ese puesto.`} Se queda con eso aunque diga que no.</li><li>La probabilidad de que diga que sí sube a {p100(AM.probFavor(q))}.</li><li>El clima cae {AM.AMOR.trato} puntos por el favoritismo y queda 6 puntos más bajo durante un año, además de lo que cause su respuesta.</li><li>Ofrecer esto a cambio de una relación es hostigamiento. Si dice que no, puede renunciar ({p100(AM.riesgoFavor(q))}) y seguro te demanda.</li></ul>
      <div className="fila"><button className="peligro" onClick={() => { setCon(null); fin(AM.insistir(g, q, con)) }}>Sí, insistir</button><button onClick={() => setCon(null)}>Cancelar</button></div></>
      : <><div className="fila"><button onClick={() => setCon('sueldo')}>Subirle el sueldo {p100(AM.AMOR.aumento)}</button><button disabled={!a} onClick={() => setCon('puesto')}>Promover{nombre ? ` a ${nombre}` : ''}</button></div>{!a && <p className="nota">No hay un puesto superior vacante para {n}.</p>}</>}</div>
}
/** Mientras pese lo personal, solo la política salarial lo contrarresta. */
function Contrapeso({ g, cambio, aviso }: Pick<Ctx, 'g' | 'cambio' | 'aviso'>) {
  const l = R.conDueno(g), f = R.pesoFavores(g), total = R.pesoDueno(g), mas = R.POLITICAS.filter(p => p.v > g.rh.politica); if (!total) return null
  return <div className="opina op-no"><b>Tus asuntos personales le quitan {total} puntos al clima laboral</b>
    <p>{l.length > 0 && `${l.length > 1 ? 'Tus relaciones' : 'Tu relación'} con ${enLista(l.map(q => q.nombre))}: ${R.pesoAmor(g)}. `}{f > 0 && `Favoritismo: ${f}. `}Mientras pese, Personal no puede mejorar el clima. Solo lo contrarresta subir la política de sueldos.</p>
    {mas.length ? <div className="fila">{mas.map(p => { const x = R.efectoPolitica(g, p.v); return <button key={p.v} onClick={() => { R.ponerPolitica(g, p.v); cambio(); aviso(`Sueldos en «${p.n}»: ${plata(x.costo)} más al mes.`) }}>{p.n}: +{Math.round(x.puntos)} puntos por {plata(x.costo)} al mes</button> })}</div> : <p>Ya pagas la política más alta.</p>}</div>
}
/** El registro de todas las relaciones del dueño, para llevar el control. */
function MisRelaciones({ g, ficha }: Pick<Ctx, 'g' | 'ficha'>) {
  const [ve, setVe] = useState(false), l = AM.registro(g); if (!l.length) return null
  const de = (x: AM.Renglon['estado']) => l.filter(r => r.estado === x), si = de('si'), no = de('no'), fin = de('fin'), suma = si.reduce((a, r) => a + R.pesoDe(r.q!), 0), extra = R.pesoAmor(g) - suma, dia = (d: number) => (d < 0 ? 'sin fecha' : M.fecha(d))
  const cuando = (r: AM.Renglon) => (r.estado === 'si' ? `Desde: ${dia(r.dia)}` : r.estado === 'no' ? `Te dijo que no: ${dia(r.dia)}` : `Inicio: ${dia(r.dia)}. Fin: ${dia(r.fin ?? -1)}`) + (r.n ? `. Le insististe ${r.n === 1 ? 'una vez' : `${r.n} veces`}` : '') + (r.q ? '' : '. Ya no trabaja aquí')
  const fila = (r: AM.Renglon) => { const d = <><span className="fila izq"><Iniciales n={r.nombre} x={r.q} /><span>{r.nombre}<small className="bloque">{r.puesto}</small><small className="bloque">{cuando(r)}</small></span></span>{r.estado === 'si' && <b className="mal">−{R.pesoDe(r.q!)}</b>}</>
    return <div key={r.k}>{r.q ? <button onClick={() => ficha?.(r.q!)}>{d}</button> : <div className="reg">{d}</div>}</div> }
  return <section className="lazos"><button className="ancho" aria-expanded={ve} onClick={() => setVe(!ve)}>{ve ? 'Ocultar tus relaciones' : `Ver tus relaciones: ${si.length} ${si.length === 1 ? 'activa' : 'activas'}`}</button>
    {ve && <><div className="cifras"><div><b>{si.length}</b><span>{si.length === 1 ? 'activa' : 'activas'}</span></div><div><b>{fin.length}</b><span>{fin.length === 1 ? 'terminada' : 'terminadas'}</span></div><div><b>{no.length}</b><span>{no.length === 1 ? 'rechazo' : 'rechazos'}</span></div></div>
      {([['Activas', si], ['Te dijeron que no', no], ['Terminadas', fin]] as const).map(([t, q]) => q.length > 0 && <Fragment key={t}><h4>{t}</h4><div className="lista">{q.map(fila)}</div>{t === 'Activas' && <dl>{extra > 0 && <><dt>Por tener varias a la vez</dt><dd className="mal">−{extra}</dd></>}<dt>Total que pierde el clima laboral</dt><dd className="mal">−{R.pesoAmor(g)}</dd></dl>}</Fragment>)}</>}</section>
}
/** La relación del dueño con alguien del personal: se avisa el riesgo, se confirma y se ve la respuesta. */
function Relacion({ g, q, cambio, aviso }: Pick<Ctx, 'g' | 'cambio' | 'aviso'> & { q: AM.Persona }) {
  const [ask, setAsk] = useState(false), n = q.nombre.split(' ')[0], caro = plata(R.finiquito(g, q)), de10 = (v: number) => `${Math.round(v * 10)} de cada 10 veces`, otras = R.conDueno(g).filter(x => x !== q), cerca = R.pesoDe(q) === 24
  const fin = (r: AM.Respuesta | null) => { setAsk(false); cambio(); if (r) aviso(r.t) }
  if (q.dueno === 'si') return <div className="opina op-acepta" role="status"><b>{n} te dijo que sí. Tienen una relación</b><p>Toda la empresa lo sabe y teme favoritismos. {otras.length ? `Con tus ${otras.length + 1} relaciones, el clima laboral tiende a ${R.pesoAmor(g)} puntos menos.` : `Mientras siga, el clima laboral tiende a ${R.pesoAmor(g)} puntos menos.`}</p>
    {cerca && 'id' in q && <p>Si pasa a un puesto que no dependa directamente de ti, su parte del daño baja a la mitad.</p>}
    {ask ? <><p>Al terminar, el clima se recupera poco a poco. {n} puede renunciar: ocurre {de10(AM.AMOR.rompe)}. Pagarías {caro} de finiquito y podría demandarte.</p><div className="fila"><button className="principal" onClick={() => fin(AM.terminar(g, q))}>Sí, terminar</button><button onClick={() => setAsk(false)}>Cancelar</button></div></>
      : <div className="fila"><button onClick={() => setAsk(true)}>Terminar la relación</button></div>}</div>
  if (AM.puedeInsistir(g, q)) return <Insistir g={g} q={q} fin={fin} />
  if (q.dueno) return <p className="nota">{q.dueno === 'no' ? `${n} te dijo que no. Su trato es solo de trabajo y no puedes volver a preguntarle.` : `Tu relación con ${n} terminó.`}</p>
  if (!AM.puede(g, q)) return null
  return ask ? <div className="opina op-no"><b>¿Iniciar una relación con {n}?</b><p>{cerca ? 'Trabaja directamente para ti' : 'Trabaja en tu empresa'}, así que hay un conflicto de interés.</p>
    <ul><li>Te dirá que sí {de10(AM.AMOR.si)}.</li><li>Si dice que sí, el clima laboral de toda la empresa cae {Math.round(AM.golpe(g))} puntos de golpe y seguirá bajo mientras dure. Con mal clima hay más renuncias, faltantes y conflictos.</li>
      {otras.length > 0 && <li>Ya tienes una relación con {enLista(otras.map(x => x.nombre))}. Cada una más empeora el daño de todas.</li>}<li>Si dice que no, el ambiente queda tenso y puede renunciar, con riesgo de demanda.</li></ul>
    <div className="fila"><button className="peligro" onClick={() => fin(AM.declararse(g, q))}>Sí, decírselo</button><button onClick={() => setAsk(false)}>Cancelar</button></div></div>
    : <div className="fila"><button onClick={() => setAsk(true)}>Iniciar una relación</button></div>
}
/** Elige otro puesto, se ve qué opina la persona y se confirma o no. */
function CambiarPuesto({ g, q, cambio, aviso }: Pick<Ctx, 'g' | 'cambio' | 'aviso'> & { q: R.Empleado }) {
  const [id, setId] = useState(''), l = CP.destinos(g, q), d = l.find(x => x.id === id), o = d && CP.opinion(g, q, d), va = d?.con && CP.suPuesto(g, q), ov = d?.con && va && CP.opinion(g, d.con, va), n = q.nombre.split(' ')[0]; if (!l.length) return null
  const e = g.emp.find(x => x.id === q.emp), quedan = e ? R.enEmpresa(g, e).length - 1 : 0, sinMando = e && R.manda(q) && g.rh.dueno !== e.id, de10 = (v: number) => `${Math.max(1, Math.round(v * 10))} de cada 10 veces`
  return <div className="puestos"><label className="et" htmlFor={`puesto-${q.id}`}>Cambiar de puesto</label>
    <select id={`puesto-${q.id}`} className="campo borde" value={d ? id : ''} onChange={ev => setId(ev.target.value)}><option value="">{CP.lugarDe(g, q)}</option>{[...new Set(l.map(x => x.grupo))].map(t => <optgroup key={t} label={t}>{l.filter(x => x.grupo === t).map(x => <option key={x.id} value={x.id}>{x.nombre}{x.faltan ? ` (${x.faltan === 1 ? 'falta 1' : `faltan ${x.faltan}`})` : x.con ? ` (se cambia con ${x.con.nombre})` : ''}</option>)}</optgroup>)}</select>
    {d && o && <div className={`opina op-${[o.como, ov?.como].includes('no') ? 'no' : [o.como, ov?.como].includes('acepta') ? 'acepta' : 'gusto'}`} role="status"><b>{o.como === 'gusto' ? `${n} quiere el cambio` : o.como === 'acepta' ? `A ${n} no le gusta, pero aceptaría` : `${n} no quiere el cambio`}</b><p>{o.motivo}</p>
      <ul><li>{o.sueldo > q.sueldo ? `Su sueldo sube de ${plata(q.sueldo)} a ${plata(o.sueldo)}.` : `Conserva su sueldo de ${plata(q.sueldo)}.`}</li>
        {o.como === 'gusto' ? <li>Mejora el clima laboral.</li> : <li>Baja el clima laboral y rinde menos unas semanas.</li>}
        {o.como === 'no' && <li>Puede renunciar: ocurre {de10(o.renuncia)}. Pagarías {plata(R.finiquito(g, q))} de finiquito y, si renuncia, hay demanda {de10(o.demanda)}.</li>}
        {e && d.e !== e && !d.con && quedan < R.necesita(g, e) && <li>{e.nombre} se queda con {quedan} de {R.necesita(g, e)} personas.</li>}{sinMando && <li>{e.nombre} se queda sin {q.oficio === 'jefe' ? 'jefe de sucursal' : 'supervisor'}.</li>}</ul>
      {d.con && va && ov && <><b>{ov.como === 'gusto' ? `${d.con.nombre} quiere el cambio` : ov.como === 'acepta' ? `A ${d.con.nombre} no le gusta, pero aceptaría` : `${d.con.nombre} no quiere`}</b><p>Pasaría a {va.ger ? `auxiliar de la ${va.nombre}` : va.nombre}. {ov.motivo}</p>
        <ul><li>{ov.sueldo > d.con.sueldo ? `Su sueldo sube de ${plata(d.con.sueldo)} a ${plata(ov.sueldo)}.` : `Conserva su sueldo de ${plata(d.con.sueldo)}.`}</li><li>{ov.como === 'gusto' ? 'Mejora el clima laboral.' : 'Baja el clima laboral y rinde menos unas semanas.'}</li>{ov.como === 'no' && <li>Puede renunciar: ocurre {de10(ov.renuncia)}. Pagarías {plata(R.finiquito(g, d.con))} de finiquito y, si renuncia, hay demanda {de10(ov.demanda)}.</li>}</ul></>}
      <div className="fila"><button className="principal" onClick={() => { const r = CP.cambiar(g, q, d.id); setId(''); cambio(); aviso(r?.t ?? 'Ese lugar ya no está disponible.') }}>{o.como === 'gusto' && (!ov || ov.como === 'gusto') ? 'Confirmar cambio' : 'Cambiar de todos modos'}</button><button onClick={() => setId('')}>{o.como === 'gusto' ? 'Cancelar' : 'Dejar donde está'}</button></div></div>}</div>
}
const antig = (g: M.Estado, d: number) => { const m = Math.floor((g.dia - d) / 30); return m < 12 ? `${m} ${m === 1 ? 'mes' : 'meses'}` : `${Math.floor(m / 12)} ${m < 24 ? 'año' : 'años'}${m % 12 ? ` y ${m % 12} ${m % 12 === 1 ? 'mes' : 'meses'}` : ''}` }
/** Un renglón del personal: al tocarlo se abre su ficha completa. */
const Fila = ({ q, puesto, estres, ficha }: { q: AM.Persona; puesto: string; estres?: boolean; ficha?: Ctx['ficha'] }) => <div><button onClick={() => ficha?.(q)}><span className="fila izq"><Iniciales n={q.nombre} x={q} /><span>{q.nombre}<small className="bloque">{puesto}</small>{estres && <BarraEstres x={q} />}</span></span><b>{plata(q.sueldo)}</b></button></div>
/** Toda la ficha de una persona: se abre al tocarla en cualquier parte del juego. */
export function Ficha({ q, volver, ver, ...c }: Ctx & { q: AM.Persona; volver: () => void; ver: (p: Puesto) => void }) {
  const { g, cambio, aviso } = c, p = AM.suPuesto(g, q)
  return <><button className="volver" onClick={volver}>‹ Volver</button><h2>{q.nombre}</h2><p>{AM.cargo(g, q)}</p>
    {p ? <Direccion key={p} sola {...c} p={p} ver={ver} quitar={volver} /> : 'id' in q && <DePersonal key={q.id} g={g} q={q} cambio={cambio} aviso={aviso} />}</>
}
/** Quien no es directivo: perfil laboral y personal, historial, y lo que puedes decidir. */
function DePersonal({ g, q, cambio, aviso }: Pick<Ctx, 'g' | 'cambio' | 'aviso'> & { q: R.Empleado }) {
  const [ask, setAsk] = useState(false), e = g.emp.find(x => x.id === q.emp), alto = R.riesgo(g, q), cara = <Relacion key={`r${q.id}`} g={g} q={q} cambio={cambio} aviso={aviso} />, malas = (q.tenso ?? 0) > g.dia
  return <section className="ficha sola"><div className="foto"><Retrato n={-1} de={q.nombre} img={q.img} s={96} /></div><Identidad g={g} q={q} id="retoque" cambio={cambio} aviso={aviso} />
    {q.dueno && cara}
    <h4>Perfil laboral</h4><dl><dt>Sueldo mensual</dt><dd>{plata(q.sueldo)}</dd><dt>Habilidad</dt><dd>{Math.round(q.hab)} / 100</dd>{q.estres !== undefined && <><dt>Estrés</dt><dd className={q.estres >= 85 ? 'mal' : ''}>{Math.round(q.estres)} %</dd></>}<dt>Ánimo</dt><dd className={malas ? 'mal' : ''}>{malas ? 'de malas, rinde 10 % menos' : 'normal'}</dd><dt>En la empresa desde</dt><dd>{M.fecha(q.desde)}</dd><dt>Antigüedad</dt><dd>{antig(g, q.desde)}</dd><dt>Riesgo de que renuncie este mes</dt><dd className={alto > 0.04 ? 'mal' : ''}>{pct(alto)}</dd><dt>Incidentes</dt><dd>{q.inc ?? 0}</dd><dt>Actas en 12 meses</dt><dd className={R.actas(g, q) ? 'mal' : ''}>{R.actas(g, q)} de {R.ACTAS}</dd>{(q.debe ?? 0) > 0 && <><dt>Le falta pagar por faltantes</dt><dd className="mal">{plata(q.debe!)}</dd></>}<dt>Hoy</dt><dd className={R.ausente(g, q) ? 'mal' : ''}>{R.ausente(g, q) ? 'no vino' : 'vino a trabajar'}</dd><dt>Si renuncia pagas</dt><dd>{plata(R.finiquito(g, q))}</dd><dt>Si lo despides pagas</dt><dd className={R.conCausa(g, q) ? '' : 'mal'}>{plata(R.costoDespido(g, q))}</dd></dl>
    <Expediente g={g} q={q} /><Ascensos key={`as${q.id}`} g={g} q={q} cambio={cambio} aviso={aviso} /><CambiarPuesto key={q.emp} g={g} q={q} cambio={cambio} aviso={aviso} />{!q.dueno && cara}
    {ask ? <><p>Despedir a {q.nombre} cuesta {plata(R.costoDespido(g, q))} y baja el clima laboral.{R.conCausa(g, q) && ' Tiene tres actas: no hay indemnización.'}</p><div className="fila"><button className="peligro" onClick={() => { R.despedirEmpleado(g, q); cambio(); aviso(`${q.nombre} ya no trabaja aquí.`) }}>Sí, despedir</button><button onClick={() => setAsk(false)}>Cancelar</button></div></>
      : <div className="fila"><button onClick={() => { E.aumento(g, q, 0.05); cambio() }}>Subir sueldo 5 %</button>{e && R.cabeJefe(g, e) && <button onClick={() => { if (R.nombrarJefe(g, q)) { cambio(); aviso(`${q.nombre} ya es jefe de sucursal de ${e.nombre}.`) } }}>Ascender a jefe de sucursal</button>}{e && !R.manda(q) && R.supervisable(e) && <button onClick={() => { R.ascender(g, q); cambio(); aviso(`${q.nombre} ya supervisa ${e.nombre}.`) }}>Ascender a supervisor</button>}<button onClick={() => setAsk(true)}>Despedir</button></div>}</section>
}
/** Con alguien en Recursos Humanos, las vacantes se cubren solas; aquí se puede apagar. */
export const DeRH = ({ g, cambio }: Pick<Ctx, 'g' | 'cambio'>) => (R.cubierto(g, 'rh') ? <div><label className="op"><input id="cubre-rh" type="checkbox" checked={!g.rh.aMano} onChange={ev => { g.rh.aMano = !ev.target.checked; cambio() }} /> Recursos Humanos cubre las vacantes</label><p className="nota">{g.rh.aMano ? 'Las cubres tú, una por una.' : !SE.alcanza(g) ? 'Por ahora está detenido: en caja debe quedar al menos media nómina mensual.' : `${SE.quien(g)} contrata personal, auxiliares, supervisores, jefaturas y gerencias. Las direcciones las decides tú, y te pide visto bueno para ascender a alguien a gerencia o dirección.`}</p></div> : null)
function Nomina({ g, cambio, aviso, abrir, ficha }: Ctx) {
  const r = g.rh, [f, setF] = useState(0)
  const es = g.emp.filter(e => e.co === 0), bruto = r.gente.reduce((a, p) => a + p.sueldo, 0), lista = r.gente.filter(p => !f || p.emp === f), para = es.find(e => R.aspirantes(g, e).length) ?? es.find(e => R.enEmpresa(g, e).length < R.necesita(g, e)) ?? es[0]
  // La dirección solo sale en la lista completa o en el corporativo; tú, donde trabajas.
  const mandos = !f || COR.oficina(g)?.id === f, yo = !f || r.dueno === f, nadie = !lista.length && !mandos && !yo
  return <>
    <dl><dt>Sueldos del personal</dt><dd>{plata(bruto)}</dd><dt>Prestaciones, 25 %</dt><dd>{plata(bruto * CARGA)}</dd><dt>Dirección{R.auxTotal(g) > 0 && ' y auxiliares'}</dt><dd>{plata(R.nominaDireccion(g))}</dd><dt>Renuncias y despidos en 12 meses</dt><dd>{r.bajas.filter(b => b.dia > g.dia - 360).length}{r.gente.length > 0 && ` (${pct(R.rotacion(g))})`}</dd></dl>
    {R.cubierto(g, 'rh') ? <DeRH g={g} cambio={cambio} /> : <label className="op"><input id="reponer" type="checkbox" checked={r.reponer} onChange={ev => { r.reponer = ev.target.checked; cambio() }} /> Cubrir renuncias automáticamente ({plata(R.costoVacante(g) + R.costoAlta(g))} cada una)</label>}
    {es.length > 1 && <><label className="et" htmlFor="filtro">Ver</label><select id="filtro" className="campo borde" value={f} onChange={ev => setF(+ev.target.value)}><option value={0}>Todas las empresas</option>{es.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}</select></>}
    <h3>Registro de nómina</h3>{(lista.length > 0 || mandos) && R.plantillaTotal(g) > 0 && <p className="nota">Toca a una persona para ver toda su ficha.</p>}
    {nadie && <p>Nadie trabaja aquí todavía.</p>}
    <div className="lista">{yo && <div className="reg"><Iniciales n={r.dir.nombre} x={r.dir} /><span className="g1">{r.dir.nombre}<small className="bloque">{R.cargoDueno(g)}{es.find(e => e.id === r.dueno) ? `, ${es.find(e => e.id === r.dueno)!.tipo === 'tienda' ? 'atiende' : 'trabaja en'} ${es.find(e => e.id === r.dueno)!.nombre}` : ''}</small></span><b>{plata(R.sueldoDirector(g))}</b></div>}
      {mandos && (Object.keys(r.ej) as Puesto[]).map(R.datosPuesto).map(p => r.ej[p.id] && <Fila key={p.id} q={r.ej[p.id]!} puesto={p.nombre} estres ficha={ficha} />)}
      {mandos && R.auxiliares(g).map(x => <Fila key={x.id} q={x} puesto={AM.cargo(g, x)} ficha={ficha} />)}
      {lista.map(p => { const e = es.find(x => x.id === p.emp)!; return <Fila key={p.id} q={p} puesto={`${nombreOficio(p.oficio, e.tipo)}, ${e.nombre}${donde(g, e) ? `, ${donde(g, e)}` : ''}`} estres={R.manda(p)} ficha={ficha} /> })}</div>
    {!r.gente.length && <p>Todavía no tienes empleados: solo estás tú.</p>}
    {para && <><h3>Contratar para {para.nombre}</h3><Aspirantes key={para.id} g={g} cambio={cambio} aviso={aviso} e={para} />{es.length > 1 && <button onClick={() => abrir(para)}>Ver {para.nombre}</button>}</>}
    {r.bajas.length > 0 && <><h3>Quiénes se fueron</h3><ul className="not">{r.bajas.slice(0, 12).map((b, i) => <li key={i}><small>{M.fecha(b.dia)}</small>{b.nombre}: {{ renuncia: 'renuncia', despido: 'despido', abandono: 'se fue sin avisar', causa: 'despido justificado', interes: 'renuncia por conflicto de intereses' }[b.motivo]}, {plata(b.pago)}</li>)}</ul></>}
  </>
}
/** Gerencia y jefatura que se pueden crear debajo de este puesto. */
const Apoyos = ({ g, p, ver }: { g: M.Estado; p: Puesto; ver: (p: Puesto) => void }) => { const l = R.debajo(p).filter(q => !g.rh.ej[q]); return l.length > 0 && g.emp.some(e => e.co === 0) ? <><h4>Delegar en esta área</h4><div className="opciones">{l.map(q => <button key={q} onClick={() => ver(q)}><b>{g.rh.creados.includes(q) ? 'Contratar' : 'Crear'} la {R.datosPuesto(q).nombre}</b><small>{R.datosPuesto(q).texto} Cerca de {plata(R.sueldoMercado(g, q, 55))} al mes.</small></button>)}</div></> : null }
/** De uno a cinco por gerencia, según su carga. */
function Auxiliares({ g, p, cambio, aviso, ficha }: Pick<Ctx, 'g' | 'cambio' | 'aviso' | 'ficha'> & { p: Puesto }) {
  const l = R.auxDe(g, p), e = g.rh.ej[p], caja = g.co[0].caja, n = e ? E.auxIdeal(g, p) : 0, cabe = R.cabeAux(g, p), cs = g.rh.candAux?.[p] ?? []; if (R.nivel(p) !== 1 || (!e && !l.length)) return null
  return <div className="auxs"><h4>Auxiliares <small>{l.length}{e ? ` de ${n} que necesita` : ''}</small></h4>
    {l.length > 0 && <div className="lista">{l.map(q => <Fila key={q.id} q={q} puesto={AM.cargo(g, q)} ficha={ficha} />)}</div>}
    <p className={e && l.length < n ? 'mal' : 'nota'}>{!e ? 'Sin gerente no tienen quién los dirija, pero siguen cobrando.' : l.length < n ? `Con su carga de hoy le ${n - l.length === 1 ? 'falta 1 auxiliar' : `faltan ${n - l.length} auxiliares`}.` : l.length > n ? 'Tiene más de los que necesita: los extra casi no le ayudan.' : 'Tiene los que necesita.'} Cada uno cuesta cerca de {plata(R.costoAux(g))} al mes con prestaciones y le quita alrededor de {pct(E.AUX)} de trabajo; entre más habilidad, más ayuda.</p>
    {cabe && cs.length > 0 && <div className="cands">{cs.map((q, i) => <Aspira key={`${q.hab}-${q.pide}-${i}`} id={`caux-${i}`} g={g} q={q} no={caja < R.costoAlta(g)} cambio={cambio} contratar={() => { if (R.elegirAux(g, p, cs.indexOf(q))) { cambio(); aviso(`${q.nombre} entra como auxiliar. Alta y capacitación: ${plata(R.costoAlta(g))}.`) } }} />)}</div>}
    {cabe && <button disabled={caja < R.costoVacante(g)} onClick={() => { if (R.publicarAux(g, p)) { cambio(); aviso('Llegaron 3 candidatos a auxiliar.') } }}>{cs.length ? 'Buscar otros candidatos' : 'Buscar auxiliar'} por {plata(R.costoVacante(g))}</button>}</div>
}
/** Ascender a alguien de casa: desde una vacante (p) o desde la ficha de la persona (q). */
function Ascensos({ g, p, q, cambio, aviso, listo }: Pick<Ctx, 'g' | 'cambio' | 'aviso'> & { p?: Puesto; q?: AM.Persona; listo?: (p: Puesto) => void }) {
  const [k, setK] = useState(''), todas = p ? AS.paraPuesto(g, p) : q ? AS.paraPersona(g, q) : [], l = todas.slice(0, 6), id = (o: AS.Opcion) => `${o.p}·${'id' in o.q ? o.q.id : ''}·${o.q.nombre}`, x = l.find(o => id(o) === k)
  if (!l.length) return null
  const sup = x && 'id' in x.q && R.manda(x.q) ? x.q : undefined, neg = sup && g.emp.find(e => e.id === sup.emp), antes = x && AM.suPuesto(g, x.q)
  return <div className="ascensos"><h4>{p ? 'Ascender a alguien de tu equipo' : 'Ascender'}</h4>{p && <p className="nota">Ya conoce la empresa, no pagas búsqueda y el clima laboral mejora.</p>}
    <div className="opciones">{l.map(o => <button key={id(o)} aria-pressed={o === x} onClick={() => setK(o === x ? '' : id(o))}><b>{p ? o.q.nombre : `A ${R.datosPuesto(o.p).nombre}`}</b><small>{p ? `${o.cargo}. Habilidad ${Math.round(o.q.hab)}.` : o.crea ? 'El puesto se crea al ascender.' : 'El puesto está vacante.'} {o.sueldo > o.q.sueldo ? `Ganaría ${plata(o.sueldo)} al mes.` : 'Conserva su sueldo.'}</small></button>)}</div>
    {todas.length > l.length && <p className="nota">Son los 6 con más posibilidades. A los demás los asciendes desde su ficha.</p>}
    {x && <div className="opina op-gusto" role="status"><b>¿Ascender a {x.q.nombre} a {R.datosPuesto(x.p).nombre}?</b><ul><li>{x.sueldo > x.q.sueldo ? `Su sueldo sube de ${plata(x.q.sueldo)} a ${plata(x.sueldo)}.` : `Conserva su sueldo de ${plata(x.q.sueldo)}.`}</li><li>Mejora el clima laboral.</li>
      {antes ? <li>La {R.datosPuesto(antes).nombre} queda vacante. Puedes contratar a alguien más{R.nivel(antes) ? ' o eliminar el puesto' : ''}.</li> : neg ? <li>{neg.nombre} se queda sin {sup!.oficio === 'jefe' ? 'jefe de sucursal' : 'supervisor'}.</li> : <li>Su lugar de hoy queda vacante.</li>}</ul>
      <div className="fila"><button className="principal" onClick={() => { const e = AS.subir(g, x.q, x.p), a = x.p; setK(''); cambio(); aviso(e ? `${e.nombre} ya ocupa la ${R.datosPuesto(a).nombre}.` : 'Ese puesto ya no está disponible.'); if (e) listo?.(a) }}>Sí, ascender</button><button onClick={() => setK('')}>Cancelar</button></div></div>}
  </div>
}
function Direccion({ g, cambio, aviso, ficha, p, ver, quitar, sola }: Ctx & { p: Puesto; /** dentro de la ficha, que ya lleva el nombre y el puesto */ sola?: boolean; ver: (p: Puesto) => void; quitar: () => void }) {
  const d = R.datosPuesto(p), r = g.rh, e = r.ej[p], [ask, setAsk] = useState(false), caja = g.co[0].caja
  if (!e && !R.disponible(g, p)) return <section className="editor"><h3>{d.nombre}</h3><p>{d.texto}</p><p>Este puesto se abre con {R.abreCon(d)}. {Number.isFinite(d.desde) && `Hoy tienes ${g.emp.filter(q => q.co === 0).length} empresas.`}</p><Apoyos g={g} p={p} ver={ver} /></section>
  if (!e) return <section className="editor"><h3>{d.nombre}: elige a quién contratar</h3><p>{d.texto} {R.nivel(p) || p === 'dg' ? '' : R.cubierto(g, p) ? 'Por ahora la cubre alguien de menor nivel.' : p.startsWith('reg:') ? 'Mientras siga vacante, ahí vendes 12 % menos.' : R.pendientes(g).includes(p) ? 'Mientras siga vacante, gastas 3 % más y el clima empeora.' : 'Es opcional: dejarla vacante no te cuesta nada.'}</p>
    <Ascensos key={`as${p}`} g={g} p={p} cambio={cambio} aviso={aviso} />{AS.paraPuesto(g, p).length > 0 && <h4>Contratar a alguien de fuera</h4>}
    <div className="cands">{(r.cand[p] ?? []).map((q, i) => <Aspira key={`${q.hab}-${q.pide}-${i}`} id={`cand-${i}`} g={g} q={q} dir cambio={cambio} contratar={() => { if (R.contratar(g, p, i)) { cambio(); aviso(`${q.nombre} se une a tu equipo.`) } }} />)}</div>
    {R.nivel(p) > 0 && R.cubreRH(g) && <p className="nota">{SE.quien(g)}, de Recursos Humanos, la cubrirá en unos días. Si no la necesitas, elimina el puesto.</p>}
    <button disabled={caja < R.costoBusqueda(g)} onClick={() => { R.otrosCandidatos(g, p); cambio() }}>Buscar otros candidatos por {corta(R.costoBusqueda(g))}</button>{R.nivel(p) > 0 && !R.auxDe(g, p).length && <button onClick={quitar}>Eliminar este puesto</button>}<Auxiliares g={g} p={p} cambio={cambio} aviso={aviso} ficha={ficha} /><Apoyos g={g} p={p} ver={ver} /></section>
  const m = R.sueldoMercado(g, p, e.hab)
  const estres = <PanelEstres g={g} q={p} cambio={cambio} aviso={aviso} ver={ver} />
  return <section className={sola ? 'ficha sola' : 'editor'}>{sola ? <div className="foto"><Retrato n={e.foto} img={e.img} de={e.nombre} s={96} /></div> : <><h3>{d.nombre}</h3><p>{d.texto}</p>{estres}<div className="fila izq"><Retrato n={e.foto} img={e.img} de={e.nombre} s={56} /><b>{e.nombre}</b></div></>}<Identidad g={g} q={e} id={'ed-' + p} cambio={cambio} aviso={aviso} />{sola && <><p>{d.texto}</p><h4>Perfil laboral</h4></>}
    <dl><dt>Habilidad</dt><dd>{e.hab} / 100</dd><dt>Sueldo mensual</dt><dd>{plata(e.sueldo)}</dd><dt>Sueldo de mercado</dt><dd className={e.sueldo < m * 0.88 ? 'mal' : ''}>{plata(m)}</dd><dt>En el puesto desde</dt><dd>{M.fecha(e.sube ?? e.desde)}</dd><dt>Antigüedad</dt><dd>{antig(g, e.desde)}</dd></dl>{sola && estres}<Ascensos key={`as${p}`} g={g} q={e} cambio={cambio} aviso={aviso} listo={sola ? undefined : ver} /><Auxiliares g={g} p={p} cambio={cambio} aviso={aviso} ficha={ficha} /><Expediente g={g} q={e} p={p} />
    <Relacion key={`r${p}${e.nombre}`} g={g} q={e} cambio={cambio} aviso={aviso} />
    {ask ? <><p>Pagarás {plata(R.liquidacion(e))} de liquidación, tres meses de sueldo, y el clima bajará un poco.</p><div className="fila"><button className="peligro" onClick={() => { R.despedir(g, p); cambio(); aviso('El puesto quedó vacante.') }}>Sí, despedir</button><button onClick={() => setAsk(false)}>Cancelar</button></div></>
      : <div className="fila">{e.sueldo < m && <button onClick={() => { R.igualar(g, p); cambio() }}>Subir a {corta(m)}</button>}{e.hab < R.HAB_MAX && <button disabled={caja < R.costoCurso(g, e)} onClick={() => { R.capacitar(g, p); cambio() }}>Capacitar por {corta(R.costoCurso(g, e))}</button>}<button onClick={() => setAsk(true)}>Despedir</button></div>}
  </section>
}

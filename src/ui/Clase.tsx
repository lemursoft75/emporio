import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CIUDADES, ORIGEN } from '../motor/datos'
import { MODOS, type Modo } from '../motor/asesor'
import * as CL from '../motor/clase'
import type { Actividad, Orden, Plan, Resultado } from '../motor/clase'
import { balance, ciudadId, type Estado } from '../motor/motor'
import { modoBajar, type Bajar } from './Copia'
import { guia } from './guia'
import { cargarAula, cargarDatos, corta, guardarAula, guardarDatos, pct, plata } from './util'

const nivel = (m: Modo) => MODOS.find(q => q.id === m)!, origen = (p: number) => ORIGEN.find(o => o.propio === p)!
/** Copia un texto. Si el navegador no deja, lo muestra seleccionado para copiarlo a mano. */
function Copiar({ t, children, principal, listo }: { t: () => string; children: string; principal?: boolean; listo: string }) {
  const [e, setE] = useState<null | 'bien' | string>(null), caja = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { if (e && e !== 'bien') caja.current?.select() }, [e])
  return <><button type="button" className={principal ? 'principal' : ''} onClick={async () => { const s = t(); try { await navigator.clipboard.writeText(s); setE('bien') } catch { setE(s) } }}>{children}</button>
    {e === 'bien' ? <p className="bien" role="status">{listo}</p> : e && <><p role="status">Cópialo a mano:</p><textarea ref={caja} readOnly rows={3} value={e} aria-label={children} /></>}</>
}
const Ficha = ({ a }: { a: Actividad }) => <><b>{a.titulo}</b><small>{ciudadId(a.ci).nombre}, {CL.duracion(a.meses)}. Dinero para empezar: {origen(a.propio).nombre.toLowerCase()}. Ayuda: {nivel(a.modo).nombre.toLowerCase()}.</small></>

/** En la pantalla de inicio: el alumno pega el código. */
export function EntrarClase({ a, poner, docente }: { a: Actividad | null; poner: (a: Actividad | null) => void; docente: () => void }) {
  const [t, setT] = useState(''), mal = t.trim() !== '' && !CL.leer(t)
  return <fieldset><legend>Actividad de clase</legend>
    {a ? <div className="act"><Ficha a={a} />{a.nota && <p>{a.nota}</p>}<button type="button" className="enlace" onClick={() => { poner(null); setT('') }}>Usar otro código</button></div>
      : <><label htmlFor="cod-clase">Código que te dio tu docente</label><textarea id="cod-clase" rows={3} spellCheck={false} autoComplete="off" placeholder="Pega aquí el código o el mensaje completo" value={t} onChange={e => { setT(e.target.value); poner(CL.leer(e.target.value)) }} />{mal && <p className="aviso-mal" role="alert">Ese código no es válido o está incompleto. Cópialo otra vez.</p>}</>}
    <p className="nota">Todo el grupo empieza igual y con los mismos eventos de mercado. Se guarda aparte: tu partida libre no se toca.</p>
    <button type="button" className="suave" onClick={docente}>Soy docente: crear o comparar</button></fieldset>
}
export function PanelClase({ g }: { g: Estado }) {
  const c = g.clase!, m = Math.floor(g.dia / 30)
  return <><h2>{c.titulo}</h2>{c.nota && <p>{c.nota}</p>}<p>{c.fin ? 'La actividad terminó.' : m === 0 ? `Dura ${CL.duracion(c.meses)}.` : `Van ${m} de ${c.meses} meses.`} Al final, manda tu resultado y tu reporte a tu docente.</p><dl><dt>Patrimonio</dt><dd>{plata(balance(g, 0).patrimonio)}</dd><dt>Intento</dt><dd>{c.intento}</dd></dl></>
}
export const avanceClase = (g: Estado) => `${g.clase!.titulo}: mes ${Math.floor(g.dia / 30)} de ${g.clase!.meses}`
export function FinClase({ g, reporte, menu }: { g: Estado; reporte: () => void; menu: () => void }) {
  const c = g.clase!, [d] = useState(cargarDatos), [n, setN] = useState(d.nombre || (g.rh.dir.fijo ? g.rh.dir.nombre : '')), r = CL.resultado(g, n)
  return <div className="velo"><div className="copia" role="dialog" aria-modal="true" aria-labelledby="t-clase"><h2 id="t-clase">{c.fin === 'quiebra' ? 'Tu compañía quebró' : 'Terminó la actividad'}</h2>
    <p>{c.fin === 'quiebra' ? `Llegaste al mes ${r.mes} de ${c.meses}. También es un resultado: analiza en tu reporte qué pasó.` : `Completaste ${CL.duracion(c.meses)} de «${c.titulo}».`}</p>
    <dl><dt>Patrimonio</dt><dd>{plata(r.patrimonio)}</dd><dt>Utilidad acumulada</dt><dd>{plata(r.utilidad)}</dd><dt>Margen neto</dt><dd>{pct(CL.margen(r))}</dd><dt>Tiendas</dt><dd>{r.tiendas}</dd></dl>
    <label htmlFor="cl-nombre">Tu nombre completo</label><input id="cl-nombre" className="campo borde" autoComplete="name" maxLength={CL.LARGO.nombre} value={n} onChange={e => setN(e.target.value)} />
    {n.trim() ? <Copiar principal listo="Copiado. Pégalo en el mensaje para tu docente." t={() => { guardarDatos({ ...cargarDatos(), nombre: n.trim() }); return `Resultado de ${n.trim()} en «${c.titulo}»:\n${CL.codigoResultado(CL.resultado(g, n))}` }}>Copiar resultado para tu docente</Copiar> : <p className="nota">Escribe tu nombre para copiar tu resultado.</p>}
    <p className="nota">El código lleva tu nombre, tu empresa y estas cifras.</p>
    <button onClick={() => { guardarDatos({ ...cargarDatos(), nombre: n.trim() }); reporte() }}>Hacer reporte en PDF</button><button onClick={menu}>Ir al menú</button></div></div>
}

// ---------- Docente ----------
const enlace = (a: Actividad) => `${location.origin}${location.pathname}#clase=${CL.codigo(a)}`
const mensaje = (a: Actividad) => `Actividad de Emporio: ${a.titulo}\n${ciudadId(a.ci).nombre}, ${CL.duracion(a.meses)}.${a.nota ? `\n${a.nota}` : ''}\n\nAbre este enlace:\n${enlace(a)}\n\nSi ya tienes la app instalada, ábrela, toca «Clase» y pega este mensaje.`
export function Docente({ cerrar }: { cerrar: () => void }) {
  const [comparar, setComparar] = useState(false), [aula, setAula] = useState(cargarAula)
  const cambia = (a: typeof aula) => { setAula(a); guardarAula(a) }
  return createPortal(<div className="velo encima"><div className="copia aula" role="dialog" aria-modal="true" aria-labelledby="t-doc"><h2 id="t-doc">Modo docente</h2>
    <div className="seg">{['Actividades', 'Comparar grupo'].map((x, i) => <button key={x} aria-pressed={comparar === !!i} onClick={() => setComparar(!!i)}>{x}</button>)}</div>
    {comparar ? <Comparar aula={aula} cambia={cambia} /> : <Crear aula={aula} cambia={cambia} />}
    <button onClick={cerrar}>Cerrar</button></div></div>, document.body)
}
type Aulas = { aula: ReturnType<typeof cargarAula>; cambia: (a: ReturnType<typeof cargarAula>) => void }
function Crear({ aula, cambia }: Aulas) {
  const [f, setF] = useState<Plan>({ titulo: '', ci: 'merida', propio: 0.5, meses: 36, modo: 'intermedio', nota: '' }), [nueva, setNueva] = useState<Actividad | null>(null)
  const hechas = aula.hechas.map(c => ({ c, a: CL.leer(c) })).filter((x): x is { c: string; a: Actividad } => !!x.a && (!nueva || CL.idDe(x.a) !== CL.idDe(nueva)))
  const crear = () => { const a = CL.leer(CL.codigo({ ...f, s: (Math.random() * 2 ** 31) | 0 }))!; setNueva(a); cambia({ ...aula, hechas: [CL.codigo(a), ...aula.hechas].slice(0, 30) }) }
  if (nueva) return <><div className="act"><Ficha a={nueva} />{nueva.nota && <p>{nueva.nota}</p>}</div><p>Mándalo a tu grupo. Quien lo abra empieza en las mismas condiciones.</p>
    <Copiar principal listo="Mensaje copiado. Pégalo en el chat o la plataforma de tu grupo." t={() => mensaje(nueva)}>Copiar mensaje con enlace</Copiar><Copiar listo="Código copiado." t={() => CL.codigo(nueva)}>Copiar solo el código</Copiar><button onClick={() => setNueva(null)}>Crear otra</button></>
  return <form onSubmit={e => { e.preventDefault(); crear() }}>
    <Guia />
    <fieldset className="listas"><legend>Empezar con una actividad lista</legend>{CL.LISTAS.map(({ titulo, ci, propio, meses, modo, nota, concepto }) => <button type="button" key={titulo} aria-pressed={f.titulo === titulo} onClick={() => setF({ titulo, ci, propio, meses, modo, nota })}><b>{titulo}</b><small>{concepto}. {ciudadId(ci).nombre}, {CL.duracion(meses)}.</small></button>)}</fieldset>
    <label htmlFor="ac-tit">Nombre de la actividad</label><input id="ac-tit" className="campo borde" required maxLength={CL.LARGO.titulo} placeholder="Por ejemplo, Práctica 1: punto de equilibrio" value={f.titulo} onChange={e => setF({ ...f, titulo: e.target.value })} />
    <label htmlFor="ac-ci">Ciudad</label><select id="ac-ci" className="campo borde" value={f.ci} onChange={e => setF({ ...f, ci: e.target.value })}>{CIUDADES.map(c => <option key={c.id} value={c.id}>{c.nombre}: {corta(c.capital)}, dificultad {c.dificultad.toLowerCase()}</option>)}</select>
    <label htmlFor="ac-or">De dónde sale el dinero</label><select id="ac-or" className="campo borde" value={f.propio} onChange={e => setF({ ...f, propio: +e.target.value })}>{ORIGEN.map(o => <option key={o.propio} value={o.propio}>{o.nombre}</option>)}</select>
    <label htmlFor="ac-me">Duración en tiempo de juego</label><select id="ac-me" className="campo borde" value={f.meses} onChange={e => setF({ ...f, meses: +e.target.value })}>{CL.DURACIONES.map(m => <option key={m} value={m}>{CL.duracion(m)}</option>)}</select>
    <label htmlFor="ac-mo">Ayuda durante el juego</label><select id="ac-mo" className="campo borde" value={f.modo} onChange={e => setF({ ...f, modo: e.target.value as Modo })}>{MODOS.map(m => <option key={m.id} value={m.id}>{m.nombre}: {m.texto.toLowerCase()}</option>)}</select>
    <label htmlFor="ac-no">Instrucciones, opcional</label><textarea id="ac-no" className="libre" rows={3} maxLength={CL.LARGO.nota} placeholder="Qué deben buscar, qué entregar y para cuándo" value={f.nota} onChange={e => setF({ ...f, nota: e.target.value })} />
    <button className="principal">Crear actividad</button>
    {hechas.length > 0 && <details><summary>Actividades anteriores</summary>{hechas.map(({ c, a }) => <div key={c} className="act"><Ficha a={a} /><Copiar listo="Copiado." t={() => mensaje(a)}>Copiar mensaje</Copiar></div>)}</details>}</form>
}
function Guia() {
  const [bajar, setBajar] = useState<Bajar | null>(null), [msg, setMsg] = useState('')
  useEffect(() => { let vivo = true; modoBajar().then(b => { if (vivo) setBajar(() => b) }); return () => { vivo = false } }, [])
  return bajar && <><button type="button" onClick={() => { bajar('emporio-guia-para-docentes.pdf', guia(), 'application/pdf').then(() => setMsg('Listo. Busca la guía en tus descargas.'), () => setMsg('No se guardó la guía.')) }}>Guía para docentes en PDF</button>{msg && <p role="status">{msg}</p>}</>
}
function Comparar({ aula, cambia }: Aulas) {
  const [t, setT] = useState(''), [msg, setMsg] = useState(''), [ord, setOrd] = useState<Orden>('patrimonio'), [borra, setBorra] = useState(false), [bajar, setBajar] = useState<Bajar | null>(null)
  useEffect(() => { let vivo = true; modoBajar().then(b => { if (vivo) setBajar(() => b) }); return () => { vivo = false } }, [])
  const nombres = Object.fromEntries(aula.hechas.map(c => CL.leer(c)).filter(a => !!a).map(a => [CL.idDe(a), a.titulo])), ids = [...new Set(aula.res.map(r => r.id))], [sel, setSel] = useState(''), id = ids.includes(sel) ? sel : ids.at(-1) ?? ''
  const l = aula.res.filter(r => r.id === id).sort((a, b) => CL.valorDe(b, ord) - CL.valorDe(a, ord)), ver = (v: number) => (ord === 'margen' ? pct(v) : corta(v)), vals = l.map(r => CL.valorDe(r, ord))
  const suma = () => { const { bien, mal } = CL.leerResultados(t); if (bien.length) { const res = CL.juntar(aula.res, bien); cambia({ ...aula, res }); setSel(bien.at(-1)!.id); setT('') } setMsg(bien.length ? `${bien.length === 1 ? 'Se leyó 1 resultado' : `Se leyeron ${bien.length} resultados`}.${mal ? ` ${mal === 1 ? '1 código estaba dañado' : `${mal} códigos estaban dañados`}.` : ''}` : 'No encontré ningún código de resultado válido. Los códigos empiezan con EMPR.') }
  const linea = (r: Resultado) => { const otra = CL.repetida(r, l); return <li key={r.clave + r.nombre}><div><b>{r.nombre}</b><strong className={CL.valorDe(r, ord) < 0 ? 'mal' : ''}>{ver(CL.valorDe(r, ord))}</strong></div><small>{r.empresa}, intento {r.intento}. {r.quebro ? <span className="mal">Quebró en el mes {r.mes}. </span> : ''}Utilidad {corta(r.utilidad)}, margen {pct(CL.margen(r))}, {r.tiendas === 1 ? '1 tienda' : `${r.tiendas} tiendas`}, deuda {corta(r.deuda)}.</small>{otra && <small className="mal">Misma partida que {otra.nombre}.</small>}</li> }
  return <><label htmlFor="res-cod">Resultados de tus alumnos</label><textarea id="res-cod" rows={4} spellCheck={false} placeholder="Pega aquí uno o varios mensajes con código" value={t} onChange={e => setT(e.target.value)} /><button className={l.length ? '' : 'principal'} disabled={!t.trim()} onClick={suma}>Agregar resultados</button>{msg && <p role="status">{msg}</p>}
    {l.length > 0 && <>{ids.length > 1 && <><label htmlFor="res-act">Actividad</label><select id="res-act" className="campo borde" value={id} onChange={e => setSel(e.target.value)}>{ids.map(i => <option key={i} value={i}>{nombres[i] ?? `Actividad ${i}`}</option>)}</select></>}
      <label htmlFor="res-ord">Ordenar por</label><select id="res-ord" className="campo borde" value={ord} onChange={e => setOrd(e.target.value as Orden)}>{Object.entries(CL.ORDEN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <div className="cifras"><div><b>{l.length}</b><span>{l.length === 1 ? 'entrega' : 'entregas'}</span></div><div><b>{ver(vals.reduce((a, v) => a + v, 0) / l.length)}</b><span>promedio</span></div><div><b>{ver(CL.mediana(vals))}</b><span>mediana</span></div></div>
      <ol className="grupo">{l.map(linea)}</ol>
      {bajar && <button onClick={() => { bajar('resultados-emporio.csv', '\ufeff' + CL.tabla(l, ','), 'text/csv').then(() => setMsg('Listo. Busca el archivo en tus descargas.'), () => setMsg('No se pudo guardar aquí. Usa «Copiar tabla».')) }}>Guardar para Excel</button>}<Copiar listo="Tabla copiada. Pégala en tu hoja de cálculo." t={() => CL.tabla(l, '\t')}>Copiar tabla</Copiar>
      {borra ? <><p className="mal"><b>¿Borrar {l.length === 1 ? 'este resultado' : `estos ${l.length} resultados`}?</b></p><div className="fila"><button className="peligro" onClick={() => { cambia({ ...aula, res: aula.res.filter(r => r.id !== id) }); setBorra(false); setMsg('') }}>Borrar</button><button onClick={() => setBorra(false)}>Conservar</button></div></> : <button onClick={() => setBorra(true)}>Borrar resultados</button>}</>}
    <p className="nota">Los nombres y resultados se guardan solo en este dispositivo. El código evita errores al copiar, pero no es a prueba de trampas: pide también el reporte en PDF.</p></>
}

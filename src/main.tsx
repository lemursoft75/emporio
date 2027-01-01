import { useCallback, useEffect, useLayoutEffect, useRef, useState, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/figtree/wght.css'
import '@fontsource/lilita-one/latin-400.css'
import './estilo.css'
import { CIUDADES, CREDITO, ORIGEN, type Tipo } from './motor/datos'
import * as M from './motor/motor'
import type { Empresa, Estado } from './motor/motor'
import { Glifo } from './ui/iconos'
import { Mapa } from './ui/Mapa'
import { Musica } from './ui/Musica'
import { Intro, preparaIntro } from './ui/Intro'
import { Equipo, Ficha } from './ui/Equipo'
import { vigente, type Persona } from './motor/amor'
import { ElegirRetrato, Retrato, SubirFoto } from './ui/Personas'
import { ElegirLogo, VerLogo, type Eleccion } from './ui/Logo'
import { Buzon, Conflicto } from './ui/Conflictos'
import { AvisoEstres } from './ui/Estres'
import { aspirantes, publicar, crearPuesto, type Puesto } from './motor/rh'
import { Consejos, Tablero, type Fallo } from './ui/Asesor'
import { MODOS, consejos, omitir, tocaConsejo, type Consejo, type Destino, type Modo } from './motor/asesor'
import { Ciudades, Empresas, Finanzas, Mercado, Objetivos, Plaza, Terreno, Vacantes, VistaEmpresa } from './ui/Paneles'
import { Falla } from './ui/Falla'
import { VistoBueno } from './ui/VistoBueno'
import { PlanDireccion } from './ui/PlanDireccion'
import { pendiente as pendientePlan } from './motor/planes'
import { propuesta } from './motor/seleccion'
import { Exportar, Importar } from './ui/Copia'
import { Reporte } from './ui/Reporte'
import { avanceClase, Docente, EntrarClase, FinClase } from './ui/Clase'
import * as CL from './motor/clase'
import type { Actividad } from './motor/clase'
import { Instalar } from './ui/Instalar'
import { AvisoVersion, Novedades, hayNovedades } from './ui/Version'
import { AvisoGusto } from './ui/Invertir'
import { AvisoPosada } from './ui/Posada'
import * as GU from './motor/gustos'
import { pendiente as sinPosada } from './motor/posada'
import { Saliendo, SeguroSalir } from './ui/Salir'
import { ElegirMision, Encargo, Resultado, pendiente } from './ui/Campana'
import { Partida } from './ui/Estudio'
import { Marcas, metaLibre } from './ui/Rangos'
import { superar } from './motor/rangos'
import * as CA from './motor/campana'
import { mermaDelMes, resultado } from './motor/control'
import { AvisoInventario, AvisoMerma } from './ui/Inventario'
import { MisPartidas } from './ui/MisPartidas'
import { abrirPartida, borrar, cargar, cargarMision, guardar, LLENO, partida, partidas } from './ui/partidas'
import { borrarVieja, cargarAvance, cargarPerfil, cargarRecords, corta, guardarAvance, guardarPerfil, hayVieja, otroIntento, pct, plata } from './ui/util'

import type { Perfil } from './ui/util'
type Vista = null | 'vacantes' | 'plaza' | 'equipo' | 'empresas' | 'mercado' | 'finanzas' | 'objetivos' | { x: number; y: number; ini?: { tipo: Tipo; ps: string[] } } | { id: number }
const RITMO = [0, 700, 250, 70]
const NAV = [['mapa', 'Mapa'], ['empresas', 'Empresas'], ['equipo', 'Equipo'], ['mercado', 'Mercado'], ['finanzas', 'Finanzas'], ['objetivos', 'Metas']] as const

function Confirmar({ g, si, no, boton }: { g: Estado; si: () => void; no: () => void; boton: string }) {
  const n = g.emp.filter(e => e.co === 0).length
  return <div className="velo"><div role="alertdialog" aria-modal="true" aria-labelledby="t-borrar"><h2 id="t-borrar">{g.clase ? '¿Eliminar la actividad de clase?' : g.mision ? '¿Eliminar la misión?' : '¿Eliminar la partida?'}</h2>
    <p>Vas a perder {g.clase ? <>lo que llevas en <b>{g.clase.titulo}</b> con </> : g.mision ? <>tu avance en <b>{CA.misionDe(g)!.nombre}</b> con </> : ''}<b>{g.co[0].nombre}</b>{g.abiertas.length > 1 ? ` y sus ${g.abiertas.length} plazas` : ` en ${M.sede(g).nombre}`}: {n === 1 ? '1 empresa' : `${n} empresas`}, {g.rh.gente.length === 1 ? '1 empleado' : `${g.rh.gente.length} empleados`} y {corta(g.co[0].caja)} en caja, hasta el {M.fecha(g.dia)}.</p><p className="mal"><b>No se puede recuperar, a menos que la hayas exportado.</b>{g.mision && ' Conservas las estrellas que ya ganaste.'}</p>
    <div className="fila"><button className="peligro" onClick={si}>{boton}</button><button autoFocus onClick={no}>Conservarla</button></div></div></div>
}

function Inicio({ jugar: abre, verIntro, cerrar }: { jugar: (g: Estado, nueva?: boolean) => boolean; verIntro: () => void; cerrar: () => void }) {
  useEffect(() => { preparaIntro() }, [])
  const [previa, setPrevia] = useState(cargar), [lista, setLista] = useState(partidas), [mal, setMal] = useState(''), [vieja, setVieja] = useState(hayVieja), [perfil] = useState(cargarPerfil), [enCurso] = useState(cargarMision), [avance] = useState(cargarAvance), [records] = useState(cargarRecords), [campana, setCampana] = useState(!!enCurso && !previa), [mi, setMi] = useState(() => enCurso?.mision?.id ?? (CA.CAMPANA.find((m, i) => CA.abierta(avance, i) && !CA.contar(avance[m.id])) ?? CA.CAMPANA[0]).id), [copia, setCopia] = useState<null | Estado | 'entra'>(null), [nov, setNov] = useState(hayNovedades), [ci, setCi] = useState(() => previa?.sede ?? 'merida'), [n, setN] = useState(perfil?.nombre ?? 'Mi Emporio'), [dir, setDir] = useState(perfil?.dir ?? ''), [foto, setFoto] = useState(perfil?.foto ?? 0), [img, setImg] = useState<string | undefined>(perfil?.img), [propio, setPropio] = useState(0.5), [modo, setModo] = useState<Modo>('aprendiz'), [negocio, setNegocio] = useState<'tienda' | 'taller'>('tienda'), [logo, setLogo] = useState<Eleccion>(perfil?.logo ?? { n: 0 }), plaza = M.ciudadId(ci)
  const [fuera, setFuera] = useState<Estado | null>(null), [act, setAct] = useState<Actividad | null>(() => CL.leer(location.hash)), [clase, setClase] = useState(!!act), [docente, setDocente] = useState(false)
  // El enlace del docente trae la actividad después del #.
  useEffect(() => { const f = () => { const a = CL.leer(location.hash); if (a) { setAct(a); setClase(true); setCampana(false); setTimeout(() => document.querySelector('.act')?.scrollIntoView({ block: 'center' }), 60) } if (location.hash) history.replaceState(null, '', location.pathname + location.search) }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const donde = clase ? act?.ci ?? 'merida' : campana ? CA.CAMPANA.find(m => m.id === mi)!.ciudad : ci, fondo = useMemo(() => M.nuevaPartida(donde, '', 11), [donde])
  const jugar = (g: Estado, nueva?: boolean) => { if (!abre(g, nueva)) setMal(LLENO) }
  /** Busca una partida de la lista; si está dañada, lo dice. */
  const con = (id: string, f: (g: Estado) => void) => { const g = partida(id); if (g) { setMal(''); f(g) } else setMal('No se pudo abrir esa partida.') }
  const recuerda = () => guardarPerfil({ dir: dir.trim(), foto, img, nombre: n.trim() || 'Mi Emporio', logo })
  const mision = () => { recuerda(); jugar(arma(mi, cargarPerfil() ?? { dir, foto, img, nombre: n, logo }, modo)) }
  const aClase = () => { const p0 = act!; recuerda(); const p = CL.empezar(p0, n.trim() || 'Mi Emporio', dir.trim() || 'Dirección general', foto, otroIntento(CL.idDe(p0)), Math.random().toString(36).slice(2)); if (foto < 0) p.rh.dir.img = img; if (dir.trim()) p.rh.dir.fijo = true; M.ponerLogo(p, logo.n, logo.img); jugar(p, true) }
  const nueva = () => { recuerda(); const p = M.nuevaPartida(ci, n.trim() || 'Mi Emporio', (Math.random() * 2 ** 31) | 0, dir.trim() || 'Dirección general', foto, propio); p.modo = modo; if (negocio === 'taller') M.empezarTaller(p); if (foto < 0) p.rh.dir.img = img; if (dir.trim()) p.rh.dir.fijo = true; M.ponerLogo(p, logo.n, logo.img); jugar(p, true) }
  return <div className="inicio"><Mapa g={fondo} tic={0} sel={null} tocar={() => {}} muestra /><Musica />
    <form onSubmit={e => { e.preventDefault(); if (clase) { if (act) aClase() } else if (campana) mision(); else nueva() }}>
      
      <h1>Emporio</h1><p>De una tiendita a dueño de toda la cadena: del campo al mostrador.</p>
      {mal && <p role="alert" className="aviso-mal">{mal}</p>}
      <MisPartidas lista={lista} jugar={r => con(r.id, g => jugar(g))} exportar={r => con(r.id, setCopia)} eliminar={r => con(r.id, setFuera)} />
      <button type="button" className="suave" onClick={() => setCopia('entra')}>Importar una partida</button>
      <Instalar />
      <button type="button" className="suave" onClick={cerrar}>Salir del juego</button>
      {vieja && <p className="nota">Tienes una partida de la versión anterior. Las reglas cambiaron por completo y no se puede continuar. <button type="button" className="enlace" onClick={() => { borrarVieja(); setVieja(false) }}>Borrarla</button></p>}
      {!campana && !clase && Object.keys(records).length > 0 && <details className="mis-records"><summary>Tus récords</summary><Marcas r={previa ? superar(records, previa) : records} /></details>}
      <h2>Partida nueva</h2><div className="seg dos tres" role="group" aria-label="Modo de juego"><button type="button" aria-pressed={!campana && !clase} onClick={() => { setCampana(false); setClase(false) }}><b>Juego libre</b><small>Sin límite: llega lo más lejos que puedas</small></button><button type="button" aria-pressed={campana} onClick={() => { setCampana(true); setClase(false) }}><b>Campaña</b><small>Misiones con meta, tiempo y estrellas</small></button><button type="button" aria-pressed={clase} onClick={() => { setClase(true); setCampana(false) }}><b>Clase</b><small>Con el código de tu docente</small></button></div>
      {clase && <EntrarClase a={act} poner={setAct} docente={() => setDocente(true)} />}
      {campana && <ElegirMision avance={avance} valor={mi} elegir={setMi} />}
      <label htmlFor="director">Tu nombre, como director general</label><input id="director" className="campo" maxLength={26} placeholder="Escribe tu nombre" autoComplete="off" value={dir} onChange={e => setDir(e.target.value)} />
      <ElegirRetrato id="inicio" valor={foto} img={img} elegir={setFoto} /><SubirFoto id="inicio-foto" img={img} poner={i => { setImg(i); setFoto(i ? -1 : 0) }} />
      <p className="nota">Tu nombre y tu foto quedan fijos al empezar. La foto se queda en tu dispositivo.</p>
      <label htmlFor="nombre">Nombre de tu compañía</label><input id="nombre" className="campo" maxLength={22} value={n} onChange={e => setN(e.target.value)} />
      <ElegirLogo id="inicio" valor={logo} elegir={setLogo} />
      <p className="nota">Podrás cambiarlo cada tres años de juego. Si subes una imagen, se queda en tu dispositivo.</p>
      {!campana && !clase && <><fieldset><legend>Ciudad para empezar</legend>{CIUDADES.map(c => <label key={c.id} className="ciudad"><input id={'c-' + c.id} type="radio" name="ciudad" checked={ci === c.id} onChange={() => setCi(c.id)} /><span><b>{c.nombre}</b><em>{corta(c.capital)} para empezar</em><small className="rasgos"><i>Dificultad: <b>{c.dificultad}</b></i><i>Crecimiento: <b>{c.crecimiento}</b></i><i>Riesgo: <b>{c.riesgo}</b></i></small><small>{c.texto} Inflación {pct(c.inflacion)}, crédito {pct(c.interes)}.</small></span></label>)}</fieldset>
      <fieldset><legend>Tu primer negocio</legend>
        <label className="ciudad"><input id="n-tienda" type="radio" name="negocio" checked={negocio === 'tienda'} onChange={() => setNegocio('tienda')} /><span><b>Una tienda</b><small>Compras y vendes. Creces abriendo más tiendas y puedes llegar a supermercado.</small></span></label>
        <label className="ciudad"><input id="n-taller" type="radio" name="negocio" checked={negocio === 'taller'} onChange={() => setNegocio('taller')} /><span><b>Un taller</b><small>Produces: pan, botanas, tortillas, queso, salsas o ropa. Tú trabajas en él y puedes llegar a fábrica, pero uno solo tarda mucho en juntar el dinero: también te convendrá abrir tiendas.</small></span></label>
        {negocio === 'taller' && plaza.riesgo === 'Alto' && <p className="nota">{plaza.nombre} es difícil para un taller: la renta y la luz se llevan casi toda la ganancia. La tortillería es la que mejor aguanta{!propio ? <b>, pero con todo prestado casi cualquiera quiebra.</b> : propio < 1 ? <b>; con deuda, los demás casi siempre quiebran.</b> : '.'}</p>}</fieldset>
      <fieldset><legend>¿De dónde salen los {corta(plaza.capital)}?</legend>{ORIGEN.map(o => { const k = M.creditoInicial(plaza, o.propio); return <label key={o.propio} className="ciudad"><input id={'o-' + o.propio * 100} type="radio" name="origen" checked={propio === o.propio} onChange={() => setPropio(o.propio)} /><span><b>{o.nombre}</b><em>{k ? `al ${pct(k.tasa)} anual` : 'sin deuda'}</em><small>{k ? `Pones ${corta(plaza.capital - k.monto)} y pides ${corta(k.monto)}.` : 'Son tus ahorros: no le debes a nadie.'}</small>{k && propio === o.propio && <small className="pagos"><i>Meses 1 a {k.gracia}, solo interés<b>{plata((k.monto * k.tasa) / 12)}</b></i><i>Meses {k.gracia + 1} a {CREDITO.meses}, capital e interés<b>{plata(k.cuota)}</b></i></small>}</span></label> })}
        {propio < 1 && <p className="nota">Mientras debas, el banco te pide tener guardado{ORIGEN.find(o => o.propio === propio)!.reserva === 1 ? ' 1 pago' : `s ${ORIGEN.find(o => o.propio === propio)!.reserva} pagos`} para abrir otra empresa.{propio === 0 && plaza.riesgo !== 'Alto' && ' Con todo prestado, empieza cobrando poco: un sueldo de 15 mil no siempre alcanza.'}{propio < 0.5 && plaza.riesgo === 'Alto' && <b> {plaza.nombre} es una plaza de riesgo: con tanta deuda, un mal año puede quebrarte.</b>}</p>}</fieldset></>}
      {!clase && <fieldset><legend>¿Cuánta ayuda quieres?</legend><div className="modos">{MODOS.map(m => <label key={m.id} className="ciudad"><input id={'m-' + m.id} type="radio" name="modo" checked={modo === m.id} onChange={() => setModo(m.id)} /><span><b>{m.nombre}</b><small>{m.texto}</small></span></label>)}</div></fieldset>}
      {lista.length > 0 && <p className="nota">Se agrega a tus partidas: no se borra ninguna.</p>}{mal && <p role="alert" className="aviso-mal">{mal}</p>}
      <button disabled={clase && !act} className={lista.length ? '' : 'principal'}>{clase ? 'Empezar actividad' : campana ? 'Empezar misión' : 'Empezar partida nueva'}</button>
      <p className="nota">{campana || clase ? 'Las cifras de cada ciudad son estimaciones aproximadas, adaptadas al juego.' : <>Empiezas sin empleados y con lo que cuesta abrir un negocio en esa plaza. Con tres tiendas que ganen podrás llegar a las otras tres ciudades. Las cifras de cada ciudad son estimaciones aproximadas, adaptadas al juego.</>}</p>
      <button type="button" className="suave" onClick={verIntro}>Ver el video de inicio</button>
      <button type="button" className="suave" onClick={() => setNov(true)}>Ver novedades</button>
    </form>
    {nov && <Novedades cerrar={() => setNov(false)} />}{copia && copia !== 'entra' && <Exportar g={copia} cerrar={() => setCopia(null)} />}{copia === 'entra' && <Importar listo={p => jugar(p)} cerrar={() => setCopia(null)} />}
    {docente && <Docente cerrar={() => setDocente(false)} />}
    {fuera && <Confirmar g={fuera} boton={fuera.clase ? 'Eliminar actividad' : fuera.mision ? 'Eliminar misión' : 'Eliminar partida'} no={() => setFuera(null)} si={() => { borrar(fuera); setLista(partidas()); setPrevia(cargar()); setFuera(null) }} />}</div>
}

/** Prepara una misión con los datos del jugador. */
function arma(id: string, p: Perfil, modo: Modo) {
  const g = CA.empezar(id, p.nombre, (Math.random() * 2 ** 31) | 0, p.dir || 'Dirección general', p.foto)
  g.modo = modo; if (p.foto < 0) g.rh.dir.img = p.img; if (p.dir) g.rh.dir.fijo = true; M.ponerLogo(g, p.logo.n, p.logo.img); return g
}

function Juego({ g, salir, cerrar, otra }: { g: Estado; salir: () => void; cerrar: () => void; otra: (id: string) => void }) {
  const [quitar, setQuitar] = useState(false), [copia, setCopia] = useState(false), [rep, setRep] = useState(false), eliminada = useRef(false), avisado = useRef(false)
  // Un error al pasar el día se muestra en pantalla; si no, el reloj se quedaría parado sin explicación.
  const [falla, setFalla] = useState<unknown>(null); if (falla) throw falla
  // Panel al que te llevó un aviso: sigue en pausa, así que ofrece continuar ahí mismo.
  const [vino, setVino] = useState(false)
  const [tic, setTic] = useState(0), [vel, setVel] = useState(0), [vista, ponVista] = useState<Vista>(null), [msg, setMsg] = useState<string | null>(null), hoja = useRef<HTMLElement>(null)
  // Las fichas abiertas van encima del panel. Quien deja la empresa cierra la suya.
  const [fichas, setFichas] = useState<Persona[]>([]), vivas = fichas.flatMap(q => vigente(g, q) ?? []), persona = vivas.at(-1), altos = useRef<number[]>([]), hondo = useRef(0), refF = useRef(vivas); refF.current = vivas
  const setVista = useCallback((v: Vista | ((v: Vista) => Vista)) => { setFichas([]); ponVista(v) }, []), cierraFicha = () => setFichas(refF.current.slice(0, -1))
  const ficha = (q: Persona) => { altos.current[vivas.length] = hoja.current?.scrollTop ?? 0; setFichas([...vivas, q]) }
  useLayoutEffect(() => { const n = vivas.length, antes = hondo.current; hondo.current = n; if (n !== antes) hoja.current?.scrollTo(0, n > antes ? 0 : altos.current[n] ?? 0) }, [vivas.length])
  const [cons, setCons] = useState<{ lista: Consejo[]; hechos: Fallo; abierto: boolean } | null>(null), [conf, setConf] = useState(false), [tenso, setTenso] = useState(false), [conteo, setConteo] = useState(() => resultado(g).length > 0), [merma, setMerma] = useState(() => mermaDelMes(g).length > 0), [fiesta, setFiesta] = useState(false), [visto, setVisto] = useState(() => !!propuesta(g)), [plan, setPlan] = useState(() => !!pendientePlan(g)), [gusto, setGusto] = useState<GU.Gusto | null>(null), [pesta, setPesta] = useState(0), [hojaF, setHoja] = useState(3), [ini, setIni] = useState<Puesto | undefined>(), [buzon, setBuzon] = useState(0), [salto, setSalto] = useState(0), previo = useRef(0), ultima = useRef(1), [encargo, setEncargo] = useState(!!g.mision && g.dia === 0), termino = g.mision?.fin, acabo = !!(g.fin || g.gano || termino || g.clase?.fin)
  // Al terminar una misión se anotan las estrellas y se libera su lugar.
  useEffect(() => { if (!termino) return; guardarAvance(CA.sumar(cargarAvance(), g)); eliminada.current = true; borrar(g) }, [termino, g])
  const aconseja = useCallback(() => { setVel(0); setMsg(null); setCons({ lista: consejos(g), hechos: {}, abierto: true }) }, [g])
  useEffect(() => { if (g.dia === 0 && g.modo === 'aprendiz' && !g.emp.some(e => e.co === 0)) aconseja() }, [g, aconseja])
  useEffect(() => { if (vel) { ultima.current = vel; setVino(false) } }, [vel])
  const cambio = useCallback(() => setTic(t => t + 1), [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), Math.max(3800, msg.length * 60)); return () => clearTimeout(t) }, [msg])
  useEffect(() => {
    if (!vel || g.fin || g.mision?.fin || g.clase?.fin) return
    // El reloj se detiene aquí mismo: si esperara a que se redibuje, podría pasar otro día y abrir dos ventanas.
    const alto = () => { clearInterval(t); setVel(0) }
    const t = setInterval(() => { try {
      const a0 = g.avisos[0], gano = g.gano; M.dia(g); if (g.dia % 10 === 0 && !g.mision?.fin && !guardar(g) && !avisado.current) { avisado.current = true; M.avisar(g, 'No se está guardando tu partida: este dispositivo ya no tiene espacio. Expórtala desde Metas y elimina otra en el menú.', 'mal') }
      if (g.avisos[0] !== a0) setMsg(g.avisos[0].txt)
      if (g.clase?.fin) guardar(g)
      if (g.fin || g.mision?.fin || g.clase?.fin || (g.gano && !gano)) alto()
      else if (resultado(g).length) { previo.current = vel; alto(); setMsg(null); setConteo(true) }
      else if (mermaDelMes(g).length) { previo.current = vel; alto(); setMsg(null); setMerma(true) }
      else if (sinPosada(g)) { previo.current = vel; alto(); setMsg(null); setFiesta(true) }
      else if (g.rh.casos.some(c => !c.visto)) { for (const c of g.rh.casos) c.visto = true; previo.current = vel; alto(); setMsg(null); setConf(true) }
      else if (g.rh.alertas.length) { previo.current = vel; alto(); setMsg(null); setTenso(true) }
      else if (pendientePlan(g)) { previo.current = vel; alto(); setMsg(null); setPlan(true) }
      else if (propuesta(g)) { previo.current = vel; alto(); setMsg(null); setVisto(true) }
      else if (tocaConsejo(g)) { previo.current = vel; alto(); aconseja() }
      else if (g.dia % 30 === 15 || g.dia % 30 === 22) { const k = GU.aviso(g); if (k) { GU.visto(g, k); previo.current = vel; alto(); setMsg(null); setGusto(k) } }
      cambio()
    } catch (e) { alto(); setFalla(e) } }, RITMO[vel]); return () => clearInterval(t)
  }, [vel, g, cambio, aconseja])
  useEffect(() => {
    const f = () => { if (!eliminada.current) guardar(g); if (document.hidden) setVel(0) }
    document.addEventListener('visibilitychange', f); addEventListener('pagehide', f)
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).matches('input,button')) return; if (e.key === ' ') { e.preventDefault(); setVel(v => (v ? 0 : ultima.current)) } if ('123'.includes(e.key)) setVel(+e.key); if (e.key === 'Escape') { if (refF.current.length) cierraFicha(); else setVista(null) } }
    addEventListener('keydown', k)
    return () => { if (!eliminada.current) guardar(g); document.removeEventListener('visibilitychange', f); removeEventListener('pagehide', f); removeEventListener('keydown', k) }
  }, [g])
  const clave = vista === null ? '' : typeof vista === 'string' ? vista : 'id' in vista ? 'e' + vista.id : `t${vista.x},${vista.y},${vista.ini?.ps.join() ?? ''}`
  useEffect(() => { hoja.current?.scrollTo(0, 0) }, [clave])
  // Botón "atrás" de Android (solo dentro de la app nativa)
  const refV = useRef(vista); refV.current = vista
  useEffect(() => {
    let quita = () => {}, vivo = true
    import('@capacitor/core').then(async ({ Capacitor }) => {
      if (!Capacitor.isNativePlatform()) return
      const { App } = await import('@capacitor/app')
      const h = await App.addListener('backButton', () => { if (refF.current.length) cierraFicha(); else if (refV.current) setVista(null); else { guardar(g); App.minimizeApp() } })
      if (vivo) quita = () => { h.remove() }; else h.remove()
    })
    return () => { vivo = false; quita() }
  }, [g])

  const abrir = (e: Empresa) => { M.ir(g, e.ci); setVista({ id: e.id }) }, c = g.co[0]
  const ctx = { g, cambio, abrir, ficha, aviso: setMsg, cerrar: () => setVista(null), lote: (x: number, y: number, tipo: Tipo) => setVista({ x, y, ini: { tipo, ps: [] } }) }
  const e = vista && typeof vista === 'object' && 'id' in vista ? g.emp.find(f => f.id === vista.id) : undefined
  const sel = e ?? (vista && typeof vista === 'object' && 'x' in vista ? vista : null)
  const viaja = (id: string) => { M.ir(g, id); setVista(v => (v && typeof v === 'object') || v === 'plaza' ? null : v); cambio() }, abierta = g.abiertas.includes(g.ciudad)
  const lleva = (d: Destino, id: string) => {
    omitir(g, id); setVino(true); cons!.hechos[id] = 'Te llevé a decidirlo.'; setCons({ ...cons!, abierto: false })
    if (d.t === 'empresa') { const f = g.emp.find(q => q.id === d.id); if (f) { abrir(f); if (d.vacantes) { const ya = aspirantes(g, f).length; setMsg(ya ? `Ya tienes ${ya} candidatos para ${f.nombre}. Elige a quién contratar.` : publicar(g, f, d.vacantes) ? `Llegaron ${d.vacantes + 2} candidatos para ${f.nombre}. Elige a quién contratar.` : 'No alcanza la caja para publicar la vacante.'); setTimeout(() => document.getElementById('candidatos')?.scrollIntoView({ block: 'start' }), 80) } } } else if (d.t === 'panel') { if (d.ci) M.ir(g, d.ci); setPesta(0); setVista(d.panel) } else { M.ir(g, d.ci); setVista({ x: d.x, y: d.y, ini: { tipo: d.tipo, ps: d.ps } }) }
    cambio()
  }, quedan = cons && !cons.abierto ? cons.lista.filter(k => !cons.hechos[k.id]).length : 0
  // Se guarda antes de salir: la pantalla de inicio lee la partida al abrirse.
  const alMenu = () => { if (!eliminada.current) guardar(g); salir() }
  const reporte = () => { setVel(0); setRep(true) }
  // En pausa hay que avisarlo: el juego también se detiene solo. Antes de abrir la primera tienda no hace falta.
  const alPuesto = (p: Puesto) => { setBuzon(0); setIni(p); setSalto(n => n + 1); setVista('equipo'); cambio() }
  const parado = !vel && !acabo && (g.dia > 0 || g.emp.some(q => q.co === 0)), reanuda = () => { setVel(ultima.current); setMsg(null) }
  const casos = g.rh.casos.length, alBuzon = () => { setVel(0); setIni(undefined); setBuzon(n => n + 1); setVista('equipo') }
  const pend = M.siguiente(g), ult = c.hist.at(-1)
  return <Partida.Provider value={g}><div className={'juego' + (vista ? ' abierto' : '')}>
    <header><button className="yo-foto" aria-label="Ver tu equipo" onClick={() => { setBuzon(0); setVista('equipo') }}><Retrato n={g.rh.dir.foto} img={g.rh.dir.img} de={g.rh.dir.nombre} s={48} /></button><VerLogo l={g.logo} s={44} /><div className="marca"><b>{c.nombre}</b><span>{M.ciudad(g).nombre}</span></div>
      <div className="caja"><b className={c.caja < 0 ? 'mal' : ''}>{corta(c.caja)}</b><span>{ult ? <>{corta(ult.neta)} <span className="largo">el </span>mes ant.</> : 'en caja'}</span></div>
      <Buzon n={casos} abrir={alBuzon} /><div className="tiempo"><span>{M.fecha(g.dia)}</span><div role="group" aria-label="Velocidad">{['Pausa', 'Normal', 'Rápido', 'Muy rápido'].map((t, i) => <button key={t} aria-label={t} aria-pressed={vel === i} className={parado && i === ultima.current ? 'llama' : ''} onClick={() => setVel(i)}>{i ? <>{Array.from({ length: i }, (_, k) => <Glifo key={k} n="play" s={12} />)}</> : <Glifo n="pausa" s={18} />}</button>)}</div></div></header>
    <Tablero g={g} vacantes={() => setVista('vacantes')} />
    <main><Mapa g={g} tic={g.dia % 5 ? 0 : g.dia} sel={sel} tocar={(x, y) => { const f = g.emp.find(q => q.ci === g.ciudad && q.x === x && q.y === y); setVista(!abierta ? 'plaza' : f ? { id: f.id } : { x, y }) }} />
      <Ciudades g={g} ir={viaja} />
      {!vista && quedan > 0 && <button className="mision" onClick={() => { setVel(0); setCons({ ...cons!, abierto: true }) }}><Glifo n="alerta" /><span>{quedan === 1 ? 'Te queda 1 consejo por ver' : `Te quedan ${quedan} consejos por ver`}</span></button>}
      {!vista && !quedan && !abierta && <button className="mision" onClick={() => setVista('plaza')}><Glifo n="mapa" /><span>Todavía no operas en {M.ciudad(g).nombre}. Ve qué necesitas</span></button>}
      {!vista && !quedan && abierta && <button className="mision" onClick={() => setVista('objetivos')}><Glifo n="objetivos" /><span>{g.clase ? avanceClase(g) : g.mision ? pendiente(g) : pend?.txt ?? metaLibre(g)}</span></button>}
      {parado && <button className={vista ? 'reanuda chica' : 'reanuda'} onClick={reanuda}><span className="disco"><Glifo n="play" s={vista ? 20 : 34} /></span><span><b>Juego en pausa</b>{g.dia ? 'Toca para continuar' : 'Toca para empezar'}</span></button>}
      <div className={'toast' + (vista ? ' sobre' : '')} role="status">{msg && <p>{msg}</p>}</div><button className="menu" onClick={alMenu}><Glifo n="inicio" s={20} /><span>Menú</span></button><Musica /></main>
    {vista && <aside ref={hoja}>{vino && parado && <div className="vino"><button className="principal" onClick={reanuda}><Glifo n="play" s={16} /> Seguir jugando</button></div>}<button className="cerrar" aria-label="Cerrar" onClick={() => { setVista(null); if (vino && parado && !quedan) reanuda() }}><Glifo n="x" /></button>
      {persona && <Ficha key={persona.nombre + persona.desde} {...ctx} q={persona} volver={cierraFicha} ver={p => { crearPuesto(g, p); alPuesto(p) }} />}
      <div className="capa" hidden={!!persona}>{vista === 'vacantes' ? <Vacantes {...ctx} puesto={alPuesto} /> : vista === 'plaza' ? <Plaza {...ctx} /> : vista === 'equipo' ? <Equipo key={`${ini}${buzon}-${salto}`} {...ctx} ini={ini} pestana={buzon ? 2 : 0} /> : vista === 'empresas' ? <Empresas {...ctx} /> : vista === 'mercado' ? <Mercado {...ctx} /> : vista === 'finanzas' ? <Finanzas key={pesta} {...ctx} reporte={reporte} pestana={pesta ? hojaF : 0} /> : vista === 'objetivos' ? <Objetivos {...ctx} reporte={reporte} pedir={() => { previo.current = vel; aconseja() }} salir={alMenu} cerrarJuego={() => { setVel(0); guardar(g); cerrar() }} exportar={() => { setVel(0); guardar(g); setCopia(true) }} eliminar={() => { setVel(0); setQuitar(true) }} /> : e ? <VistaEmpresa key={clave} {...ctx} e={e} /> : 'x' in vista ? <Terreno key={clave} {...ctx} {...vista} /> : <p>Esta empresa ya no existe.</p>}</div></aside>}
    <nav>{NAV.map(([k, t]) => <button key={k} aria-pressed={k === 'mapa' ? !vista : vista === k} onClick={() => { setIni(undefined); setBuzon(0); setPesta(0); setVista(k === 'mapa' ? null : k) }}><Glifo n={k} /><span>{t}</span></button>)}</nav>
    {encargo && <Encargo g={g} empezar={() => setEncargo(false)} />}
    {cons?.abierto && !encargo && !acabo && !quitar && <Consejos g={g} lista={cons.lista} hechos={cons.hechos} cambio={cambio} ir={lleva} seguir={() => { setCons(null); setVel(previo.current); previo.current = 0 }} />}
    {tenso && !conf && !cons?.abierto && !acabo && !quitar && <AvisoEstres g={g} cambio={cambio} ver={p => { crearPuesto(g, p); g.rh.alertas.shift(); setTenso(false); setVino(true); setBuzon(0); setIni(p); setVista('equipo'); cambio() }} seguir={() => { g.rh.alertas.shift(); setTenso(false); setVel(previo.current); previo.current = 0; cambio() }} />}
    {conf && !acabo && !quitar && <Conflicto g={g} cambio={cambio} seguir={() => { setConf(false); setVel(previo.current); previo.current = 0; cambio() }} />}
    {conteo && !acabo && !quitar && <AvisoInventario g={g} control={() => { delete g.ctl!.ver; setConteo(false); setVino(true); setHoja(2); setPesta(n => n + 1); setVista('finanzas') }} seguir={() => { delete g.ctl!.ver; setConteo(false); setVel(previo.current); previo.current = 0; cambio() }} />}
    {/* El consejo cae el mismo día: sale al cerrar la merma. */}
    {merma && !conteo && !acabo && !quitar && <AvisoMerma g={g} control={() => { delete g.ctl!.verMerma; setMerma(false); setVino(true); setHoja(2); setPesta(n => n + 1); setVista('finanzas'); previo.current = 0; if (tocaConsejo(g)) setCons({ lista: consejos(g), hechos: {}, abierto: false }) }} seguir={() => { delete g.ctl!.verMerma; setMerma(false); if (tocaConsejo(g)) aconseja(); else { setVel(previo.current); previo.current = 0 } cambio() }} />}
    {visto && !conteo && !merma && !acabo && !quitar && <VistoBueno g={g} cambio={cambio} seguir={() => { setVisto(false); if (tocaConsejo(g)) aconseja(); else { setVel(previo.current); previo.current = 0 } cambio() }} />}
    {plan && !visto && !conteo && !merma && !acabo && !quitar && <PlanDireccion g={g} cambio={cambio} seguir={() => { setPlan(false); if (tocaConsejo(g)) aconseja(); else { setVel(previo.current); previo.current = 0 } cambio() }} />}
    {fiesta && !acabo && !quitar && <AvisoPosada g={g} cambio={cambio} seguir={() => { setFiesta(false); setVel(previo.current); previo.current = 0; cambio() }} />}
    {gusto && !acabo && !quitar && <AvisoGusto g={g} k={gusto} cambio={cambio} invertir={() => { setGusto(null); setVino(true); setHoja(3); setPesta(n => n + 1); setVista('finanzas') }} seguir={() => { setGusto(null); setVel(previo.current); previo.current = 0; cambio() }} />}
    {copia && <Exportar g={g} cerrar={() => setCopia(false)} />}
    {quitar && <Confirmar g={g} boton={g.clase ? 'Eliminar actividad' : g.mision ? 'Eliminar misión' : 'Eliminar partida'} no={() => setQuitar(false)} si={() => { eliminada.current = true; borrar(g); salir() }} />}
    {termino && <Resultado g={g} avance={cargarAvance()} otra={otra} reporte={reporte} menu={salir} />}
    {g.clase?.fin && !quitar && <FinClase g={g} reporte={reporte} menu={alMenu} />}
    {!g.mision && !g.clase && (g.fin || g.gano) && <div className="velo"><div role="dialog" aria-modal="true"><h2>{g.fin ? 'Tu compañía quebró' : '¡Construiste un emporio!'}</h2><p>{g.fin ? 'Pasaste 60 días con la caja en negativo. Prueba con menos deuda, mejor ubicación y solo el personal que haga falta. Tus récords se conservan.' : `Llegaste a 100 millones de patrimonio en ${Math.floor(g.dia / 360)} años y ${Math.floor((g.dia % 360) / 30)} meses. Ya eres Magnate del sureste, y arriba todavía quedan Titán y Leyenda.`}</p>{g.fin ? <button className="principal" onClick={() => { eliminada.current = true; borrar(g); salir() }}>Empezar de cero</button> : <button className="principal" onClick={() => { g.gano = false; cambio() }}>Seguir jugando</button>}<button className="ancho" onClick={reporte}>Hacer reporte en PDF</button></div></div>}
    {rep && <Reporte g={g} cerrar={() => setRep(false)} />}
  </div></Partida.Provider>
}
function App() {
  const [g, setG] = useState<Estado | null>(null), [intro, setIntro] = useState(false), [fuera, setFuera] = useState<'' | 'pregunta' | 'sale'>(''), vez = useRef(0)
  // Repite o sigue la campaña con el mismo nombre, foto, logo y ayuda.
  const otra = (v: Estado, id: string) => { const d = v.rh.dir, p = arma(id, { dir: d.fijo ? d.nombre : '', foto: d.foto, img: d.img, nombre: v.co[0].nombre, logo: v.logo ? { n: v.logo.n, img: v.logo.img } : { n: 0 } }, v.modo); abrirPartida(p); vez.current++; setG(p) }
  if (fuera === 'sale') return <Saliendo volver={() => setFuera('')} />
  if (intro) return <Intro g={g} fin={() => setIntro(false)} />
  return <><AvisoVersion />{fuera && <SeguroSalir guardada={!!g || partidas().length > 0} si={() => { setG(null); setFuera('sale') }} no={() => setFuera('')} />}{g ? <Falla key={vez.current} menu={() => setG(null)}><Juego g={g} otra={id => otra(g, id)} salir={() => setG(null)} cerrar={() => setFuera('pregunta')} /></Falla> : <Inicio cerrar={() => setFuera('pregunta')} verIntro={() => setIntro(true)} jugar={(p, nueva) => { if (!abrirPartida(p)) return false; setG(p); if (nueva) setIntro(true); return true }} />}</>
}
createRoot(document.getElementById('root')!).render(<App />)

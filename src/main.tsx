import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/figtree/wght.css'
import '@fontsource/lilita-one/latin-400.css'
import './estilo.css'
import { CIUDADES } from './motor/datos'
import * as M from './motor/motor'
import type { Empresa, Estado } from './motor/motor'
import { Glifo } from './ui/iconos'
import { Mapa } from './ui/Mapa'
import { Equipo, ElegirRetrato, Retrato } from './ui/Equipo'
import { Empresas, Finanzas, Mercado, Objetivos, Terreno, VistaEmpresa } from './ui/Paneles'
import { cargar, corta, guardar, pct } from './ui/util'

type Vista = null | 'equipo' | 'empresas' | 'mercado' | 'finanzas' | 'objetivos' | { x: number; y: number } | { id: number }
const RITMO = [0, 700, 250, 70]
const NAV = [['mapa', 'Mapa'], ['empresas', 'Empresas'], ['equipo', 'Equipo'], ['mercado', 'Mercado'], ['finanzas', 'Finanzas'], ['objetivos', 'Metas']] as const

function Inicio({ jugar }: { jugar: (g: Estado) => void }) {
  const [previa] = useState(cargar), [ci, setCi] = useState('merida'), [n, setN] = useState('Mi Emporio'), [dir, setDir] = useState(''), [foto, setFoto] = useState(0), [fondo] = useState(() => {
    const g = M.nuevaPartida('merida', '', 11); g.co[0].caja = g.co[1].caja = 1e8
    for (let i = 0; i < 16; i++) M.rival(g, i % 2)
    for (const e of g.emp) e.nombre = { tienda: 'Tienda', fabrica: 'Fábrica', granja: 'Granja' }[e.tipo]
    return g
  })
  return <div className="inicio"><Mapa g={fondo} tic={0} sel={null} tocar={() => {}} />
    <form onSubmit={e => { e.preventDefault(); jugar(M.nuevaPartida(ci, n.trim() || 'Mi Emporio', (Math.random() * 2 ** 31) | 0, dir.trim() || 'Dirección general', foto)) }}>
      <h1>Emporio</h1><p>De una tiendita a dueño de toda la cadena: del campo al mostrador.</p>
      {previa && <button type="button" className="principal" onClick={() => jugar(previa)}>Continuar con {previa.co[0].nombre}<small>{CIUDADES.find(c => c.id === previa.ciudad)?.nombre}, {M.fecha(previa.dia)}</small></button>}
      <label htmlFor="director">Tu nombre, como director general</label><input id="director" className="campo" maxLength={26} placeholder="Escribe tu nombre" autoComplete="off" value={dir} onChange={e => setDir(e.target.value)} />
      <ElegirRetrato id="inicio" valor={foto} elegir={setFoto} />
      <label htmlFor="nombre">Nombre de tu compañía</label><input id="nombre" className="campo" maxLength={22} value={n} onChange={e => setN(e.target.value)} />
      <fieldset><legend>Ciudad</legend>{CIUDADES.map(c => <label key={c.id} className="ciudad"><input id={'c-' + c.id} type="radio" name="ciudad" checked={ci === c.id} onChange={() => setCi(c.id)} /><span><b>{c.nombre}</b><em>{c.nivel}</em><small>{c.texto} Inflación {pct(c.inflacion)}, crédito {pct(c.interes)}.</small></span></label>)}</fieldset>
      <button className={previa ? '' : 'principal'}>Empezar partida nueva</button>
      <p className="nota">{previa ? 'Empezar de nuevo reemplaza la partida guardada. ' : ''}Las cifras de cada ciudad son inventadas para el juego.</p>
    </form></div>
}

function Juego({ g, salir }: { g: Estado; salir: () => void }) {
  const [tic, setTic] = useState(0), [vel, setVel] = useState(0), [vista, setVista] = useState<Vista>(null), [msg, setMsg] = useState<string | null>(null), hoja = useRef<HTMLElement>(null)
  const cambio = useCallback(() => setTic(t => t + 1), [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 3800); return () => clearTimeout(t) }, [msg])
  useEffect(() => {
    if (!vel || g.fin) return
    const t = setInterval(() => {
      const a0 = g.avisos[0], gano = g.gano; M.dia(g); if (g.dia % 10 === 0) guardar(g)
      if (g.avisos[0] !== a0) setMsg(g.avisos[0].txt)
      if (g.fin || (g.gano && !gano)) setVel(0)
      cambio()
    }, RITMO[vel]); return () => clearInterval(t)
  }, [vel, g, cambio])
  useEffect(() => {
    const f = () => { guardar(g); if (document.hidden) setVel(0) }
    document.addEventListener('visibilitychange', f); addEventListener('pagehide', f)
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).matches('input,button')) return; if (e.key === ' ') { e.preventDefault(); setVel(v => (v ? 0 : 1)) } if ('123'.includes(e.key)) setVel(+e.key); if (e.key === 'Escape') setVista(null) }
    addEventListener('keydown', k)
    return () => { guardar(g); document.removeEventListener('visibilitychange', f); removeEventListener('pagehide', f); removeEventListener('keydown', k) }
  }, [g])
  const clave = vista === null ? '' : typeof vista === 'string' ? vista : 'id' in vista ? 'e' + vista.id : `t${vista.x},${vista.y}`
  useEffect(() => { hoja.current?.scrollTo(0, 0) }, [clave])
  // Botón "atrás" de Android (solo dentro de la app nativa)
  const refV = useRef(vista); refV.current = vista
  useEffect(() => {
    let quita = () => {}, vivo = true
    import('@capacitor/core').then(async ({ Capacitor }) => {
      if (!Capacitor.isNativePlatform()) return
      const { App } = await import('@capacitor/app')
      const h = await App.addListener('backButton', () => { if (refV.current) setVista(null); else { guardar(g); App.minimizeApp() } })
      if (vivo) quita = () => { h.remove() }; else h.remove()
    })
    return () => { vivo = false; quita() }
  }, [g])

  const abrir = (e: Empresa) => setVista({ id: e.id }), c = g.co[0]
  const ctx = { g, cambio, abrir, aviso: setMsg, cerrar: () => setVista(null) }
  const e = vista && typeof vista === 'object' && 'id' in vista ? g.emp.find(f => f.id === vista.id) : undefined
  const sel = e ?? (vista && typeof vista === 'object' && 'x' in vista ? vista : null)
  const pend = M.MISIONES.find(m => !g.hechas.includes(m.id)), ult = c.hist.at(-1)
  return <div className={'juego' + (vista ? ' abierto' : '')}>
    <header><button className="yo-foto" aria-label="Ver tu equipo" onClick={() => setVista('equipo')}><Retrato n={g.rh.dir.foto} s={48} /></button><div className="marca"><b>{c.nombre}</b><span>{M.ciudad(g).nombre}</span></div>
      <div className="caja"><b className={c.caja < 0 ? 'mal' : ''}>{corta(c.caja)}</b><span>{ult ? <>{corta(ult.neta)} mes pasado</> : 'en caja'}</span></div>
      <div className="tiempo"><span>{M.fecha(g.dia)}</span><div role="group" aria-label="Velocidad">{['Pausa', 'Normal', 'Rápido', 'Muy rápido'].map((t, i) => <button key={t} aria-label={t} aria-pressed={vel === i} onClick={() => setVel(i)}>{i ? <>{Array.from({ length: i }, (_, k) => <Glifo key={k} n="play" s={12} />)}</> : <Glifo n="pausa" s={18} />}</button>)}</div></div></header>
    <main><Mapa g={g} tic={g.dia % 5 ? 0 : g.dia} sel={sel} tocar={(x, y) => { const f = g.emp.find(q => q.x === x && q.y === y); setVista(f ? { id: f.id } : { x, y }) }} />
      {!vista && pend && <button className="mision" onClick={() => setVista('objetivos')}><Glifo n="objetivos" /><span>{pend.txt}</span></button>}
      <div className="toast" role="status">{msg && <p>{msg}</p>}</div></main>
    {vista && <aside ref={hoja}><button className="cerrar" aria-label="Cerrar" onClick={() => setVista(null)}><Glifo n="x" /></button>
      {vista === 'equipo' ? <Equipo {...ctx} /> : vista === 'empresas' ? <Empresas {...ctx} /> : vista === 'mercado' ? <Mercado {...ctx} /> : vista === 'finanzas' ? <Finanzas {...ctx} /> : vista === 'objetivos' ? <Objetivos {...ctx} salir={salir} /> : e ? <VistaEmpresa key={clave} {...ctx} e={e} /> : 'x' in vista ? <Terreno key={clave} {...ctx} {...vista} /> : <p>Esta empresa ya no existe.</p>}</aside>}
    <nav>{NAV.map(([k, t]) => <button key={k} aria-pressed={k === 'mapa' ? !vista : vista === k} onClick={() => setVista(k === 'mapa' ? null : k)}><Glifo n={k} /><span>{t}</span></button>)}</nav>
    {(g.fin || g.gano) && <div className="velo"><div role="dialog" aria-modal="true"><h2>{g.fin ? 'Tu compañía quebró' : '¡Construiste un emporio!'}</h2><p>{g.fin ? 'Pasaste 60 días con la caja en negativo. Prueba con menos deuda y tiendas mejor ubicadas.' : `Llegaste a 10 millones de patrimonio en ${Math.floor(g.dia / 360)} años y ${Math.floor((g.dia % 360) / 30)} meses.`}</p>{g.fin ? <button className="principal" onClick={salir}>Volver al inicio</button> : <button className="principal" onClick={() => { g.gano = false; cambio() }}>Seguir jugando</button>}</div></div>}
  </div>
}
function App() {
  const [g, setG] = useState<Estado | null>(null)
  return g ? <Juego g={g} salir={() => setG(null)} /> : <Inicio jugar={p => { guardar(p); setG(p) }} />
}
createRoot(document.getElementById('root')!).render(<App />)

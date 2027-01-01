import { DeRH } from './Equipo'
import { Invertir } from './Invertir'
import { Analisis, Que } from './Estudio'
import * as ES from '../motor/estudio'
import { Control, ControlEmpresa } from './Control'
import type { Termino } from '../motor/estudio'
import { anotar } from '../motor/bitacora'
import { PanelMision } from './Campana'
import { Rango } from './Rangos'
import { PanelClase } from './Clase'
import { Fragment, useRef, useState } from 'react'
import * as D from '../motor/datos'
import type { Depto, Tipo } from '../motor/datos'
import * as M from '../motor/motor'
import type { Empresa, Estado, Libro, Unidad } from '../motor/motor'
import * as RH from '../motor/rh'
import { dondeFalta, MODOS, modoDe } from '../motor/asesor'
import * as SOC from '../motor/socios'
import { Glifo, Icono } from './iconos'
import { MiLogo } from './Logo'
import { corta, num, pct, plata, precio } from './util'
import { Interior } from './Interior'
import { Planta } from './Planta'
import { Ingenieria, Proyecto } from './Ingenieria'
import { esPlanta } from '../motor/industrial'
import { Oficina } from './Oficina'
import { Aspira, Iniciales } from './Personas'
import { Apoyo, Bolsa } from './Bolsa'
import { cabeChica, cuentasCedis, esApoyo, genteOficina, oficina } from '../motor/corporativo'
import { nombreOficio } from '../motor/datos'

const { P } = D
export interface Ctx { g: Estado; cambio: () => void; abrir: (e: Empresa) => void; aviso: (t: string) => void; cerrar: () => void; /** abre un lugar del mapa con el negocio ya elegido */ lote?: (x: number, y: number, tipo: Tipo) => void; /** abre la ficha de alguien del personal */ ficha?: (q: RH.Empleado | RH.Ejecutivo) => void }
const signo = (v: number) => (v < -0.5 ? 'mal' : 'bien')

const Lista = ({ r }: { r: { txt: string; ok: boolean }[] }) => <ul className="reqs">{r.map(q => <li key={q.txt} className={q.ok ? 'si' : ''}>{q.txt}</li>)}</ul>

// ---------- Ciudades ----------
/** Nombre de la ciudad de una empresa, cuando operas en varias. */
export const donde = (g: Estado, e: Empresa) => (g.abiertas.length > 1 ? M.ciudadId(e.ci).nombre : '')
export function Ciudades({ g, ir }: { g: Estado; ir: (id: string) => void }) {
  return <div className="ciudades" role="group" aria-label="Ciudad en el mapa">{D.CIUDADES.map(c => { const ab = g.abiertas.includes(c.id), n = g.emp.filter(e => e.co === 0 && e.ci === c.id).length
    return <button key={c.id} aria-pressed={g.ciudad === c.id} aria-label={`${c.nombre}, ${ab ? `${n} ${n === 1 ? 'empresa' : 'empresas'}` : 'sin abrir'}`} className={ab ? '' : 'nueva'} onClick={() => ir(c.id)}>{c.nombre}{ab && n > 0 && <b>{n}</b>}</button> })}</div>
}
export function Plaza({ g, cambio, aviso, cerrar }: Ctx) {
  const c = M.ciudad(g), k = M.costoPlaza(g), r = M.requisitosPlaza(g), cerca = [...g.abiertas].sort((a, b) => D.km(a, c.id) - D.km(b, c.id))[0], des = D.DESASTRES[c.id]
  return <><h2>Llegar a {c.nombre}</h2><p>{c.texto}</p>
    <dl><dt>Dificultad</dt><dd>{c.dificultad}</dd><dt>Crecimiento</dt><dd>{c.crecimiento}</dd><dt>Riesgo</dt><dd>{c.riesgo}{des ? `, ${des.nombre.toLowerCase()}` : ''}</dd><dt>Por carretera desde {M.ciudadId(cerca).nombre}</dt><dd>{D.km(cerca, c.id)} km</dd><dt>Abrir una tienda ahí</dt><dd>{corta(M.costoSucursal(g))}</dd></dl>
    <h3>Para abrir la plaza necesitas</h3><Lista r={r} />
    <p className="nota">La caja, el crédito y tu marca son de toda la compañía. Tus talleres y fábricas pueden surtir a otra ciudad pagando el flete por carretera. Necesitarás una dirección regional: donde no estás tú ni nadie a cargo, las tiendas venden 12 % menos.</p>
    <div className="pie"><button className="principal" disabled={r.some(q => !q.ok)} onClick={() => { if (M.abrirPlaza(g)) { cambio(); cerrar(); aviso(`Ya operas en ${c.nombre}. Renta un local para abrir ahí tu primera tienda.`) } }}>Abrir plaza por {corta(k)}</button></div></>
}

// ---------- Terreno o local ----------
export function Terreno({ x, y, ini, ...c }: Ctx & { x: number; y: number; ini?: { tipo: Tipo; ps: string[] } }) {
  const { g } = c, t = g.mapa[M.idx(x, y)], ci = M.ciudad(g), renta = M.seRenta(g, x, y)
  const atiende = g.emp.find(e => e.co === 0 && e.id === g.rh.dueno)
  const tipos = (['tienda', 'taller', 'oficina', 'fabrica', 'granja', 'cedis'] as Tipo[]).filter(k => M.permitido(g, k, x, y))
  const [tipo, setTipo] = useState<Tipo | undefined>(ini && tipos.includes(ini.tipo) ? ini.tipo : g.inicio === 'taller' && tipos.includes('taller') && !g.emp.some(e => e.co === 0) ? 'taller' : tipos[0]), [ps, setPs] = useState<string[]>(ini?.ps ?? [])
  const cabeSuper = t.t === 'lote' && tipos.includes('tienda'), [sup, setSup] = useState(cabeSuper && ini?.tipo === 'tienda' && !ini.ps.length)
  if (!tipos.length || !tipo || !tipos.includes(tipo)) {
    const n = { agua: ci.borde === 'rio' ? 'Río' : 'Mar', selva: 'Selva', via: 'Calle', edificio: 'Edificio sin locales libres', parque: 'Parque', puerto: ci.llegada.replace(/^./, l => l.toUpperCase()), lote: 'Terreno', campo: 'Campo' }[t.t]
    return <><h2>{n}</h2><p>{t.t === 'puerto' ? 'Aquí llega la mercancía de los mayoristas. Cuanto más cerca estés, menos pagas de flete.' : 'Aquí no puedes abrir nada. Busca un edificio con letrero rosa para rentar un local.'}</p></>
  }
  const lista = tipo === 'taller' ? D.EN_TALLER : tipo === 'granja' ? D.EN_GRANJA : D.EN_TIENDA, max = M.MAX_PLANTILLA[tipo], total = M.costoTotal(g, tipo, x, y, ps), res = M.reservaBanco(g), caja = g.co[0].caja
  const reqs = M.requisitos(g, 0, tipo, renta), falta = reqs.some(r => !r.ok), mes = M.rentaMes(g, x, y), n = M.plantilla(tipo, ps).length
  const toca = (p: string) => setPs(ps.includes(p) ? ps.filter(q => q !== p) : max === 1 ? [p] : ps.length < max ? [...ps, p] : [...ps.slice(1), p])
  return <>
    <h2>{M.yaListo(g, x, y) ? 'Local ya acondicionado' : renta ? 'Local en renta' : t.t === 'campo' ? 'Terreno rural' : 'Terreno en venta'}</h2>
    <div className="cifras"><div><b>{corta(renta ? mes : M.precioSuelo(g, x, y))}</b><span>{renta ? 'renta al mes' : 'precio del suelo'}</span></div>{tipo === 'tienda' && <div><b>{Math.round(M.transito(x, y) * 100)}</b><span>tránsito de clientes</span></div>}<div><b>{M.dist({ x, y }, M.PUERTO)}</b><span>calles {ci.llegada === 'central de carga' ? 'a la' : 'al'} {ci.llegada}</span></div></div>
    {(tipos.length > 1 || cabeSuper) && <div className="seg">{tipos.map(k => <button key={k} aria-pressed={!sup && tipo === k} onClick={() => { setTipo(k); setPs([]); setSup(false) }}><Glifo n={k} /> {k === 'oficina' && cabeChica(g) ? 'Oficina' : D.TIPOS[k].nombre}</button>)}{cabeSuper && <button aria-pressed={sup} onClick={() => setSup(true)}><Glifo n="super" /> Supermercado</button>}</div>}
    {sup ? <Super {...c} x={x} y={y} /> : tipo === 'fabrica' ? <><p>{D.TIPOS.fabrica.texto}</p><Nave {...c} x={x} y={y} ini={ini?.tipo === 'fabrica' ? ini.ps[0] : undefined} /></> : <>
    <p>{tipo === 'oficina' && !falta && cabeChica(g) ? <><b>{D.OFICINA_CHICA.nombre}.</b> {D.OFICINA_CHICA.texto} Necesita {genteOficina(true)} empleados: recepción y limpieza.</> : D.TIPOS[tipo].texto}{tipo === 'tienda' && M.yaListo(g, x, y) && ' Aquí ya hubo un abarrotes: el piso, la cortina y los estantes están listos.'}</p>
    {reqs.length > 0 && <><h3>{tipo === 'tienda' ? 'Para comprar y construir necesitas' : `Para abrir ${{ granja: 'una granja', taller: 'un taller', cedis: 'un centro de distribución', oficina: 'tu oficina' }[tipo]} necesitas`}</h3><Lista r={reqs} /></>}
    {falta && tipo === 'tienda' && <p>Mientras tanto, renta: busca edificios con letrero rosa.</p>}
    {tipo === 'cedis' && !falta && <NotaCedis g={g} />}
    {!falta && <>
      {max > 0 && <><h3>{max === 1 ? 'Elige el producto' : `Elige hasta ${max} productos`}</h3>
      <div className="prods">{lista.map(p => <button key={p.id} aria-pressed={ps.includes(p.id)} disabled={tipo === 'taller' && !!M.yaTiene(g, p.id)} onClick={() => toca(p.id)}><Icono p={p.id} s={32} /><span>{tipo === 'taller' ? D.TALLER[p.id].nombre : p.nombre}</span>{tipo === 'taller' && <small>{M.yaTiene(g, p.id) ? 'ya tienes' : corta(D.TALLER[p.id].inversion * g.pl * ci.inversion)}</small>}{tipo === 'tienda' && <small className={p.gancho ? 'gan' : ''}>deja {Math.round(p.margen * 100)} %</small>}</button>)}</div></>}
      {tipo === 'tienda' && <p className={ps.length > 1 && ps.reduce((a, p) => a + P[p].margen, 0) / ps.length < 0.155 ? 'mal' : 'nota'}>{ps.length > 1 && ps.reduce((a, p) => a + P[p].margen, 0) / ps.length < 0.155 ? 'Casi todo deja muy poco: con esta mezcla es difícil pagar renta y sueldos.' : 'Refrescos y tortillas dejan poco, pero atraen gente que compra lo demás. Combina uno con productos que dejen más.'}</p>}
      {tipo === 'taller' && ps[0] && <NotaTaller g={g} p={ps[0]} />}
      {tipo === 'granja' && <p className="nota">Todo lo que cosechas se queda en tus negocios. La verdura va directo a tus tiendas; lo demás lo usan tus talleres y fábricas. En cada casilla de ventas puedes permitir que también le venda a otros.</p>}
      <dl><dt>{renta ? `Depósito, ${D.DEPOSITO} meses de renta` : 'Terreno'}</dt><dd>{plata(renta ? mes * D.DEPOSITO : M.precioSuelo(g, x, y))}</dd><dt>{tipo === 'taller' ? 'Equipo y adaptación' : tipo === 'oficina' && renta ? 'Adaptar y amueblar' : renta ? 'Adaptar: enfriadores, estantes y caja' : 'Construcción'}</dt><dd>{plata(M.costoObra(g, tipo, x, y, ps))}</dd>{max > 0 && <><dt>Equipar {n} departamentos</dt><dd>{plata(n * M.costoDepto(g, tipo))}</dd></>}<dt>Te queda en caja</dt><dd className={caja < total + res ? 'mal' : ''}>{plata(caja - total)}</dd>{res > 0 && <><dt>De eso, reserva que pide tu banco</dt><dd>{plata(res)}</dd></>}</dl>
      {tipo === 'oficina' && atiende && <p className="nota">Al abrirla trabajarás aquí y dejarás de atender {atiende.nombre}. Asegúrate de tener ahí personal completo y a alguien que supervise.</p>}
      {tipo === 'tienda' && <p className="nota">Guarda dinero para mercancía, sueldos y la renta de los primeros meses.</p>}
      <div className="pie"><button className="principal" disabled={(max > 0 && !ps.length) || caja < total + res} onClick={() => {
        const e = M.construir(g, 0, tipo, x, y, ps); if (e) { c.cambio(); c.abrir(e); c.aviso(tipo === 'oficina' ? g.avisos.find(a => a.dia === g.dia && a.txt.startsWith(`Ya trabajas en ${e.nombre}`))?.txt ?? `${e.nombre} lista. Ahí trabajas tú; falta contratar personal.` : g.rh.dueno === e.id && tipo === 'taller' ? `Abriste ${e.nombre}. Tú trabajas ahí; contrata a una persona más.` : g.rh.dueno === e.id ? `${e.nombre} abierta. Tú la atiendes; contrata cuando lo necesites.` : `${e.nombre} lista. Falta contratar personal.`) }
      }}>{renta ? 'Rentar y abrir' : 'Construir'} por {corta(total)}</button>{caja < total + res && <p className="mal">Te faltan {corta(total + res - caja)}{res > 0 && `, contando los ${corta(res)} de reserva que pide tu banco`}.</p>}</div></>}
    </>}
  </>
}

/** Cambiar cinco tiendas por un supermercado, con la cuenta completa a la vista. */
function Super({ g, x, y, cambio, abrir, aviso }: Ctx & { x: number; y: number }) {
  const l = M.entregables(g), [ids, setIds] = useState(() => l.slice(0, D.SUPER.tiendas).map(e => e.id)), [parte, setParte] = useState(0.5)
  const reqs = M.requisitosSuper(g), dan = l.filter(e => ids.includes(e.id)), q = M.cotizarSuper(g, x, y, dan, parte), res = M.reservaBanco(g), caja = g.co[0].caja, faltan = D.SUPER.tiendas - dan.length
  const deja = dan.reduce((a, e) => a + e.hist.slice(-3).reduce((s, v) => s + v, 0) / Math.max(1, Math.min(3, e.hist.length)), 0), corto = q.contado + res - caja
  const z = M.estimarSuper(g, x, y, dan), mil = (v: number) => Math.round(v / 1000) * 1000, est = mil(z.deja), quita = mil(z.quita), mas = est - quita - deja
  return <><p>Entregas cinco tiendas y a cambio construyes un formato grande: vende todo el surtido, incluida la ropa, y siempre es propio. Cuenta como cinco tiendas para todo lo que las pide.</p>
    <h3>Para construirlo necesitas</h3><Lista r={reqs} />
    {reqs.every(r => r.ok) ? <>
      <h3>Tiendas que entregas <small>{dan.length} de {D.SUPER.tiendas}</small></h3><p className="nota">Marqué las que menos te dejan. Su personal y su mercancía pasan al supermercado, sin liquidaciones.</p>
      <div className="lista">{l.map(e => { const on = ids.includes(e.id); return <button key={e.id} aria-pressed={on} disabled={!on && !faltan} onClick={() => setIds(on ? ids.filter(i => i !== e.id) : [...ids, e.id])}><span>{e.nombre}{e.rentado ? '' : ', local propio'}</span><small>{corta(e.hist.at(-1) ?? 0)} el mes pasado</small></button> })}</div>
      <h3>¿Cuánto pides a crédito?</h3><div className="seg">{D.SUPER.credito.map(k => <button key={k} aria-pressed={parte === k} onClick={() => setParte(k)}>{k ? pct(k) : 'Nada'}</button>)}</div>
      <dl><dt>Terreno</dt><dd>{plata(q.suelo)}</dd><dt>Obra</dt><dd>{plata(q.obra)}</dd><dt>Equipar pasillos</dt><dd>{plata(q.equipo)}</dd><dt><b>Cuesta</b></dt><dd><b>{plata(q.total)}</b></dd><dt>Valen tus {dan.length} tiendas</dt><dd>−{plata(q.tiendas)}</dd>{q.credito > 0 && <><dt>Crédito al {pct(q.tasa)} anual</dt><dd>−{plata(q.credito)}</dd></>}<dt><b>Pagas hoy</b></dt><dd><b>{plata(q.contado)}</b></dd><dt>Te queda en caja</dt><dd className={corto > 0 ? 'mal' : ''}>{plata(caja - q.contado)}</dd>{res > 0 && <><dt>De eso, reserva que pide tu banco</dt><dd>{plata(res)}</dd></>}</dl>
      {q.credito > 0 && <p className="nota">Los primeros {D.SUPER.gracia} meses pagas {plata(q.interes)} de intereses. Después, {plata(q.cuota)} al mes hasta completar {D.SUPER.meses / 12} años.</p>}
      {!faltan && <><h3>¿Te conviene?</h3><dl><dt>Esas tiendas te dejan hoy, al mes</dt><dd className={deja < 0 ? 'mal' : ''}>{plata(deja)}</dd><dt>El supermercado dejaría cerca de</dt><dd>{plata(est)}</dd>{quita > 0 && <><dt>Les quitaría a tus otras tiendas de la ciudad</dt><dd className="mal">−{plata(quita)}</dd></>}{q.credito > 0 && <><dt>Pago del crédito, tras la gracia</dt><dd>{plata(q.cuota)}</dd></>}</dl>
        <p className={mas > 0 && mas >= q.cuota ? '' : 'mal'}>{mas <= 0 ? 'Con estas tiendas perderías dinero al cambiar: ya venden bien por separado. Prueba entregar otras o espera.' : mas < q.cuota ? `Dejaría ${plata(mas)} más al mes, pero no alcanza para el pago del crédito: el resto saldría de tus demás negocios.` : `Dejaría ${plata(mas)} más al mes. Recuperarías la inversión en unos ${Math.ceil(q.resta / mas / 12)} ${q.resta / mas <= 12 ? 'año' : 'años'}, sin contar intereses.`}</p>
        <p className="nota">Es un cálculo con los precios y la competencia de hoy, con personal completo y buen clima laboral. Los primeros meses rinde menos: guarda dinero para llenar los pasillos y completar el personal.{q.pierde > 1000 && ` Este mes verás además una pérdida contable de ${corta(q.pierde)}, porque el equipo de tus tiendas vale menos al entregarlo que en tus libros. No sale de tu caja.`}</p></>}
      {!q.presta && <p className="mal">El banco no te presta tanto: pide cinco tiendas con ganancias y que no debas más de {pct(D.SUPER.tope)} de lo que tienes.</p>}
      <div className="pie"><button className="principal" disabled={!!faltan || corto > 0 || !q.presta} onClick={() => { const e = M.abrirSuper(g, x, y, ids, parte); if (e) { cambio(); abrir(e); aviso(`${e.nombre} abierto. Revisa si le falta personal.`) } }}>Cambiar {D.SUPER.tiendas} tiendas y pagar {corta(q.contado)}</button>{faltan > 0 ? <p className="mal">Elige {faltan} {faltan === 1 ? 'tienda' : 'tiendas'} más.</p> : corto > 0 && <p className="mal">Te faltan {corta(corto)}.</p>}</div>
    </> : <p className="nota">Con tus terrenos de hoy costaría cerca de {corta(q.total)}, menos lo que valgan tus cinco tiendas. Puedes pagar una parte a crédito.</p>}</>
}
/** Mudar un taller a fábrica: requisitos del giro, préstamo de hasta la mitad y gasto fijo. */
function Nave({ g, x, y, ini, cambio, abrir, aviso }: Ctx & { x: number; y: number; ini?: string }) {
  const listos = D.EN_FABRICA.filter(q => M.requisitosFabrica(g, q.id).every(r => r.ok)), [p, setP] = useState(() => ini ?? listos[0]?.id ?? D.EN_FABRICA.find(q => M.tallerPara(g, q.id))?.id ?? 'pan'), [parte, setParte] = useState(0.5)
  const reqs = M.requisitosFabrica(g, p), t = M.tallerPara(g, p), q = M.cotizarFabrica(g, x, y, p, parte), f = M.fijosFabrica(g, p), res = M.reservaBanco(g), caja = g.co[0].caja, pide = q.contado + q.arranque + res, corto = pide - caja, ok = reqs.every(r => r.ok)
  const n = Math.min(6, t?.hist.length ?? 0), deja = n ? t!.hist.slice(-n).reduce((a, v) => a + v, 0) / n : 0
  return <><p>Una fábrica no empieza de cero: nace de un taller que ya domina el producto y no se da abasto. El taller se convierte en la fábrica, con su personal y su mercancía.</p>
    <h3>¿Qué vas a producir?</h3><div className="prods">{D.EN_FABRICA.map(k => <button key={k.id} aria-pressed={p === k.id} onClick={() => setP(k.id)}><Icono p={k.id} s={32} /><span>{k.nombre}</span><small>{listos.includes(k) ? 'Ya puedes' : D.FABRICAS[k.id]}</small></button>)}</div>
    <p className="receta">Necesita {Object.keys(P[p].receta!).map(m => P[m].nombre.toLowerCase()).join(', ')}. Los comprará a mayoristas hasta que tengas una granja.{P[p].soloSuper && ' La ropa se vende al mayoreo y en tus supermercados; los abarrotes no la manejan.'}</p>
    <h3>Para abrirla necesitas</h3>{reqs.length ? <Lista r={reqs} /> : <p>Ya dominas este giro: tienes una fábrica trabajando.</p>}
    <h3>¿Cuánto pides prestado?</h3><div className="seg">{D.MUDANZA.credito.map(k => <button key={k} aria-pressed={parte === k} onClick={() => setParte(k)}>{k ? pct(k) : 'Nada'}</button>)}</div><p className="nota">El banco presta como máximo la mitad de lo que vale la fábrica.</p>
    <dl><dt>Terreno</dt><dd>{plata(q.suelo)}</dd><dt>Nave</dt><dd>{plata(q.obra)}</dd><dt>Maquinaria</dt><dd>{plata(q.equipo)}</dd><dt><b>Vale la fábrica</b></dt><dd><b>{plata(q.total)}</b></dd>{q.taller > 0 && <><dt>Recuperas del taller</dt><dd>−{plata(q.taller)}</dd></>}{q.credito > 0 && <><dt>Préstamo al {pct(q.tasa)} anual</dt><dd>−{plata(q.credito)}</dd></>}<dt><b>Pagas hoy</b></dt><dd><b>{plata(q.contado)}</b></dd><dt>Para arrancar: {D.MUDANZA.nomina} meses de sueldos y materia prima</dt><dd>{plata(q.arranque)}</dd>{res > 0 && <><dt>Reserva que pide tu banco</dt><dd>{plata(res)}</dd></>}<dt><b>Debes tener en caja</b></dt><dd className={corto > 0 ? 'mal' : ''}><b>{plata(pide)}</b></dd></dl>
    {q.credito > 0 && <p className="nota">Los primeros {D.MUDANZA.gracia} meses pagas {plata(q.interes)} de intereses. Después, {plata(q.cuota)} al mes hasta completar {D.MUDANZA.plazo / 12} años.</p>}
    <h3>Lo que gastará cada mes, venda o no</h3><dl><dt>Sueldos de {f.gente} personas</dt><dd>{plata(f.nomina)}</dd><dt>Luz, agua y servicios</dt><dd>{plata(f.luz)}</dd><dt>Desgaste de nave y máquinas</dt><dd>{plata(f.desgaste)}</dd>{q.credito > 0 && <><dt>Pago del préstamo, tras la gracia</dt><dd>{plata(q.cuota)}</dd></>}<dt><b>Total</b></dt><dd><b>{plata(f.nomina + f.luz + f.desgaste + q.cuota)}</b></dd></dl>
    <p className="nota">{t && n > 0 && `${t.nombre} te deja hoy ${plata(deja)} al mes. `}La fábrica puede producir unas diez veces más que un taller, pero solo conviene si vende ese volumen: a tus negocios y a mayoristas.</p>
    <Proyecto g={g} p={p} q={q} />
    {!q.presta && <p className="mal">El banco no te presta tanto: deberías más de {pct(D.MUDANZA.tope)} de lo que tienes. Pide menos o paga otras deudas.</p>}
    <div className="pie"><button className="principal" disabled={!ok || corto > 0 || !q.presta} onClick={() => { const e = M.abrirFabrica(g, x, y, p, parte); if (e) { cambio(); abrir(e); aviso(`${e.nombre} lista. Contrata al personal que falta.`) } }}>{t ? 'Mudar el taller' : 'Construir'} y pagar {corta(q.contado)}</button>{!ok ? <p className="mal">Todavía no cumples los requisitos de este giro.</p> : corto > 0 && <p className="mal">Te faltan {corta(corto)}.</p>}</div></>
}
function NotaCedis({ g }: { g: Estado }) {
  const q = cuentasCedis(g, g.ciudad), ya = g.emp.some(e => e.co === 0 && e.tipo === 'cedis')
  return ya ? <p className="nota">Otro centro sirve si el primero ya no alcanza para todas tus tiendas o si tienes varias en esta ciudad.</p> : <p className={q.ahorro > q.gasto ? 'nota' : 'mal'}>Con tus compras de hoy ahorrarías cerca de {plata(q.ahorro)} al mes y operarlo costaría unos {plata(q.gasto)}.{q.ahorro > q.gasto ? '' : ' Todavía no se paga solo: espera a vender más.'}</p>
}
function NotaTaller({ g, p }: { g: Estado; p: string }) {
  const ts = M.tiendasDe(g, 0), n = ts.filter(e => e.u.some(u => u?.t === 'venta' && u.p === p)).length, primero = g.inicio === 'taller' && !g.emp.some(e => e.co === 0), gente = D.TALLER[p].gente
  return <><p className="receta">Compra {Object.keys(P[p].receta!).map(m => P[m].nombre.toLowerCase()).join(' y ')} y ocupa {gente === 1 ? '1 persona' : `${gente} personas`}{primero && ', contándote a ti'}.</p>
    <p className={n < 2 && ts.length ? 'mal' : 'nota'}>{!ts.length ? `Le venderás a ${P[p].soloSuper ? 'boutiques y mercados' : 'los abarrotes'} de la zona.${P[p].soloSuper ? '' : ' Cuando abras tiendas, también las surtirá.'}` : n === 0 ? `Ninguna de tus tiendas vende ${P[p].nombre.toLowerCase()}: dependerías solo de ${P[p].soloSuper ? 'boutiques y mercados' : 'abarrotes'} de la zona.` : n < 3 ? `${n === 1 ? 'Solo 1 de tus tiendas vende' : `${n} de tus tiendas venden`} ${P[p].nombre.toLowerCase()}. El equipo estaría ocioso parte del día: lo pagan las ventas a vecinos.` : `${n} de tus tiendas venden ${P[p].nombre.toLowerCase()}: hay volumen para aprovecharlo.`}</p></>
}

// ---------- Vacantes ----------
/** Dónde falta gente, para contratar ahí mismo. */
export function Vacantes({ puesto, ...c }: Ctx & { /** lleva al puesto de dirección */ puesto: (p: RH.Puesto) => void }) {
  const { g } = c, { negocios, puestos } = dondeFalta(g), [ve, setVe] = useState<number | null>(negocios[0]?.e.id ?? null), total = negocios.reduce((a, x) => a + x.n, 0) + puestos.length
  const abre = negocios.some(x => x.e.id === ve) ? ve : null
  return <><h2>Vacantes</h2>{!total ? <p>Tu plantilla está completa: no falta nadie.</p> : <p>{total === 1 ? 'Te falta 1 persona' : `Te faltan ${total} personas`}. Con lugares vacíos vendes y produces menos.</p>}
    <DeRH g={g} cambio={c.cambio} />
    {negocios.length > 0 && <h3>En tus negocios</h3>}
    {negocios.map(({ e, n }) => { const h = [...new Set(e.tipo === 'oficina' ? RH.huecos(g, e) : [])], hay = RH.aspirantes(g, e).length
      return <section className="editor plazas" key={e.id}><button className="abre" aria-expanded={abre === e.id} onClick={() => setVe(abre === e.id ? null : e.id)}><span><b>{e.nombre}</b><small className="bloque">{donde(g, e) && `${donde(g, e)}. `}Tiene {RH.enEmpresa(g, e).length} de {RH.necesita(g, e)}{hay > 0 && `. ${hay} ${hay === 1 ? 'candidato espera' : 'candidatos esperan'}`}</small></span><b className="mal">{n === 1 ? 'Falta 1' : `Faltan ${n}`}</b></button>
        {abre === e.id && <>{h.length > 0 && <p>Puestos sin cubrir: {h.map(o => D.OFICIOS[o].nombre.toLowerCase()).join(', ')}.</p>}<Aspirantes g={g} cambio={c.cambio} aviso={c.aviso} e={e} /><button onClick={() => c.abrir(e)}>Ver {e.nombre}</button></>}</section> })}
    {puestos.length > 0 && <><h3>En tu dirección</h3><div className="opciones">{puestos.map(p => <button key={p} onClick={() => puesto(p)}><b>{RH.datosPuesto(p).nombre}</b><small>{RH.datosPuesto(p).texto} Toca para ver a los candidatos.</small></button>)}</div></>}</>
}

// ---------- Empresa ----------
export function VistaEmpresa({ e, ...c }: Ctx & { e: Empresa }) {
  const { g } = c, mia = e.co === 0, [i, setI] = useState<number | null>(null), [ask, setAsk] = useState(false), plano = useRef<HTMLDivElement>(null)
  const ult = e.hist.at(-1), ls = M.enlaces(e), u = i === null ? null : e.u[i]
  return <>
    <h2>{e.nombre}</h2>{donde(g, e) && <p className="nota">{donde(g, e)}{mia && RH.descuidada(g, e.ci) ? '. Sin ti y sin dirección regional vende 12 % menos.' : ''}</p>}
    <p>{mia ? `Mes en curso: ` : `De ${g.co[e.co].nombre}. Mes en curso: `}<b className={signo(M.resultado(e.mes))}>{plata(M.resultado(e.mes))}</b>{ult !== undefined && <> · Mes pasado: <b className={signo(ult)}>{plata(ult)}</b></>}</p>
    {mia && e.mal?.some(x => x.hasta >= g.dia) && <p className="nota">Ahora: {[...new Set(e.mal.filter(x => x.hasta >= g.dia).map(x => x.txt))].join('; ')}.</p>}
    {mia && e.tipo === 'oficina' && <Oficina g={g} ficha={c.ficha} />}
    {mia && (e.tipo === 'fabrica' || e.tipo === 'cedis' || e.tipo === 'taller' || e.tipo === 'granja') && <Planta key={e.id} g={g} e={e} ficha={c.ficha} />}
    {esApoyo(e) && <Apoyo g={g} e={e} cambio={c.cambio} aviso={c.aviso} />}
    {mia && e.sup && <p className="nota">Cuenta como {D.SUPER.tiendas} tiendas. Cada pasillo compra, guarda y vende un producto.</p>}
    {mia && e.tipo === 'tienda' && <Interior key={e.id} g={g} e={e} ficha={c.ficha} />}
    {!esApoyo(e) && <div className={e.sup ? 'plano super' : 'plano'} ref={plano}>
      {!e.sup && <svg viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">{ls.map(([a, b]) => <line key={a + '-' + b} x1={(a % 3) * 100 + 50} y1={((a / 3) | 0) * 100 + 50} x2={(b % 3) * 100 + 50} y2={((b / 3) | 0) * 100 + 50} />)}</svg>}
      {e.u.map((v, k) => <Celda key={k} e={e} u={v} k={k} on={i === k} mia={mia} tocar={() => { setI(i === k ? null : k); if (i === null) plano.current?.scrollIntoView({ block: 'start' }) }} />)}
    </div>}
    {i === null && esPlanta(e) && <Ingenieria {...c} e={e} />}
    {mia && i === null && <Personal {...c} e={e} />}
    {mia && i === null && <ControlEmpresa g={g} e={e} />}
    {i === null && mia && !esApoyo(e) && <p className="nota">{e.sup ? 'Toca un pasillo para cambiar su precio, su proveedor o su producto.' : 'Toca una casilla para configurarla. Las casillas vecinas, también en diagonal, se pasan la mercancía solas.'}</p>}
    {i !== null && !u && mia && <><h3>Añadir departamento, {corta(M.costoDepto(g, e.tipo, !!e.sup))}</h3><div className="seg">{(e.sup ? ['venta', 'publicidad'] as const : D.TIPOS[e.tipo].deptos).map(t => <button key={t} disabled={g.co[0].caja < M.costoDepto(g, e.tipo, !!e.sup)} onClick={() => { M.ponerDepto(g, e, i, t); c.cambio() }}><Glifo n={t} /> {D.NOMBRE_DEPTO[t]}</button>)}</div></>}
    {i !== null && u && <Editor key={i} {...c} e={e} i={i} u={u} mia={mia} />}
    {mia && e.tipo === 'oficina' && g.bolsa?.cotiza && <p className="nota">Mientras cotices en Bolsa no puedes cerrar tu oficina corporativa.</p>}
    {mia && !(e.tipo === 'oficina' && g.bolsa?.cotiza) && <div className="pie">{ask ? <><p>Recibes {corta(M.valorVenta(g, e))}{e.rentado ? ' del depósito y el equipo' : ''}, más la mitad del valor de las existencias.{RH.enEmpresa(g, e).length > 0 && <> Pagas <b className="mal">{plata(RH.costoCierre(g, e))}</b> para liquidar a {RH.enEmpresa(g, e).length} personas. Puedes moverlas antes a otra empresa desde Equipo.</>}</p><div className="fila"><button className="peligro" onClick={() => { M.venderEmpresa(g, e); c.cambio(); c.cerrar(); c.aviso(e.rentado ? 'Local entregado.' : 'Empresa vendida.') }}>Sí, {e.rentado ? 'cerrar' : 'vender'}</button><button onClick={() => setAsk(false)}>Cancelar</button></div></> : <button onClick={() => setAsk(true)}>{e.rentado ? 'Cerrar y dejar el local' : 'Vender empresa'}</button>}</div>}
  </>
}
const peso = (q: RH.Empleado) => (q.oficio === 'jefe' ? 2 : q.oficio === 'encargado' ? 1 : 0)
/** Desde cinco empleados, cada tienda lleva jefe de sucursal además de supervisor. */
function Jefatura({ g, e, cambio, aviso }: Pick<Ctx, 'g' | 'cambio' | 'aviso'> & { e: Empresa }) {
  if (!RH.cabeJefe(g, e)) return null
  const l = RH.enEmpresa(g, e).sort((a, b) => peso(b) - peso(a) || b.hab - a.hab).slice(0, 3), caja = g.co[0].caja, k = RH.costoVacante(g), paga = RH.sueldoOficio(g, 'jefe', e.ci) * g.rh.politica, tuya = g.rh.dueno === e.id
  return <div className="ascensos"><h4>Falta jefe de sucursal</h4><p className="nota">Con {D.SUCURSAL.desde} empleados o más, {e.sup ? 'un supermercado' : 'una tienda'} lleva jefe de sucursal además de supervisor. Trabaja en la oficina y responde por el negocio. {tuya ? 'Mientras la atiendas tú, es opcional.' : `Mientras falte, aquí vendes ${Math.round(D.SUCURSAL.venta * 100)} % menos y sube la merma.`} Gana cerca de {plata(Math.round(paga / 50) * 50)} al mes.</p>
    <div className="opciones">{l.map(q => <button key={q.id} onClick={() => { const era = q.oficio === 'encargado'; if (RH.nombrarJefe(g, q)) { cambio(); aviso(`${q.nombre} ya es jefe de sucursal de ${e.nombre}.${era ? ' Ahora falta quien supervise.' : ''}`) } }}><b>Ascender a {q.nombre}</b><small>{nombreOficio(q.oficio, e.tipo)}. Habilidad {Math.round(q.hab)}.{q.oficio === 'encargado' && ' Dejará libre la supervisión.'}</small></button>)}</div>
    <button disabled={caja < k} onClick={() => { if (RH.publicarJefe(g, e)) { cambio(); aviso('Llegaron 3 candidatos a jefe de sucursal. Están aquí abajo.') } }}>Buscar jefe fuera por {plata(k)}</button></div>
}
function Personal({ g, cambio, aviso, ficha, e }: Ctx & { e: Empresa }) {
  const [todos, setTodos] = useState(false)
  const q = RH.enEmpresa(g, e), mejor = q.filter(x => !RH.manda(x)).sort((a, b) => b.hab - a.hab)[0], n = RH.necesita(g, e), soy = g.rh.dueno === e.id, faltan = n - q.length, valor = M.precioSuelo(g, e.x, e.y), caja = g.co[0].caja
  const orden = [...q].sort((a, b) => peso(b) - peso(a))
  return <section className="editor">
    <h3>Personal <small>{q.length} {q.length === 1 ? 'persona' : 'personas'}{soy ? ' y tú' : ''}</small></h3>
    {!q.length && !soy ? <p className="mal">Nadie atiende aquí: no {e.tipo === 'tienda' ? 'vende' : esApoyo(e) ? 'trabaja' : 'produce'}.</p> : faltan > 0 ? <p className="mal">{faltan === 1 ? 'Falta 1 persona' : `Faltan ${faltan} personas`} para {e.tipo === 'tienda' ? 'atender a todos los clientes' : esApoyo(e) ? 'que trabaje completo' : 'producir a toda su capacidad'}.</p> : <p>{esApoyo(e) ? 'El personal está completo.' : `El personal alcanza para lo que se ${e.tipo === 'tienda' ? 'vende' : 'produce'}.`}</p>}
    {!esApoyo(e) && !RH.conMando(g, e) && q.length > 0 && <p className="nota">Sin ti y sin supervisor se atiende 12 % peor y sube la merma.</p>}
    {!esApoyo(e) && mejor && !RH.supervisorDe(g, e) && <button onClick={() => { RH.ascender(g, mejor); cambio(); aviso(`${mejor.nombre} ya supervisa ${e.nombre}.`) }}>Ascender a {mejor.nombre} a {nombreOficio('encargado', e.tipo).toLowerCase()}</button>}
    {e.tipo === 'tienda' && <Jefatura g={g} e={e} cambio={cambio} aviso={aviso} />}
    {ficha && q.length > 0 && <div className="auxs"><p className="nota">Toca a una persona para ver su ficha.</p><div className="lista">{(todos ? orden : orden.slice(0, 5)).map(p => <div key={p.id}><button onClick={() => ficha(p)}><span className="fila izq"><Iniciales n={p.nombre} img={p.img} /><span>{p.nombre}<small className="bloque">{nombreOficio(p.oficio, e.tipo)}{RH.ausente(g, p) && ', hoy no vino'}</small></span></span><b>{plata(p.sueldo)}</b></button></div>)}</div>{q.length > 5 && !todos && <button onClick={() => setTodos(true)}>Ver a las {q.length} personas</button>}</div>}
    <div id="candidatos"><Aspirantes g={g} cambio={cambio} aviso={aviso} e={e} /></div>
    <div className="fila">{e.tipo === 'tienda' && !soy && !oficina(g) && <button onClick={() => { g.rh.dueno = e.id; cambio(); aviso(`Ahora atiendes ${e.nombre}.`) }}>Atender yo esta tienda</button>}{e.tipo === 'taller' && !soy && !oficina(g) && <button onClick={() => { g.rh.dueno = e.id; cambio(); aviso(`Ahora trabajas en ${e.nombre}: necesita una persona menos.`) }}>Trabajar yo en este taller</button>}</div>
    {e.tipo === 'tienda' && <><h3>Seguridad</h3>{e.seguro ? <p>Con cámaras y control de inventario pierdes {pct(RH.merma(g, e))} de la venta en merma y robo.</p> : <><p>Se estima que pierdes {pct(RH.merma(g, e))} de la venta en merma, robo y limpieza. Con cámaras, rejas y conteo bajaría a {pct(RH.merma(g, { ...e, seguro: true }))}, por {plata(D.SEGURIDAD.mes * g.pl)} al mes.</p><button disabled={caja < D.SEGURIDAD.costo * g.pl} onClick={() => { if (M.asegurar(g, e)) { cambio(); aviso('Seguridad instalada.') } }}>Instalar por {corta(D.SEGURIDAD.costo * g.pl)}</button></>}</>}
    {e.tipo === 'tienda' && <><h3>Trastienda</h3>{e.empaca ? <p>Empacas granos y botanas a granel: te cuestan {pct(D.EMPACAR.ahorro)} menos.</p> : <><p>Con selladora, báscula y bolsas empacas tú los granos y las botanas, y te cuestan {pct(D.EMPACAR.ahorro)} menos.</p>{e.u.some(u => u?.t === 'venta' && u.p && D.EMPACAR.productos.includes(u.p)) ? <button disabled={caja < D.EMPACAR.costo * g.pl} onClick={() => { if (M.empacar(g, e)) { cambio(); aviso('Ya empacas en la trastienda.') } }}>Equipar por {corta(D.EMPACAR.costo * g.pl)}</button> : <p className="nota">Esta tienda no vende ninguno de los dos.</p>}</>}</>}
    {e.rentado && <><h3>Local rentado</h3><p>Pagas {plata(M.rentaMes(g, e.x, e.y))} al mes. Comprarlo cuesta {corta(valor)} menos tu depósito.</p>{caja >= D.CAJA_COMPRAR ? <button disabled={caja < valor - e.suelo} onClick={() => { if (M.comprarLocal(g, e)) { cambio(); aviso('El local ya es tuyo: no pagas más renta.') } }}>Comprar por {corta(valor - e.suelo)}</button> : <p className="nota">Podrás comprar cuando tengas 1.5 millones de pesos en caja.</p>}</>}
  </section>
}
export function Aspirantes({ g, cambio, aviso, e }: Pick<Ctx, 'g' | 'cambio' | 'aviso'> & { e: Empresa }) {
  const a = RH.aspirantes(g, e), caja = g.co[0].caja, faltan = RH.necesita(g, e) - RH.enEmpresa(g, e).length, k = RH.costoVacante(g)
  const publica = (n: number) => { if (RH.publicar(g, e, n)) { cambio(); aviso(`Llegaron ${n + 2} candidatos para ${e.nombre}.`) } }
  return <>
    {a.length > 0 && <div className="cands">{a.map((q, i) => <Aspira key={`${q.hab}-${q.pide}-${i}`} id={`asp-${i}`} g={g} q={q} no={caja < RH.costoAlta(g)} cambio={cambio} contratar={() => { if (RH.contratarAspirante(g, e, g.rh.aspira!.indexOf(q))) { cambio(); aviso(`${q.nombre} entra a ${e.nombre}. Alta y capacitación: ${plata(RH.costoAlta(g))}.`) } }} />)}</div>}
    <div className="fila"><button disabled={caja < k} onClick={() => publica(1)}>{a.length ? 'Buscar otros candidatos' : 'Publicar vacante'} por {plata(k)}</button>
      {faltan > 1 && !a.length && <button disabled={caja < k * faltan} onClick={() => publica(faltan)}>Publicar {faltan} vacantes por {plata(k * faltan)}</button>}</div>
    <p className="nota">Por una vacante llegan tres candidatos, y uno más por cada vacante extra. Antes de contratar puedes cambiarles el nombre y ponerles foto; después quedan fijos. Quien tiene más estudios aprende más rápido, pero pide un poco más. Contratar suma {plata(RH.costoAlta(g))} de alta y capacitación, y cada sueldo lleva {Math.round(D.CARGA * 100)} % de prestaciones.</p>
  </>
}
function Celda({ e, u, k, on, mia, tocar }: { e: Empresa; u: Unidad | null; k: number; on: boolean; mia: boolean; tocar: () => void }) {
  if (!u) return <button className="celda vacia" aria-pressed={on} disabled={!mia} onClick={tocar} aria-label={`Casilla ${k + 1} vacía`}>{mia && <Glifo n="mas" />}</button>
  const mal = M.problema(e, k), cap = M.capacidad(e, u), uso = cap ? Math.min(1, u.sal / cap) : 0
  return <button className={`celda ${u.t}`} aria-pressed={on} onClick={tocar}>
    <span className="tit"><Glifo n={u.t} s={15} /> {D.NOMBRE_DEPTO[u.t]}</span>
    {u.p ? <Icono p={u.p} s={34} /> : <Glifo n={u.t} s={30} />}
    <span className="nom">{u.p ? P[u.p].nombre : u.t === 'publicidad' ? corta(u.gasto) + ' al día' : 'Sin producto'}</span>
    {u.p && <i className="barra"><i style={{ width: uso * 100 + '%' }} /></i>}
    {mal && <em aria-label="Tiene un problema"><Glifo n="alerta" s={18} /></em>}
  </button>
}
function Editor({ g, cambio, aviso, e, i, u, mia }: Ctx & { e: Empresa; i: number; u: Unidad; mia: boolean }) {
  const mal = M.problema(e, i), cap = M.capacidad(e, u), [elige, setElige] = useState(!u.p && u.t !== 'publicidad')
  const opciones = e.tipo === 'granja' ? D.EN_GRANJA : e.tipo !== 'tienda' && u.t === 'compra' ? D.MATERIAS.filter(p => p.id !== 'caucho') : e.tipo === 'taller' || e.tipo === 'fabrica' ? (e.tipo === 'taller' ? D.EN_TALLER : D.EN_FABRICA).filter(p => !M.giroDe(e) || D.FABRICAS[p.id] === M.giroDe(e)) : e.sup ? D.EN_SUPER : D.EN_TIENDA
  const costo = M.costoNivel(g, e.tipo, u, !!e.sup), paso = u.precio >= 100 ? 1 : u.precio >= 10 ? 0.1 : 0.01
  const fija = (v: number) => { const de = u.precio, k = `precio:${e.id}:${i}:${u.p}`, ya = g.bitacora?.d.some(q => q.k === k && Math.floor(q.dia / 30) === Math.floor(g.dia / 30)); u.precio = M.redondear(Math.max(0.01, v)); if (u.modo === 'gerente') u.modo = 'inflacion'; if (u.precio !== de || ya) anotar(g, 'Precios', k, ya ? 0 : de, (_, t) => `Precio de ${P[u.p!].nombre.toLowerCase()} en ${e.nombre}: de ${precio(t)} a ${precio(u.precio)}`); cambio() }
  return <section className="editor">
    <h3>{D.NOMBRE_DEPTO[u.t]}{u.p ? `: ${P[u.p].nombre.toLowerCase()}` : ''} <small>nivel {u.nv}</small></h3>
    {mal && <p className="mal">{mal}</p>}
    {u.p && <dl><dt>Existencias</dt><dd>{num(u.s.q)} uds.</dd><dt>{u.t === 'venta' ? 'Vende' : 'Mueve'} al día</dt><dd>{num(u.sal)} de {num(cap)}</dd>{u.s.q > 0 && <><dt>Costo por unidad</dt><dd>{precio(u.s.b)}</dd><dt>Calidad</dt><dd>{Math.round(u.s.ql)} / 100</dd></>}{u.t === 'venta' && e.tipo === 'tienda' && <><dt>Cuota de mercado</dt><dd>{pct(u.cuota)}</dd><dt>Tu marca</dt><dd>{Math.round(M.marcaDe(g, e.co, u.p))} / 100</dd></>}</dl>}
    {mia && u.t === 'venta' && u.p && <>
      <h4>Precio de venta</h4>
      <div className="fila precio"><button aria-label="Bajar 5 %" onClick={() => fija(Math.min(u.precio * 0.95, u.precio - paso))}>−5 %</button><b>{precio(u.precio)}</b><button aria-label="Subir 5 %" onClick={() => fija(Math.max(u.precio * 1.05, u.precio + paso))}>+5 %</button></div>
      <p className="nota">{e.tipo === 'tienda' ? 'Precio medio en la ciudad' : 'Importarlo cuesta'}: {precio(e.tipo === 'tienda' ? g.mkt[u.p].pm : M.precioImportacion(g, u.p))}.{u.s.q > 0 && ` Tu margen: ${pct((u.precio - u.s.b) / u.precio)}.`}</p>
      <div className="fila"><button onClick={() => { fija(M.precioSugerido(g, e, u)); aviso('Precio sugerido aplicado.') }}>Usar precio sugerido</button></div>
      <label className="op"><input id={`ger-${i}`} type="checkbox" checked={u.modo === 'gerente'} onChange={ev => { u.modo = ev.target.checked ? 'gerente' : 'inflacion'; cambio() }} /> Un gerente ajusta el precio cada 10 días</label>
      {u.modo !== 'gerente' && <label className="op"><input id={`inf-${i}`} type="checkbox" checked={u.modo === 'inflacion'} onChange={ev => { u.modo = ev.target.checked ? 'inflacion' : 'manual'; cambio() }} /> Subir con la inflación cada mes</label>}
      {e.tipo !== 'tienda' && <label className="op"><input id={`int-${i}`} type="checkbox" checked={u.interno} onChange={ev => { u.interno = ev.target.checked; cambio() }} /> {e.tipo === 'taller' || e.tipo === 'granja' ? 'Surtir solo a mis negocios' : 'No venderle a la competencia'}</label>}
    </>}
    {mia && (u.t === 'compra' || (e.sup && u.t === 'venta')) && u.p && <><h4>Proveedor</h4><div className="lista">
      <button aria-pressed={u.prov === 'auto'} onClick={() => { u.prov = 'auto'; cambio() }}><span>Automático</span><small>primero lo tuyo, luego lo más conveniente</small></button>
      {M.proveedores(g, e, u.p).slice(0, 6).map(o => { const id = o.e ? o.e.id : 'imp' as const; return <button key={id} aria-pressed={u.prov === id} onClick={() => { u.prov = id; cambio() }}><span>{o.e ? o.e.nombre + (o.e.ci !== e.ci ? `, desde ${M.ciudadId(o.e.ci).nombre}` : '') : 'Importador'}</span><small>{precio(o.precio)} más {precio(o.flete)} de flete · {o.u && !o.u.s.q ? 'sin existencias' : `calidad ${Math.round(o.ql)}`}</small></button> })}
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
    {!es.length && <p>{co ? 'Todavía no ha abierto nada.' : 'Aún no tienes empresas. Vuelve al mapa y toca un edificio con letrero rosa.'}</p>}
    {D.CIUDADES.filter(c => es.some(e => e.ci === c.id)).map(c => { const aqui = es.filter(e => e.ci === c.id), tot = aqui.reduce((a, e) => a + (e.hist.at(-1) ?? M.resultado(e.mes)), 0); return <Fragment key={c.id}>{g.abiertas.length > 1 && <h3 className="partido">{c.nombre} <b className={signo(tot)}>{corta(tot)}</b></h3>}
    <div className="lista">{aqui.map(e => { const v = e.hist.at(-1) ?? M.resultado(e.mes), mal = !co && e.u.some((_, i) => M.problema(e, i)); return <button key={e.id} onClick={() => abrir(e)}><span className="fila izq"><Glifo n={e.tipo} /><span>{e.nombre}</span>{mal && <span className="mal"><Glifo n="alerta" s={18} /></span>}</span><span className="fila izq mini">{[...new Set(e.u.filter(u => u?.t === (e.tipo === 'tienda' ? 'venta' : 'produccion') && u.p).map(u => u!.p!))].map(p => <Icono key={p} p={p} s={24} />)}<b className={esApoyo(e) ? '' : signo(v)}>{corta(v)}</b></span></button> })}</div></Fragment> })}
    {!!es.length && !co && <p>{M.sanas(g, 0)} de tus tiendas dan ganancia{es.some(e => e.sup) ? ' (un supermercado cuenta como cinco)' : ''}.</p>}
    {!!es.length && <p className="nota">Resultado del último mes cerrado, o del mes en curso si es nueva.{es.some(esApoyo) && ' El centro de distribución y el corporativo solo gastan: su ahorro se ve en tus tiendas.'}</p>}</>
}
function Temporada({ g }: { g: Estado }) {
  const hoy = Math.floor(g.dia / 30) % 12, t = D.CIUDADES[0].temporada.map((_, i) => M.temporada(g, i)), v = t[hoy] - 1, max = Math.max(...t), d = g.ev.find(e => e.tipo === 'desastre')
  return <section className="temp"><h3>Temporada <small>{Math.abs(v) < 0.03 ? 'mes normal' : `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)} % de ventas este mes`}</small></h3>
    {d && <p className="mal">{D.DESASTRES[g.ciudad]?.nombre}: casi no hay ventas por {d.fin - g.dia} días más.</p>}
    <div role="img" aria-label={`Ventas por mes: ${t.map((x, i) => `${M.MESES[i]} ${Math.round(x * 100)} %`).join(', ')}`}>{t.map((x, i) => <span key={i} className={i === hoy ? 'hoy' : ''}><i style={{ height: (x / max) * 44 }} className={x < 0.9 ? 'baja' : x > 1.15 ? 'alta' : ''} />{M.MESES[i]}</span>)}</div></section>
}
export function Mercado({ g }: Ctx) {
  const [p, setP] = useState<string | null>(null)
  return <><h2>{g.abiertas.length > 1 || !g.abiertas.includes(g.ciudad) ? `Mercado de ${M.ciudad(g).nombre}` : 'Mercado'}</h2><p>{!g.abiertas.includes(g.ciudad) && 'Aún no operas aquí. '}Quién le vende a la ciudad. Toca un producto para ver sus números.</p>
    <Temporada g={g} />
    <p className="claves"><i className="yo" /> {g.co[0].nombre} <i className="el" /> {g.co[1].nombre} <i className="lo" /> Comercio local</p>
    <div className="lista">{D.CONSUMO.map(d => { const m = g.mkt[d.id], on = p === d.id; return <div key={d.id}><button aria-expanded={on} onClick={() => setP(on ? null : d.id)}><Icono p={d.id} s={32} /><span className="cuota"><span>{d.nombre}<b>{pct(m.v[0])}</b></span><i><i className="yo" style={{ width: m.v[0] * 100 + '%' }} /><i className="el" style={{ width: m.v[1] * 100 + '%' }} /></i></span></button>
      {on && <dl><dt>Demanda diaria</dt><dd>{num(M.demanda(g, d.id))} uds.</dd><dt>Precio medio</dt><dd>{precio(m.pm)}</dd><dt>Importarlo hecho</dt><dd>{precio(M.precioImportacion(g, d.id))}</dd><dt>Fabricarlo con insumos importados</dt><dd>{precio(Object.entries(d.receta!).reduce((a, [k, n]) => a + M.precioImportacion(g, k) * n, 0) + D.proceso(d) * g.pl * M.ciudad(g).salarios)}</dd><dt>Se hace con</dt><dd>{Object.entries(d.receta!).map(([k, n]) => `${P[k].nombre.toLowerCase()} (${n})`).join(', ')}</dd></dl>}</div> })}</div></>
}

// ---------- Finanzas ----------
function Linea({ v, que = 'Evolución del patrimonio', ver = corta }: { v: number[]; que?: string; ver?: (n: number) => string }) {
  if (v.length < 2) return <p className="nota">La gráfica aparece al cerrar el segundo mes.</p>
  const max = Math.max(...v), min = Math.min(0, ...v), y = (n: number) => 96 - ((n - min) / (max - min || 1)) * 88, pts = v.map((n, i) => `${(i / (v.length - 1)) * 320},${y(n)}`).join(' ')
  return <figure><svg viewBox="0 0 320 100" preserveAspectRatio="none" role="img" aria-label={que}><polygon points={`0,${y(0)} ${pts} 320,${y(0)}`} /><polyline points={pts} /></svg><figcaption><span>{ver(v[0])}</span><b>{ver(v.at(-1)!)}</b></figcaption></figure>
}
const QUE: Record<string, Termino> = { Ventas: 'ventas', 'Costo de ventas': 'costo', 'Utilidad bruta': 'bruta', 'Nómina y prestaciones': 'nomina', Rentas: 'renta', 'Luz, servicios y merma': 'merma', 'Reparto y administración central': 'fijos', 'Sueldos de dirección': 'direccion', 'Reclutamiento y liquidaciones': 'liquidacion', Publicidad: 'publicidad', Depreciación: 'depreciacion', 'Utilidad de operación': 'operacion', Intereses: 'interes', 'Otros ingresos y gastos': 'otros', Impuestos: 'impuesto', 'Utilidad neta': 'neta', Inventario: 'inventario', 'Edificios y equipo': 'inversion', 'Activo total': 'activo', 'Préstamos (pasivo)': 'pasivo', 'Capital aportado': 'capital', 'Utilidades acumuladas': 'acumuladas', 'Inversión neta': 'inversion', 'Flujo de operación': 'flujo', 'Cambio en caja': 'flujo' }
const Tabla = ({ f }: { f: [string, number, boolean?][] }) => <table><tbody>{f.map(([k, v, t]) => <tr key={k} className={t ? 'total' : ''}><th scope="row">{QUE[k] ? <Que id={QUE[k]}>{k}</Que> : k}</th><td className={v < -0.5 ? 'mal' : ''}>{plata(v)}</td></tr>)}</tbody></table>
function Salud({ g }: Pick<Ctx, 'g'>) {
  const h = g.co[0].hist.slice(-3), n = h.length; if (!n || !g.emp.some(e => e.co === 0)) return null
  const m = (f: (l: Libro) => number) => h.reduce((a, x) => a + f(x.l), 0) / n, ventas = m(l => l.ventas), costo = m(l => l.costo), inv = h.reduce((a, x) => a + x.inv, 0) / n, pago = M.pagoCredito(g), neto = m(M.neta) + m(l => l.depreciacion) - pago.capital
  if (ventas < 1) return null
  const antes = neto + m(l => l.ejecutivos), margen = 1 - costo / ventas, fijos = m(l => l.nomina + l.renta + l.operacion + l.central + l.ejecutivos) + pago.interes + pago.capital, meses = Math.floor(g.co[0].caja / Math.max(1, fijos))
  const f: [string, string, boolean][] = [
    ['Margen bruto', pct(margen), margen >= 0.16], ['El inventario rota al mes', `${(costo / Math.max(1, inv)).toFixed(1)} veces`, costo / Math.max(1, inv) >= 1.3],
    ['Queda antes de sueldos de dirección', plata(antes), antes > 0], ['Queda para reinvertir y reserva', plata(neto), neto > 0], ['La caja cubre gastos fijos de', `${meses} ${meses === 1 ? 'mes' : 'meses'}`, meses >= 2]]
  const ts = M.tiendasDe(g, 0), des = D.volumen(M.cuantas(g, 0)), mer = ts.reduce((a, e) => a + RH.merma(g, e), 0) / Math.max(1, ts.length), otra = M.costoSucursal(g), falta = Math.max(0, otra - g.co[0].caja)
  if (ts.length) f.push(['Merma y limpieza', pct(mer) + ' de la venta', mer < 0.025])
  if (des) f.push(['Descuento por volumen', pct(des), true])
  f.push(['Abrir otra tienda cuesta', corta(otra), true], ['A este ritmo la juntas en', falta <= 0 ? 'ya la tienes' : neto <= 0 ? 'no avanzas' : `${Math.ceil(falta / neto)} ${Math.ceil(falta / neto) === 1 ? 'mes' : 'meses'}`, falta <= 0 || neto > 0])
  return <><h3>Salud del negocio</h3><dl>{f.map(([a, b, ok]) => <Fragment key={a}><dt>{a}</dt><dd className={ok ? '' : 'mal'}>{b}</dd></Fragment>)}</dl>
    <p className={neto <= 0 ? 'mal' : 'nota'}>{neto <= 0 ? antes > 0 ? `Tu negocio deja ${plata(antes)} al mes antes de tu sueldo, y estás cobrando más que eso.` : 'El negocio pierde dinero aun sin tu sueldo: revisa productos, precios y personal.' : 'Promedio de los últimos tres meses. Guarda al menos dos meses de gastos fijos para imprevistos.'}</p></>
}
export function Finanzas({ g, cambio, aviso, reporte, pestana = 0 }: Ctx & { reporte: () => void; pestana?: number }) {
  const c = g.co[0], b = M.balance(g, 0), lim = M.limiteCredito(g, 0), [t, setT] = useState(0), [r, setR] = useState(0), [ana, setAna] = useState(pestana)
  const mes = r === 0 ? [] : r === 1 ? c.hist.slice(-1) : c.hist.slice(-12)
  const l: Libro = r === 0 ? c.l : mes.reduce((a, h) => { for (const k in a) a[k as keyof Libro] += h.l[k as keyof Libro]; return a }, { ventas: 0, costo: 0, nomina: 0, renta: 0, operacion: 0, ejecutivos: 0, personal: 0, central: 0, publicidad: 0, depreciacion: 0, interes: 0, impuesto: 0, otros: 0 })
  const s = (k: 'dInv' | 'capex' | 'dDeuda' | 'dCaja' | 'dSocio') => r === 0 ? { dInv: b.inv - c.invIni, capex: c.capexMes, dDeuda: c.deudaMes, dCaja: c.caja - c.cajaIni, dSocio: c.socioMes }[k] : mes.reduce((a, h) => a + h[k], 0)
  const monto = Math.max(50_000, Math.round(Math.max(lim, c.deuda) / 5 / 50_000) * 50_000)
  const pestanas = <><h2>Finanzas</h2><div className="seg">{['Cuentas', 'Análisis', 'Control', 'Invertir'].map((x, i) => <button key={x} aria-pressed={ana === i} onClick={() => setAna(i)}>{x}</button>)}</div></>
  if (ana === 3) return <>{pestanas}<Invertir g={g} cambio={cambio} aviso={aviso} /></>
  if (ana === 2) return <>{pestanas}<Control g={g} cambio={cambio} /></>
  if (ana) return <>{pestanas}<button className="principal" onClick={reporte}>Hacer reporte en PDF</button><Analisis g={g} /></>
  return <>{pestanas}
    <Linea v={c.hist.map(h => h.patrimonio)} />
    <div className="cifras"><div><b>{corta(b.patrimonio)}</b><span>patrimonio</span></div><div><b>{corta(b.caja)}</b><span>caja</span></div><div><b>{corta(b.deuda)}</b><span>deuda</span></div></div>
    <Salud g={g} />
    <h3>Crédito</h3><p>Interés del {pct(M.sede(g).interes * RH.efectos(g, 0).interes)} al año. {lim > 0 ? `El banco te presta hasta ${corta(lim)}${g.credito ? `, contando lo que ya debes: hoy puedes pedir ${corta(M.disponible(g, 0))}` : ''}.` : 'El banco presta a negocios con al menos un año de ventas y patrimonio.'}{lim > 0 && M.sanas(g, 0) < 2 ? ' Con dos tiendas estables te prestaría más del doble.' : ''}</p>
    <div className="fila"><button disabled={M.disponible(g, 0) < 1} onClick={() => { const m = M.prestamo(g, 0, monto); cambio(); aviso(`Recibiste ${plata(m)}.`) }}>Pedir {corta(monto)}</button><button disabled={c.deuda < 1 || c.caja < 1} onClick={() => { const m = M.prestamo(g, 0, -monto); cambio(); aviso(`Pagaste ${plata(-m)}.`) }}>Pagar {corta(Math.min(monto, c.deuda || monto))}</button></div>
    {g.credito && <Arranque g={g} cambio={cambio} aviso={aviso} />}
    {g.obras?.map((k, i) => <Obra key={k.de} g={g} i={i} cambio={cambio} aviso={aviso} />)}
    {(!g.bolsa?.cotiza || g.soc.socio) && <Socio g={g} cambio={cambio} aviso={aviso} />}
    <Bolsa g={g} cambio={cambio} aviso={aviso} Linea={Linea} />
    <h3>Estados financieros</h3><p className="nota">Toca un concepto subrayado para ver qué significa.</p>
    <div className="seg">{['Resultados', 'Balance', 'Flujo de caja'].map((x, i) => <button key={x} aria-pressed={t === i} onClick={() => setT(i)}>{x}</button>)}</div>
    {t !== 1 && <div className="seg chico">{['Este mes', 'Mes pasado', '12 meses'].map((x, i) => <button key={x} aria-pressed={r === i} onClick={() => setR(i)}>{x}</button>)}</div>}
    {t === 0 && <Tabla f={ES.resultados(l)} />}
    {t === 1 && <Tabla f={ES.situacion(b)} />}
    {t === 2 && <Tabla f={ES.flujo(l, { dInv: s('dInv'), capex: s('capex'), dDeuda: s('dDeuda'), dSocio: s('dSocio'), dCaja: s('dCaja') })} />}
  </>
}
function Arranque({ g, cambio, aviso }: Pick<Ctx, 'g' | 'cambio' | 'aviso'>) {
  const k = g.credito!, p = M.pagoDe(g.credito, Math.floor(g.dia / 30) + 1), caja = g.co[0].caja, abono = Math.min(k.saldo, 25_000), falta = k.gracia - Math.floor(g.dia / 30)
  return <><h3>Crédito con el que empezaste</h3><dl><dt>Debes todavía</dt><dd>{plata(k.saldo)}</dd><dt>Interés al año</dt><dd>{pct(k.tasa)}</dd><dt>Próximo pago</dt><dd>{plata(p.interes + p.capital)}</dd>{falta > 0 && <><dt>Desde el mes {k.gracia + 1}</dt><dd>{plata(k.cuota)}</dd></>}{M.reservaBanco(g) > 0 && <><dt>Reserva para abrir algo más</dt><dd>{plata(M.reservaBanco(g))}</dd></>}</dl>
    <p className="nota">{falta > 0 ? `Te ${falta === 1 ? 'queda 1 mes' : `quedan ${falta} meses`} de gracia: solo pagas intereses. Después el pago sube a ${plata(k.cuota)}. ` : ''}El pago sale de la caja cada fin de mes. Si adelantas, terminas antes y pagas menos intereses.</p>
    <div className="fila"><button disabled={caja < abono} onClick={() => { const m = M.adelantar(g, abono); cambio(); aviso(`Adelantaste ${plata(m)}.`) }}>Adelantar {corta(abono)}</button>{k.saldo > abono && <button disabled={caja < k.saldo} onClick={() => { M.adelantar(g, k.saldo); cambio(); aviso('Crédito liquidado.') }}>Liquidar por {corta(k.saldo)}</button>}</div></>
}
function Obra({ g, i, cambio, aviso }: Pick<Ctx, 'g' | 'cambio' | 'aviso'> & { i: number }) {
  const k = g.obras![i], p = M.pagoDe(k, Math.floor(g.dia / 30) + 1), caja = g.co[0].caja, abono = Math.min(k.saldo, 500_000), falta = k.gracia - Math.floor(g.dia / 30)
  return <><h3>Crédito de {k.de}</h3><dl><dt>Debes todavía</dt><dd>{plata(k.saldo)}</dd><dt>Interés al año</dt><dd>{pct(k.tasa)}</dd><dt>Próximo pago</dt><dd>{plata(p.interes + p.capital)}</dd>{falta > 0 && <><dt>Al terminar la gracia</dt><dd>{plata(k.cuota)}</dd></>}</dl>
    <div className="fila"><button disabled={caja < abono} onClick={() => { const m = M.adelantarObra(g, i, abono); cambio(); aviso(`Adelantaste ${plata(m)}.`) }}>Adelantar {corta(abono)}</button>{k.saldo > abono && <button disabled={caja < k.saldo} onClick={() => { M.adelantarObra(g, i, k.saldo); cambio(); aviso('Crédito liquidado.') }}>Liquidar por {corta(k.saldo)}</button>}</div></>
}
function Socio({ g, cambio, aviso }: Pick<Ctx, 'g' | 'cambio' | 'aviso'>) {
  const s = g.soc.socio, caja = g.co[0].caja, k = SOC.costoAsesoria(g)
  if (s) return <><h3>Tu socio</h3><p><b>{s.nombre}</b> tiene {Math.round(s.pct * 100)} % de la compañía desde el {M.fecha(s.desde)}. Aportó {corta(s.puso)}, te consigue 4 % menos con mayoristas y cada año recibe su parte del 40 % de las ganancias. Lleva {corta(s.recibido)}.</p><button disabled={caja < SOC.costoRecompra(g)} onClick={() => { if (SOC.recomprar(g)) { cambio(); aviso('La compañía vuelve a ser toda tuya.') } }}>Comprar su parte por {corta(SOC.costoRecompra(g))}</button></>
  return <><h3>Buscar un socio</h3><p>Aporta capital y contactos a cambio de una parte de la compañía. Antes revisa tus números:</p><Lista r={SOC.requisitos(g)} />
    {g.soc.ofertas ? <div className="cands">{g.soc.ofertas.map((o, i) => <div key={o.nombre}><div><b>{o.nombre}</b><small>Pone {corta(o.pone)} por {Math.round(o.pct * 100)} % · {o.texto}</small></div><button onClick={() => { SOC.aceptar(g, i); cambio(); aviso(`${o.nombre} ya es tu socio.`) }}>Aceptar</button></div>)}<button onClick={() => { g.soc.ofertas = null; cambio() }}>Rechazar todas</button></div>
      : <button disabled={!SOC.listo(g) || caja < k} onClick={() => { SOC.buscarSocio(g); cambio() }}>Presentar la compañía por {corta(k)}</button>}</>
}
export function Objetivos({ g, cambio, aviso, reporte, salir, cerrarJuego, exportar, eliminar, pedir }: Ctx & { reporte: () => void; salir: () => void; cerrarJuego: () => void; exportar: () => void; eliminar: () => void; pedir: () => void }) {
  return <>{g.clase ? <PanelClase g={g} /> : g.mision ? <PanelMision g={g} /> : <><h2>Objetivos</h2><Rango g={g} /><h3>Lista de objetivos</h3><ol className="obj">{M.MISIONES.map(m => <li key={m.id} className={g.hechas.includes(m.id) ? 'hecho' : ''}>{m.txt}</li>)}</ol></>}
    <MiLogo g={g} cambio={cambio} aviso={aviso} />
    <h3>Reporte para la escuela</h3><p>Un PDF con tus estados financieros, razones y decisiones clave.</p><button onClick={reporte}>Hacer reporte en PDF</button>
    <h3>Consejos</h3>{g.clase ? <p>Nivel {modoDe(g).nombre}, fijado por tu docente.</p> : <div className="seg chico">{MODOS.map(m => <button key={m.id} aria-pressed={g.modo === m.id} onClick={() => { g.modo = m.id; cambio() }}>{m.nombre}</button>)}</div>}<p className="nota">{modoDe(g).texto}. El juego se pausa para que los leas.</p><button onClick={pedir}>Pedir consejo ahora</button>
    <h3>Noticias</h3><ul className="not">{g.avisos.slice(0, 14).map((a, i) => <li key={i} className={a.tono}><small>{M.fecha(a.dia)}</small>{a.txt}</li>)}</ul>
    <p className="nota">En el menú puedes empezar otra partida sin perder esta.</p><div className="pie"><div className="fila"><button onClick={salir}>Guardar e ir al menú</button><button onClick={cerrarJuego}>Salir del juego</button><button onClick={exportar}>Exportar partida</button><button className="borrar" onClick={eliminar}>{g.clase ? 'Eliminar actividad' : g.mision ? 'Eliminar misión' : 'Eliminar partida'}</button></div></div></>
}
export type { Depto }

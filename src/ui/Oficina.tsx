import { useState } from 'react'
import { oficina } from '../motor/corporativo'
import { de } from '../motor/estres'
import type { Estado } from '../motor/motor'
import * as R from '../motor/rh'
import type { Puesto } from '../motor/rh'
import { Escenario, type Persona } from './Escenario'
import { sexo, tu } from './Interior'
import { rotular } from './rotulo'
import { ADMINS, DESPACHOS, DIRECCION, DUENO_GER, GERENCIAS, GERENTE1, PRESIDENCIA, SILLAS } from './lugares'

/** En la oficina quepan a la vista. Los demás se cuentan abajo. */
const PASEAN = 5
export const pisos = (g: Estado) => { const p = Object.keys(g.rh.ej) as Puesto[]; return [...(p.some(x => !R.nivel(x)) || oficina(g) ? ['direccion' as const] : []), ...(p.some(x => R.nivel(x)) || R.auxTotal(g) ? ['gerencias' as const] : [])] }
export function reparteOficina(g: Estado, piso: 'direccion' | 'gerencias') {
  const ps = Object.keys(g.rh.ej) as Puesto[], gente: Persona[] = [], quien: Record<string, string> = {}; let fuera = 0
  // Sin corporativo, tú estás en la tienda o el taller que atiendes.
  const estas = !!oficina(g) || !g.emp.some(e => e.id === g.rh.dueno)
  const di = (id: string, nombre: string, t: string) => { quien[id] = t; return nombre }
  const mando = (p: Puesto) => { const e = g.rh.ej[p]!; return { e, s: sexo(e), nombre: di(p, e.nombre, `${R.datosPuesto(p).nombre}. Habilidad ${e.hab} de 100, estrés ${Math.round(de(e))} %.`) } }
  if (piso === 'direccion') {
    const l = ps.filter(p => !R.nivel(p)).sort((a, b) => +(b === 'dg') - +(a === 'dg'))
    l.forEach((p, i) => { const { s, nombre } = mando(p), k = (i % 3) + 1, d = DESPACHOS[i]; gente.push({ id: p, papel: d ? 'dirige' : 'pasea', mira: k === 3 ? 1 : 1, en: d?.en, lado: d?.lado, img: `${s}dir${k}`, atras: `${s}dir${k}b`, silla: d && `${s}dirs${k}`, nombre }) })
    const o = oficina(g), a = o ? R.enEmpresa(g, o).filter(q => !R.ausente(g, q)) : []
    a.slice(0, ADMINS.length).forEach((q, i) => gente.push({ id: `a${q.id}`, papel: 'quieto', mira: 1, en: ADMINS[i], img: sexo(q) + 'auxs', sentado: true, nombre: di(`a${q.id}`, q.nombre, `Administración. Habilidad ${Math.round(q.hab)} de 100.`) })); fuera = Math.max(0, a.length - ADMINS.length)
    if (estas) gente.push(tu(g, PRESIDENCIA))
  } else {
    const l = ps.filter(p => R.nivel(p)).sort((a, b) => R.nivel(a) - R.nivel(b)), papeles = ['quieto', 'g2', 'g3', 'g4']
    l.forEach((p, i) => { if (i >= papeles.length + 3) return void fuera++; const { s, nombre } = mando(p); gente.push({ id: p, papel: papeles[i] ?? 'pasea', mira: 1, en: i ? undefined : GERENTE1, img: `${s}gerente${(i % 2) + 1}`, nombre }) })
    const aux = (Object.keys(g.rh.aux ?? {}) as Puesto[]).flatMap(p => R.auxDe(g, p).map((q, i) => ({ q, p, id: `x${p}${i}` }))).filter(x => !R.ausente(g, x.q)).sort((a, b) => a.id.slice(-1).localeCompare(b.id.slice(-1)))
    aux.forEach(({ q, p, id }, i) => { const s = sexo(q), k = i - SILLAS.length; if (k >= PASEAN) return void fuera++; const nombre = di(id, q.nombre, `Auxiliar de la ${R.datosPuesto(p).nombre}. Habilidad ${Math.round(q.hab)} de 100.`)
      gente.push(k < 0 ? { id, papel: 'quieto', mira: 1, en: SILLAS[(i * 3) % SILLAS.length], img: s + 'auxs', sentado: true, nombre } : { id, papel: 'pasea', mira: 1, img: `${s}aux${(k % 2) + 1}`, nombre }) })
    if (estas && !pisos(g).includes('direccion')) gente.push(tu(g, DUENO_GER))
  }
  return { gente, quien, fuera }
}
/** Tus oficinas por dentro: gerencias con sus auxiliares y, al crecer, el piso de dirección. */
export function Oficina({ g }: { g: Estado }) {
  const l = pisos(g), [p, setP] = useState(l[0]), [ver, setVer] = useState<string | null>(null), piso = l.includes(p) ? p : l[0]; if (!piso) return null
  const { gente, quien, fuera } = reparteOficina(g, piso), q = gente.find(x => x.id === ver && x.nombre)
  return <div className="interior">
    {l.length > 1 && <div className="seg chico">{l.map(x => <button key={x} aria-pressed={x === piso} onClick={() => { setP(x); setVer(null) }}>{x === 'direccion' ? 'Piso de dirección' : 'Piso de gerencias'}</button>)}</div>}
    <Escenario key={piso} lugar={piso === 'direccion' ? DIRECCION : GERENCIAS} fondo={piso} gente={rotular(g, gente)} ver={ver} tocar={id => setVer(ver === id ? null : id)} alt={`${piso === 'direccion' ? 'Piso de dirección' : 'Oficina de gerencias'}: ${gente.length} ${gente.length === 1 ? 'persona' : 'personas'}.`} />
    <p aria-live="polite">{q ? <><b>{q.nombre}</b>. {quien[q.id]}</> : <>Toca a alguien para ver quién es.{fuera > 0 && ` Hay ${fuera} más que no se ven aquí.`}</>}</p>
  </div>
}

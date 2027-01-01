import { CIUDADES } from '../motor/datos'
import * as M from '../motor/motor'
import type { Resumen } from './partidas'
import { corta } from './util'

const titulo = (r: Resumen) => (r.modo === 'mision' ? `Continuar la misión «${r.titulo}»` : r.modo === 'clase' ? `${r.fin ? 'Ver resultado de' : 'Continuar'} «${r.titulo}»` : `Continuar con ${r.nombre}`)
/** Todas las partidas guardadas, cada una con lo que se puede hacer con ella. */
export function MisPartidas({ lista, jugar, exportar, eliminar }: { lista: Resumen[]; jugar: (r: Resumen) => void; exportar: (r: Resumen) => void; eliminar: (r: Resumen) => void }) {
  if (!lista.length) return null
  return <section className="guardadas"><h2>{lista.length === 1 ? 'Tu partida' : `Tus ${lista.length} partidas`}</h2>
    {lista.map((r, i) => { const de = r.modo === 'libre' ? r.nombre : `${r.nombre}, «${r.titulo}»`
      return <div key={r.id}><button type="button" className={i ? 'suave' : 'principal'} onClick={() => jugar(r)}>{titulo(r)}<small>{CIUDADES.find(c => c.id === r.ciudad)?.nombre}, {M.fecha(r.dia)}. {r.negocios ? (r.negocios === 1 ? '1 negocio' : `${r.negocios} negocios`) : 'Sin negocios aún'} y {corta(r.caja)} en caja</small></button>
        <div className="fila"><button type="button" className="enlace" aria-label={`Exportar ${de}`} onClick={() => exportar(r)}>Exportar</button><button type="button" className="enlace" aria-label={`Eliminar ${de}`} onClick={() => eliminar(r)}>Eliminar</button></div></div> })}
  </section>
}

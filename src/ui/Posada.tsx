import { useEffect, useState } from 'react'
import * as M from '../motor/motor'
import type { Estado } from '../motor/motor'
import * as P from '../motor/posada'
import { preparaVideo, Video } from './Intro'
import { corta, plata } from './util'

export function AvisoPosada({ g, cambio, seguir }: { g: Estado; cambio: () => void; seguir: () => void }) {
  const [res, setRes] = useState(''), [ve, setVe] = useState(false), n = P.invitados(g), v = P.video(n), caja = g.co[0].caja
  const op: [P.Festejo, string, string][] = [['posada', 'Hacer posada y rifar regalos', 'Cena, música y un regalo por persona. Es lo que más mejora el clima laboral.'], ['bono', 'Dar un bono extra', 'Tres días de sueldo, aparte del aguinaldo. Mejora el clima, pero menos.'], ['nada', 'No hacer nada', 'No gastas, pero el clima laboral baja.']]
  useEffect(() => { void preparaVideo(v.archivo) }, [v.archivo])
  if (ve) return <Video archivo={v.archivo} titulo="Video de la posada" texto={v.texto} fin={() => setVe(false)} />
  return <div className="velo"><div className="consejos" role="dialog" aria-modal="true" aria-labelledby="t-posada"><h2 id="t-posada">Llegó diciembre</h2><p className="nota">{M.fecha(g.dia)}. El juego está en pausa.</p>
    <section>{res ? <p role="status">{res}</p> : <><p>Tus {n} empleados preguntan si habrá festejo. El aguinaldo ya está cubierto; esto es aparte. Tienes {corta(caja)} en caja.</p>
      {P.cambioClima(g, 'posada') === 0 && <p className="mal">Tu gente sigue molesta por tus relaciones en la empresa: el festejo evita que el clima baje más, pero no lo mejora.</p>}
      <div className="opciones">{op.map(([f, t, d]) => { const k = P.costo(g, f); return <button key={f} disabled={k > 0 && caja < k} onClick={() => { const r = P.festejar(g, f); setRes(r ?? 'Ya no se pudo: cambió la situación.'); setVe(!!r && f === 'posada'); cambio() }}><b>{t}{k ? `, ${plata(k)}` : ''}</b><small>{k > 0 && caja < k ? 'No te alcanza en caja.' : d}</small></button> })}</div></>}</section>
    {res && <button className="principal" autoFocus onClick={seguir}>Seguir jugando</button>}</div></div>
}

// "Gran administrador": juega bien, sin trampas, para calibrar el ritmo.
import * as A from '../src/motor/asesor'
import * as M from '../src/motor/motor'
import * as C from '../src/motor/conflictos'
import * as E from '../src/motor/estres'
import * as R from '../src/motor/rh'
import * as S from '../src/motor/socios'
export function administrar(g: M.Estado, socio: boolean, deuda = false, construye = true, delega = true) {
  if (delega) E.atender(g)
  const c = g.co[0], es = () => g.emp.filter(e => e.co === 0 && e.tipo === 'tienda')
  if (R.pagoRelativo(g) < 0.99 && es().length >= 2) R.ponerPolitica(g, 1)
  for (const e of es()) {
    for (const u of e.u) if (u?.t === 'venta') u.modo = 'gerente'
    const f = R.necesita(g, e) - R.enEmpresa(g, e).length; if (f > 0 && c.caja > 40_000) R.contratarVarios(g, e, f)
    if (delega && !R.conMando(g, e) && R.enEmpresa(g, e).length) R.ascender(g, R.enEmpresa(g, e)[0])
  }
  for (const e of es()) if (es().length > 1 && e.hist.length >= 12 && e.hist.slice(-9).every(v => v < 0)) { M.venderEmpresa(g, e); return }
  if (c.caja < 15_000 && es().length) {
    const falta = 60_000 * g.pl - c.caja; if (M.prestamo(g, 0, falta) < falta * 0.5 && es().length > 1) { M.venderEmpresa(g, es().sort((a, b) => a.hist.slice(-3).reduce((x, y) => x + y, 0) - b.hist.slice(-3).reduce((x, y) => x + y, 0))[0]); return }
  }
  if (c.deuda > 0 && c.caja > 150_000 * g.pl) M.prestamo(g, 0, -(c.caja - 150_000 * g.pl))
  const trim = c.hist.slice(-6).reduce((a, h) => a + h.neta, 0) / 6, sano = !es().length || (trim > 8000 * g.pl && c.hist.length >= 6)
  if (delega && es().length >= 8) for (const p of R.PUESTOS) if (c.caja > 300_000 * g.pl) R.contratar(g, p.id, 1)
  if (socio && S.listo(g) && S.buscarSocio(g)) S.aceptar(g, 2)
  for (const e of es()) if (!e.seguro && M.ciudadId(e.ci).robo > 1.5 && c.caja > 110_000 * g.pl) M.asegurar(g, e)
  for (const e of es()) if (!e.empaca && c.caja > 90_000 * g.pl && e.u.some(u => u?.t === 'venta' && (u.p === 'granos' || u.p === 'botanas'))) M.empacar(g, e)
  if (!construye) return
  const s = M.sitio(g, 'tienda'); if (!s) return
  const ps = M.surtido(g); let k = M.costoTotal(g, 'tienda', s.x, s.y, ps) + M.reservaBanco(g) + (es().length ? 110_000 : 60_000) * g.pl * (es().length ? M.ciudad(g).inversion : 0.5)
  if (deuda && es().filter(M.rentable).length >= 2 && sano && es().length && trim * 14 > k && c.caja < k && c.caja + M.disponible(g, 0) > k) M.prestamo(g, 0, k - c.caja + 1)
  const nueva = es().some(e => e.hist.length < 2) && es().length > 3
  if (sano && !nueva && c.caja > k) { M.construir(g, 0, 'tienda', s.x, s.y, ps); return }
  for (const e of es()) e.u.forEach((u, i) => { if (u?.t === 'venta' && u.nv < 3 && c.caja > M.costoNivel(g, 'tienda', u) + 130_000 * g.pl) M.mejorar(g, e, i) })
}
/** Año en que llega a 10 tiendas con ganancias. */
export function jugar(ciudad: string, semilla: number, socio: boolean, deuda = false, anos = 20, propio = 1) {
  const g = M.nuevaPartida(ciudad, 'x', semilla, 'X', 0, propio), hitos: Record<number, number> = {}
  for (let d = 0; d < anos * 360 && !g.fin; d++) {
    if (d % 15 === 0) administrar(g, socio, deuda); M.dia(g); C.atender(g)
    const n = g.emp.filter(e => e.co === 0 && e.tipo === 'tienda' && M.rentable(e)).length; for (let k = 1; k <= n; k++) hitos[k] ??= +(d / 360).toFixed(1)
    if (n >= 10) break
  }
  return { g, hitos }
}
/** Igual que `administrar`, pero abre las demás ciudades y pone dirección regional. */
export function administrarRed(g: M.Estado, deuda = false, regional = true) {
  const mias = (id: string) => g.emp.filter(e => e.co === 0 && e.ci === id).length, c = g.co[0]
  const falta = Object.keys(g.plazas).concat(g.ciudad).filter(id => !g.abiertas.includes(id))[0]
  if (falta && g.abiertas.every(id => mias(id) >= 3) && c.caja > M.costoPlaza(g, falta) + 520_000 * M.ciudadId(falta).inversion * g.pl) M.abrirPlaza(g, falta)
  M.ir(g, [...g.abiertas].sort((a, b) => mias(a) - mias(b))[0]); administrar(g, false, deuda, !(falta && g.abiertas.every(id => mias(id) >= 5)))
  if (regional) for (const p of g.rh.abiertos) if (p.startsWith('reg:') && c.caja > 60_000) R.contratar(g, p, 1)
}
/** Persona que solo hace lo que el asesor le dice, y acepta todo. */
export function obedecer(ciudad: string, semilla: number, modo: A.Modo, anos: number, propio = 0.5, cuenta: Record<string, number> = {}, taller = false) {
  const g = M.nuevaPartida(ciudad, 'x', semilla, 'X', 0, propio); g.modo = modo; if (taller) M.empezarTaller(g)
  const atiende = () => { for (const c of A.consejos(g)) {
    cuenta[c.id] = (cuenta[c.id] ?? 0) + 1; if (c.hacer) { if (c.hacer()) A.omitir(g, c.id); continue }
    const d = c.ir!; if (d.t === 'terreno') M.en(g, d.ci, () => M.construir(g, 0, d.tipo, d.x, d.y, d.ps))
    else if (d.t === 'panel' && d.panel === 'plaza') M.abrirPlaza(g, d.ci!)
    else if (d.t === 'panel' && d.panel === 'equipo') for (const p of g.rh.abiertos) R.contratar(g, p, 1)
    else if (d.t === 'panel' && c.id === 'socio' && S.buscarSocio(g)) S.aceptar(g, 0)
  } }
  atiende(); for (const e of g.emp.filter(q => q.co === 0)) R.contratarVarios(g, e, 1)
  for (let i = 0; i < anos * 360 && !g.fin; i++) { M.dia(g); C.atender(g); if (A.tocaConsejo(g)) atiende() }
  return g
}

// Arma el reporte escolar en PDF con los datos de la partida.
import * as D from '../motor/datos'
import * as M from '../motor/motor'
import type { Estado, Mes } from '../motor/motor'
import { misionDe } from '../motor/campana'
import { modoDe } from '../motor/asesor'
import { clave, efecto, pesos } from '../motor/bitacora'
import { flujo, GLOSARIO, porque, razones, resultados, situacion, sumar, type Renglon } from '../motor/estudio'
import * as B from '../motor/bolsa'
import * as I from '../motor/industrial'
import { claveAlumno, duracion } from '../motor/clase'
import { ancho, CARTA, Pdf, renglones, type Color, type Letra } from './pdf'

export interface Alumno { nombre: string; grupo: string; materia: string; texto: string }
const AZUL: Color = [0.141, 0.212, 0.659], TINTA: Color = [0.11, 0.122, 0.227], GRIS: Color = [0.353, 0.373, 0.486], RAYA: Color = [0.86, 0.87, 0.94], CLARO: Color = [0.933, 0.941, 0.984], MAL: Color = [0.76, 0.165, 0.11], BIEN: Color = [0.043, 0.451, 0.314]
const X = 54, W = CARTA.w - X * 2, ABAJO = CARTA.h - 58, NIVEL = { bien: 'Bien', regular: 'Cuidado', mal: 'Mal' } as const
export const TOPE_DECISIONES = 24
const pc = (v: number, d = 1) => (Math.round(v * 100 * 10 ** d) / 10 ** d + 0).toLocaleString('es-MX', { maximumFractionDigits: d }) + ' %'
export const compacta = (v: number) => { const a = Math.abs(v), s = v < 0 ? '-$' : '$', f = (x: number) => x.toLocaleString('es-MX', { maximumFractionDigits: x < 10 ? 1 : 0 }); return a >= 999_500 ? `${s}${f(a / 1e6)} M` : a >= 1000 ? `${s}${f(a / 1000)} mil` : `${s}${Math.round(a)}` }
/** Identifica la partida: dos reportes de la misma partida la comparten. */
export const claveDe = (g: Estado) => { if (g.clase) return claveAlumno(g); let h = 2166136261; for (const c of [g.sede, g.mision?.id ?? 'libre', ...M.en(g, g.sede, () => g.mapa).map(q => q.t[0] + q.h.toFixed(2))].join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36).toUpperCase().padStart(7, '0') }
export const nombreReporte = (g: Estado) => `reporte-${g.co[0].nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'emporio'}.pdf`
/** Hay algo que reportar: al menos un mes cerrado con ventas. */
export const hayReporte = (g: Estado) => g.co[0].hist.some(m => m.l.ventas > 0)

export function reporte(g: Estado, a: Alumno, hoy: Date): string {
  const c = g.co[0], b = M.balance(g, 0), h = c.hist, ini = Math.max(0, h.findIndex(m => m.l.ventas > 0)), vivos = h.slice(ini), doce = h.slice(-12), S12 = sumar(doce), ult = sumar(h.slice(-1)), neta12 = M.neta(S12.l), m = misionDe(g), x = razones(g)
  const pdf = new Pdf({ titulo: `Reporte de negocio: ${c.nombre}`, autor: a.nombre || g.rh.dir.nombre }); let y = 60
  const cabe = (alto: number) => { if (y + alto > ABAJO) { pdf.hoja(); y = 60 } }
  const parrafo = (s: string, l: Letra = {}, sep = 6, x0 = X, w = W) => { const k = { t: 10, c: TINTA, ...l }; for (const r of renglones(s, w, k)) { cabe(k.t * 1.4); pdf.texto(r, x0, y + k.t, k); y += k.t * 1.4 } y += sep }
  const seccion = (s: string, junto = 90) => { y += 12; cabe(junto); pdf.texto(s, X, y + 14, { t: 14, b: true, c: AZUL }); y += 20; pdf.linea([[X, y], [X + W, y]], AZUL, 1); y += 9 }
  const sub = (s: string, junto = 60) => { cabe(junto); pdf.texto(s, X, y + 11, { t: 11, b: true, c: TINTA }); y += 18 }
  /** Tabla de renglones con una o varias columnas de cifras a la derecha. */
  const tabla = (cab: string[], f: { t: string; v: string[]; mal?: boolean[]; fuerte?: boolean }[], col = 92) => {
    const pinta = () => { pdf.caja(X, y, W, 17, CLARO); cab.forEach((s, i) => i ? pdf.texto(s, X + W - 6 - col * (cab.length - 1 - i), y + 12, { t: 8.5, b: true, c: GRIS }, 'der') : pdf.texto(s, X + 6, y + 12, { t: 8.5, b: true, c: GRIS })); y += 17 }
    cabe(Math.min(17 + f.length * 15, 300)); pinta()
    for (const q of f) {
      if (y + 15 > ABAJO) { pdf.hoja(); y = 60; pinta() }
      pdf.texto(q.t, X + 6, y + 11, { t: 9.5, b: q.fuerte, c: TINTA }); q.v.forEach((s, i) => pdf.texto(s, X + W - 6 - col * (q.v.length - 1 - i), y + 11, { t: 9.5, b: q.fuerte, c: q.mal?.[i] ? MAL : TINTA }, 'der'))
      y += 15; pdf.linea([[X, y], [X + W, y]], q.fuerte ? GRIS : RAYA, 0.5)
    } y += 10
  }

  // ---------- Portada ----------
  pdf.caja(0, 0, CARTA.w, 92, AZUL); pdf.texto('Reporte de negocio', X, 46, { t: 24, b: true, c: [1, 1, 1] }); pdf.texto(renglones(`${c.nombre}, simulado en Emporio`, W, { t: 12 })[0], X, 68, { t: 12, c: [1, 1, 1] }); y = 108
  const n = Math.floor(g.dia / 30), datos: [string, string][] = [['Nombre', a.nombre || 'Sin nombre'], ['Grupo', a.grupo], ['Materia', a.materia], ['Fecha', hoy.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })],
    ['Partida', g.clase ? `Clase: ${g.clase.titulo}` : m ? `Campaña, misión «${m.nombre}»` : 'Juego libre'], ['Ciudad de inicio', M.sede(g).nombre], ['Tiempo simulado', n >= 12 ? `${n >= 24 ? `${Math.floor(n / 12)} años` : '1 año'}${n % 12 ? ` y ${n % 12} ${n % 12 === 1 ? 'mes' : 'meses'}` : ''}` : `${n} ${n === 1 ? 'mes' : 'meses'}`], ['Nivel de ayuda', modoDe(g).nombre], ['Clave de partida', claveDe(g)], ...(g.clase ? [['Actividad', g.clase.id], ['Intento', `${g.clase.intento} en este dispositivo`]] as [string, string][] : [])]
  const vis = datos.filter(d => d[1].trim()), mitad = Math.ceil(vis.length / 2), y0 = y; let fin = y
  ;[vis.slice(0, mitad), vis.slice(mitad)].forEach((l, i) => { y = y0; const x0 = X + (i * W) / 2; for (const [k, v] of l) { pdf.texto(k, x0, y + 10, { t: 9, c: GRIS }); const rs = renglones(v, W / 2 - 100, { t: 10, b: true }).slice(0, 3); for (const r of rs) { pdf.texto(r, x0 + 88, y + 10, { t: 10, b: true, c: TINTA }); y += 14 } y += 2 } fin = Math.max(fin, y) }); y = fin

  // ---------- 1. Resumen ----------
  seccion('1. Resumen'); const ts = M.tiendasDe(g, 0), cifras: [string, string, boolean?][] = [[compacta(S12.l.ventas), doce.length < 12 ? `ventas, ${doce.length} ${doce.length === 1 ? 'mes' : 'meses'}` : 'ventas, 12 meses'], [compacta(neta12), 'utilidad neta', neta12 < 0], [compacta(b.patrimonio), 'patrimonio', b.patrimonio < 0], [compacta(b.deuda), 'deuda'], [String(ts.length), ts.length === 1 ? 'tienda' : 'tiendas'], [String(g.rh.gente.length), g.rh.gente.length === 1 ? 'persona contratada' : 'personas contratadas']]
  cifras.forEach(([v, t, mal], i) => { const w = W / 3, x0 = X + (i % 3) * w, y1 = y + Math.floor(i / 3) * 42; pdf.caja(x0 + (i % 3 ? 3 : 0), y1, w - (i % 3 === 1 ? 6 : 3), 37, CLARO); pdf.texto(v, x0 + 11, y1 + 17, { t: 14, b: true, c: mal ? MAL : TINTA }); pdf.texto(t, x0 + 11, y1 + 30, { t: 8.5, c: GRIS }) }); y += 92
  const ciudades = g.abiertas.map(id => M.ciudadId(id).nombre), socio = B.parteSocio(g), pub = B.partePublico(g)
  parrafo(`${c.nombre} opera en ${ciudades.length > 1 ? ciudades.slice(0, -1).join(', ') + ' y ' + ciudades.at(-1) : ciudades[0]}. ${neta12 >= 0 ? `Por cada $100 que vendió, le quedaron ${pesos(S12.l.ventas > 0 ? (neta12 / S12.l.ventas) * 100 : 0)} de utilidad.` : `Perdió ${pesos(-neta12)} en el periodo.`}${socio || pub ? ` El dueño conserva ${pc(B.parteTuya(g), 0)} de la compañía${socio ? `, un socio tiene ${pc(socio, 0)}` : ''}${pub ? `${socio ? ' y' : ','} el público inversionista tiene ${pc(pub, 0)}` : ''}.` : ''}${g.fin ? ' La compañía quebró: pasó 60 días con la caja en negativo.' : ''}`)
  if (g.clase) parrafo(`Actividad de clase con límite de ${duracion(g.clase.meses)}. ${g.clase.fin === 'tiempo' ? 'Se completó.' : g.clase.fin ? 'Terminó antes, por quiebra.' : 'Sigue en curso.'}${g.clase.nota ? ` Instrucciones: ${g.clase.nota}` : ''}`)
  if (m) { const e = g.mision!; parrafo(`Misión: ${m.meta} Límite: ${m.limite} meses. ${e.fin === 'bien' ? `Se cumplió, con ${e.estrellas?.filter(Boolean).length ?? 0} de 3 estrellas.` : e.fin === 'mal' ? `No se logró. ${e.motivo ?? ''}` : 'Sigue en curso.'}`); if (e.fin === 'bien') parrafo(`Concepto practicado: ${GLOSARIO[m.tema].nombre.toLowerCase()}. ${m.leccion(g)}`) }

  // ---------- 2. Evolución ----------
  seccion('2. Evolución', 330)
  const grafica = (titulo: string, dato: (m: Mes) => number, x0: number, barras = false) => {
    const w = W / 2 - 10, l = vivos.slice(-60), v = l.map(dato), alto = 88, izq = 44, y1 = y + 22, max = Math.max(0, ...v), min = Math.min(0, ...v), r = Math.max(1, max - min), paso = [1, 2, 2.5, 5, 10].map(k => k * 10 ** Math.floor(Math.log10(r / 3))).find(k => r / k <= 4)!, hi = Math.ceil(max / paso - 1e-9) * paso || (min < 0 ? 0 : paso), lo = Math.floor(min / paso + 1e-9) * paso, py = (q: number) => y1 + alto * (1 - (q - lo) / (hi - lo)), an = w - izq - 8, px = (i: number) => x0 + izq + (an * (i + 0.5)) / l.length
    pdf.texto(titulo, x0, y + 10, { t: 9.5, b: true, c: TINTA })
    for (let q = lo; q <= hi + paso / 2; q += paso) { pdf.linea([[x0 + izq, py(q)], [x0 + w, py(q)]], Math.abs(q) < paso / 2 ? GRIS : RAYA, 0.5); pdf.texto(compacta(Math.abs(q) < paso / 2 ? 0 : q), x0 + izq - 5, py(q) + 2.5, { t: 7, c: GRIS }, 'der') }
    if (barras) { const g1 = Math.min(18, Math.max(1, (an / l.length) * 0.7)); v.forEach((q, i) => pdf.caja(px(i) - g1 / 2, Math.min(py(q), py(0)), g1, Math.max(0.4, Math.abs(py(q) - py(0))), q < 0 ? MAL : AZUL)) }
    else { pdf.linea(v.map((q, i) => [px(i), py(q)] as const), AZUL, 1.6); pdf.punto(px(v.length - 1), py(v.at(-1)!), 2.6, AZUL) }
    pdf.texto(`Mes ${l[0].mes}`, x0 + izq, y1 + alto + 11, { t: 7, c: GRIS }); if (l.length > 1) pdf.texto(`Mes ${l.at(-1)!.mes}: ${compacta(v.at(-1)!)}`, x0 + w, y1 + alto + 11, { t: 7, b: true, c: TINTA }, 'der')
  }
  grafica('Ventas al mes', q => q.l.ventas, X); grafica('Utilidad neta al mes', q => q.neta, X + W / 2 + 10, true); y += 132
  grafica('Patrimonio', q => q.patrimonio, X); grafica('Dinero en caja', q => q.caja, X + W / 2 + 10); y += 130
  if (vivos.length > 60) parrafo('Las gráficas muestran los últimos 60 meses.', { t: 8.5, c: GRIS }, 4)
  const anos = [...new Set(vivos.map(q => Math.ceil(q.mes / 12)))].slice(-12)
  tabla(['Por año de operación', 'Ventas', 'Utilidad neta', 'Margen neto', 'Patrimonio al cierre'], anos.map(k => { const l = vivos.filter(q => Math.ceil(q.mes / 12) === k), s = sumar(l).l, u = M.neta(s); return { t: `Año ${k}${l.length < 12 ? ` (${l.length} ${l.length === 1 ? 'mes' : 'meses'})` : ''}`, v: [pesos(s.ventas), pesos(u), s.ventas > 0 ? pc(u / s.ventas) : '-', pesos(l.at(-1)!.patrimonio)], mal: [false, u < 0, u < 0, l.at(-1)!.patrimonio < 0] } }), 96)

  // ---------- 3. Estados financieros ----------
  seccion('3. Estados financieros', 330); const cols = [`Mes ${h.at(-1)!.mes}`, doce.length === 1 ? '1 mes' : `${doce.length} meses`], neg = (v: number) => v < -0.5
  const dos = (p: Renglon[], q: Renglon[], pct: boolean) => p.map((f, i) => ({ t: f[0], fuerte: f[2], v: [pesos(f[1]), pesos(q[i][1]), ...(pct ? [S12.l.ventas > 0 ? pc(q[i][1] / S12.l.ventas) : '-'] : [])], mal: [neg(f[1]) && !!f[2], neg(q[i][1]) && !!f[2]] }))
  sub('Estado de resultados'); tabla(['Concepto', ...cols, '% de ventas'], dos(resultados(ult.l), resultados(S12.l), true))
  sub(`Balance general al ${M.fecha(g.dia)}`); tabla(['Concepto', 'Pesos', '% del activo'], situacion(b).map(f => ({ t: f[0], fuerte: f[2], v: [pesos(f[1]), b.activos > 0 ? pc(f[1] / b.activos) : '-'], mal: [neg(f[1])] })))
  if (g.dia % 30) parrafo('El balance incluye los días del mes en curso, que todavía no aparece en los otros dos estados.', { t: 8.5, c: GRIS })
  sub('Flujo de efectivo'); tabla(['Concepto', ...cols], dos(flujo(ult.l, ult.f), flujo(S12.l, S12.f), false))

  // ---------- 4. Razones ----------
  if (x) {
    seccion('4. Razones financieras', 140); parrafo(`${x.meses === 1 ? 'Con un solo mes cerrado: es apenas una primera idea.' : `Con los últimos ${x.meses} meses cerrados.`} Los niveles son guías: lo sano cambia según el giro.`, { t: 9, c: GRIS })
    for (const r of x.r) {
      const cta = renglones(`${r.formula} = ${r.cuenta}.`, W, { t: 8.5 }), lee = renglones(r.lectura, W, { t: 9.5 }); cabe(20 + cta.length * 12 + lee.length * 13.5)
      pdf.texto(GLOSARIO[r.id].nombre, X, y + 10, { t: 10.5, b: true, c: TINTA }); const nv = NIVEL[r.nivel]; pdf.texto(nv, X + W, y + 10, { t: 9.5, b: true, c: r.nivel === 'bien' ? BIEN : r.nivel === 'mal' ? MAL : [0.55, 0.36, 0] }, 'der'); pdf.texto(r.valor, X + W - ancho(nv, { t: 9.5, b: true }) - 12, y + 10, { t: 10.5, b: true, c: TINTA }, 'der'); y += 15
      for (const s of lee) { pdf.texto(s, X, y + 9, { t: 9.5, c: TINTA }); y += 13.5 } for (const s of cta) { pdf.texto(s, X, y + 8, { t: 8.5, c: GRIS }); y += 12 } y += 9
    }
  }

  // ---------- 5. Por qué cambió ----------
  const p = porque(g); if (p) { seccion('5. Por qué cambió la utilidad', 240); parrafo(p.titular, { b: true }); const mas = (v: number) => (v > 0 ? '+' : '') + pesos(v)
    tabla(['Del mes anterior al último mes cerrado', 'Efecto'], [{ t: 'Utilidad del mes anterior', v: [pesos(p.antes)], mal: [neg(p.antes)] }, ...p.causas.map(q => ({ t: q.txt, v: [mas(q.v)], mal: [q.v < 0] })), ...(Math.abs(p.resto) >= 1 ? [{ t: 'Otros cambios', v: [mas(p.resto)], mal: [p.resto < 0] }] : []), { t: `Utilidad de ${p.mes}`, v: [pesos(p.ahora)], mal: [neg(p.ahora)], fuerte: true }]); for (const q of p.causas) if (q.nota) parrafo(`${q.txt}: ${q.nota}`, { t: 9 }, 2) }

  // ---------- Decisiones ----------
  let k0 = p ? 6 : 5; const pl = I.plantas(g).map(e => ({ e, x: I.lectura(e, 12) })).filter(q => !!q.x).sort((q, r) => r.x!.cap - q.x!.cap)
  if (pl.length) {
    seccion(`${k0++}. Ingeniería de planta`, 200); if (pl.length > 3) parrafo(`Las 3 plantas de mayor capacidad, de ${pl.length}.`, { t: 9, c: GRIS })
    const cent = (v: number) => '$' + v.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    for (const { e, x: z } of pl.slice(0, 3)) {
      const nm = z!.meses; sub(`${e.nombre}, ${nm === 1 ? 'un mes' : `últimos ${nm} meses`}`, 160); parrafo(I.cuello(e, z!), { t: 9.5 })
      tabla(['Indicador', 'Valor'], I.indicadores(e, 12).map(r => ({ t: GLOSARIO[r.id].nombre, v: [`${r.valor} (${NIVEL[r.nivel].toLowerCase()})`], mal: [r.nivel === 'mal'] })))
      for (const r of I.indicadores(e, 12)) parrafo(`${GLOSARIO[r.id].nombre}: ${r.formula} = ${r.cuenta}.`, { t: 8.5, c: GRIS }, 1); y += 8
      const pa = I.pareto(z!); if (pa.length) tabla(['Capacidad que no se usó, por causa', 'Parte', 'Acumulado'], pa.map(q => ({ t: I.NOMBRE_CAUSA[q.causa], v: [pc(q.parte), pc(q.acumulado)] })))
      const u = I.unitario(g, e); if (u) tabla(['Costo de una unidad, últimos 3 meses', 'Pesos'], [...(u.materia > 0 ? [{ t: 'Materia prima, con su desperdicio', v: [cent(u.materia)] }] : []), { t: 'Proceso', v: [cent(u.proceso)] }, { t: 'Parte de los gastos fijos', v: [cent(u.fijo)] }, { t: 'Total', v: [cent(u.total)], fuerte: true }, { t: 'Comprarla a un mayorista', v: [cent(u.comprar)] }])
      for (const m of I.mejorasDe(e)) { const v = I.comparar(e, m); if (v) parrafo(`Mejora aplicada, ${D.MEJORAS[m].nombre.toLowerCase()}. ${v.que}: ${v.antes} antes, ${v.despues} después.`, { t: 9.5 }, 3) }
    }
  }
  const todas = g.bitacora?.d ?? [], ds = clave(g, TOPE_DECISIONES); seccion(`${k0}. Decisiones clave`, 130)
  if (g.bitacora && g.bitacora.desde > 0) parrafo(`El registro de decisiones empezó el ${M.fecha(g.bitacora.desde)}. Lo anterior no quedó anotado.`, { t: 9, c: GRIS })
  if (!ds.length) parrafo('Todavía no hay decisiones registradas.')
  else {
    parrafo(`${ds.length < todas.length ? `Las ${ds.length} de mayor peso, de ${todas.length} registradas. ` : ''}Se compara la utilidad mensual promedio de los 3 meses anteriores con la de los 3 meses completos posteriores. El cambio no siempre se debe a la decisión: en esos meses también influyen la temporada, la competencia y otras decisiones.`, { t: 9, c: GRIS })
    const cx = X + 82, cw = W - 82 - 168, enc = () => { pdf.caja(X, y, W, 17, CLARO); for (const [s, q, der] of [['Fecha', X + 6], ['Decisión', cx], ['Antes', X + W - 84, 1], ['Después', X + W - 6, 1]] as [string, number, number?][]) pdf.texto(s, q, y + 12, { t: 8.5, b: true, c: GRIS }, der ? 'der' : 'izq'); y += 17 }
    cabe(60); enc()
    for (const d of ds) { const rs = renglones(d.txt, cw, { t: 9.5 }), al = rs.length * 12.5 + 5, e = efecto(g, d); if (y + al > ABAJO) { pdf.hoja(); y = 60; enc() }
      pdf.texto(M.fecha(d.dia), X + 6, y + 11, { t: 9, c: GRIS }); rs.forEach((s, i) => pdf.texto(s, cx, y + 11 + i * 12.5, { t: 9.5, c: TINTA }))
      if (e) { pdf.texto(pesos(e.antes), X + W - 84, y + 11, { t: 9.5, c: e.antes < 0 ? MAL : TINTA }, 'der'); pdf.texto(pesos(e.despues), X + W - 6, y + 11, { t: 9.5, b: true, c: e.despues < 0 ? MAL : TINTA }, 'der') } else pdf.texto(h.at(-1)!.mes >= Math.floor(d.dia / 30) + 4 ? 'sin 3 meses previos' : 'faltan meses para comparar', X + W - 6, y + 11, { t: 8, c: GRIS }, 'der')
      y += al; pdf.linea([[X, y], [X + W, y]], RAYA, 0.5) } y += 8
  }

  // ---------- Reflexión ----------
  seccion(`${k0 + 1}. Reflexión`, 120)
  if (a.texto.trim()) parrafo(a.texto.trim(), { t: 10.5 })
  else { const peor = x?.r.find(r => r.nivel === 'mal') ?? x?.r.find(r => r.nivel === 'regular')
    for (const s of ['¿Qué decisión cambió más tu resultado, y cómo lo sabes?', peor ? `Tu indicador de ${GLOSARIO[peor.id].nombre.toLowerCase()} está en «${NIVEL[peor.nivel]}» (${peor.valor}). ¿Qué harías para mejorarlo?` : 'Tus indicadores están en «Bien». ¿Qué riesgo podría cambiarlos?', '¿Qué harías distinto si empezaras otra vez?']) { cabe(85); parrafo(s, { b: true }, 2); for (let i = 0; i < 3; i++) { y += 19; pdf.linea([[X, y], [X + W, y]], RAYA, 0.7) } y += 12 } }
  seccion('Alcance de la simulación', 90)
  parrafo('Los datos vienen de una partida de Emporio y no de una empresa real. Las cifras de cada ciudad son estimaciones aproximadas. El juego no maneja IVA ni cuentas por cobrar o por pagar, calcula los impuestos de forma aproximada y resume las leyes laborales y bursátiles. La inflación, la competencia y los imprevistos incluyen azar.', { t: 9, c: GRIS })

  pdf.hojas.forEach((_, i) => { pdf.en(i); pdf.linea([[X, CARTA.h - 44], [X + W, CARTA.h - 44]], RAYA, 0.5); pdf.texto(renglones(`${a.nombre ? a.nombre + ', ' : ''}${c.nombre}`, W - 170, { t: 8 })[0], X, CARTA.h - 32, { t: 8, c: GRIS }); pdf.texto(`Emporio, clave ${claveDe(g)}   Página ${i + 1} de ${pdf.hojas.length}`, X + W, CARTA.h - 32, { t: 8, c: GRIS }, 'der') })
  return pdf.salida()
}

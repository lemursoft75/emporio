// Guía de dos hojas para docentes, con las actividades listas y una rúbrica.
import { ciudadId } from '../motor/motor'
import { ORIGEN } from '../motor/datos'
import { MODOS } from '../motor/asesor'
import { duracion, LISTAS } from '../motor/clase'
import { CARTA, Pdf, renglones, type Color, type Letra } from './pdf'

const AZUL: Color = [0.141, 0.212, 0.659], TINTA: Color = [0.11, 0.122, 0.227], GRIS: Color = [0.353, 0.373, 0.486], RAYA: Color = [0.86, 0.87, 0.94], CLARO: Color = [0.933, 0.941, 0.984]
const X = 48, W = CARTA.w - X * 2
const RUBRICA: [string, number, string, string, string][] = [
  ['Uso de los datos', 25, 'Cita cifras de sus tres estados financieros y las relaciona entre sí.', 'Cita cifras correctas, pero sueltas.', 'Opina sin cifras, o las cifras no coinciden con su reporte.'],
  ['Concepto de la práctica', 25, 'Lo explica con sus propias palabras y lo aplica a su negocio.', 'Lo define bien, pero casi no lo aplica.', 'Lo confunde o no lo menciona.'],
  ['Causa y efecto de sus decisiones', 30, 'Compara antes y después, y considera otras causas posibles.', 'Describe qué hizo y qué pasó, sin explicar por qué.', 'Solo enumera decisiones.'],
  ['Reflexión y propuesta', 15, 'Propone cambios concretos y calcula su posible efecto.', 'Propone cambios generales.', 'No propone nada.'],
  ['Presentación', 5, 'Completa, ordenada y a tiempo.', 'Le falta algún elemento.', 'Incompleta.'],
]
const miles = (r: [number, number]) => { const f = (v: number) => (v >= 1000 ? (v / 1000).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' millones' : v + ' mil'); return `$${f(r[0])} a $${f(r[1])}` }

export function guia(): string {
  const pdf = new Pdf({ titulo: 'Emporio: guía para docentes', autor: 'Emporio' }); let y = 0
  const texto = (s: string, l: Letra = {}, x0 = X, w = W, sep = 4) => { const k = { t: 9.3, c: TINTA, ...l }; for (const r of renglones(s, w, k)) { pdf.texto(r, x0, y + k.t, k); y += k.t * 1.34 } y += sep }
  const titulo = (s: string) => { y += 7; pdf.texto(s, X, y + 12, { t: 12.5, b: true, c: AZUL }); y += 17; pdf.linea([[X, y], [X + W, y]], AZUL, 0.9); y += 6 }
  const pasos = (l: string[], x0 = X, w = W) => l.forEach((s, i) => { pdf.texto(`${i + 1}.`, x0, y + 9.3, { t: 9.3, b: true, c: AZUL }); texto(s, {}, x0 + 15, w - 15, 2.5) })
  const puntos = (l: string[]) => l.forEach(s => { const i = s.indexOf(':') + 1; pdf.punto(X + 3, y + 6, 1.6, AZUL); pdf.texto(s.slice(0, i - 1), X + 12, y + 9.3, { t: 9.3, b: true, c: TINTA }); y += 12.3; const q = s.slice(i).trim(); texto(q[0].toUpperCase() + q.slice(1), {}, X + 12, W - 12, 3) })

  pdf.caja(0, 0, CARTA.w, 78, AZUL); pdf.texto('Emporio: guía para docentes', X, 38, { t: 21, b: true, c: [1, 1, 1] }); pdf.texto('Simulador de negocios para administración, contaduría, economía e ingeniería industrial', X, 58, { t: 10.5, c: [1, 1, 1] }); y = 88
  texto('Cada estudiante abre y administra una tienda o un taller en el sureste de México. El juego lleva la contabilidad y, al final, genera un reporte con estados financieros, razones y decisiones. Es gratis, funciona en celular y computadora, y no pide cuenta.', { t: 10 })
  pdf.texto('Dirección del juego:', X, y + 10, { t: 10, c: TINTA }); pdf.texto('lemursoft75.github.io/emporio', X + 98, y + 10, { t: 10, b: true, c: AZUL }); y += 16
  titulo('Cómo se usa'); const y0 = y, w2 = W / 2 - 12
  pdf.texto('Docente', X, y + 10, { t: 10.5, b: true, c: TINTA }); y += 16
  pasos(['En el menú principal, toca «Clase» y luego «Soy docente: crear o comparar».', 'Elige una de las actividades listas o arma la tuya, con tienda o con taller.', 'Toca «Copiar mensaje con enlace» y mándalo a tu grupo.', 'Cuando te respondan, pega sus mensajes en «Comparar grupo». Puedes pegar varios a la vez.', 'Ordena por patrimonio, utilidad, margen o ventas, y guarda la tabla para Excel.'], X, w2); const y1 = y
  y = y0; const xb = X + W / 2 + 12; pdf.texto('Estudiante', xb, y + 10, { t: 10.5, b: true, c: TINTA }); y += 16
  pasos(['Abre el enlace. Si ya instaló la app, la abre, toca «Clase» y pega ahí el mensaje.', 'Juega hasta que termine el tiempo. Puede salir y continuar después en el mismo dispositivo.', 'Toca «Copiar resultado para tu docente» y te lo manda.', 'Toca «Hacer reporte en PDF», escribe su reflexión y lo entrega.'], xb, w2); y = Math.max(y, y1)
  titulo('Cómo planear la sesión')
  puntos(['Tiempo de juego: un año simulado dura unos 4 minutos en velocidad normal y 1 minuto y medio en rápida, más lo que tarde en decidir. El juego se pausa con cada consejo o conflicto.', 'Antes: juega tú la actividad completa una vez. Verás dónde pueden atorarse y cuánto tarda.', 'Durante: pide que se detengan cada 6 o 12 meses y abran Finanzas, Análisis. Ahí ven qué cambió su utilidad y por qué. Los términos subrayados se explican al tocarlos.', 'Después: compara dos resultados distintos frente al grupo. La pregunta útil no es quién ganó más, sino qué decisión explica la diferencia.'])
  titulo('Qué tan parejas son las partidas')
  puntos(['Igual para todo el grupo: el mapa, el dinero inicial, la inflación y los sucesos de mercado, como modas y malas cosechas.', 'Cambia según cómo juegue cada quien: los candidatos, los conflictos con personal y proveedores, y lo que hace la competencia.'])
  titulo('Lo que conviene saber')
  puntos(['Es una simulación: las cifras de cada ciudad son estimaciones aproximadas. No maneja IVA ni cuentas por cobrar o por pagar, y simplifica impuestos y leyes. Es buen tema para discutir en clase.', 'Copias: la comparación marca a quienes entregan la misma partida. También muestra el intento, contado en cada dispositivo.', 'No es a prueba de trampas: un código o un PDF se pueden alterar. Pide siempre ambos y revisa que las cifras coincidan.', 'Privacidad: los nombres y resultados se guardan solo en tu dispositivo. Bórralos al terminar y no uses equipos compartidos.'])

  const lista = (l: typeof LISTAS) => { for (const a of l) {
    const y2 = y; y += 7; pdf.texto(a.titulo, X + 10, y + 11, { t: 11, b: true, c: TINTA }); y += 17
    texto(`${a.concepto}. ${ciudadId(a.ci).nombre}, ${duracion(a.meses)}. Primer negocio: ${a.negocio ?? 'tienda'}. Dinero: ${ORIGEN.find(o => o.propio === a.propio)!.nombre.toLowerCase()}. Ayuda: ${MODOS.find(m => m.id === a.modo)!.nombre.toLowerCase()}.`, { c: GRIS }, X + 10, W - 20, 2)
    a.preguntas.forEach((q, i) => { pdf.texto(`${i + 1}.`, X + 10, y + 9.3, { t: 9.3, b: true, c: AZUL }); texto(q, {}, X + 25, W - 35, 1) }); y += 2
    texto(`Referencia: ${miles(a.sigue)} siguiendo solo los consejos; ${miles(a.una)} con ${a.negocio ? 'un taller bien atendido' : 'una tienda bien atendida'}${a.crece ? `; ${miles(a.crece)} abriendo más tiendas, con crédito` : ''}${a.mejora ? `; ${miles(a.mejora)} si además aplica las mejoras que se pagan` : ''}.`, { t: 8.8, b: true }, X + 10, W - 20, 5)
    pdf.linea([[X, y2 + 4], [X, y - 2]], AZUL, 2); y += 3
  } }
  pdf.hoja(); y = 34; titulo('Tres actividades de administración'); texto('Están en el juego, en «Soy docente», y las puedes ajustar antes de crearlas. Las referencias son el patrimonio final de 8 partidas simuladas por estilo de juego: sirven para orientarte, no para calificar.', { t: 9, c: GRIS })
  lista(LISTAS.filter(a => !a.negocio))
  titulo('Rúbrica sugerida, 100 puntos'); texto('Evalúa el análisis y no el dinero ganado: una quiebra bien explicada puede merecer más que una ganancia sin explicar.', { t: 9, c: GRIS })
  const cx = [0, 104, 148, 280, 402].map(v => X + v), cw = [100, 40, 124, 114, W - 402 - 4], cab = ['Criterio', 'Puntos', 'Muy bien (100 %)', 'Suficiente (60 %)', 'Falta trabajo (hasta 30 %)']
  pdf.caja(X, y, W, 17, CLARO); cab.forEach((s, i) => pdf.texto(s, cx[i] + 5, y + 12, { t: 8.5, b: true, c: GRIS })); y += 17
  for (const f of RUBRICA) { const c = f.map((s, i) => renglones(String(s), cw[i] - 6, { t: 8.8, b: i < 2 })), h = Math.max(...c.map(q => q.length)) * 11.4 + 6; c.forEach((q, i) => q.forEach((s, j) => pdf.texto(s, cx[i] + 5, y + 11 + j * 11.4, { t: 8.8, b: i < 2, c: TINTA }))); y += h; pdf.linea([[X, y], [X + W, y]], RAYA, 0.6) }

  titulo('Para adaptar por carrera')
  texto('Contaduría: que reconstruyan el flujo de efectivo a partir del estado de resultados y los dos balances. Administración: que justifiquen un organigrama y su costo. Economía: que cambien un precio, midan cuánto se movieron las ventas y calculen la elasticidad. Ingeniería industrial: que comprueben a mano un OEE y propongan un proyecto de mejora con su costo y su beneficio.')
  pdf.hoja(); y = 34; titulo('Tres actividades de ingeniería industrial'); texto('Empiezan con un taller. Al tocar cualquier taller, fábrica o granja se abre «Ingeniería de la planta», con los datos reales de esa partida, la fórmula y la sustitución de cada indicador.', { t: 9, c: GRIS })
  lista(LISTAS.filter(a => a.negocio))
  titulo('Dónde está cada tema de ingeniería industrial')
  puntos(['Medición: utilización de la capacidad, OEE, takt y ciclo, productividad por hora-hombre, defectos y tiempo de flujo (ley de Little).', 'Restricciones y calidad: cuello de botella, diagrama de Pareto de la capacidad perdida, control estadístico, mantenimiento preventivo, 5S y SMED.', 'Costos y materiales: costo unitario, hacer o comprar, punto de equilibrio y explosión de materiales (MRP).', 'Inversión: VPN, TIR, recuperación y punto de equilibrio de una fábrica, con el nivel de ventas que elija el estudiante.', 'Datos: cada planta guarda hasta 24 meses de producción en un archivo para Excel. Sirve para gráficas, regresiones y pronósticos.'])
  titulo('Límites del modelo'); texto('Supone un turno de 8 horas y una sola línea. No simula cada máquina ni la variación de cada pieza, así que no hay datos para gráficas de control ni balanceo de estaciones. Pregunta a tu grupo qué le falta para parecerse a una planta real.')
  titulo('Comparar comercio e industria'); texto('Elige «Mitad tienda, mitad taller» al crear la actividad. Las dos mitades empiezan iguales y en «Comparar grupo» se ven juntas. Prefiere Mérida o Campeche: en Cancún y Villahermosa un taller con deuda quiebra con facilidad.')
  pdf.hojas.forEach((_, i) => { pdf.en(i); pdf.linea([[X, CARTA.h - 36], [X + W, CARTA.h - 36]], RAYA, 0.5); pdf.texto('Emporio, guía para docentes', X, CARTA.h - 24, { t: 8, c: GRIS }); pdf.texto(`Página ${i + 1} de ${pdf.hojas.length}`, X + W, CARTA.h - 24, { t: 8, c: GRIS }, 'der') })
  return pdf.salida()
}

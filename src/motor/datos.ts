// Datos del juego. Todo el equilibrio económico se ajusta aquí.
export type Tipo = 'granja' | 'fabrica' | 'taller' | 'tienda' | 'cedis' | 'oficina'
export type Depto = 'compra' | 'produccion' | 'venta' | 'publicidad'

export interface Producto {
  id: string; nombre: string
  /** Precio de referencia: al público en consumo, de importación en materias primas. */
  ref: number
  /** Demanda diaria de la ciudad en $ a precio de referencia (0 = materia prima). */
  demanda: number
  receta?: Record<string, number>
  /** Margen bruto típico al comprarlo a mayoristas. */
  margen: number
  /** Producto gancho: deja poco, pero trae gente que compra lo demás. */
  gancho?: boolean
  /** Peso de calidad y de marca en la decisión de compra. */
  calidad: number; marca: number
  /** se vende en supermercados y al mayoreo, no en abarrotes */ soloSuper?: boolean
  /** ya no se ofrece; solo sigue en partidas anteriores */ retirado?: boolean
}
const raw = (id: string, nombre: string, ref: number): Producto => ({ id, nombre, ref, demanda: 0, margen: 0, calidad: 0, marca: 0 })
const con = (id: string, nombre: string, ref: number, demanda: number, margen: number, calidad: number, marca: number, receta: Record<string, number>, gancho = false): Producto =>
  ({ id, nombre, ref, demanda, margen, calidad, marca, receta, gancho })

// id, nombre, precio al público, demanda diaria de la ciudad en pesos, margen bruto típico, peso de calidad, peso de marca, receta
export const PRODUCTOS: Producto[] = [
  con('refresco', 'Refrescos', 20, 120000, 0.12, 0.8, 1.6, { azucar: 0.4 }, true),
  con('tortilla', 'Tortillas', 24, 80000, 0.12, 1.6, 0.6, { maiz: 0.8 }, true),
  con('granos', 'Granos y semillas', 38, 86000, 0.21, 1.4, 0.7, { frijol: 0.9 }),
  con('pan', 'Pan', 45, 92000, 0.28, 2.0, 1.0, { trigo: 1, azucar: 0.25 }),
  con('embutidos', 'Embutidos', 120, 90000, 0.28, 2.4, 1.6, { cerdo: 0.45 }),
  con('botanas', 'Botanas', 22, 74000, 0.3, 1.4, 2.2, { maiz: 0.75 }),
  con('queso', 'Lácteos y queso', 144, 88000, 0.25, 2.8, 1.3, { leche: 2.4 }),
  con('cafe', 'Café molido', 162, 72000, 0.24, 3.0, 1.8, { cafeverde: 0.8 }),
  con('chocolate', 'Chocolate', 90, 62000, 0.27, 2.6, 2.2, { cacao: 0.2, azucar: 0.4, leche: 0.3 }),
  con('galletas', 'Galletas', 54, 72000, 0.24, 1.8, 2.2, { trigo: 0.7, azucar: 0.5, leche: 0.1 }),
  con('helado', 'Helado', 108, 58000, 0.28, 2.6, 1.6, { leche: 1.3, azucar: 0.6 }),
  con('salsa', 'Salsas y condimentos', 34, 64000, 0.27, 1.6, 1.8, { tomate: 0.45, chile: 0.06 }),
  // La cosecha se vende tal cual: no pasa por una fábrica.
  con('verdura', 'Frutas y verduras', 32, 78000, 0.24, 2.2, 0.4, {}),
  { ...con('camiseta', 'Camiseta', 252, 42000, 0.36, 1.8, 2.4, { algodon: 1.5 }), soloSuper: true },
  { ...con('jeans', 'Jeans', 684, 46000, 0.36, 2.4, 2.6, { algodon: 3.2, cuero: 0.2 }), soloSuper: true },
  { ...con('zapatos', 'Zapatos', 1080, 48000, 0.36, 2.8, 2.4, { cuero: 1.1, caucho: 1.3 }), retirado: true },
  { ...con('bolso', 'Bolso', 1350, 40000, 0.38, 2.8, 3.0, { cuero: 1.7, algodon: 0.8 }), retirado: true },
  raw('trigo', 'Trigo', 7.2), raw('maiz', 'Maíz', 6.5), raw('frijol', 'Frijol', 14), raw('leche', 'Leche', 14.4), raw('azucar', 'Azúcar', 10.8), raw('cerdo', 'Cerdo', 60),
  raw('cafeverde', 'Café verde', 54), raw('cacao', 'Cacao', 63), raw('algodon', 'Algodón', 39.6),
  raw('cuero', 'Cuero', 162), raw('caucho', 'Caucho', 54), raw('tomate', 'Tomate', 16), raw('chile', 'Chile', 42),
]
export const P: Record<string, Producto> = Object.fromEntries(PRODUCTOS.map(p => [p.id, p]))
export const CONSUMO = PRODUCTOS.filter(p => p.receta)
export const MATERIAS = PRODUCTOS.filter(p => !p.receta)
/** Lo que vende un abarrotes, y todo lo que cabe en un supermercado. */
export const EN_SUPER = CONSUMO.filter(p => !p.retirado), EN_TIENDA = EN_SUPER.filter(p => !p.soloSuper)
/** Giros de fábrica para distribución masiva. */
export const FABRICAS: Record<string, string> = { pan: 'Panificadora', galletas: 'Panificadora', botanas: 'Fábrica de botanas', tortilla: 'Masa y tortillas', camiseta: 'Maquiladora de ropa', jeans: 'Maquiladora de ropa', queso: 'Procesadora de lácteos', helado: 'Procesadora de lácteos', salsa: 'Salsas y condimentos' }
export const EN_FABRICA = CONSUMO.filter(p => FABRICAS[p.id])
/** Talleres que se pueden abrir: surten a tus tiendas y supermercados. */
export const EN_TALLER = CONSUMO.filter(p => ['botanas', 'pan', 'tortilla', 'queso', 'salsa', 'camiseta'].includes(p.id))
/** Lo que se siembra o se cría: la verdura va directo al mostrador; lo demás, a talleres y fábricas. */
export const EN_GRANJA = [P.verdura, ...['trigo', 'maiz', 'leche', 'azucar', 'tomate', 'chile', 'algodon'].map(p => P[p])]
/** Supermercado: se entregan cinco tiendas de la misma ciudad y se paga terreno y obra. Cuenta como cinco. */
export const SUPER = {
  tiendas: 5, obra: 6_500_000, pasillo: 90_000, nivel: 110_000, diario: 4_500, diarioDepto: 40,
  /** cuántas veces más atrae y más vende por pasillo que una tienda */ atrae: 1.2, cap: 3.2,
  /** ventas por persona frente a una tienda */ persona: 1.35,
  /** opciones de crédito para la obra, plazo en meses con la gracia incluida y puntos sobre el interés de la ciudad */ credito: [0, 0.3, 0.5, 0.7], meses: 96, gracia: 6, extra: 0.02, /** deuda máxima sobre activos que acepta el banco */ tope: 0.6,
}

/** costo: obra o adaptación. depto y nivel: equipar y mejorar cada casilla. diario: luz, agua, servicios. */
export const TIPOS: Record<Tipo, { nombre: string; costo: number; depto: number; nivel: number; diario: number; diarioDepto: number; vida: number; deptos: Depto[]; texto: string }> = {
  tienda: { nombre: 'Tienda', costo: 180_000, depto: 15_000, nivel: 30_000, diario: 105, diarioDepto: 8, vida: 120, deptos: ['compra', 'venta', 'publicidad'], texto: 'Vende al público lo que le compras a mayoristas o lo que tú fabricas.' },
  fabrica: { nombre: 'Fábrica', costo: 3_200_000, depto: 300_000, nivel: 350_000, diario: 2500, diarioDepto: 200, vida: 240, deptos: ['compra', 'produccion', 'venta', 'publicidad'], texto: 'Produce en grande para distribución masiva: surte a tus tiendas y supermercados, y a mayoristas de la región.' },
  taller: { nombre: 'Taller', costo: 220_000, depto: 10_000, nivel: 60_000, diario: 110, diarioDepto: 12, vida: 120, deptos: ['compra', 'produccion', 'venta', 'publicidad'], texto: 'Produce en pequeño para surtir tus tiendas y para venderles a abarrotes vecinos.' },
  granja: { nombre: 'Granja', costo: 1_800_000, depto: 200_000, nivel: 120_000, diario: 900, diarioDepto: 80, vida: 240, deptos: ['produccion', 'venta'], texto: 'Cultiva para tus propios negocios: verdura fresca para tus tiendas y supermercados, y cosecha para tus talleres y fábricas.' },
  cedis: { nombre: 'Centro de distribución', costo: 1_600_000, depto: 0, nivel: 0, diario: 900, diarioDepto: 0, vida: 240, deptos: [], texto: 'Los grandes proveedores entregan aquí camiones completos y tus propias camionetas surten a tus tiendas.' },
  oficina: { nombre: 'Oficina corporativa', costo: 450_000, depto: 0, nivel: 0, diario: 350, diarioDepto: 0, vida: 120, deptos: [], texto: 'Reúne a la dirección y la administración. No vende: ordena la compañía y es indispensable para cotizar en Bolsa.' },
}
/** Desde cuántas tiendas se puede tener centro de distribución; cada supermercado cuenta como cinco. */
export const GRANDE = 10
/** Tamaño para tener corporativo y cotizar en Bolsa: cualquiera de los tres, o una combinación que sume lo mismo. */
export const TAMANO = { tiendas: 10, supers: 3, fabricas: 1 }
/** Centro de distribución: tiendas que surte, descuento por comprar camiones completos, flete que ahorra, y cuánto ayuda a tiendas de otra ciudad. */
export const CEDIS = { tiendas: 25, precio: 0.08, /** parte del descuento que queda como ganancia; el resto se va en precios más bajos */ queda: 0.65, flete: 0.5, lejos: 0.5, fallas: 0.5 }
/** Corporativo: personal y cuánto bajan el gasto central, la carga de los mandos y la merma. */
export const OFICINA = { gente: { recepcion: 1, asistente: 1, limpieza: 3, seguridad: 3 }, central: 0.2, carga: 0.12, merma: 0.1 }
/** Oficina pequeña: hasta cuántas gerencias y auxiliares caben, y qué parte de la ayuda del corporativo completo da. */
export const OFICINA_CHICA = { gerencias: 2, aux: 4, gente: { recepcion: 1, limpieza: 1 }, costo: 150_000, diario: 140, ayuda: 0.4, /** lo que queda de esa ayuda si ya no caben */ apretada: 0.5, ampliar: 330_000, nombre: 'Oficina pequeña', texto: 'Para tus primeras gerencias: caben hasta 2, con 4 auxiliares entre todas. Cuando crezcas la puedes ampliar a oficina corporativa.' }
/** Pesos por UDI al empezar la partida (enero de 2025: cerca de 8.4); después sube con la inflación. */
export const UDI = 8.4
/** Máximo legal que una emisora simplificada puede colocar en acciones, en UDIS. */
export const TOPE_SIMPLE = 1_250_000_000
export const ACCIONES = 10_000_000
export const MULTA = 60_000
/** Las dos maneras de cotizar. `udis`, `minimo` y las figuras siguen la ley y el reglamento de la Bolsa; lo demás es del juego. */
export const BOLSA = {
  simple: { nombre: 'Emisora simplificada', figura: 'S.A.P.I.B. de C.V.', legal: 350_000, meses: 12, gobierno: 45_000, merma: 0.8, limpios: 2, udis: 0, minimo: 0, tope: 0.25, multiplo: 0.9, fijo: 300_000, comision: 0.04, aguanta: 2, consejo: 'un consejero independiente, un comité de prácticas societarias y auditor externo' },
  clasica: { nombre: 'Oferta pública clásica', figura: 'S.A.B. de C.V.', legal: 900_000, meses: 24, gobierno: 110_000, merma: 0.7, limpios: 4, udis: 20_000_000, minimo: 0.15, tope: 0.49, multiplo: 1.15, fijo: 1_500_000, comision: 0.05, aguanta: 3, consejo: 'al menos una cuarta parte de consejeros independientes, comités de auditoría y de prácticas societarias, y auditor externo' },
}
/** Talleres que caben en un local rentado: inversión total en equipo y personas por nivel. */
export const TALLER: Record<string, { nombre: string; inversion: number; gente: number; /** cuánto le compra la zona frente a un taller normal */ zona?: number }> = {
  granos: { nombre: 'Empacadora', inversion: 105_000, gente: 2 },
  botanas: { nombre: 'Taller de botanas', inversion: 220_000, gente: 2 },
  pan: { nombre: 'Panadería', inversion: 320_000, gente: 2 },
  tortilla: { nombre: 'Tortillería', inversion: 260_000, gente: 2, zona: 1.45 },
  queso: { nombre: 'Quesería', inversion: 300_000, gente: 2 },
  salsa: { nombre: 'Taller de salsas', inversion: 210_000, gente: 2, zona: 1.3 },
  camiseta: { nombre: 'Taller de costura', inversion: 250_000, gente: 2, zona: 1.4 },
}
/** De taller a fábrica: el taller demuestra que dominas el giro y se convierte en la fábrica. */
export const MUDANZA = {
  /** meses que debe llevar el taller */ meses: 12, /** parte de su tope que debe vender */ uso: 0.7, /** meses recientes sin perder dinero */ sanos: 6,
  /** el préstamo nunca pasa de la mitad del valor de la fábrica */ credito: [0, 0.25, 0.5], plazo: 96, gracia: 6, extra: 0.02, tope: 0.6,
  /** lo que hay que tener además para arrancar: nómina y materia prima */ nomina: 3, materia: 450_000,
}
/** Un local que ya fue abarrotes o farmacia: piso, cortina y estantes listos. */
export const OBRA_LISTA = 60_000
/** Empacar granos y botanas en la trastienda: equipo y ahorro sobre el precio de mayorista. */
export const EMPACAR = { costo: 25_000, ahorro: 0.05, productos: ['granos', 'botanas'] }
/** Descuento de mayoristas por volumen, según cuántas tiendas tienes. */
export const volumen = (tiendas: number) => (tiendas >= 8 ? 0.045 : tiendas >= 5 ? 0.03 : tiendas >= 3 ? 0.02 : 0)
/** Reparto, contador y supervisión: aparecen cuando ya no basta con el dueño. */
export const central = (tiendas: number) => (tiendas < 4 ? 0 : tiendas < 7 ? 14_000 : 26_000)
/** Construir una tienda propia cuesta más que adaptar un local rentado. */
export const OBRA_TIENDA_PROPIA = 640_000
export const NOMBRE_DEPTO: Record<Depto, string> = { compra: 'Compras', produccion: 'Producción', venta: 'Ventas', publicidad: 'Publicidad' }
export const NIVEL_MAX = 5
/** Ingeniería de planta. `defecto`: piezas malas en una planta normal, ya contadas en el costo; `falla`: descomposturas al mes. */
export const INGENIERIA = { defecto: 0.04, calidad: 0.5, falla: 0.05, previene: 0.35, metodos: 0.1 }
/** Proyectos de mejora por tipo de planta. */
export const MEJORAS = {
  calidad: { nombre: 'Control estadístico de calidad', mensual: true, costo: { taller: 1800, fabrica: 16000 }, texto: 'Mides muestras durante el turno y corriges antes de que salgan piezas malas. Baja los defectos a la mitad.' },
  preventivo: { nombre: 'Mantenimiento preventivo', mensual: true, costo: { taller: 200, fabrica: 2500, granja: 700 }, texto: 'Limpias, lubricas y cambias refacciones según un calendario. Las descomposturas bajan a un tercio.' },
  metodos: { nombre: 'Estudio de métodos, 5S y SMED', mensual: false, costo: { taller: 30000, fabrica: 280000, granja: 90000 }, texto: 'Ordenas el área, quitas movimientos inútiles y acortas los cambios de producto. Sube 10 % la capacidad.' },
} as const

/** Capacidad diaria por departamento de nivel 1, en pesos a precio de referencia. */
export const CAP = { compraConsumo: 9000, compraMateria: 40000, fabrica: 54000, taller: 10000, granja: 15000, ventaTienda: 7000, ventaMayor: 100000, ventaGranja: 40000 }
/** Demanda diaria de mayoristas de la región, en pesos por producto. */
export const MAYOREO = { consumo: 80_000, materia: 28_000, otros: 3 }
/** Lo que compran al día los abarrotes vecinos de un taller, en pesos por producto. */
export const VECINOS = { demanda: 6_800, otros: 1 }

// Reglas de crecimiento
export const CAJA_COMPRAR = 1_500_000
export const CAJA_FABRICA = 10_000_000
export const TIENDAS_FABRICA = 10
export const MESES_SOCIO = 36
export const META = 100_000_000
/** Crédito para emprender: cuánto pones tú, cuántos puntos sube el interés de la plaza y cuántos pagos exige el banco tener guardados para abrir algo más. */
export const ORIGEN = [
  { propio: 1, extra: 0, reserva: 0, nombre: 'Todo es tuyo' }, { propio: 0.5, extra: 0.05, reserva: 1, nombre: 'La mitad es tuya' },
  { propio: 0.2, extra: 0.09, reserva: 2, nombre: 'Pones una quinta parte' }, { propio: 0, extra: 0.14, reserva: 3, nombre: 'Todo es prestado' },
]
/** Meses del crédito para emprender; en los primeros, de gracia, solo se pagan intereses. */
export const CREDITO = { meses: 60, gracia: 6 }
/** El logo se puede cambiar cada tres años. */
export const DIAS_LOGO = 1080
/** Cambiar de logo: diseño, letreros y bolsas por tienda, rótulos en lo demás; y cuánta marca y clientela se pierde al inicio y por cuántos días. */
export const CAMBIO_LOGO = { diseno: 8_000, tienda: 7_000, otra: 3_000, marca: 0.3, clientes: 0.05, dias: 180 }
/** Con suficientes tiendas al cambiarlo, el logo nuevo renueva la imagen: tras la recuperación, un año con más clientela y más marca. */
export const IMPULSO_LOGO = { tiendas: 5, marca: 0.15, clientes: 0.03, dias: 360 }
/** Renta mensual como parte del valor del local, y meses de depósito. */
export const RENTA = 0.004
export const DEPOSITO = 2

// Personal
export type Oficio = 'ventas' | 'encargado' | 'jefe' | 'obrero' | 'campo' | 'almacen' | 'recepcion' | 'asistente' | 'limpieza' | 'seguridad' | 'aux'
export const OFICIOS: Record<Oficio, { nombre: string; sueldo: number }> = {
  ventas: { nombre: 'Ventas', sueldo: 11_000 }, encargado: { nombre: 'Supervisión', sueldo: 15_000 }, jefe: { nombre: 'Jefatura de sucursal', sueldo: 17_500 },
  obrero: { nombre: 'Producción', sueldo: 12_500 }, campo: { nombre: 'Campo', sueldo: 10_800 },
  almacen: { nombre: 'Almacén y reparto', sueldo: 12_000 }, recepcion: { nombre: 'Recepción', sueldo: 10_500 },
  asistente: { nombre: 'Asistente de Dirección', sueldo: 15_000 }, limpieza: { nombre: 'Limpieza', sueldo: 9_000 }, seguridad: { nombre: 'Seguridad', sueldo: 10_500 },
  /** trabaja con una gerencia, no en un local */ aux: { nombre: 'Auxiliar', sueldo: 9_500 },
}
/** Seguro social, aguinaldo y demás prestaciones sobre el sueldo. */
export const CARGA = 0.25
export const esPlanta = (t: Tipo) => t === 'taller' || t === 'fabrica' || t === 'granja'
/** Nombre del puesto según dónde trabaja: en las plantas se supervisa la producción. */
export const nombreOficio = (o: Oficio, t: Tipo) => (o === 'encargado' && esPlanta(t) ? 'Supervisión de producción' : OFICIOS[o].nombre)
/** Desde cuántos empleados una tienda necesita jefe de sucursal además de supervisor, y lo que cuesta no tener a los dos. */
export const SUCURSAL = { desde: 5, venta: 0.05, merma: 0.005 }
/** Ventas diarias que atiende bien una persona. */
export const VENTA_PERSONA = 5680
export const COSTO_VACANTE = 1500
export const COSTO_ALTA = 2500
/** Cuánto suben las ventas de lo demás si la tienda tiene un producto gancho. */
export const EFECTO_GANCHO = 1.18
/** Bolsas, limpieza y merma inevitable, como parte de la venta. El descuido la sube: ver `merma` en rh. */
export const MERMA = 0.011
/** Contraloría. `oculto`: parte de la pérdida que no se ve hasta contar. Tolerancias sobre la venta; `total` y `arqueo`, cada cuántos meses. */
export const CONTROL = {
  oculto: 0.35, planta: 0.002, disuade: 0.25, abc: 0.7, total: 4, arqueo: 3,
  inventario: 0.006, merma: { tienda: 0.015, super: 0.015, taller: 0.035, fabrica: 0.02 }, tolArqueo: 0.01,
  /** lo que paga del excedente quien responde por el negocio; el resto se reparte */ responsable: { inventario: 0.3, merma: 0.5 },
  /** parte del sueldo que se descuenta al mes */ descuento: 0.1,
  horas: { chico: 3, grande: 6 }, fondo: { tienda: 2000, taller: 2000, super: 10_000, fabrica: 15_000 },
}
/** Producir (insumos y proceso) cuesta esta parte del precio de mayorista; el personal y la planta van aparte. */
export const COSTO_PRODUCIR = 0.54
/** Un taller compra y produce en pequeño: cada pieza le cuesta más. */
export const COSTO_TALLER = 0.67
/** Energía, empaque y proceso por unidad, sin insumos. */
export const proceso = (p: Producto, parte = COSTO_PRODUCIR) => p.ref * (1 - p.margen) * parte - Object.entries(p.receta ?? {}).reduce((a, [m, n]) => a + P[m].ref * n, 0)
/** Expandirse a otra ciudad: tiendas con ganancias que hacen falta y costo de trámites, viajes y bodega. */
export const PLAZA = { tiendas: 3, costo: 80_000 }
/** Kilómetros aproximados por carretera. */
const KM: Record<string, number> = { 'campeche-merida': 177, 'cancun-merida': 309, 'merida-villahermosa': 560, 'campeche-cancun': 480, 'campeche-villahermosa': 385, 'cancun-villahermosa': 870 }
export const km = (a: string, b: string) => (a === b ? 0 : KM[[a, b].sort().join('-')])
/** En carretera, estos kilómetros cuestan lo mismo que una calle de reparto en la ciudad. */
export const KM_CALLE = 20
export const COSTO_CULTIVO = 0.62
export const FLETE = 0.0025
export const IMPUESTO = 0.3
/** Régimen para negocios chicos: los primeros pesos de ganancia mensual pagan menos. */
export const IMPUESTO_CHICO = { hasta: 60_000, tasa: 0.1 }

export interface Ciudad {
  id: string; nombre: string; mercado: number; salarios: number; inflacion: number; interes: number; suelo: number; texto: string
  /** Para la pantalla de inicio. */
  dificultad: string; crecimiento: string; riesgo: string
  /** Respecto a Mérida: abrir una tienda, luz, precio al público, merma y robo, renuncias. */
  inversion: number; luz: number; precios: number; robo: number; rotacion: number
  /** Peso del comercio local: con menos, tus propias tiendas saturan antes la plaza. */
  comercio: number
  /** Dinero para empezar: lo que cuesta abrir la primera tienda en esa plaza. */
  capital: number
  /** Competidor: capital inicial y máximo de empresas. */
  rival: { capital: number; max: number }
  /** Ventas de cada mes, de enero a diciembre, respecto al promedio. */
  temporada: number[]
  /** Vaivén de la demanda: amplitud y duración en días. */
  vaiven: number; periodo: number
  /** Qué hay al oriente del mapa y por dónde entran las importaciones. */
  borde: 'mar' | 'rio' | 'selva'; llegada: string
}
/** Estimaciones aproximadas, adaptadas al juego: no son datos oficiales. */
export const CIUDADES: Ciudad[] = [
  { id: 'merida', nombre: 'Mérida', dificultad: 'Media', crecimiento: 'Constante', riesgo: 'Bajo', texto: 'Plaza equilibrada: disciplina, ahorro y una tienda tras otra.',
    comercio: 40, mercado: 1.16, salarios: 0.9, inflacion: 0.04, interes: 0.1, suelo: 0.95, inversion: 1, luz: 1, precios: 1, robo: 1, rotacion: 1, capital: 500_000, rival: { capital: 1_000_000, max: 10 },
    temporada: [0.96, 0.97, 1, 1.02, 1, 0.98, 1.02, 1.01, 0.95, 0.98, 1.01, 1.1], vaiven: 0.05, periodo: 1440, borde: 'selva', llegada: 'central de carga' },
  { id: 'campeche', nombre: 'Campeche', dificultad: 'Baja', crecimiento: 'Lento', riesgo: 'Mínimo', texto: 'Barata y tranquila, pero con pocos clientes. Un taller que venda a vecinos acelera el paso.',
    comercio: 8, mercado: 0.24, salarios: 0.86, inflacion: 0.04, interes: 0.11, suelo: 0.68, inversion: 0.8, luz: 1, precios: 0.99, robo: 0.7, rotacion: 0.8, capital: 400_000, rival: { capital: 700_000, max: 6 },
    temporada: [0.97, 0.99, 1, 1.02, 1, 0.98, 1.02, 1.01, 0.96, 0.98, 1, 1.07], vaiven: 0.04, periodo: 1440, borde: 'mar', llegada: 'puerto' },
  { id: 'villahermosa', nombre: 'Villahermosa', dificultad: 'Alta', crecimiento: 'Variable', riesgo: 'Alto', texto: 'Al ritmo del petróleo: buenas ventas, luz cara, mucho robo e inundaciones de septiembre a noviembre.',
    comercio: 40, mercado: 1.27, salarios: 0.93, inflacion: 0.05, interes: 0.12, suelo: 1.06, inversion: 1.1, luz: 1.35, precios: 1.01, robo: 2.2, rotacion: 1.1, capital: 550_000, rival: { capital: 1_000_000, max: 8 },
    temporada: [1, 1, 1.03, 1.05, 1.04, 1, 1.03, 1, 0.88, 0.86, 0.93, 1.18], vaiven: 0.15, periodo: 1440, borde: 'rio', llegada: 'muelle' },
  { id: 'cancun', nombre: 'Cancún', dificultad: 'Experta', crecimiento: 'Muy rápido', riesgo: 'Alto', texto: 'Todo cuesta más, pero vende mucho más. Guarda reserva para septiembre, octubre y los huracanes.',
    comercio: 40, mercado: 2.2, salarios: 1.05, inflacion: 0.055, interes: 0.11, suelo: 1.63, inversion: 1.4, luz: 1.25, precios: 1.05, robo: 1.8, rotacion: 1.6, capital: 700_000, rival: { capital: 1_800_000, max: 13 },
    temporada: [0.98, 0.95, 1.05, 1.25, 0.85, 0.9, 1.4, 1.1, 0.75, 0.75, 0.85, 1.4], vaiven: 0.04, periodo: 1440, borde: 'mar', llegada: 'puerto' },
]
/** Cámaras, rejas y control de inventario en una tienda: bajan robo y merma. */
export const SEGURIDAD = { costo: 35_000, mes: 900 }
/** Desastres por plaza: meses en que pueden ocurrir (0 es enero), probabilidad mensual, días y golpe. */
export const DESASTRES: Record<string, { nombre: string; meses: number[]; prob: number; dias: number; ventas: number; perdida: number; alcance: number }> = {
  cancun: { nombre: 'Huracán', meses: [7, 8, 9], prob: 0.13, dias: 9, ventas: 0.3, perdida: 0.25, alcance: 0.7 },
  villahermosa: { nombre: 'Inundación', meses: [8, 9, 10], prob: 0.16, dias: 7, ventas: 0.45, perdida: 0.4, alcance: 0.45 },
}

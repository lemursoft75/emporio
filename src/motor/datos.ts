// Datos del juego. Todo el equilibrio económico se ajusta aquí.
export type Tipo = 'granja' | 'fabrica' | 'taller' | 'tienda'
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
  con('camiseta', 'Camiseta', 252, 42000, 0.36, 1.8, 2.4, { algodon: 1.5 }),
  con('jeans', 'Jeans', 684, 46000, 0.36, 2.4, 2.6, { algodon: 3.2, cuero: 0.2 }),
  con('zapatos', 'Zapatos', 1080, 48000, 0.36, 2.8, 2.4, { cuero: 1.1, caucho: 1.3 }),
  con('bolso', 'Bolso', 1350, 40000, 0.38, 2.8, 3.0, { cuero: 1.7, algodon: 0.8 }),
  raw('trigo', 'Trigo', 7.2), raw('maiz', 'Maíz', 6.5), raw('frijol', 'Frijol', 14), raw('leche', 'Leche', 14.4), raw('azucar', 'Azúcar', 10.8), raw('cerdo', 'Cerdo', 60),
  raw('cafeverde', 'Café verde', 54), raw('cacao', 'Cacao', 63), raw('algodon', 'Algodón', 39.6),
  raw('cuero', 'Cuero', 162), raw('caucho', 'Caucho', 54),
]
export const P: Record<string, Producto> = Object.fromEntries(PRODUCTOS.map(p => [p.id, p]))
export const CONSUMO = PRODUCTOS.filter(p => p.receta)
export const MATERIAS = PRODUCTOS.filter(p => !p.receta)

/** costo: obra o adaptación. depto y nivel: equipar y mejorar cada casilla. diario: luz, agua, servicios. */
export const TIPOS: Record<Tipo, { nombre: string; costo: number; depto: number; nivel: number; diario: number; diarioDepto: number; vida: number; deptos: Depto[]; texto: string }> = {
  tienda: { nombre: 'Tienda', costo: 180_000, depto: 15_000, nivel: 30_000, diario: 105, diarioDepto: 8, vida: 120, deptos: ['compra', 'venta', 'publicidad'], texto: 'Vende al público lo que le compras a mayoristas o lo que tú fabricas.' },
  fabrica: { nombre: 'Fábrica', costo: 3_200_000, depto: 300_000, nivel: 350_000, diario: 2500, diarioDepto: 200, vida: 240, deptos: ['compra', 'produccion', 'venta', 'publicidad'], texto: 'Convierte materias primas en productos para tus tiendas y para mayoristas de la región.' },
  taller: { nombre: 'Taller', costo: 220_000, depto: 10_000, nivel: 60_000, diario: 110, diarioDepto: 12, vida: 120, deptos: ['compra', 'produccion', 'venta', 'publicidad'], texto: 'Produce en pequeño para surtir tus tiendas y para venderles a abarrotes vecinos.' },
  granja: { nombre: 'Granja', costo: 1_800_000, depto: 200_000, nivel: 120_000, diario: 900, diarioDepto: 80, vida: 240, deptos: ['produccion', 'venta'], texto: 'Produce materias primas más baratas y mejores que las compradas.' },
}
/** Talleres que caben en un local rentado: inversión total en equipo y personas por nivel. */
export const TALLER: Record<string, { nombre: string; inversion: number; gente: number }> = {
  granos: { nombre: 'Empacadora', inversion: 105_000, gente: 2 },
  botanas: { nombre: 'Taller de botanas', inversion: 220_000, gente: 2 },
  pan: { nombre: 'Panadería', inversion: 320_000, gente: 2 },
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

/** Capacidad diaria por departamento de nivel 1, en pesos a precio de referencia. */
export const CAP = { compraConsumo: 9000, compraMateria: 40000, fabrica: 54000, taller: 10000, granja: 15000, ventaTienda: 5500, ventaMayor: 100000, ventaGranja: 40000 }
/** Demanda diaria de mayoristas de la región, en pesos por producto. */
export const MAYOREO = { consumo: 80_000, materia: 28_000, otros: 3 }
/** Lo que compran al día los abarrotes vecinos de un taller, en pesos por producto. */
export const VECINOS = { demanda: 6_800, otros: 1 }

// Reglas de crecimiento
export const CAPITAL_INICIAL = 500_000
export const CAJA_COMPRAR = 1_500_000
export const CAJA_FABRICA = 10_000_000
export const TIENDAS_FABRICA = 10
export const MESES_SOCIO = 36
export const META = 30_000_000
/** Renta mensual como parte del valor del local, y meses de depósito. */
export const RENTA = 0.004
export const DEPOSITO = 2

// Personal
export type Oficio = 'ventas' | 'encargado' | 'obrero' | 'campo'
export const OFICIOS: Record<Oficio, { nombre: string; sueldo: number }> = {
  ventas: { nombre: 'Ventas', sueldo: 11_000 }, encargado: { nombre: 'Encargatura', sueldo: 15_000 },
  obrero: { nombre: 'Producción', sueldo: 12_500 }, campo: { nombre: 'Campo', sueldo: 10_800 },
}
/** Seguro social, aguinaldo y demás prestaciones sobre el sueldo. */
export const CARGA = 0.25
/** Ventas diarias que atiende bien una persona. */
export const VENTA_PERSONA = 5500
export const COSTO_VACANTE = 1500
export const COSTO_ALTA = 2500
/** Cuánto suben las ventas de lo demás si la tienda tiene un producto gancho. */
export const EFECTO_GANCHO = 1.18
/** Bolsas, limpieza y merma inevitable, como parte de la venta. El descuido la sube: ver `merma` en rh. */
export const MERMA = 0.013
/** Producir (insumos y proceso) cuesta esta parte del precio de mayorista; el personal y la planta van aparte. */
export const COSTO_PRODUCIR = 0.54
/** Un taller compra y produce en pequeño: cada pieza le cuesta más. */
export const COSTO_TALLER = 0.67
/** Energía, empaque y proceso por unidad, sin insumos. */
export const proceso = (p: Producto, parte = COSTO_PRODUCIR) => p.ref * (1 - p.margen) * parte - Object.entries(p.receta ?? {}).reduce((a, [m, n]) => a + P[m].ref * n, 0)
export const COSTO_CULTIVO = 0.62
export const FLETE = 0.0025
export const IMPUESTO = 0.3
/** Régimen para negocios chicos: los primeros pesos de ganancia mensual pagan menos. */
export const IMPUESTO_CHICO = { hasta: 60_000, tasa: 0.1 }

export interface Ciudad {
  id: string; nombre: string; mercado: number; salarios: number; inflacion: number; interes: number; suelo: number; nivel: string; texto: string
  /** Vaivén de la demanda: amplitud y duración en días. */
  vaiven: number; periodo: number
  /** Qué hay al oriente del mapa y por dónde entran las importaciones. */
  borde: 'mar' | 'rio' | 'selva'; llegada: string
}
/** Cifras inventadas para el juego: no son datos oficiales. */
export const CIUDADES: Ciudad[] = [
  { id: 'merida', nombre: 'Mérida', mercado: 1.13, salarios: 0.9, inflacion: 0.04, interes: 0.1, suelo: 0.95, nivel: 'Fácil', texto: 'Mercado grande y economía estable. Ideal para empezar.', vaiven: 0.06, periodo: 1440, borde: 'selva', llegada: 'central de carga' },
  { id: 'cancun', nombre: 'Cancún', mercado: 1.38, salarios: 1.0, inflacion: 0.055, interes: 0.11, suelo: 1.2, nivel: 'Normal', texto: 'Mucho dinero, pero va por temporadas y el suelo es caro.', vaiven: 0.14, periodo: 360, borde: 'mar', llegada: 'puerto' },
  { id: 'campeche', nombre: 'Campeche', mercado: 1.03, salarios: 0.86, inflacion: 0.04, interes: 0.11, suelo: 0.6, nivel: 'Difícil', texto: 'Terrenos baratos y pocos clientes: cada uno cuenta.', vaiven: 0.06, periodo: 1440, borde: 'mar', llegada: 'puerto' },
  { id: 'villahermosa', nombre: 'Villahermosa', mercado: 1.15, salarios: 0.93, inflacion: 0.05, interes: 0.12, suelo: 0.85, nivel: 'Normal', texto: 'Al ritmo del petróleo: años de auge y años de crisis.', vaiven: 0.15, periodo: 1440, borde: 'rio', llegada: 'muelle' },
]

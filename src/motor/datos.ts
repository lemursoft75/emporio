// Datos del juego. Todo el equilibrio económico se ajusta aquí.
export type Tipo = 'granja' | 'fabrica' | 'tienda'
export type Depto = 'compra' | 'produccion' | 'venta' | 'publicidad'

export interface Producto {
  id: string; nombre: string
  /** Precio de referencia: al público en consumo, de importación en materias primas. */
  ref: number
  /** Demanda diaria de la ciudad en $ a precio de referencia (0 = materia prima). */
  demanda: number
  receta?: Record<string, number>
  /** Peso de calidad y de marca en la decisión de compra. */
  calidad: number; marca: number
}
const raw = (id: string, nombre: string, ref: number): Producto => ({ id, nombre, ref, demanda: 0, calidad: 0, marca: 0 })
const con = (id: string, nombre: string, ref: number, demanda: number, calidad: number, marca: number, receta: Record<string, number>): Producto =>
  ({ id, nombre, ref, demanda, calidad, marca, receta })

export const PRODUCTOS: Producto[] = [
  con('pan', 'Pan', 45, 63000, 2.0, 1.0, { trigo: 1, azucar: 0.25 }),
  con('queso', 'Queso', 144, 52500, 2.8, 1.3, { leche: 2.4 }),
  con('cafe', 'Café molido', 162, 48000, 3.0, 1.8, { cafeverde: 0.8 }),
  con('chocolate', 'Chocolate', 90, 43500, 2.6, 2.2, { cacao: 0.2, azucar: 0.4, leche: 0.3 }),
  con('galletas', 'Galletas', 54, 39000, 1.8, 2.2, { trigo: 0.7, azucar: 0.5, leche: 0.1 }),
  con('helado', 'Helado', 108, 36000, 2.6, 1.6, { leche: 1.3, azucar: 0.6 }),
  con('camiseta', 'Camiseta', 252, 63000, 1.8, 2.4, { algodon: 1.5 }),
  con('jeans', 'Jeans', 684, 72000, 2.4, 2.6, { algodon: 3.2, cuero: 0.2 }),
  con('zapatos', 'Zapatos', 1080, 81000, 2.8, 2.4, { cuero: 1.1, caucho: 1.3 }),
  con('bolso', 'Bolso', 1350, 57000, 2.8, 3.0, { cuero: 1.7, algodon: 0.8 }),
  raw('trigo', 'Trigo', 7.2), raw('leche', 'Leche', 14.4), raw('azucar', 'Azúcar', 10.8),
  raw('cafeverde', 'Café verde', 54), raw('cacao', 'Cacao', 63), raw('algodon', 'Algodón', 39.6),
  raw('cuero', 'Cuero', 162), raw('caucho', 'Caucho', 54),
]
export const P: Record<string, Producto> = Object.fromEntries(PRODUCTOS.map(p => [p.id, p]))
export const CONSUMO = PRODUCTOS.filter(p => p.receta)
export const MATERIAS = PRODUCTOS.filter(p => !p.receta)

/** costo: obra o adaptación. depto y nivel: equipar y mejorar cada casilla. diario: luz, agua, servicios. */
export const TIPOS: Record<Tipo, { nombre: string; costo: number; depto: number; nivel: number; diario: number; diarioDepto: number; vida: number; deptos: Depto[]; texto: string }> = {
  tienda: { nombre: 'Tienda', costo: 90_000, depto: 15_000, nivel: 30_000, diario: 130, diarioDepto: 10, vida: 120, deptos: ['compra', 'venta', 'publicidad'], texto: 'Vende al público lo que le compras a mayoristas o lo que tú fabricas.' },
  fabrica: { nombre: 'Fábrica', costo: 3_200_000, depto: 300_000, nivel: 350_000, diario: 2500, diarioDepto: 200, vida: 240, deptos: ['compra', 'produccion', 'venta', 'publicidad'], texto: 'Convierte materias primas en productos para tus tiendas y para mayoristas de la región.' },
  granja: { nombre: 'Granja', costo: 1_800_000, depto: 200_000, nivel: 120_000, diario: 900, diarioDepto: 80, vida: 240, deptos: ['produccion', 'venta'], texto: 'Produce materias primas más baratas y mejores que las compradas.' },
}
/** Construir una tienda propia cuesta más que adaptar un local rentado. */
export const OBRA_TIENDA_PROPIA = 550_000
export const NOMBRE_DEPTO: Record<Depto, string> = { compra: 'Compras', produccion: 'Producción', venta: 'Ventas', publicidad: 'Publicidad' }
export const NIVEL_MAX = 5

/** Capacidad diaria por departamento de nivel 1, en pesos a precio de referencia. */
export const CAP = { compraConsumo: 5000, compraMateria: 40000, fabrica: 45000, granja: 15000, ventaTienda: 3200, ventaMayor: 100000, ventaGranja: 40000 }
/** Demanda diaria de mayoristas de la región, en pesos por producto. */
export const MAYOREO = { consumo: 75_000, materia: 28_000, otros: 3 }

// Reglas de crecimiento
export const CAPITAL_INICIAL = 500_000
export const CAJA_COMPRAR = 1_500_000
export const CAJA_FABRICA = 10_000_000
export const TIENDAS_FABRICA = 10
export const MESES_SOCIO = 36
export const META = 30_000_000
/** Renta mensual como parte del valor del local, y meses de depósito. */
export const RENTA = 0.009
export const DEPOSITO = 2

// Personal
export type Oficio = 'ventas' | 'encargado' | 'obrero' | 'campo'
export const OFICIOS: Record<Oficio, { nombre: string; sueldo: number }> = {
  ventas: { nombre: 'Ventas', sueldo: 11_000 }, encargado: { nombre: 'Encargatura', sueldo: 15_000 },
  obrero: { nombre: 'Producción', sueldo: 12_500 }, campo: { nombre: 'Campo', sueldo: 10_800 },
}
/** Seguro social, aguinaldo y demás prestaciones sobre el sueldo. */
export const CARGA = 0.35
/** Ventas diarias que atiende bien una persona. */
export const VENTA_PERSONA = 3500
export const COSTO_VACANTE = 1500
export const COSTO_ALTA = 2500
export const IMPORT_CONSUMO = 0.68
export const COSTO_PROCESO = 0.22
export const COSTO_CULTIVO = 0.62
export const FLETE = 0.0025
export const IMPUESTO = 0.3

export interface Ciudad {
  id: string; nombre: string; mercado: number; salarios: number; inflacion: number; interes: number; suelo: number; nivel: string; texto: string
  /** Vaivén de la demanda: amplitud y duración en días. */
  vaiven: number; periodo: number
  /** Qué hay al oriente del mapa y por dónde entran las importaciones. */
  borde: 'mar' | 'rio' | 'selva'; llegada: string
}
/** Cifras inventadas para el juego: no son datos oficiales. */
export const CIUDADES: Ciudad[] = [
  { id: 'merida', nombre: 'Mérida', mercado: 1.09, salarios: 0.9, inflacion: 0.04, interes: 0.1, suelo: 0.95, nivel: 'Fácil', texto: 'Mercado grande y economía estable. Ideal para empezar.', vaiven: 0.06, periodo: 1440, borde: 'selva', llegada: 'central de carga' },
  { id: 'cancun', nombre: 'Cancún', mercado: 1.32, salarios: 1.03, inflacion: 0.055, interes: 0.11, suelo: 1.2, nivel: 'Normal', texto: 'Mucho dinero, pero va por temporadas y el suelo es caro.', vaiven: 0.14, periodo: 360, borde: 'mar', llegada: 'puerto' },
  { id: 'campeche', nombre: 'Campeche', mercado: 0.91, salarios: 0.86, inflacion: 0.04, interes: 0.11, suelo: 0.6, nivel: 'Difícil', texto: 'Terrenos baratos y pocos clientes: cada uno cuenta.', vaiven: 0.06, periodo: 1440, borde: 'mar', llegada: 'puerto' },
  { id: 'villahermosa', nombre: 'Villahermosa', mercado: 1.1, salarios: 0.93, inflacion: 0.05, interes: 0.12, suelo: 0.85, nivel: 'Normal', texto: 'Al ritmo del petróleo: años de auge y años de crisis.', vaiven: 0.15, periodo: 1440, borde: 'rio', llegada: 'muelle' },
]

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
  con('pan', 'Pan', 2.5, 21000, 2.0, 1.0, { trigo: 1, azucar: 0.25 }),
  con('queso', 'Queso', 8, 17500, 2.8, 1.3, { leche: 2.4 }),
  con('cafe', 'Café molido', 9, 16000, 3.0, 1.8, { cafeverde: 0.8 }),
  con('chocolate', 'Chocolate', 5, 14500, 2.6, 2.2, { cacao: 0.2, azucar: 0.4, leche: 0.3 }),
  con('galletas', 'Galletas', 3, 13000, 1.8, 2.2, { trigo: 0.7, azucar: 0.5, leche: 0.1 }),
  con('helado', 'Helado', 6, 12000, 2.6, 1.6, { leche: 1.3, azucar: 0.6 }),
  con('camiseta', 'Camiseta', 14, 21000, 1.8, 2.4, { algodon: 1.5 }),
  con('jeans', 'Jeans', 38, 24000, 2.4, 2.6, { algodon: 3.2, cuero: 0.2 }),
  con('zapatos', 'Zapatos', 60, 27000, 2.8, 2.4, { cuero: 1.1, caucho: 1.3 }),
  con('bolso', 'Bolso', 75, 19000, 2.8, 3.0, { cuero: 1.7, algodon: 0.8 }),
  raw('trigo', 'Trigo', 0.4), raw('leche', 'Leche', 0.8), raw('azucar', 'Azúcar', 0.6),
  raw('cafeverde', 'Café verde', 3), raw('cacao', 'Cacao', 3.5), raw('algodon', 'Algodón', 2.2),
  raw('cuero', 'Cuero', 9), raw('caucho', 'Caucho', 3),
]
export const P: Record<string, Producto> = Object.fromEntries(PRODUCTOS.map(p => [p.id, p]))
export const CONSUMO = PRODUCTOS.filter(p => p.receta)
export const MATERIAS = PRODUCTOS.filter(p => !p.receta)

export const TIPOS: Record<Tipo, { nombre: string; costo: number; diario: number; deptos: Depto[]; texto: string }> = {
  tienda: { nombre: 'Tienda', costo: 200_000, diario: 950, deptos: ['compra', 'venta', 'publicidad'], texto: 'Vende al público. Puede surtirse de importadores o de tus fábricas.' },
  fabrica: { nombre: 'Fábrica', costo: 420_000, diario: 1250, deptos: ['compra', 'produccion', 'venta', 'publicidad'], texto: 'Convierte materias primas en productos y los vende a las tiendas.' },
  granja: { nombre: 'Granja', costo: 240_000, diario: 600, deptos: ['produccion', 'venta'], texto: 'Produce materias primas más baratas y mejores que las importadas.' },
}
export const NOMBRE_DEPTO: Record<Depto, string> = { compra: 'Compras', produccion: 'Producción', venta: 'Ventas', publicidad: 'Publicidad' }
export const COSTO_DEPTO = 15_000
export const COSTO_NIVEL = 25_000
export const NIVEL_MAX = 5
export const DIARIO_DEPTO = 90

/** Capacidad diaria por departamento de nivel 1, en $ a precio de referencia. */
export const CAP = { compraConsumo: 9000, compraMateria: 4000, fabrica: 5000, granja: 2000, ventaTienda: 6000, ventaMayor: 14000, ventaGranja: 6000 }
export const IMPORT_CONSUMO = 0.68
export const COSTO_PROCESO = 0.17
export const COSTO_CULTIVO = 0.45
export const FLETE = 0.0025
export const IMPUESTO = 0.28

export interface Ciudad { id: string; nombre: string; pais: string; mercado: number; salarios: number; inflacion: number; interes: number; suelo: number; nivel: string; texto: string }
/** Cifras inventadas para el juego: no son datos oficiales. */
export const CIUDADES: Ciudad[] = [
  { id: 'cdmx', nombre: 'Ciudad de México', pais: 'México', mercado: 1.25, salarios: 1, inflacion: 0.045, interes: 0.11, suelo: 1.25, nivel: 'Normal', texto: 'Mercado enorme, terrenos caros.' },
  { id: 'lima', nombre: 'Lima', pais: 'Perú', mercado: 1, salarios: 0.85, inflacion: 0.03, interes: 0.08, suelo: 0.8, nivel: 'Fácil', texto: 'Precios estables y crédito barato.' },
  { id: 'bogota', nombre: 'Bogotá', pais: 'Colombia', mercado: 1.05, salarios: 0.95, inflacion: 0.06, interes: 0.13, suelo: 1, nivel: 'Normal', texto: 'Mercado equilibrado, crédito algo caro.' },
  { id: 'baires', nombre: 'Buenos Aires', pais: 'Argentina', mercado: 1.05, salarios: 0.95, inflacion: 0.28, interes: 0.36, suelo: 0.9, nivel: 'Difícil', texto: 'Inflación alta: quien no ajusta precios, pierde.' },
]
export const CAPITAL_INICIAL = 1_500_000
export const META = 10_000_000

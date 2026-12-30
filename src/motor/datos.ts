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

export interface Ciudad {
  id: string; nombre: string; mercado: number; salarios: number; inflacion: number; interes: number; suelo: number; nivel: string; texto: string
  /** Vaivén de la demanda: amplitud y duración en días. */
  vaiven: number; periodo: number
  /** Qué hay al oriente del mapa y por dónde entran las importaciones. */
  borde: 'mar' | 'rio' | 'selva'; llegada: string
}
/** Cifras inventadas para el juego: no son datos oficiales. */
export const CIUDADES: Ciudad[] = [
  { id: 'merida', nombre: 'Mérida', mercado: 1.1, salarios: 0.9, inflacion: 0.04, interes: 0.1, suelo: 0.95, nivel: 'Fácil', texto: 'Mercado grande y economía estable. Ideal para empezar.', vaiven: 0.06, periodo: 1440, borde: 'selva', llegada: 'central de carga' },
  { id: 'cancun', nombre: 'Cancún', mercado: 1.35, salarios: 1.15, inflacion: 0.055, interes: 0.11, suelo: 1.5, nivel: 'Normal', texto: 'Mucho dinero, pero va por temporadas y el suelo es caro.', vaiven: 0.22, periodo: 360, borde: 'mar', llegada: 'puerto' },
  { id: 'campeche', nombre: 'Campeche', mercado: 0.72, salarios: 0.8, inflacion: 0.04, interes: 0.11, suelo: 0.6, nivel: 'Difícil', texto: 'Terrenos baratos y pocos clientes: cada uno cuenta.', vaiven: 0.06, periodo: 1440, borde: 'mar', llegada: 'puerto' },
  { id: 'villahermosa', nombre: 'Villahermosa', mercado: 0.95, salarios: 1, inflacion: 0.05, interes: 0.12, suelo: 0.85, nivel: 'Normal', texto: 'Al ritmo del petróleo: años de auge y años de crisis.', vaiven: 0.25, periodo: 1440, borde: 'rio', llegada: 'muelle' },
]
export const CAPITAL_INICIAL = 1_500_000
export const META = 10_000_000

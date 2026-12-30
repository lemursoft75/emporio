import { OFICIOS, type Oficio } from '../motor/datos'
export const NOMBRE_OFICIO = Object.fromEntries(Object.entries(OFICIOS).map(([k, v]) => [k, v.nombre])) as Record<Oficio, string>

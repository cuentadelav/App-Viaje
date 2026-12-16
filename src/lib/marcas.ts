// Marcas locales de las reservas: "ya la hice", código de confirmación y nota.
// Viven SOLO en localStorage de este celular: nunca van al Excel, a datos/ ni a GitHub.
export interface Marca {
  hecha: boolean
  codigo: string
  nota: string
  /** ISO del último cambio. */
  actualizado: string
}

export type Marcas = Record<string, Marca>

export const CLAVE_MARCAS = 'viaje.marcas.v1'

const VACIA: Omit<Marca, 'actualizado'> = { hecha: false, codigo: '', nota: '' }

function esMarca(x: unknown): x is Marca {
  if (!x || typeof x !== 'object') return false
  const m = x as Record<string, unknown>
  return typeof m.hecha === 'boolean' && typeof m.codigo === 'string' && typeof m.nota === 'string'
}

export function leerMarcas(almacen: Pick<Storage, 'getItem'>): Marcas {
  try {
    const crudo: unknown = JSON.parse(almacen.getItem(CLAVE_MARCAS) ?? '{}')
    if (!crudo || typeof crudo !== 'object') return {}
    return Object.fromEntries(Object.entries(crudo).filter(([, v]) => esMarca(v))) as Marcas
  } catch {
    return {}
  }
}

/** Aplica cambios a la marca de una reserva y devuelve todas las marcas. Borra las que quedan vacías. */
export function cambiarMarca(
  almacen: Pick<Storage, 'getItem' | 'setItem'>,
  id: string,
  cambios: Partial<Omit<Marca, 'actualizado'>>,
  ahora = new Date(),
): Marcas {
  const marcas = leerMarcas(almacen)
  const nueva = { ...VACIA, ...marcas[id], ...cambios, actualizado: ahora.toISOString() }
  nueva.codigo = nueva.codigo.trim()
  if (!nueva.hecha && !nueva.codigo && !nueva.nota.trim()) delete marcas[id]
  else marcas[id] = nueva
  almacen.setItem(CLAVE_MARCAS, JSON.stringify(marcas))
  return marcas
}

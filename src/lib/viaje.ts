// Tipos de los datos del viaje. En F1 se reemplazan por el modelo completo validado con zod.

export interface Viaje {
  version: number
  /** Fecha y hora (ISO) en que se generaron los datos. */
  generado: string
  titulo: string
  dias: unknown[]
  reservas: unknown[]
}

export function esViaje(x: unknown): x is Viaje {
  if (typeof x !== 'object' || x === null) return false
  const v = x as Record<string, unknown>
  return (
    typeof v.version === 'number' &&
    typeof v.generado === 'string' &&
    typeof v.titulo === 'string' &&
    Array.isArray(v.dias) &&
    Array.isArray(v.reservas)
  )
}

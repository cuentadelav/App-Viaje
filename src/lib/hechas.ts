// Actividades marcadas como hechas: solo en localStorage de este celular.
export const CLAVE_HECHAS = 'viaje.hechas.v1'

export function leerHechas(almacen: Pick<Storage, 'getItem'>): Set<string> {
  try {
    const x: unknown = JSON.parse(almacen.getItem(CLAVE_HECHAS) ?? '[]')
    return new Set(Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : [])
  } catch {
    return new Set()
  }
}

export function alternarHecha(almacen: Pick<Storage, 'getItem' | 'setItem'>, id: string): Set<string> {
  const s = leerHechas(almacen)
  if (s.has(id)) s.delete(id)
  else s.add(id)
  almacen.setItem(CLAVE_HECHAS, JSON.stringify([...s].sort()))
  return s
}

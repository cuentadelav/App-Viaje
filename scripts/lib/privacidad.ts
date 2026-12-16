// Reglas de qué archivos nunca deben estar en git (el repositorio es público).

export const PATRONES_PROHIBIDOS: { patron: RegExp; motivo: string }[] = [
  { patron: /\.xlsx?$/i, motivo: 'Excel del viaje' },
  { patron: /\.pdf$/i, motivo: 'PDF (privado o con derechos de autor)' },
  { patron: /(^|\/)~\$/, motivo: 'archivo temporal de Office' },
  { patron: /^datos\//, motivo: 'carpeta privada datos/' },
  { patron: /^privado\//, motivo: 'carpeta privada privado/' },
  { patron: /^restaurado\//, motivo: 'archivos restaurados del respaldo' },
  { patron: /^(SPEC|PLAN)\.md$/i, motivo: 'documento privado del viaje' },
  { patron: /(^|\/)\.env(?!\.example$)/, motivo: 'archivo con la frase secreta' },
  { patron: /^public\/data\/(?!.*\.enc$)/, motivo: 'en public/data solo puede haber archivos .enc' },
]

/** Devuelve los archivos que no pueden estar en git, con el motivo. */
export function archivosProhibidos(archivos: string[]): { archivo: string; motivo: string }[] {
  const encontrados: { archivo: string; motivo: string }[] = []
  for (const archivo of archivos.map((a) => a.replaceAll('\\', '/'))) {
    const regla = PATRONES_PROHIBIDOS.find((r) => r.patron.test(archivo))
    if (regla) encontrados.push({ archivo, motivo: regla.motivo })
  }
  return encontrados
}

/** Busca palabras privadas (lista local) dentro de un texto. No distingue mayúsculas ni tildes. */
export function palabrasEncontradas(texto: string, palabras: string[]): string[] {
  const normal = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const t = normal(texto)
  return palabras.filter((p) => p.trim() && t.includes(normal(p.trim())))
}

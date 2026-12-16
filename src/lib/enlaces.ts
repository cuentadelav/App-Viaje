// Enlaces externos. Google Maps SOLO con el formato oficial de URLs (sin clave):
// https://developers.google.com/maps/documentation/urls/get-started
export type ModoViaje = 'transit' | 'walking' | 'driving'

export interface Punto {
  /** Texto de búsqueda (nombre o dirección). */
  texto?: string
  lat?: number
  lon?: number
}

function valorPunto(p: Punto): string {
  if (p.lat !== undefined && p.lon !== undefined) return `${p.lat},${p.lon}`
  if (p.texto) return p.texto
  throw new Error('El punto necesita texto o coordenadas.')
}

/** Cómo llegar en Google Maps. Sin origen, Google usa la ubicación actual. */
export function comoLlegar(destino: Punto, opciones: { origen?: Punto; modo?: ModoViaje } = {}): string {
  const q = new URLSearchParams({ api: '1', destination: valorPunto(destino), travelmode: opciones.modo ?? 'transit' })
  if (opciones.origen) q.set('origin', valorPunto(opciones.origen))
  return `https://www.google.com/maps/dir/?${q.toString()}`
}

/** "+81-3-3348-1234" → "tel:+81333481234". */
export function enlaceTelefono(telefono: string): string {
  return `tel:${telefono.replace(/[^\d+]/g, '')}`
}

/** Dominio legible de una URL ("www.ejemplo.jp" → "ejemplo.jp"). */
export function dominio(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

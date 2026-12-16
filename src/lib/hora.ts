// Fechas y horas del viaje: SIEMPRE en hora de Japón (Asia/Tokyo), nunca la del celular.
export const ZONA_JAPON = 'Asia/Tokyo'
export const ZONA_LIMA = 'America/Lima'

/**
 * Momento actual. Para probar, la URL acepta ?ahora=AAAA-MM-DDTHH:MM (hora de Japón),
 * por ejemplo https://…/?ahora=2030-05-07T10:00#/hoy
 */
export function ahora(busqueda: string = typeof location === 'undefined' ? '' : location.search): Date {
  const simulado = new URLSearchParams(busqueda).get('ahora')
  if (simulado && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(simulado)) return new Date(`${simulado}:00+09:00`)
  return new Date()
}

/** Fecha (AAAA-MM-DD) de un instante, en una zona horaria. */
export function fechaEn(instante: Date, zona = ZONA_JAPON): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(instante)
}

/** Hora (HH:MM) de un instante, en una zona horaria. */
export function horaEn(instante: Date, zona = ZONA_JAPON): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(instante)
}

/** Días de calendario entre dos fechas AAAA-MM-DD (b − a). */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000)
}

/** "sáb 30 ene" (o con año si se pide). La fecha es de calendario: no depende de la zona. */
export function fechaCorta(fecha: string, conAnio = false): string {
  const f = new Date(`${fecha}T12:00:00Z`)
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(conAnio ? { year: 'numeric' } : {}),
  })
    .format(f)
    .replace(/\./g, '')
    .replace(',', '')
}

export type EtapaViaje =
  | { etapa: 'antes'; faltan: number }
  | { etapa: 'durante'; dia: number; total: number }
  | { etapa: 'despues' }

export function etapaDelViaje(inicio: string, fin: string, hoy: string): EtapaViaje {
  if (hoy < inicio) return { etapa: 'antes', faltan: diasEntre(hoy, inicio) }
  if (hoy > fin) return { etapa: 'despues' }
  return { etapa: 'durante', dia: diasEntre(inicio, hoy) + 1, total: diasEntre(inicio, fin) + 1 }
}

/** Instante de una fecha y hora de Japón ("AAAA-MM-DDTHH:MM"; sin hora = 00:00). */
export function instanteJapon(fechaHora: string): Date {
  const [f, h = '00:00'] = fechaHora.split('T')
  return new Date(`${f}T${h}:00+09:00`)
}

/** "sáb 2 ene, 10:00" de un instante, en una zona horaria. */
export function fechaHoraCorta(instante: Date, zona = ZONA_JAPON): string {
  return `${fechaCorta(fechaEn(instante, zona))}, ${horaEn(instante, zona)}`
}

/** "2030-05-07" → { semana: "Martes", fecha: "7 de mayo" } (fecha del viaje, sin zona). */
export function fechaLarga(fecha: string): { semana: string; fecha: string } {
  const f = new Date(`${fecha}T12:00:00Z`)
  const semana = new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', weekday: 'long' }).format(f)
  const texto = new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', day: 'numeric', month: 'long' }).format(f)
  return { semana: semana.charAt(0).toUpperCase() + semana.slice(1), fecha: texto }
}

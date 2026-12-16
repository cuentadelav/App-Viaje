// Qué tan urgente es una reserva, según su fecha límite (hora de Japón) y las marcas locales.
import type { Reserva } from './modelo'
import type { Marca } from './marcas'
import { diasEntre, instanteJapon } from './hora'

export type NivelUrgencia = 'hecha' | 'vencida' | 'hoy' | 'urgente' | 'pronto' | 'tranquila' | 'sin-fecha'

export interface Urgencia {
  nivel: NivelUrgencia
  /** Días hasta la fecha límite (negativo si ya pasó). */
  dias?: number
  texto: string
}

/** Días que cuentan como "urgente" y como "pronto". */
export const UMBRAL_URGENTE = 3
export const UMBRAL_PRONTO = 14

export function estaHecha(r: Reserva, marca?: Marca): boolean {
  return r.estado === 'confirmado' || marca?.hecha === true
}

export function urgencia(r: Reserva, hoy: string, marca?: Marca): Urgencia {
  if (estaHecha(r, marca)) return { nivel: 'hecha', texto: r.estado === 'confirmado' ? 'Confirmada' : 'Hecha' }
  if (!r.fechaLimite) return { nivel: 'sin-fecha', texto: 'Sin fecha límite' }
  const dias = diasEntre(hoy, r.fechaLimite)
  if (dias < 0) return { nivel: 'vencida', dias, texto: `Venció hace ${-dias} ${-dias === 1 ? 'día' : 'días'}` }
  if (dias === 0) return { nivel: 'hoy', dias, texto: 'Vence hoy' }
  const texto = dias === 1 ? 'Vence mañana' : `Faltan ${dias} días`
  if (dias <= UMBRAL_URGENTE) return { nivel: 'urgente', dias, texto }
  if (dias <= UMBRAL_PRONTO) return { nivel: 'pronto', dias, texto }
  return { nivel: 'tranquila', dias, texto }
}

/** Pendientes con fecha límite primero (la más cercana arriba), luego sin fecha, y las hechas al final. */
export function ordenarPorUrgencia(reservas: Reserva[], marcas: Record<string, Marca>): Reserva[] {
  const grupo = (r: Reserva) => (estaHecha(r, marcas[r.id]) ? 2 : r.fechaLimite ? 0 : 1)
  const clave = (r: Reserva) => (grupo(r) === 0 ? r.fechaLimite! : r.fechaUso)
  return [...reservas].sort((a, b) => grupo(a) - grupo(b) || clave(a).localeCompare(clave(b)) || a.id.localeCompare(b.id))
}

/** ¿La venta todavía no abrió? */
export function aunNoAbre(r: Reserva, ahora: Date): boolean {
  return r.apertura !== undefined && ahora.getTime() < instanteJapon(r.apertura).getTime()
}

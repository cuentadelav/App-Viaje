// Interpretación "de mejor esfuerzo" de los textos del Excel: costos, tipos, etiquetas, estados.
// Lo que no se puede interpretar se conserva como texto; nunca se inventa.
import type { Costo, Etiqueta, Reserva, Tipo } from '../../src/lib/modelo'

/** Minúsculas y sin tildes, para comparar textos. */
export function normalizar(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
}

const MONTO = /¥\s*([\d.,]+)(?:\s*[–—-]\s*¥?\s*([\d.,]+))?\s*(\+)?/

function numero(s: string): number {
  return Number(s.replace(/[.,](?=\d{3}\b)/g, '').replace(/,/g, ''))
}

/**
 * Interpreta un costo. Toma el PRIMER monto en yenes (la primera opción cuando hay varias,
 * ej. "¥230 / ~¥1,500"). "Gratis" sin montos → 0.
 */
export function interpretarCosto(texto: string): Costo {
  const t = texto.trim()
  const n = normalizar(t)
  const m = t.match(MONTO)
  const porPersona = /por persona|p\/p|por adulto|c\/u/.test(n)
  if (m) {
    const a = numero(m[1])
    const b = m[2] ? numero(m[2]) : a
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return { texto: t, gratis: false, minYen: Math.min(a, b), maxYen: Math.max(a, b), masDe: Boolean(m[3]), porPersona }
    }
  }
  const gratis = /^gratis\b/.test(n) || (/\bgratis\b/.test(n) && !/[¥$]/.test(t))
  return gratis
    ? { texto: t, gratis: true, minYen: 0, maxYen: 0, masDe: false, porPersona }
    : { texto: t, gratis: false, masDe: false, porPersona }
}

const MAPA_TIPOS: Record<string, Tipo> = {
  vuelo: 'Vuelo',
  tramite: 'Trámite',
  traslado: 'Traslado',
  visita: 'Visita',
  comida: 'Comida',
  libre: 'Libre',
}

/** "Traslado + visita" → ["Traslado", "Visita"]. */
export function interpretarTipos(texto: string): Tipo[] {
  const tipos = texto
    .split('+')
    .map((p) => normalizar(p))
    .filter(Boolean)
    .map((p) => MAPA_TIPOS[p] ?? 'Otro')
  return tipos.length ? [...new Set(tipos)] : ['Otro']
}

export function esAlternativa(titulo: string): boolean {
  return /^alternativa\b/.test(normalizar(titulo))
}

/** Etiquetas visibles a partir de los textos de la actividad. */
export function interpretarEtiquetas(a: {
  titulo: string
  costo: string
  notas: string
  detalle: string
}): Etiqueta[] {
  const costo = normalizar(a.costo)
  const notas = normalizar(a.notas)
  const detalle = normalizar(a.detalle)
  const e = new Set<Etiqueta>()
  if (/efectivo/.test(costo) || /efectivo/.test(notas)) e.add('efectivo')
  if (/reserv/.test(notas) && !/(no hace falta|sin|no requiere|no necesita)\s+reserv/.test(notas)) e.add('reservar')
  if (/entrada/.test(costo) || /\bentradas?\b/.test(notas)) e.add('entrada')
  if (/feriado/.test(notas) || /feriado/.test(detalle)) e.add('feriado')
  if (/(supuesto|confirmar|no pude)/.test(notas) || /(supuesto|confirmar)/.test(detalle)) e.add('por-validar')
  if (esAlternativa(a.titulo)) e.add('alternativa')
  return [...e]
}

export function interpretarEstado(texto: string): Reserva['estado'] {
  const n = normalizar(texto)
  if (/^confirmad/.test(n)) return 'confirmado'
  if (/por confirmar/.test(n)) return 'por-confirmar'
  if (/pendiente/.test(n)) return 'pendiente'
  if (/confirmad/.test(n)) return 'confirmado'
  return 'otro'
}

/** ID sugerido para una actividad: MMDD-NN (NN = siguiente número libre del día). */
export function sugerirIdActividad(fecha: string, usados: Set<string>): string {
  const prefijo = fecha.slice(5, 7) + fecha.slice(8, 10)
  for (let n = 1; n < 1000; n++) {
    const id = `${prefijo}-${String(n).padStart(2, '0')}`
    if (!usados.has(id)) return id
  }
  throw new Error(`Demasiadas actividades el ${fecha}`)
}

/** ID sugerido para una reserva: R01, R02… */
export function sugerirIdReserva(usados: Set<string>): string {
  for (let n = 1; n < 1000; n++) {
    const id = `R${String(n).padStart(2, '0')}`
    if (!usados.has(id)) return id
  }
  throw new Error('Demasiadas reservas')
}

/** Minutos desde las 00:00 de una hora "HH:MM". */
export function minutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

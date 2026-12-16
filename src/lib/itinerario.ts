// Lógica del itinerario: qué toca ahora, qué sigue y cómo se resume un traslado.
import type { Actividad, Estacion, Linea, OpcionTraslado, Traslado, Tramo, Viaje } from './modelo'
import { estacionPorId, lineaPorId } from './modelo'

/** Actividades principales del día (sin las alternativas), en orden. */
export function principales(acts: Actividad[]): Actividad[] {
  return acts.filter((a) => !a.alternativaDe)
}

/** Alternativas de una actividad. */
export function alternativasDe(acts: Actividad[], id: string): Actividad[] {
  return acts.filter((a) => a.alternativaDe === id)
}

export interface Momento {
  /** Actividad en curso (inicio ≤ ahora < fin). */
  actual?: Actividad
  /** La siguiente que empieza después de ahora. */
  siguiente?: Actividad
  /** El próximo traslado: el actual si es un traslado, o el primero que empieza después. */
  proximoTraslado?: Actividad
}

/** hhmm en formato "HH:MM". Las actividades que terminan a la misma hora que empiezan duran 1 minuto. */
export function momentoDelDia(acts: Actividad[], hhmm: string): Momento {
  const lista = principales(acts)
  const enCurso = (a: Actividad) => a.inicio <= hhmm && (hhmm < a.fin || (a.inicio === a.fin && hhmm === a.inicio))
  // Si se superponen, la que empezó más tarde es la más concreta.
  const actual = [...lista].reverse().find(enCurso)
  const siguiente = lista.find((a) => a.inicio > hhmm)
  const proximoTraslado =
    actual?.traslado ? actual : lista.find((a) => a.inicio > hhmm && a.traslado !== undefined)
  return { actual, siguiente, proximoTraslado }
}

export function opcionRecomendada(t: Traslado): OpcionTraslado {
  return t.opciones.find((o) => o.recomendada) ?? t.opciones[0]
}

/** Texto de un extremo del tramo: nombre de la estación (con código) o el texto tal cual. */
export function nombreExtremo(v: Viaje, x?: string): string | undefined {
  if (!x) return undefined
  const e = estacionPorId(v, x)
  return e ? nombreEstacion(e) : x
}

export function nombreEstacion(e: Estacion): string {
  return e.codigos.length ? `${e.nombre} (${e.codigos.join(' / ')})` : e.nombre
}

export function nombreLinea(l?: Linea): string | undefined {
  return l ? l.nombre : undefined
}

const NOMBRE_MODO: Record<Tramo['modo'], string> = {
  'a-pie': 'A pie',
  metro: 'Metro',
  tren: 'Tren',
  shinkansen: 'Shinkansen',
  bus: 'Bus',
  tranvia: 'Tranvía',
  taxi: 'Taxi',
  shuttle: 'Shuttle',
  teleferico: 'Teleférico',
  funicular: 'Funicular',
  barco: 'Barco',
  avion: 'Avión',
}

export function nombreModo(m: Tramo['modo']): string {
  return NOMBRE_MODO[m]
}

/**
 * Resumen de una línea para "Hoy": el primer tramo que no es a pie de la opción recomendada.
 * Ej.: "Línea Roja desde Centro (R01)".
 */
export function resumenTraslado(v: Viaje, t: Traslado): string {
  const o = opcionRecomendada(t)
  const tramo = o.tramos.find((x) => x.modo !== 'a-pie') ?? o.tramos[0]
  const que = nombreLinea(lineaPorId(v, tramo.linea)) ?? tramo.servicio ?? nombreModo(tramo.modo)
  const desde = nombreExtremo(v, tramo.desde)
  return desde ? `${que} desde ${desde}` : que
}

/** Líneas distintas usadas por una opción, en orden. */
export function lineasDeOpcion(v: Viaje, o: OpcionTraslado): Linea[] {
  const vistas = new Set<string>()
  const r: Linea[] = []
  for (const t of o.tramos) {
    const l = lineaPorId(v, t.linea)
    if (l && !vistas.has(l.id)) {
      vistas.add(l.id)
      r.push(l)
    }
  }
  return r
}

/** Primer tramo que no es a pie (el que da nombre al traslado). */
export function tramoPrincipal(o: OpcionTraslado): Tramo {
  return o.tramos.find((x) => x.modo !== 'a-pie') ?? o.tramos[0]
}

/** "E28" → { letra: "E", numero: "28" }; un código sin número queda entero en letra. */
export function separarCodigo(codigo: string): { letra: string; numero: string } {
  const m = /^([A-Za-z]+)-?(\d+)$/.exec(codigo)
  return m ? { letra: m[1], numero: m[2] } : { letra: codigo, numero: '' }
}

/** Color de la línea a la que pertenece un código de estación (por la letra), si el catálogo lo tiene. */
export function colorDeCodigo(v: Viaje, e: Estacion, codigo: string): string | undefined {
  const { letra } = separarCodigo(codigo)
  for (const id of e.lineas) {
    const l = lineaPorId(v, id)
    if (l?.codigo === letra && l.color) return l.color
  }
  return undefined
}

/** Cómo se dibuja el riel de la línea de tiempo después de una actividad. */
export type Riel = { tipo: 'linea'; color: string } | { tipo: 'transporte' } | { tipo: 'a-pie' } | { tipo: 'neutro' }

export function rielDe(v: Viaje, a: Actividad): Riel {
  if (!a.traslado) return { tipo: 'neutro' }
  const o = opcionRecomendada(a.traslado)
  const conTransporte = o.tramos.filter((t) => t.modo !== 'a-pie')
  if (!conTransporte.length) return { tipo: 'a-pie' }
  for (const t of conTransporte) {
    const color = lineaPorId(v, t.linea)?.color
    if (color) return { tipo: 'linea', color }
  }
  return { tipo: 'transporte' }
}

/** Una parada (estación o lugar) o un tramo entre paradas. */
export type Paso =
  | { tipo: 'parada'; texto: string; estacion?: Estacion; salida?: string; final?: boolean }
  | { tipo: 'tramo'; tramo: Tramo; linea?: Linea }

/**
 * Recorrido de una opción como secuencia parada → tramo → parada…, para dibujarlo como mapa de ruta.
 * `desde`/`hasta` son los nombres de los extremos del traslado, para cuando los tramos no los dicen.
 */
export function recorrido(v: Viaje, o: OpcionTraslado, desde?: string, hasta?: string): Paso[] {
  const pasos: Paso[] = []
  const parada = (x: string, salida?: string): Paso => {
    const estacion = estacionPorId(v, x)
    return { tipo: 'parada', texto: estacion?.nombre ?? x, estacion, salida }
  }
  let ultima: string | undefined
  const primera = o.tramos[0]?.desde ?? desde
  if (primera) {
    pasos.push(parada(primera))
    ultima = primera
  }
  o.tramos.forEach((t, i) => {
    if (t.desde && t.desde !== ultima) {
      pasos.push(parada(t.desde))
      ultima = t.desde
    }
    pasos.push({ tipo: 'tramo', tramo: t, linea: lineaPorId(v, t.linea) })
    const destino = t.hasta ?? (i === o.tramos.length - 1 ? hasta : undefined)
    if (destino) {
      pasos.push(parada(destino, t.salida))
      ultima = destino
    } else {
      ultima = undefined
    }
  })
  const fin = pasos[pasos.length - 1]
  if (fin?.tipo === 'parada') fin.final = true
  return pasos
}

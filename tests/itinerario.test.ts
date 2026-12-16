import { describe, expect, it } from 'vitest'
import { alternarHecha, CLAVE_HECHAS, leerHechas } from '../src/lib/hechas'
import { colorDeCodigo, lineasDeOpcion, momentoDelDia, opcionRecomendada, recorrido, resumenTraslado, rielDe, separarCodigo, tramoPrincipal } from '../src/lib/itinerario'
import { fechaLarga } from '../src/lib/hora'
import type { Actividad, Traslado, Viaje } from '../src/lib/modelo'

// Datos inventados.
const costo = { texto: '', gratis: false, masDe: false, porPersona: false }
const act = (id: string, inicio: string, fin: string, extra: Partial<Actividad> = {}): Actividad => ({
  id, fecha: '2030-05-07', inicio, fin, ciudad: 'Villa', zona: '', titulo: id, tipoTexto: 'Visita', tipos: ['Visita'],
  transporte: '', detalle: '', costo, notas: '', etiquetas: [], ...extra,
})
const traslado: Traslado = {
  desde: 'hotel',
  hasta: 'museo',
  verificado: false,
  opciones: [
    { nombre: 'Taxi', recomendada: false, tramos: [{ modo: 'taxi' }] },
    {
      nombre: 'Metro',
      recomendada: true,
      tramos: [
        { modo: 'a-pie', hasta: 'centro' },
        { modo: 'metro', linea: 'roja', desde: 'centro', hasta: 'puerto' },
        { modo: 'metro', linea: 'azul', desde: 'puerto', hasta: 'playa' },
        { modo: 'metro', linea: 'roja' },
      ],
    },
  ],
}
const viaje = {
  lineas: [
    { id: 'roja', nombre: 'Línea Roja', operador: 'Metro Villa', codigo: 'R', color: '#ff0000', modo: 'metro' },
    { id: 'azul', nombre: 'Línea Azul', operador: 'Metro Villa', modo: 'metro' },
  ],
  estaciones: [{ id: 'centro', nombre: 'Centro', codigos: ['R01'], lineas: ['roja'], salidas: [] }],
} as unknown as Viaje

describe('momento del día', () => {
  const dia = [
    act('a', '08:00', '08:30', { traslado, tipos: ['Traslado'] }),
    act('b', '08:30', '10:00'),
    act('b2', '08:30', '09:00', { alternativaDe: 'b' }),
    act('c', '10:00', '10:20', { traslado, tipos: ['Traslado'] }),
    act('d', '20:00', '20:00'),
  ]
  it('antes de empezar: sin actual, sigue el primero y es traslado', () => {
    expect(momentoDelDia(dia, '07:00')).toMatchObject({ actual: undefined, siguiente: { id: 'a' }, proximoTraslado: { id: 'a' } })
  })
  it('durante un traslado, el traslado es el actual y el próximo', () => {
    expect(momentoDelDia(dia, '08:10')).toMatchObject({ actual: { id: 'a' }, siguiente: { id: 'b' }, proximoTraslado: { id: 'a' } })
  })
  it('ignora alternativas y busca el próximo traslado', () => {
    expect(momentoDelDia(dia, '09:00')).toMatchObject({ actual: { id: 'b' }, siguiente: { id: 'c' }, proximoTraslado: { id: 'c' } })
  })
  it('actividad de un instante (inicio = fin)', () => {
    expect(momentoDelDia(dia, '20:00').actual?.id).toBe('d')
    expect(momentoDelDia(dia, '20:01')).toMatchObject({ actual: undefined, siguiente: undefined, proximoTraslado: undefined })
  })
})

describe('resumen de traslados', () => {
  it('usa la opción recomendada y el primer tramo que no es a pie', () => {
    expect(opcionRecomendada(traslado).nombre).toBe('Metro')
    expect(resumenTraslado(viaje, traslado)).toBe('Línea Roja desde Centro (R01)')
  })
  it('líneas sin repetir, en orden', () => {
    expect(lineasDeOpcion(viaje, opcionRecomendada(traslado)).map((l) => l.id)).toEqual(['roja', 'azul'])
  })
})

describe('actividades hechas', () => {
  class Memoria {
    d = new Map<string, string>()
    getItem(k: string) { return this.d.get(k) ?? null }
    setItem(k: string, v: string) { this.d.set(k, v) }
  }
  it('alterna y tolera datos dañados', () => {
    const m = new Memoria()
    expect([...alternarHecha(m, 'x')]).toEqual(['x'])
    expect([...alternarHecha(m, 'x')]).toEqual([])
    m.setItem(CLAVE_HECHAS, '{mal')
    expect(leerHechas(m).size).toBe(0)
  })
})

describe('señalética y recorrido', () => {
  it('separa el código de estación en letra y número', () => {
    expect(separarCodigo('R01')).toEqual({ letra: 'R', numero: '01' })
    expect(separarCodigo('XY-12')).toEqual({ letra: 'XY', numero: '12' })
    expect(separarCodigo('Z')).toEqual({ letra: 'Z', numero: '' })
  })
  it('toma el color de la línea por la letra del código', () => {
    const centro = viaje.estaciones[0]
    expect(colorDeCodigo(viaje, centro, 'R01')).toBe('#ff0000')
    expect(colorDeCodigo(viaje, centro, 'Q05')).toBeUndefined()
  })
  it('el riel de la línea de tiempo sigue al tramo principal', () => {
    expect(rielDe(viaje, act('x', '08:00', '08:30', { traslado }))).toEqual({ tipo: 'linea', color: '#ff0000' })
    expect(rielDe(viaje, act('x', '08:00', '08:30'))).toEqual({ tipo: 'neutro' })
    const aPie: Traslado = { verificado: false, opciones: [{ nombre: 'Caminando', recomendada: true, tramos: [{ modo: 'a-pie' }] }] }
    expect(rielDe(viaje, act('x', '08:00', '08:30', { traslado: aPie }))).toEqual({ tipo: 'a-pie' })
    const sinColor: Traslado = { verificado: false, opciones: [{ nombre: 'Azul', recomendada: true, tramos: [{ modo: 'metro', linea: 'azul' }] }] }
    expect(rielDe(viaje, act('x', '08:00', '08:30', { traslado: sinColor }))).toEqual({ tipo: 'transporte' })
  })
  it('tramo principal: el primero que no es a pie', () => {
    expect(tramoPrincipal(opcionRecomendada(traslado)).desde).toBe('centro')
  })
  it('arma el recorrido parada, tramo, parada sin repetir paradas', () => {
    const o = { nombre: 'Metro', recomendada: true, tramos: [
      { modo: 'a-pie' as const, hasta: 'centro' },
      { modo: 'metro' as const, linea: 'roja', desde: 'centro', hasta: 'puerto', salida: 'B2' },
      { modo: 'a-pie' as const },
    ] }
    const pasos = recorrido(viaje, o, 'Hotel', 'Museo')
    expect(pasos.map((p) => (p.tipo === 'parada' ? `[${p.texto}${p.salida ? ' ' + p.salida : ''}${p.final ? ' fin' : ''}]` : p.tramo.modo))).toEqual([
      '[Hotel]', 'a-pie', '[Centro]', 'metro', '[puerto B2]', 'a-pie', '[Museo fin]',
    ])
    const parada = pasos[2]
    expect(parada.tipo === 'parada' && parada.estacion?.id).toBe('centro')
  })
})

describe('fecha larga', () => {
  it('día de la semana con mayúscula y fecha en palabras', () => {
    expect(fechaLarga('2030-05-07')).toEqual({ semana: 'Martes', fecha: '7 de mayo' })
  })
})

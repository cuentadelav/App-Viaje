import { describe, expect, it } from 'vitest'
import {
  interpretarCosto,
  interpretarEstado,
  interpretarEtiquetas,
  interpretarTipos,
  sugerirIdActividad,
  sugerirIdReserva,
} from '../scripts/lib/interpretar'

describe('interpretarCosto', () => {
  it('monto simple por persona', () => {
    expect(interpretarCosto('¥1,400 por persona (bus); taxi ~¥9,000')).toMatchObject({ minYen: 1400, maxYen: 1400, porPersona: true })
  })
  it('rango con guion largo y "+"', () => {
    expect(interpretarCosto('¥12,000–¥25,000+')).toMatchObject({ minYen: 12000, maxYen: 25000, masDe: true })
    expect(interpretarCosto('~¥700–¥800 por persona (aprox.)')).toMatchObject({ minYen: 700, maxYen: 800 })
  })
  it('toma la primera opción cuando hay varias', () => {
    expect(interpretarCosto('¥230 / ~¥1,500')).toMatchObject({ minYen: 230, maxYen: 230 })
  })
  it('gratis', () => {
    expect(interpretarCosto('Gratis')).toMatchObject({ gratis: true, minYen: 0 })
    expect(interpretarCosto('Gratis (jardín aparte)')).toMatchObject({ gratis: true })
    expect(interpretarCosto('¥240; entrada gratis')).toMatchObject({ gratis: false, minYen: 240 })
  })
  it('texto sin monto queda como texto', () => {
    const c = interpretarCosto('Según tarifa')
    expect(c).toMatchObject({ texto: 'Según tarifa', gratis: false })
    expect(c.minYen).toBeUndefined()
  })
})

describe('interpretarTipos', () => {
  it('separa tipos compuestos y reconoce tildes', () => {
    expect(interpretarTipos('Traslado + visita')).toEqual(['Traslado', 'Visita'])
    expect(interpretarTipos('Trámite')).toEqual(['Trámite'])
    expect(interpretarTipos('Algo raro')).toEqual(['Otro'])
    expect(interpretarTipos('')).toEqual(['Otro'])
  })
})

describe('interpretarEtiquetas', () => {
  const base = { titulo: 'Paseo', costo: '', notas: '', detalle: '' }
  it('detecta efectivo, entrada y feriado', () => {
    expect(interpretarEtiquetas({ ...base, costo: '¥800 (efectivo)' })).toContain('efectivo')
    expect(interpretarEtiquetas({ ...base, costo: 'Entrada museo' })).toContain('entrada')
    expect(interpretarEtiquetas({ ...base, notas: 'Es feriado nacional' })).toContain('feriado')
  })
  it('"reservar" salvo cuando dice que no hace falta', () => {
    expect(interpretarEtiquetas({ ...base, notas: 'Conviene reservar' })).toContain('reservar')
    expect(interpretarEtiquetas({ ...base, notas: 'No hace falta reserva: boleto en el mostrador' })).not.toContain('reservar')
  })
  it('por validar y alternativa', () => {
    expect(interpretarEtiquetas({ ...base, detalle: 'Tiempo estimado (supuesto)' })).toContain('por-validar')
    expect(interpretarEtiquetas({ ...base, titulo: 'Alternativa en tren' })).toContain('alternativa')
  })
})

describe('interpretarEstado', () => {
  it('normaliza estados', () => {
    expect(interpretarEstado('Pendiente')).toBe('pendiente')
    expect(interpretarEstado('Por confirmar')).toBe('por-confirmar')
    expect(interpretarEstado('Confirmado')).toBe('confirmado')
    expect(interpretarEstado('Entrada comprada. Queda pendiente el bus')).toBe('pendiente')
    expect(interpretarEstado('???')).toBe('otro')
  })
})

describe('IDs sugeridos', () => {
  it('usa el siguiente número libre', () => {
    expect(sugerirIdActividad('2030-05-07', new Set(['0507-01', '0507-02']))).toBe('0507-03')
    expect(sugerirIdReserva(new Set(['R01']))).toBe('R02')
  })
})

import { describe, expect, it } from 'vitest'
import { ahora, diasEntre, etapaDelViaje, fechaCorta, fechaEn, horaEn, ZONA_LIMA } from '../src/lib/hora'

describe('hora', () => {
  it('?ahora se interpreta en hora de Japón', () => {
    const t = ahora('?ahora=2030-05-07T01:30')
    expect(fechaEn(t)).toBe('2030-05-07')
    expect(horaEn(t)).toBe('01:30')
    // En Lima (UTC−5) todavía es el día anterior
    expect(fechaEn(t, ZONA_LIMA)).toBe('2030-05-06')
    expect(horaEn(t, ZONA_LIMA)).toBe('11:30')
  })
  it('ignora ?ahora mal escrito', () => {
    const antes = Date.now()
    expect(ahora('?ahora=mañana').getTime()).toBeGreaterThanOrEqual(antes)
  })
  it('días entre fechas y fecha corta', () => {
    expect(diasEntre('2030-12-30', '2031-01-02')).toBe(3)
    expect(fechaCorta('2030-05-07')).toMatch(/mar 7 may/)
  })
  it('etapa del viaje', () => {
    expect(etapaDelViaje('2030-05-07', '2030-05-10', '2030-05-01')).toEqual({ etapa: 'antes', faltan: 6 })
    expect(etapaDelViaje('2030-05-07', '2030-05-10', '2030-05-07')).toEqual({ etapa: 'durante', dia: 1, total: 4 })
    expect(etapaDelViaje('2030-05-07', '2030-05-10', '2030-05-11')).toEqual({ etapa: 'despues' })
  })
})

import { describe, expect, it } from 'vitest'
import { azar, generarFrase, PALABRAS } from '../scripts/lib/frase'

describe('generarFrase', () => {
  it('genera 5 palabras sin tildes y un número de 2 cifras', () => {
    for (let i = 0; i < 500; i++) expect(generarFrase()).toMatch(/^[a-z]+(-[a-z]+){4}-[1-9][0-9]$/)
  })
  it('tiene suficientes palabras distintas', () => {
    expect(PALABRAS.length).toBeGreaterThanOrEqual(250)
    expect(PALABRAS.every((p) => /^[a-z]+$/.test(p))).toBe(true)
  })
  it('azar queda dentro del rango', () => {
    for (let i = 0; i < 1000; i++) expect(azar(7)).toBeLessThan(7)
  })
})

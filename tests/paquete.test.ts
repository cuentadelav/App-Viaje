import { describe, expect, it } from 'vitest'
import { desempaquetar, empaquetar, vaEnRespaldo } from '../scripts/lib/paquete'

describe('paquete del respaldo', () => {
  it('empaqueta y desempaqueta igual', () => {
    const archivos = [
      { ruta: 'datos/lugares.yaml', datos: new TextEncoder().encode('lugar: inventado\n') },
      { ruta: 'libro.xlsx', datos: new Uint8Array([0, 1, 2, 255]) },
    ]
    const { archivos: vuelta } = desempaquetar(empaquetar(archivos))
    expect(vuelta).toEqual(archivos)
  })
  it('rechaza rutas peligrosas al restaurar', () => {
    const malo = empaquetar([{ ruta: '../fuera.txt', datos: new Uint8Array([1]) }])
    expect(() => desempaquetar(malo)).toThrow(/no permitida/)
  })
  it('elige qué va en el respaldo', () => {
    expect(['libro.xlsx', 'plano.pdf', 'SPEC.md', 'PLAN.md', 'datos/viaje.yaml'].every(vaEnRespaldo)).toBe(true)
    expect(['~$libro.xlsx', 'datos/generado/viaje.json', 'src/main.tsx', '.env.local', 'CLAUDE.md', 'sub/x.pdf'].some(vaEnRespaldo)).toBe(false)
  })
})

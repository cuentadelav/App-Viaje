import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { leerEnriquecimiento, SIN_ENRIQUECIMIENTO } from '../scripts/lib/enriquecer'

let carpeta = ''
afterEach(() => carpeta && rmSync(carpeta, { recursive: true, force: true }))

describe('leerEnriquecimiento', () => {
  it('sin archivos devuelve vacío', () => {
    carpeta = mkdtempSync(join(tmpdir(), 'enr-'))
    expect(leerEnriquecimiento(carpeta, carpeta)).toEqual(SIN_ENRIQUECIMIENTO)
  })
  it('lee YAML con fechas sin comillas (datos inventados)', () => {
    carpeta = mkdtempSync(join(tmpdir(), 'enr-'))
    writeFileSync(
      join(carpeta, 'hoteles.yaml'),
      'hoteles:\n  - { id: posada, nombre: Posada Inventada, checkIn: "15:00", verificado: true }\nestancias:\n  - { hotel: posada, desde: 2030-05-07, hasta: 2030-05-09 }\n',
    )
    writeFileSync(join(carpeta, 'reservas.yaml'), 'R01:\n  apertura: "2030-04-01T10:00"\n  enlace: { url: "https://museo.example/", verificado: true }\n')
    const e = leerEnriquecimiento(carpeta)
    expect(e.estancias[0]).toEqual({ hotel: 'posada', desde: '2030-05-07', hasta: '2030-05-09' })
    expect(e.hoteles[0]).toMatchObject({ checkIn: '15:00', accesos: [], servicios: [] })
    expect(e.reservas.R01.apertura).toBe('2030-04-01T10:00')
  })
  it('explica el error si el YAML no es válido', () => {
    carpeta = mkdtempSync(join(tmpdir(), 'enr-'))
    writeFileSync(join(carpeta, 'hoteles.yaml'), 'hoteles:\n  - { id: posada }\n')
    expect(() => leerEnriquecimiento(carpeta)).toThrow(/hoteles\.yaml no es válido[\s\S]*nombre/)
  })
})

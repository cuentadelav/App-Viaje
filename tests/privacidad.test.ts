import { describe, expect, it } from 'vitest'
import { archivosProhibidos, palabrasEncontradas } from '../scripts/lib/privacidad'
import { leerVariableDeEnv } from '../scripts/lib/clave'

describe('archivosProhibidos', () => {
  it('detecta archivos privados', () => {
    const malos = [
      'Itinerario.xlsx',
      'plano.PDF',
      '~$Libro.xlsx',
      'datos/lugares.yaml',
      'SPEC.md',
      'PLAN.md',
      '.env.local',
      '.env',
      'public/data/viaje.json',
    ]
    expect(archivosProhibidos(malos).map((x) => x.archivo)).toEqual(malos)
  })

  it('permite los archivos públicos', () => {
    const buenos = ['CLAUDE.md', '.env.example', 'public/data/viaje.enc', 'src/lib/cripto.ts', 'respaldo/privado.enc']
    expect(archivosProhibidos(buenos)).toEqual([])
  })
})

describe('palabrasEncontradas', () => {
  it('no distingue mayúsculas ni tildes', () => {
    expect(palabrasEncontradas('Visita al MUSEO DE CERAMICA', ['cerámica', 'parque'])).toEqual(['cerámica'])
  })
})

describe('leerVariableDeEnv', () => {
  it('lee el valor con o sin comillas e ignora otras variables', () => {
    expect(leerVariableDeEnv('OTRA=1\nVIAJE_CLAVE="a-b-c"\n', 'VIAJE_CLAVE')).toBe('a-b-c')
    expect(leerVariableDeEnv('VIAJE_CLAVE=x-y', 'VIAJE_CLAVE')).toBe('x-y')
    expect(leerVariableDeEnv('VIAJE_CLAVE=', 'VIAJE_CLAVE')).toBeUndefined()
  })
})

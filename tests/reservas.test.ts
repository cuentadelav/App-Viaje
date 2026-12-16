import { describe, expect, it } from 'vitest'
import { cambiarMarca, CLAVE_MARCAS, leerMarcas } from '../src/lib/marcas'
import { aunNoAbre, ordenarPorUrgencia, urgencia } from '../src/lib/urgencia'
import { comoLlegar, dominio, enlaceTelefono } from '../src/lib/enlaces'
import { fechaHoraCorta, instanteJapon, ZONA_LIMA } from '../src/lib/hora'
import type { Reserva } from '../src/lib/modelo'

// Datos inventados.
const base: Reserva = {
  id: 'R01',
  fechaUso: '2030-05-20',
  que: 'Entradas al museo de cerámica',
  costo: { texto: '¥1,000', gratis: false, minYen: 1000, maxYen: 1000, masDe: false, porPersona: false },
  donde: 'Web del museo',
  estadoTexto: 'Pendiente',
  estado: 'pendiente',
  notaFecha: '',
}
const r = (x: Partial<Reserva>): Reserva => ({ ...base, ...x })

class Memoria {
  datos = new Map<string, string>()
  getItem(k: string) { return this.datos.get(k) ?? null }
  setItem(k: string, v: string) { this.datos.set(k, v) }
}

describe('urgencia', () => {
  const hoy = '2030-05-01'
  it('niveles por días a la fecha límite', () => {
    expect(urgencia(r({ fechaLimite: '2030-04-29' }), hoy).nivel).toBe('vencida')
    expect(urgencia(r({ fechaLimite: '2030-05-01' }), hoy).nivel).toBe('hoy')
    expect(urgencia(r({ fechaLimite: '2030-05-02' }), hoy)).toMatchObject({ nivel: 'urgente', texto: 'Vence mañana' })
    expect(urgencia(r({ fechaLimite: '2030-05-04' }), hoy).nivel).toBe('urgente')
    expect(urgencia(r({ fechaLimite: '2030-05-15' }), hoy).nivel).toBe('pronto')
    expect(urgencia(r({ fechaLimite: '2030-05-16' }), hoy).nivel).toBe('tranquila')
    expect(urgencia(r({}), hoy).nivel).toBe('sin-fecha')
  })
  it('confirmada en el Excel o marcada en el celular = hecha', () => {
    expect(urgencia(r({ fechaLimite: '2030-04-01', estado: 'confirmado' }), hoy).nivel).toBe('hecha')
    const marca = { hecha: true, codigo: '', nota: '', actualizado: '' }
    expect(urgencia(r({ fechaLimite: '2030-04-01' }), hoy, marca).nivel).toBe('hecha')
  })
  it('ordena: vencidas y urgentes primero, hechas al final', () => {
    const lista = [
      r({ id: 'R1', fechaLimite: '2030-06-01' }),
      r({ id: 'R2', fechaLimite: '2030-04-20' }),
      r({ id: 'R3', fechaLimite: '2030-05-02', estado: 'confirmado' }),
      r({ id: 'R4' }),
      r({ id: 'R5', fechaLimite: '2030-05-03' }),
    ]
    expect(ordenarPorUrgencia(lista, {}).map((x) => x.id)).toEqual(['R2', 'R5', 'R1', 'R4', 'R3'])
  })
  it('apertura en hora de Japón', () => {
    const x = r({ apertura: '2030-05-02T10:00' })
    expect(aunNoAbre(x, instanteJapon('2030-05-02T09:59'))).toBe(true)
    expect(aunNoAbre(x, instanteJapon('2030-05-02T10:00'))).toBe(false)
    expect(aunNoAbre(r({}), new Date())).toBe(false)
  })
})

describe('marcas locales', () => {
  it('guarda, lee y borra las vacías', () => {
    const m = new Memoria()
    cambiarMarca(m, 'R01', { hecha: true, codigo: '  ABC123 ' }, new Date('2030-01-01T00:00:00Z'))
    expect(leerMarcas(m).R01).toEqual({ hecha: true, codigo: 'ABC123', nota: '', actualizado: '2030-01-01T00:00:00.000Z' })
    cambiarMarca(m, 'R01', { hecha: false, codigo: '' })
    expect(leerMarcas(m)).toEqual({})
  })
  it('tolera datos dañados', () => {
    const m = new Memoria()
    m.setItem(CLAVE_MARCAS, '{no es json')
    expect(leerMarcas(m)).toEqual({})
    m.setItem(CLAVE_MARCAS, JSON.stringify({ R01: { hecha: 'sí' }, R02: { hecha: true, codigo: 'X', nota: '' } }))
    expect(Object.keys(leerMarcas(m))).toEqual(['R02'])
  })
})

describe('enlaces y horas', () => {
  it('Google Maps con el formato oficial', () => {
    expect(comoLlegar({ texto: 'Estación Ejemplo' })).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=Estaci%C3%B3n+Ejemplo&travelmode=transit',
    )
    expect(comoLlegar({ lat: 35.1, lon: 139.2 }, { origen: { texto: 'Hotel' }, modo: 'walking' })).toContain(
      'destination=35.1%2C139.2&travelmode=walking&origin=Hotel',
    )
  })
  it('teléfono y dominio', () => {
    expect(enlaceTelefono('+81-3-0000-0000')).toBe('tel:+81300000000')
    expect(dominio('https://www.ejemplo.jp/a/b')).toBe('ejemplo.jp')
  })
  it('apertura en Japón y en Lima', () => {
    const t = instanteJapon('2030-05-02T10:00')
    expect(fechaHoraCorta(t)).toBe('jue 2 may, 10:00')
    expect(fechaHoraCorta(t, ZONA_LIMA)).toBe('mié 1 may, 20:00')
  })
})

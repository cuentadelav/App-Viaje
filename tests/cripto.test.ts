import { describe, expect, it } from 'vitest'
import {
  cifrar,
  cifrarTexto,
  derivarLlave,
  descifrar,
  descifrarTexto,
  ErrorCifrado,
  leerCabecera,
  nuevaSal,
} from '../src/lib/cripto'

// Datos inventados: nunca usar datos reales del viaje en pruebas.
const CLAVE = 'prueba-tetera-lluvia-faro'
const TEXTO = JSON.stringify({ titulo: 'Viaje de prueba', dias: [1, 2, 3], nota: 'ñandú 東京' })

describe('cripto', () => {
  it('cifra y descifra de ida y vuelta, con tildes y japonés', async () => {
    const archivo = await cifrarTexto(TEXTO, CLAVE)
    expect(await descifrarTexto(archivo, CLAVE)).toBe(TEXTO)
  })

  it('el archivo empieza con VJE1 y no contiene el texto plano', async () => {
    const archivo = await cifrarTexto(TEXTO, CLAVE)
    expect(new TextDecoder().decode(archivo.subarray(0, 4))).toBe('VJE1')
    expect(Buffer.from(archivo).includes(Buffer.from('Viaje de prueba'))).toBe(false)
  })

  it('rechaza una clave incorrecta', async () => {
    const archivo = await cifrarTexto(TEXTO, CLAVE)
    await expect(descifrarTexto(archivo, 'otra-clave')).rejects.toBeInstanceOf(ErrorCifrado)
  })

  it('detecta un archivo alterado', async () => {
    const archivo = await cifrarTexto(TEXTO, CLAVE)
    archivo[archivo.length - 1] ^= 0xff
    await expect(descifrarTexto(archivo, CLAVE)).rejects.toBeInstanceOf(ErrorCifrado)
  })

  it('rechaza archivos que no son del viaje', () => {
    expect(() => leerCabecera(new TextEncoder().encode('hola, esto no es un archivo cifrado'))).toThrow(ErrorCifrado)
  })

  it('con la misma sal, la llave guardada sirve para archivos nuevos', async () => {
    const sal = nuevaSal()
    const llave = await derivarLlave(CLAVE, sal)
    const v1 = await cifrar(new TextEncoder().encode('versión 1'), llave, sal)
    const v2 = await cifrarTexto('versión 2', CLAVE, leerCabecera(v1).sal)
    expect(new TextDecoder().decode(await descifrar(v2, llave))).toBe('versión 2')
  })

  it('ignora espacios al inicio y al final de la clave', async () => {
    const archivo = await cifrarTexto(TEXTO, CLAVE)
    expect(await descifrarTexto(archivo, `  ${CLAVE}\n`)).toBe(TEXTO)
  })
})

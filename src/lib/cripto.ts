// Cifrado de los datos del viaje con WebCrypto (funciona igual en el navegador y en Node).
//
// Formato del archivo .enc:
//   "VJE1" (4 bytes) | sal (16 bytes) | iv (12 bytes) | texto cifrado AES-GCM (incluye la etiqueta de 16 bytes)
// La llave se deriva de la frase secreta con PBKDF2-SHA256. La cabecera "VJE1" va como dato
// autenticado, así que cualquier cambio en el archivo hace fallar el descifrado.

export const MAGIA = 'VJE1'
export const ITERACIONES = 600_000
const LARGO_MAGIA = 4
const LARGO_SAL = 16
const LARGO_IV = 12
const LARGO_CABECERA = LARGO_MAGIA + LARGO_SAL + LARGO_IV

type Bytes = Uint8Array<ArrayBuffer>

const codificador = new TextEncoder()
const bytesMagia = (): Bytes => codificador.encode(MAGIA) as Bytes

export class ErrorCifrado extends Error {}

export function bytesAleatorios(largo: number): Bytes {
  return crypto.getRandomValues(new Uint8Array(largo))
}

export function nuevaSal(): Bytes {
  return bytesAleatorios(LARGO_SAL)
}

/** Deriva la llave AES desde la frase secreta. `extraible: false` impide sacarla del dispositivo. */
export async function derivarLlave(clave: string, sal: Uint8Array, extraible = false): Promise<CryptoKey> {
  const limpia = clave.normalize('NFC').trim()
  if (!limpia) throw new ErrorCifrado('La clave está vacía')
  const base = await crypto.subtle.importKey('raw', codificador.encode(limpia), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: copia(sal), iterations: ITERACIONES },
    base,
    { name: 'AES-GCM', length: 256 },
    extraible,
    ['encrypt', 'decrypt'],
  )
}

export interface Cabecera {
  sal: Bytes
  iv: Bytes
  cuerpo: Bytes
}

/** Separa la cabecera del archivo. Lanza ErrorCifrado si no es un archivo .enc válido. */
export function leerCabecera(archivo: Uint8Array): Cabecera {
  if (archivo.length <= LARGO_CABECERA) throw new ErrorCifrado('Archivo cifrado vacío o incompleto')
  const magia = new TextDecoder().decode(archivo.subarray(0, LARGO_MAGIA))
  if (magia !== MAGIA) throw new ErrorCifrado('No es un archivo de datos del viaje')
  return {
    sal: copia(archivo.subarray(LARGO_MAGIA, LARGO_MAGIA + LARGO_SAL)),
    iv: copia(archivo.subarray(LARGO_MAGIA + LARGO_SAL, LARGO_CABECERA)),
    cuerpo: copia(archivo.subarray(LARGO_CABECERA)),
  }
}

export async function cifrar(datos: Uint8Array, llave: CryptoKey, sal: Uint8Array): Promise<Bytes> {
  if (sal.length !== LARGO_SAL) throw new ErrorCifrado('Sal con largo incorrecto')
  const iv = bytesAleatorios(LARGO_IV)
  const cifrado = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: bytesMagia() }, llave, copia(datos)),
  )
  const salida = new Uint8Array(LARGO_CABECERA + cifrado.length)
  salida.set(bytesMagia(), 0)
  salida.set(sal, LARGO_MAGIA)
  salida.set(iv, LARGO_MAGIA + LARGO_SAL)
  salida.set(cifrado, LARGO_CABECERA)
  return salida
}

/** Descifra con una llave ya derivada. Lanza ErrorCifrado si la llave no corresponde. */
export async function descifrar(archivo: Uint8Array, llave: CryptoKey): Promise<Bytes> {
  const { iv, cuerpo } = leerCabecera(archivo)
  try {
    const plano = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: bytesMagia() }, llave, cuerpo)
    return new Uint8Array(plano)
  } catch {
    throw new ErrorCifrado('Clave incorrecta o archivo dañado')
  }
}

/** Atajo: cifra un texto con la frase secreta, reutilizando la sal si se indica. */
export async function cifrarTexto(texto: string, clave: string, sal: Uint8Array = nuevaSal()): Promise<Bytes> {
  const llave = await derivarLlave(clave, sal)
  return cifrar(codificador.encode(texto), llave, sal)
}

/** Atajo: descifra un archivo con la frase secreta. */
export async function descifrarTexto(archivo: Uint8Array, clave: string): Promise<string> {
  const { sal } = leerCabecera(archivo)
  const llave = await derivarLlave(clave, sal)
  return new TextDecoder().decode(await descifrar(archivo, llave))
}

export function aBase64(bytes: Uint8Array): string {
  let binario = ''
  for (const b of bytes) binario += String.fromCharCode(b)
  return btoa(binario)
}

export function igualesBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i])
}

function copia(b: Uint8Array): Bytes {
  return new Uint8Array(b) as Bytes
}

// Guarda en el celular (IndexedDB) la llave derivada de la frase secreta, para no pedirla otra vez.
// La llave se guarda como CryptoKey NO extraíble: la app puede usarla, pero nadie puede leerla.

const BD = 'viaje'
const ALMACEN = 'llavero'
const ID = 'datos'

export interface LlaveGuardada {
  /** Sal del archivo con la que se derivó la llave (base64). */
  sal: string
  llave: CryptoKey
}

function abrir(): Promise<IDBDatabase> {
  return new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open(BD, 1)
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(ALMACEN)
    pedido.onsuccess = () => resolver(pedido.result)
    pedido.onerror = () => rechazar(pedido.error)
  })
}

async function operar<T>(modo: IDBTransactionMode, accion: (a: IDBObjectStore) => IDBRequest): Promise<T> {
  const bd = await abrir()
  try {
    return await new Promise<T>((resolver, rechazar) => {
      const pedido = accion(bd.transaction(ALMACEN, modo).objectStore(ALMACEN))
      pedido.onsuccess = () => resolver(pedido.result as T)
      pedido.onerror = () => rechazar(pedido.error)
    })
  } finally {
    bd.close()
  }
}

export async function leerLlave(): Promise<LlaveGuardada | undefined> {
  try {
    return await operar<LlaveGuardada | undefined>('readonly', (a) => a.get(ID))
  } catch {
    return undefined
  }
}

export function guardarLlave(dato: LlaveGuardada): Promise<unknown> {
  return operar('readwrite', (a) => a.put(dato, ID))
}

export function borrarLlave(): Promise<unknown> {
  return operar('readwrite', (a) => a.delete(ID))
}

/** Pide al navegador que no borre los datos locales (importante en iPhone). */
export async function pedirAlmacenamientoPersistente(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

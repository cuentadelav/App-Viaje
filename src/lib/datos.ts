// Carga y descifrado de los datos del viaje en la app.
import { aBase64, derivarLlave, descifrar, ErrorCifrado, leerCabecera } from './cripto'
import { guardarLlave, leerLlave, pedirAlmacenamientoPersistente } from './llavero'
import { DatosPublicados } from './modelo'

export const RUTA_DATOS = `${import.meta.env.BASE_URL}data/viaje.enc`

export type EstadoDatos =
  | { tipo: 'cargando' }
  | { tipo: 'necesita-clave'; archivo: Uint8Array }
  | { tipo: 'listo'; viaje: DatosPublicados }
  | { tipo: 'error'; mensaje: string }

export async function descargarArchivo(ruta = RUTA_DATOS): Promise<Uint8Array> {
  const respuesta = await fetch(ruta)
  if (!respuesta.ok) {
    throw new Error(
      respuesta.status === 404
        ? 'Todavía no hay datos del viaje publicados.'
        : `No se pudieron descargar los datos (error ${respuesta.status}).`,
    )
  }
  return new Uint8Array(await respuesta.arrayBuffer())
}

function interpretar(bytes: Uint8Array): DatosPublicados {
  const json: unknown = JSON.parse(new TextDecoder().decode(bytes))
  const r = DatosPublicados.safeParse(json)
  if (!r.success) throw new Error('Los datos descifrados no tienen el formato esperado. Actualiza la app.')
  return r.data
}

/** Intenta abrir los datos con la llave guardada en el celular. */
export async function cargarDatos(): Promise<EstadoDatos> {
  try {
    const archivo = await descargarArchivo()
    const { sal } = leerCabecera(archivo)
    const guardada = await leerLlave()
    if (guardada && guardada.sal === aBase64(sal)) {
      try {
        return { tipo: 'listo', viaje: interpretar(await descifrar(archivo, guardada.llave)) }
      } catch (e) {
        // La clave cambió desde la última vez: hay que pedirla otra vez.
        if (!(e instanceof ErrorCifrado)) throw e
      }
    }
    return { tipo: 'necesita-clave', archivo }
  } catch (e) {
    return { tipo: 'error', mensaje: e instanceof Error ? e.message : String(e) }
  }
}

/** Abre los datos con la frase secreta y guarda la llave en el celular. Lanza ErrorCifrado si la clave no sirve. */
export async function desbloquear(archivo: Uint8Array, clave: string): Promise<DatosPublicados> {
  const { sal } = leerCabecera(archivo)
  const llave = await derivarLlave(clave, sal)
  const viaje = interpretar(await descifrar(archivo, llave))
  await guardarLlave({ sal: aBase64(sal), llave })
  void pedirAlmacenamientoPersistente()
  return viaje
}

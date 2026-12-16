import { useState, type FormEvent } from 'react'
import { ErrorCifrado } from '../lib/cripto'
import { desbloquear } from '../lib/datos'
import type { DatosPublicados } from '../lib/modelo'

interface Props {
  archivo: Uint8Array
  alAbrir: (viaje: DatosPublicados) => void
}

export function PantallaClave({ archivo, alAbrir }: Props) {
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [abriendo, setAbriendo] = useState(false)
  const [ver, setVer] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError('')
    setAbriendo(true)
    try {
      alAbrir(await desbloquear(archivo, clave))
    } catch (err) {
      setError(err instanceof ErrorCifrado ? 'Clave incorrecta. Revisa las palabras y los guiones.' : String(err))
    } finally {
      setAbriendo(false)
    }
  }

  return (
    <main className="centrado">
      <div className="logo" aria-hidden="true">旅</div>
      <h1>Mi viaje</h1>
      <p className="tenue">Escribe la frase secreta. Solo se pide una vez en este celular.</p>
      <form onSubmit={enviar} className="formulario">
        <label htmlFor="clave">Frase secreta</label>
        <input
          id="clave"
          type={ver ? 'text' : 'password'}
          autoComplete="current-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          disabled={abriendo}
          required
        />
        <label className="casilla">
          <input type="checkbox" checked={ver} onChange={(e) => setVer(e.target.checked)} /> Mostrar
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="boton" type="submit" disabled={abriendo || !clave.trim()}>
          {abriendo ? 'Abriendo…' : 'Abrir'}
        </button>
      </form>
    </main>
  )
}

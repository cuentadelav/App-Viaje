import { useEffect, useState } from 'react'
import { borrarLlave } from '../lib/llavero'
import { Icono } from '../componentes/Iconos'
import type { DatosPublicados } from '../lib/modelo'

interface Props {
  viaje: DatosPublicados
  alOlvidarClave: () => void
}

export function Mas({ viaje, alOlvidarClave }: Props) {
  const enLinea = useEnLinea()
  const instalada = window.matchMedia('(display-mode: standalone)').matches

  async function olvidar() {
    if (!confirm('¿Olvidar la clave en este celular? Tendrás que escribirla de nuevo.')) return
    await borrarLlave()
    alOlvidarClave()
  }

  return (
    <section className="pagina">
      <h1>Más</h1>

      <div className="tarjeta">
        <h2>Estado</h2>
        <p><Icono nombre="wifi" /> {enLinea ? 'Con internet' : 'Sin internet (la app sigue funcionando)'}</p>
        <p><Icono nombre="celular" /> {instalada ? 'Instalada en la pantalla de inicio' : 'Abierta en el navegador'}</p>
        <p className="tenue">Datos versión {viaje.version}</p>
      </div>

      {!instalada && (
        <div className="tarjeta">
          <h2>Instalar en el celular</h2>
          <p><strong>iPhone (Safari):</strong> botón Compartir → "Agregar a inicio".</p>
          <p><strong>Android (Chrome):</strong> menú ⋮ → "Instalar app" o "Agregar a la pantalla principal".</p>
          <p className="tenue">En iPhone es importante instalarla: así Safari no borra los datos guardados.</p>
        </div>
      )}

      <div className="tarjeta">
        <h2>Seguridad</h2>
        <button className="boton secundario" onClick={olvidar}>Olvidar la clave en este celular</button>
      </div>

      <p className="tenue pie">Mapas: © OpenStreetMap · Protomaps</p>
    </section>
  )
}

function useEnLinea() {
  const [enLinea, setEnLinea] = useState(navigator.onLine)
  useEffect(() => {
    const actualizar = () => setEnLinea(navigator.onLine)
    window.addEventListener('online', actualizar)
    window.addEventListener('offline', actualizar)
    return () => {
      window.removeEventListener('online', actualizar)
      window.removeEventListener('offline', actualizar)
    }
  }, [])
  return enLinea
}

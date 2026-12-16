import { useCallback, useEffect, useState } from 'react'
import { cargarDatos, type EstadoDatos } from '../lib/datos'
import type { DatosPublicados } from '../lib/modelo'
import { PantallaClave } from './PantallaClave'
import { Marco } from './Marco'

export function App() {
  const [estado, setEstado] = useState<EstadoDatos>({ tipo: 'cargando' })

  const recargar = useCallback(() => {
    setEstado({ tipo: 'cargando' })
    void cargarDatos().then(setEstado)
  }, [])

  useEffect(recargar, [recargar])

  useEffect(() => {
    if (estado.tipo === 'listo') document.title = estado.viaje.titulo
  }, [estado])

  switch (estado.tipo) {
    case 'cargando':
      return <Centrado><p className="tenue">Abriendo…</p></Centrado>
    case 'error':
      return (
        <Centrado>
          <h1>No se pudo abrir</h1>
          <p>{estado.mensaje}</p>
          <button className="boton" onClick={recargar}>Reintentar</button>
        </Centrado>
      )
    case 'necesita-clave':
      return (
        <PantallaClave
          archivo={estado.archivo}
          alAbrir={(viaje: DatosPublicados) => setEstado({ tipo: 'listo', viaje })}
        />
      )
    case 'listo':
      return <Marco viaje={estado.viaje} alOlvidarClave={recargar} />
  }
}

function Centrado({ children }: { children: React.ReactNode }) {
  return <main className="centrado">{children}</main>
}

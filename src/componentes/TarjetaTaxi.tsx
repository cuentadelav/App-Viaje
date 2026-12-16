import { useEffect } from 'react'
import type { Hotel } from '../lib/modelo'

/** Pantalla completa para mostrar al taxista: nombre y dirección en japonés, en letra grande. */
export function TarjetaTaxi({ hotel, alCerrar }: { hotel: Hotel; alCerrar: () => void }) {
  useEffect(() => {
    const alTecla = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar()
    window.addEventListener('keydown', alTecla)
    return () => window.removeEventListener('keydown', alTecla)
  }, [alCerrar])

  return (
    <div className="taxi" role="dialog" aria-modal="true" aria-label="Tarjeta para el taxista">
      <p className="taxi-frase" lang="ja">この住所までお願いします。</p>
      <p className="tenue chico">"Por favor, lléveme a esta dirección."</p>
      <p className="taxi-nombre" lang="ja">{hotel.nombreJa ?? hotel.nombre}</p>
      {hotel.nombreJa && <p className="taxi-romaji">{hotel.nombre}</p>}
      {hotel.direccionJa && <p className="taxi-direccion" lang="ja">{hotel.direccionJa}</p>}
      {hotel.telefono && <p className="taxi-telefono">☎ {hotel.telefono}</p>}
      <button className="boton" onClick={alCerrar}>Cerrar</button>
    </div>
  )
}

// Hooks pequeños compartidos por las pantallas.
import { useEffect, useState, useSyncExternalStore } from 'react'
import { ahora } from './hora'
import { cambiarMarca, CLAVE_MARCAS, leerMarcas, type Marca, type Marcas } from './marcas'
import { alternarHecha, CLAVE_HECHAS, leerHechas } from './hechas'

/** Momento actual (respeta ?ahora=), actualizado cada minuto. */
export function useAhora(): Date {
  const [t, setT] = useState(() => ahora())
  useEffect(() => {
    const id = setInterval(() => setT(ahora()), 60_000)
    return () => clearInterval(id)
  }, [])
  return t
}

// Marcas locales: una sola lectura compartida, avisando a todos los componentes al cambiar.
const EVENTO = 'viaje:marcas'
let cache: { texto: string | null; marcas: Marcas } = { texto: null, marcas: {} }

function instantanea(): Marcas {
  const texto = localStorage.getItem(CLAVE_MARCAS)
  if (texto !== cache.texto) cache = { texto, marcas: leerMarcas(localStorage) }
  return cache.marcas
}

function suscribir(aviso: () => void): () => void {
  const alCambiarOtraPestana = (e: StorageEvent) => e.key === CLAVE_MARCAS && aviso()
  window.addEventListener(EVENTO, aviso)
  window.addEventListener('storage', alCambiarOtraPestana)
  return () => {
    window.removeEventListener(EVENTO, aviso)
    window.removeEventListener('storage', alCambiarOtraPestana)
  }
}

export function useMarcas(): [Marcas, (id: string, cambios: Partial<Omit<Marca, 'actualizado'>>) => void] {
  const marcas = useSyncExternalStore(suscribir, instantanea)
  const cambiar = (id: string, cambios: Partial<Omit<Marca, 'actualizado'>>) => {
    cambiarMarca(localStorage, id, cambios)
    window.dispatchEvent(new Event(EVENTO))
  }
  return [marcas, cambiar]
}

// Actividades hechas: mismo patrón que las marcas.
const EVENTO_HECHAS = 'viaje:hechas'
let cacheHechas: { texto: string | null; ids: Set<string> } = { texto: null, ids: new Set() }

function instantaneaHechas(): Set<string> {
  const texto = localStorage.getItem(CLAVE_HECHAS)
  if (texto !== cacheHechas.texto) cacheHechas = { texto, ids: leerHechas(localStorage) }
  return cacheHechas.ids
}

function suscribirHechas(aviso: () => void): () => void {
  const otra = (e: StorageEvent) => e.key === CLAVE_HECHAS && aviso()
  window.addEventListener(EVENTO_HECHAS, aviso)
  window.addEventListener('storage', otra)
  return () => {
    window.removeEventListener(EVENTO_HECHAS, aviso)
    window.removeEventListener('storage', otra)
  }
}

export function useHechas(): [Set<string>, (id: string) => void] {
  const ids = useSyncExternalStore(suscribirHechas, instantaneaHechas)
  const alternar = (id: string) => {
    alternarHecha(localStorage, id)
    window.dispatchEvent(new Event(EVENTO_HECHAS))
  }
  return [ids, alternar]
}

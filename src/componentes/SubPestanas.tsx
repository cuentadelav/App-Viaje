import { NavLink } from 'react-router-dom'

/** Selector "Reservas | Hoteles" dentro de la pestaña Reservas. */
export function SubPestanas() {
  return (
    <nav className="sub-pestanas" aria-label="Reservas y hoteles">
      <NavLink to="/reservas">🎫 Reservas</NavLink>
      <NavLink to="/hoteles">🏨 Hoteles</NavLink>
    </nav>
  )
}

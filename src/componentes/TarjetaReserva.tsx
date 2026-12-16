import { useState } from 'react'
import type { Reserva } from '../lib/modelo'
import type { Marca } from '../lib/marcas'
import { aunNoAbre, urgencia } from '../lib/urgencia'
import { fechaCorta, fechaHoraCorta, instanteJapon, ZONA_LIMA } from '../lib/hora'
import { dominio } from '../lib/enlaces'
import { ChipUrgencia } from './Urgencia'

interface Props {
  reserva: Reserva
  hoy: string
  ahora: Date
  marca?: Marca
  alCambiar: (cambios: Partial<Omit<Marca, 'actualizado'>>) => void
}

export function TarjetaReserva({ reserva: r, hoy, ahora, marca, alCambiar }: Props) {
  const u = urgencia(r, hoy, marca)
  const [abierta, setAbierta] = useState(false)
  const noAbre = aunNoAbre(r, ahora)
  const confirmadaEnExcel = r.estado === 'confirmado'

  return (
    <article className={`tarjeta reserva u-borde-${u.nivel}`} id={`reserva-${r.id}`}>
      <div className="fila-chips">
        <ChipUrgencia u={u} />
        {r.fechaLimite && u.nivel !== 'hecha' && <span className="tenue chico">límite {fechaCorta(r.fechaLimite)}</span>}
      </div>
      <h2>{r.que}</h2>
      <p className="tenue chico">
        Para el {fechaCorta(r.fechaUso)}
        {r.costo.texto && <> · {r.costo.texto}</>}
      </p>
      {/* Con los detalles abiertos el código ya está en el campo: no lo repetimos arriba para que nada se mueva al guardar. */}
      {marca?.codigo && !abierta && (
        <p className="codigo">
          Código: <strong>{marca.codigo}</strong>
        </p>
      )}
      {r.apertura && u.nivel !== 'hecha' && (
        <p className={noAbre ? 'apertura' : 'apertura tenue chico'}>
          {noAbre ? 'Abre' : 'Abrió'}:{' '}
          {r.apertura.includes('T') ? (
            <>
              <strong>{fechaHoraCorta(instanteJapon(r.apertura))}</strong> Japón · {fechaHoraCorta(instanteJapon(r.apertura), ZONA_LIMA)} Lima
            </>
          ) : (
            <strong>{fechaCorta(r.apertura)}</strong>
          )}
        </p>
      )}

      <div className="acciones">
        {r.enlace && u.nivel !== 'hecha' && (
          <a className="boton" href={r.enlace.url} target="_blank" rel="noopener noreferrer">
            Reservar en {dominio(r.enlace.url)} ↗
          </a>
        )}
        {!confirmadaEnExcel && (
          <button
            className={marca?.hecha ? 'boton secundario' : 'boton claro'}
            aria-pressed={marca?.hecha === true}
            onClick={() => alCambiar({ hecha: !marca?.hecha })}
          >
            {marca?.hecha ? 'Desmarcar' : '✓ Ya la hice'}
          </button>
        )}
      </div>
      {r.enlace && !r.enlace.verificado && u.nivel !== 'hecha' && (
        <p className="tenue chico">Enlace sin comprobar: si no abre, busca la web oficial.</p>
      )}

      <button className="enlace-mas" aria-expanded={abierta} onClick={() => setAbierta(!abierta)}>
        {abierta ? 'Ocultar detalles ▲' : 'Detalles y código ▼'}
      </button>
      {abierta && (
        <div className="detalles">
          {r.donde && <p><strong>Dónde:</strong> {r.donde}</p>}
          <p><strong>Estado en el Excel:</strong> {r.estadoTexto || '—'}</p>
          {r.notaFecha && <p className="tenue">{r.notaFecha}</p>}
          <label className="campo">
            Código de confirmación
            <input
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              defaultValue={marca?.codigo ?? ''}
              onBlur={(e) => alCambiar({ codigo: e.target.value })}
              placeholder="Se guarda solo en este celular"
            />
          </label>
          <label className="campo">
            Nota
            <textarea
              rows={2}
              defaultValue={marca?.nota ?? ''}
              onBlur={(e) => alCambiar({ nota: e.target.value })}
              placeholder="Ej.: pagado con tarjeta, horario elegido…"
            />
          </label>
          <p className="tenue chico">El código y la nota se guardan solo en este celular. No se suben a internet.</p>
        </div>
      )}
    </article>
  )
}

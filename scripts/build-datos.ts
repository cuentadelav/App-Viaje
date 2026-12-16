// npm run datos — Excel (+ datos/*.yaml) → datos/generado/viaje.json y datos/generado/reporte.md
// Sale con error si el reporte tiene errores. No publica nada: para eso, npm run cifrar.
import { mkdirSync, writeFileSync } from 'node:fs'
import { construirViaje, reporteMarkdown } from './lib/construir'
import { buscarExcel, hoyEnJapon, leerConfig } from './lib/config'
import { leerEnriquecimiento } from './lib/enriquecer'
import { leerExcel } from './lib/excel'

const SALIDA = 'datos/generado'

async function main() {
  const config = leerConfig()
  const excel = buscarExcel(config)
  const lectura = await leerExcel(excel)
  const { viaje, reporte } = construirViaje(lectura, {
    titulo: config.titulo,
    hoy: hoyEnJapon(),
    extra: leerEnriquecimiento(),
  })

  mkdirSync(SALIDA, { recursive: true })
  writeFileSync(`${SALIDA}/reporte.md`, reporteMarkdown(reporte), 'utf8')
  writeFileSync(`${SALIDA}/ids-sugeridos.json`, JSON.stringify(reporte.idsSugeridos, null, 1), 'utf8')

  const s = reporte.resumen
  console.log(`Excel: ${excel}`)
  console.log(`Días ${s.dias} · actividades ${s.actividades} (alternativas ${s.alternativas}, traslados ${s.traslados}, comidas ${s.comidas}) · reservas ${s.reservas}`)
  if (viaje) console.log(`Hoteles ${viaje.hoteles.length} · estancias ${viaje.estancias.length} · reservas con enlace ${viaje.reservas.filter((r) => r.enlace).length}`)
  console.log(`Falta completar: ${reporte.faltantes.filter((f) => f.startsWith('Traslado sin')).length} traslados sin tramos`)
  console.log(`Errores ${reporte.errores.length} · avisos ${reporte.avisos.length} · IDs faltantes ${reporte.idsSugeridos.length} · por validar ${reporte.porValidar.length}`)
  for (const e of reporte.errores) console.log(`  ERROR: ${e}`)
  for (const a of reporte.avisos) console.log(`  aviso: ${a}`)
  console.log(`Reporte completo: ${SALIDA}/reporte.md`)

  if (reporte.errores.length || !viaje) {
    console.error('No se generó viaje.json porque hay errores.')
    process.exit(1)
  }
  writeFileSync(`${SALIDA}/viaje.json`, JSON.stringify(viaje, null, 1), 'utf8')
  console.log(`Escrito ${SALIDA}/viaje.json`)
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})

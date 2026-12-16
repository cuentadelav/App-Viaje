// Generador de frases secretas al azar (palabras sin tildes + un número).

// Palabras sin tildes ni ñ (fáciles de escribir en cualquier teclado).
const LISTA = `
abeja abrigo acero agua aguila ala alba alce aldea alga almendra alpaca altar amigo ancla angel anillo antena
apio arana arbol arco arena arpa arroz astro atlas aula avena avion azucar bahia balcon ballena bambu banco
barco barril bastón bosque bota brisa brujula buho burro cabra cacao cactus cafe caja calle cama camello
camino campana canal canela cangrejo canoa caracol carbon carpa carta casa castillo cebra cedro cereza cielo
cisne ciudad clavel cobre cohete colina cometa concha conejo copa coral corona cuerda cueva cuna delfin desierto
diamante disco dragon duna eco eje elefante espejo estrella faro feria flecha flor foca fresa fruta fuego fuente
galleta gato gaviota globo gorila granja grillo guitarra gusano hada halcon harina helado hielo higo hoja hongo
horno huerto huevo iglesia imán isla jardin jarra jirafa joya juego koala lago lampara lana lapiz laurel leche
lechuza leon libro lima limon linterna lirio llama llave lluvia lobo loro luna madera maiz mango manzana mapa
mar mariposa martillo melon mesa miel molino mono montana mora muelle museo naranja nave niebla nieve nido nube
nuez oasis ola oliva oro oso oveja pajaro palma paloma pan panda papel parque pato pera perla piano pino pinta
pirata planeta playa pluma poema pozo prado puente puerto pulpo queso radio rana rayo reloj rio roble roca rosa
rubi salmon selva semilla sol sombrero tambor taza tejado telar tetera tigre tierra tomate torre tortuga trigo
trueno tucan tulipan uva vaca valle vela velero ventana verano viento violin volcan yate yegua yoyo zafiro zorro
abanico ajo arroyo bufanda canguro delta ebano farol gorro hamaca kiwi
`

export const PALABRAS: string[] = [
  ...new Set(
    LISTA.split(/\s+/)
      .filter(Boolean)
      .map((p) => p.normalize('NFD').replace(/\p{M}/gu, '')),
  ),
]

/** Entero al azar en [0, max) sin sesgo, con crypto.getRandomValues. */
export function azar(max: number): number {
  const limite = Math.floor(0x100000000 / max) * max
  const buf = new Uint32Array(1)
  for (;;) {
    crypto.getRandomValues(buf)
    if (buf[0] < limite) return buf[0] % max
  }
}

export function generarFrase(cantidad = 5): string {
  const partes: string[] = []
  for (let i = 0; i < cantidad; i++) partes.push(PALABRAS[azar(PALABRAS.length)])
  partes.push(String(10 + azar(90)))
  return partes.join('-')
}

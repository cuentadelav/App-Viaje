// npm run publicar — genera los datos, los cifra, actualiza el respaldo, revisa la privacidad
// y sube SOLO los archivos cifrados a GitHub (que publica la app sola).
// Ejecútalo tú cuando quieras publicar cambios del Excel: hace commit y push.
import { execFileSync } from 'node:child_process'

const correr = (cmd: string, args: string[]) => execFileSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32' })
const salida = (cmd: string, args: string[]) => execFileSync(cmd, args, { encoding: 'utf8' }).trim()

correr('npm', ['run', 'datos'])
correr('npm', ['run', 'cifrar'])
correr('npm', ['run', 'respaldo'])
correr('git', ['add', 'public/data/viaje.enc', 'respaldo/privado.enc'])
correr('npm', ['run', 'verificar-privacidad'])

const cambios = salida('git', ['diff', '--cached', '--name-only'])
if (!cambios) {
  console.log('No hay cambios en los datos: nada que publicar.')
  process.exit(0)
}
const otros = cambios.split('\n').filter((a) => !['public/data/viaje.enc', 'respaldo/privado.enc'].includes(a))
if (otros.length) {
  console.error(`Hay otros archivos preparados para commit (${otros.join(', ')}). Haz ese commit aparte y vuelve a intentar.`)
  process.exit(1)
}
correr('git', ['commit', '-m', 'Actualizar datos cifrados del viaje'])
correr('git', ['push'])
console.log('Publicado. GitHub actualizará la app en un par de minutos.')

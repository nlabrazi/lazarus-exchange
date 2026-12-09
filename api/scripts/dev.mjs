import { spawn, spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { resolve } from 'node:path'

const apiRoot = resolve(import.meta.dirname, '..')
const tscBin = resolve(apiRoot, 'node_modules/typescript/bin/tsc')
const debugMode = process.argv.includes('--debug')

rmSync(resolve(apiRoot, 'dist'), { recursive: true, force: true })

const initialBuild = spawnSync(process.execPath, [tscBin, '-p', 'tsconfig.build.json'], {
  cwd: apiRoot,
  stdio: 'inherit',
})

if (initialBuild.status !== 0) {
  process.exit(initialBuild.status ?? 1)
}

const compiler = spawn(
  process.execPath,
  [tscBin, '-p', 'tsconfig.build.json', '--watch', '--preserveWatchOutput'],
  { cwd: apiRoot, stdio: 'inherit' },
)

const serverArgs = debugMode
  ? ['--inspect', '--watch', 'dist/main.js']
  : ['--watch', 'dist/main.js']
const server = spawn(process.execPath, serverArgs, {
  cwd: apiRoot,
  stdio: 'inherit',
})

let shuttingDown = false

function shutdown(exitCode = 0) {
  if (shuttingDown) return
  shuttingDown = true
  compiler.kill('SIGTERM')
  server.kill('SIGTERM')
  process.exit(exitCode)
}

process.on('SIGINT', () => shutdown(0))
process.on('SIGTERM', () => shutdown(0))

compiler.on('exit', (code) => {
  if (!shuttingDown) shutdown(code ?? 1)
})

server.on('exit', (code) => {
  if (!shuttingDown) shutdown(code ?? 1)
})

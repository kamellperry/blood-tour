import { programs } from './programs.js'
import { runWasm } from './wasm.js'
import { evaluate } from './compiler.js'
import { download } from './download.js'
import { library, compilerPath } from '../.build/guest.js'

let compiler
let waiting = false
let status

function progress(phase, message) {
  status = { phase, progress: message }
  if (waiting) self.postMessage(status)
}

async function loadCompiler(base) {
  const url = new URL(compilerPath, base)
  progress('download', 'Loading the Blood compiler…')
  const response =
    url.protocol === 'data:'
      ? await fetch(url)
      : await download(url.href, (message) => progress('download', message))
  progress('prepare', 'Starting the Blood compiler…')
  const bytes = response.body.pipeThrough(new DecompressionStream('gzip'))
  try {
    return await WebAssembly.compileStreaming(
      new Response(bytes, { headers: { 'Content-Type': 'application/wasm' } }),
    )
  } catch {
    throw Error('Couldn’t start the Blood compiler. Try again or use the offline edition.')
  }
}

function prepare(base) {
  compiler ??= loadCompiler(base)
    .catch((error) => {
      compiler = undefined
      throw error
    })
    .finally(() => {
      status = undefined
    })
  return compiler
}

self.onmessage = async ({ data: { code, mode, base } }) => {
  if (mode === 'warmup') {
    await prepare(base).catch(() => {})
    return
  }
  try {
    if (mode === 'run' && Object.hasOwn(programs, code)) {
      self.postMessage({ output: runWasm(programs[code]) })
      return
    }
    waiting = true
    if (status) self.postMessage(status)
    const module = await prepare(base)
    self.postMessage({
      phase: 'run',
      progress: mode === 'test' ? 'Running tests…' : 'Compiling your program…',
    })
    const output = evaluate(module, mode, code, library)
    self.postMessage({ output })
  } catch (error) {
    self.postMessage({ error: error.message || 'The Blood compiler returned no result.' })
  } finally {
    waiting = false
  }
}

import { programs } from './programs.js'
import { runWasm } from './wasm.js'
import { evaluate } from './compiler.js'
import { library, compilerPath } from '../.build/guest.js'

let compiler

function downloading(progress) {
  self.postMessage({ phase: 'download', progress })
}

async function download(url) {
  downloading('Downloading the Blood compiler (about 12 MB)…')
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url)
      if (response.ok) return response
      if (response.status < 500) break
    } catch {
      if (!self.navigator.onLine) break
    }
    if (!attempt) downloading('Couldn’t reach the compiler. Retrying…')
  }
  throw Error('Couldn’t download the compiler. Check your connection and try again.')
}

async function loadCompiler(base) {
  const url = new URL(compilerPath, base)
  const embedded = url.protocol === 'data:'
  const response = embedded ? await fetch(url) : await download(url)
  let body = response.body
  if (!embedded) {
    const total = Number(response.headers.get('content-length'))
    let received = 0
    let last = 0
    body = body.pipeThrough(
      new TransformStream({
        transform(chunk, controller) {
          received += chunk.byteLength
          if (performance.now() - last >= 250) {
            last = performance.now()
            const size = total
              ? `${Math.min(100, Math.floor((received * 100) / total))}%`
              : `${(received / 1e6).toFixed(1)} MB`
            downloading('Downloading the Blood compiler… ' + size)
          }
          controller.enqueue(chunk)
        },
        flush() {
          self.postMessage({ phase: 'prepare', progress: 'Starting the Blood compiler…' })
        },
      }),
    )
  }
  const bytes = body.pipeThrough(new DecompressionStream('gzip'))
  try {
    return await WebAssembly.compileStreaming(
      new Response(bytes, { headers: { 'Content-Type': 'application/wasm' } }),
    )
  } catch {
    throw Error('Couldn’t start the Blood compiler. Try again or use the offline edition.')
  }
}

self.onmessage = async ({ data: { code, mode, base } }) => {
  try {
    if (mode === 'run' && Object.hasOwn(programs, code)) {
      self.postMessage({ output: runWasm(programs[code]) })
      return
    }
    compiler ??= await loadCompiler(base)
    self.postMessage({
      phase: 'run',
      progress: mode === 'test' ? 'Running tests…' : 'Compiling your program…',
    })
    const output = evaluate(compiler, mode, code, library)
    self.postMessage({ output })
  } catch (error) {
    self.postMessage({ error: error.message || 'The Blood compiler returned no result.' })
  }
}

import { programs } from './programs.js'
import { runWasm } from './wasm.js'
import { evaluate } from './compiler.js'
import { library, compilerPath } from '../.build/guest.js'

let compiler

async function loadCompiler(base) {
  self.postMessage({ progress: 'Loading the Blood compiler…' })
  const response = await fetch(new URL(compilerPath, base))
  if (!response.ok) throw Error('Could not load the Blood compiler. Reload the page and retry.')
  const bytes = response.body.pipeThrough(new DecompressionStream('gzip'))
  return WebAssembly.compileStreaming(
    new Response(bytes, {
      headers: { 'Content-Type': 'application/wasm' },
    }),
  )
}

self.onmessage = async ({ data: { code, mode, base } }) => {
  try {
    if (mode === 'run' && Object.hasOwn(programs, code)) {
      self.postMessage({ output: runWasm(programs[code]) })
      return
    }
    compiler ??= await loadCompiler(base)
    self.postMessage({ progress: mode === 'test' ? 'Running tests…' : 'Compiling your edit…' })
    const output = evaluate(compiler, mode === 'play' ? 'run' : mode, code, library)
    self.postMessage({ output })
  } catch (error) {
    self.postMessage({ error: error.message || 'Could not run this program.' })
  }
}

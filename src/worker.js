import { programs } from './programs.js'
import { interpret } from './interpreter.js'
import { runWasm } from './wasm.js'

self.onmessage = ({ data: { code, mode } }) => {
  try {
    const original = mode === 'run' && Object.hasOwn(programs, code)
    const output = original ? runWasm(programs[code]) : interpret(code, mode)
    self.postMessage({ output })
  } catch (error) {
    self.postMessage({ error: error.message || 'This example uses syntax outside the tour.' })
  }
}

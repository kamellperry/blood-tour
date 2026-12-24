import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { runWasm } from '../src/wasm.js'
import { lessons } from '../src/lessons.js'

const wasm = new WebAssembly.Module(readFileSync('blood.wasm'))
console.log(WebAssembly.Module.imports(wasm).map(i => i.name).join(", "))
const entry = readFileSync('compiler/entry.blood', 'utf8')
const libs = readdirSync('compiler/lib').sort().map(file => readFileSync('compiler/lib/' + file, 'utf8'))
const evaluate = (...parts) => runWasm(wasm, parts.join('\0'))

for (const [expression, expected] of [['20 + 22', 'ok 42'], ['6 * 7 + 1', 'ok 43'], ['true', /^error .*type/i]]) {
  const result = evaluate('tour.entry', 'namespace tour; pub fn entry() -> u64 { ' + expression + ' }')
  console.log(expression, result)
  if (typeof expected === 'string') assert.equal(result, expected)
  else assert.match(result, expected)
}
let failures = 0
for (const { title, code, output } of lessons) {
  const result = evaluate('tour.tour_browser_entry', code + '\n' + entry, ...libs)
  console.log(title, result)
  if (result !== 'ok ' + output) failures++
}
assert.equal(failures, 0)

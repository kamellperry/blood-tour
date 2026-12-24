import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runWasm } from '../src/wasm.js'

const wasm = readFileSync('blood.wasm').toString('base64')
for (const [expression, expected] of [['20 + 22', 'result 42'], ['6 * 7 + 1', 'result 43'], ['true', /^check /]]) {
  const result = runWasm(wasm, 'namespace tour; pub fn entry() -> u64 { ' + expression + ' }')
  console.log(expression, result)
  if (typeof expected === 'string') assert.equal(result, expected)
  else assert.match(result, expected)
}

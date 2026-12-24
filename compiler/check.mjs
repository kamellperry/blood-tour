import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { evaluate } from '../src/compiler.js'
import { lessons } from '../src/lessons.js'

const wasm = new WebAssembly.Module(readFileSync(process.argv[2] || 'blood.wasm'))
const entry = readFileSync('compiler/entry.blood', 'utf8')
const libs = readdirSync('compiler/lib').sort().map(file => readFileSync('compiler/lib/' + file, 'utf8'))
const run = code => evaluate(wasm, 'tour.tour_browser_entry', code + '\n' + entry, libs)
const test = code => evaluate(wasm, 'test', code, libs)
const number = expression => evaluate(wasm, 'tour.entry',
  'namespace tour; pub fn entry() -> u64 { ' + expression + ' }', [])

assert.equal(number('20 + 22'), '42')
assert.equal(number('6 * 7 + 1'), '43')
assert.throws(() => number('true'), /type|u64|bool/i)
let failures = 0
for (const { title, code, output } of lessons) {
  try {
    assert.equal(run(code + '\n// edited'), output)
    if (code.includes('test "')) assert.match(test(code), /✓/)
    console.log('Passed', title)
  } catch (error) {
    console.error(title, error.message)
    failures++
  }
}
assert.equal(failures, 0)
assert.equal(run(lessons[0].code.replace('hello from tour', 'Hello, 世界')), 'Hello, 世界')
assert.equal(run(lessons[2].code.replace('= 12', '= 35')), '40 records')
assert.throws(() => run(lessons[16].code.replace('move copy', 'move title')), /mov|consum/i)
assert.throws(() => run(lessons[0].code.replace('greet()', 'greet(')), /syntax|expected/i)
assert.throws(() => test(lessons[10].code.replace('* 60', '* 61')), /assert/i)

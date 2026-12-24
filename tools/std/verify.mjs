import { referenceLibrary } from './library.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { examples } from '../../src/std/examples.js'
import { evaluate } from '../../src/compiler.js'
import catalog from '../../src/std/catalog.json'

const cwd = resolve('.build/std-examples')
mkdirSync(cwd, { recursive: true })
await Bun.write(cwd + '/package.blood', 'Package { name: "tour" }\n')
const body = []
const tests = []
for (const [id, { source }] of examples) {
  assert(source.startsWith('namespace tour\n\n'))
  if (id.startsWith('std.'))
    assert(
      catalog.entries[id] || Object.keys(catalog.entries).some((key) => key.startsWith(id + '.')),
      id,
    )
  body.push('// ' + id + '\n' + source.slice('namespace tour\n\n'.length))
  if (source.includes('test "')) tests.push(id)
}
await Bun.write(cwd + '/examples.blood', 'namespace tour\n\n' + body.join('\n\n') + '\n')
function blood(...args) {
  const run = Bun.spawnSync([process.env.BLOOD_BIN || 'blood', ...args], {
    cwd,
    env: { ...process.env, BLOOD_NO_VERDICT_CACHE: '1' },
  })
  if (run.exitCode) {
    console.error(run.stdout.toString(), run.stderr.toString())
    process.exit(run.exitCode)
  }
  return run.stdout.toString()
}
assert(blood('--version').startsWith('blood ' + catalog.version + ' '))
console.log(blood('check', '--all-errors'))
const result = blood('test', '--json')
const report = JSON.parse(result)
assert.equal(report.passed, tests.length)
assert.equal(report.executed, tests.length)
console.log(report.passed, 'Blood examples passed')
if (process.argv.includes('--isolated')) {
  // A file that passes in a combined suite could still depend on a helper from another example.
  const failures = []
  for (const [id, { source }] of examples) {
    await Bun.write(cwd + '/examples.blood', source + '\n')
    const test = source.includes('test "')
    const run = Bun.spawnSync(
      [process.env.BLOOD_BIN || 'blood', test ? 'test' : 'check', '--json'],
      { cwd },
    )
    if (run.exitCode || (test && JSON.parse(run.stdout.toString()).passed !== 1)) {
      console.error(id, run.stderr.toString(), run.stdout.toString().slice(-700))
      failures.push(id)
    }
  }
  assert.deepEqual(failures, [])
  console.log(examples.size, 'files checked individually')
}
if (process.argv.includes('--native')) process.exit(0)

const wasm = new WebAssembly.Module(readFileSync(process.env.BLOOD_WASM || 'blood.wasm'))
const library = referenceLibrary(
  readdirSync('compiler/lib')
    .sort()
    .map((name) => readFileSync('compiler/lib/' + name, 'utf8')),
)
const supported = []
for (const id of tests) {
  const { source } = examples.get(id)
  try {
    const output = evaluate(wasm, 'test', source, library)
    if (output.includes('✓')) supported.push(id)
  } catch (err) {
    if (process.argv.includes('--verbose')) console.log(id, err.message.slice(0, 140))
  }
}
console.log(
  tests.length,
  'tests,',
  examples.size - tests.length,
  'helpers checked,',
  supported.length,
  'browser examples',
)
const file = 'src/std/browser.json'
if (process.argv.includes('--refresh'))
  await Bun.write(file, JSON.stringify(supported.sort(), null, 2) + '\n')
else assert.deepEqual(supported.sort(), await Bun.file(file).json())

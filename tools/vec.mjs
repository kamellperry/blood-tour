import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const cwd = resolve('.build/vec-check')
mkdirSync(cwd, { recursive: true })
await Bun.write(cwd + '/package.blood', 'Package { name: "examples" }\n')
await Bun.write(cwd + '/examples.blood', 'namespace examples\n')
function blood(...args) {
  const { stdout, stderr, exitCode } = Bun.spawnSync([process.env.BLOOD_BIN || 'blood', ...args], {
    cwd,
  })
  if (exitCode) throw Error(stderr.toString() + stdout.toString())
  return stdout.toString()
}
assert.match(blood('--version'), /^blood 0\.0\.23 /)
const { sigs } = JSON.parse(blood('map', 'std.Vec.*', '--sig', '--json'))
const methods = {}
for (const { visibility, name, sig, file } of sigs) {
  if (visibility !== 'pub' || !name.startsWith('std.Vec.')) continue
  // This release prints the body after copy_within's requires clause.
  const signature = sig.split(' { if count >')[0]
  methods[name.slice(8)] = [signature, file]
}
const path = 'src/vec-signatures.json'
if (process.argv.includes('--refresh')) {
  await Bun.write(path, JSON.stringify(methods, null, 2) + '\n')
  console.log(Object.keys(methods).length, 'signatures on Blood 0.0.23')
} else {
  assert.deepEqual(methods, await Bun.file(path).json())
  const { vectors } = await import('../src/vec.js')
  assert.deepEqual(Object.keys(methods).sort(), vectors.map((m) => m.name).sort())
  const source = vectors.map((m) => m.source).join('\n\n')
  await Bun.write(cwd + '/examples.blood', 'namespace examples\n\n' + source + '\n')
  console.log(blood('check', '--all-errors'))
  console.log(blood('test'))
}

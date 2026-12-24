// Rebuild from the compiler. Set BLOOD_SOURCE to the matching release tree for line links.
import { locate } from './source.mjs'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'

const cwd = resolve('.build/std-catalog')
mkdirSync(cwd, { recursive: true })
await Bun.write(cwd + '/package.blood', 'Package { name: "catalog" }\n')
await Bun.write(cwd + '/catalog.blood', 'namespace catalog\n')

function blood(...args) {
  const run = Bun.spawnSync([process.env.BLOOD_BIN || 'blood', ...args], { cwd })
  if (run.exitCode) throw Error(run.stderr.toString() + run.stdout.toString().slice(-600))
  return run.stdout.toString()
}
const version = '0.0.22'
assert(blood('--version').startsWith('blood ' + version + ' '))
const { sigs, skipped } = JSON.parse(blood('map', 'std.*', '--docs', '--limit', '100000', '--json'))
assert.equal(skipped, 0)
const api = new Map(
  sigs
    .filter((s) => s.visibility === 'pub' && s.kind !== 'impl')
    .map(({ name, kind, file }) => [name, { kind, file }]),
)

function* show(names, ...options) {
  for (let i = 0; i < names.length; i += 100) {
    const batch = names.slice(i, i + 100)
    const data = JSON.parse(blood('show', ...batch, ...options, '--json'))
    const entries = data.items ?? [data]
    assert.deepEqual(entries.map((e) => e.name).sort(), [...batch].sort())
    yield* entries
  }
}

// Services and traits appear once in map. Their public functions have individual show records.
const containers = [...api.keys()].filter((name) =>
  ['service', 'trait'].includes(api.get(name).kind),
)
for (const { name, text } of show(containers)) {
  for (const [, method] of text.matchAll(/^    (?:pub )?fn (\w+)\b/gm)) {
    const path = name + '.' + method
    if (!api.has(path)) api.set(path, { kind: 'fn', file: api.get(name).file })
  }
}
for (const { name, sig, doc, member_docs, text } of show([...api.keys()], '--docs')) {
  const row = api.get(name)
  // In 0.0.22 both copy_within signatures include the body after the precondition.
  row.sig = name.endsWith('.copy_within') ? sig.split(' { if ')[0] : sig
  if (doc) row.doc = doc
  if (['enum', 'struct'].includes(row.kind)) {
    const members = member_docs.filter((m) => !text.includes('\n  priv ' + m.name + ':'))
    if (members.length) row.members = members.map(({ name, ty, doc }) => [name, ty ?? '', doc])
  }
}
const constants = [...api.keys()].filter((id) => api.get(id).kind === 'const')
for (const { name, text } of show(constants)) {
  const literal = text.match(
    /\bconst\s+[\w.]+\s*:\s*\w+\s*=\s*(-?[\w.]+|"(?:\\.|[^"\\])*")\s*;?\s*$/,
  )
  if (literal) api.get(name).value = literal[1]
}
const entries = Object.fromEntries([...api.keys()].sort().map((name) => [name, api.get(name)]))
const source = process.env.BLOOD_SOURCE
if (source) assert.equal(locate(source, entries), api.size)
const result = { version, entries }
const path = 'src/std/catalog.json'
if (process.argv.includes('--refresh')) {
  assert(source, 'Set BLOOD_SOURCE to the matching Blood source tree to preserve line links.')
  await Bun.write(path, JSON.stringify(result, null, 2) + '\n')
} else {
  const existing = await Bun.file(path).json()
  if (!source) for (const entry of Object.values(existing.entries)) delete entry.line
  assert.deepEqual(result, existing)
}
console.log(
  'Blood',
  version,
  api.size,
  'public entries,',
  Object.values(entries).filter((e) => e.doc).length,
  'with source comments',
)

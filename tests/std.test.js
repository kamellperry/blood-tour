import { test, expect } from 'bun:test'
import {
  all,
  count,
  common,
  resolve,
  search,
  sourceLink,
  topics,
  version,
} from '../src/std/model.js'
import { examples } from '../src/std/examples.js'
import { explain } from '../src/std/signature.js'
import { detail, directory, home } from '../src/std/render.js'
import runnable from '../src/std/browser.json'

test('a task, a spelling from another language and a precise name find the intended item', () => {
  for (const [term, key] of [
    ...common,
    ['How do I read a file?', 'sys.Fs.read_text'],
    ['convert a u8 to an i32', 'u8.to_i32'],
    ['how do I add to a vector?', 'Vec.push'],
    ['get bytes from a string', 'bytes.of_str'],
    ['get the length of a string', 'text.len'],
    ['read a file as bytes', 'sys.Fs.read'],
    ['string to bytes', 'bytes.of_str'],
    ['bytes to string', 'bytes.to_str'],
    ['std::Vec::push()', 'Vec.push'],
    ['std.Vec.push', 'Vec.push'],
    ['Vec<T>', 'Vec'],
    ['str.len', 'text.len'],
    ['read a file', 'sys.Fs.read_text'],
    ['convert u8 to i32', 'u8.to_i32'],
    ['convert i32 to u8', 'i32.to_u8'],
    ['?Discard', 'Discard'],
    ['[]', 'slice'],
    ['[u8; 4]', 'array'],
    ['()', 'unit'],
    ['?', 'failures'],
    ['///', 'documentation'],
    ['JSON', 'json'],
    ['Json', 'Json'],
  ])
    expect(search(term)[0]?.id, term).toBe(resolve(key).id)
  expect(search('unknown_type_0001')).toHaveLength(0)
})

test('all public declarations have signatures and a link to the pinned release', () => {
  const rows = directory('all')[2]
  expect(rows).toHaveLength(count)
  expect(resolve('Vec.push').line).toBe(237)
  expect(resolve('sys.Fs.read_text').kind).toBe('fn')
  expect(resolve('Default.default').kind).toBe('fn')
  expect(resolve('Option').members.map(([name]) => name)).toEqual(['None', 'Some'])
  expect(resolve('Map').members).toBeUndefined()
  for (const row of rows) {
    expect(row.sig, row.id).toBeTruthy()
    expect(row.line, row.id).toBeGreaterThan(0)
    expect(sourceLink(row)).toBe(
      'https://github.com/anomalyco/blood/blob/v' + version + '/' + row.file + '#L' + row.line,
    )
    if (row.kind === 'fn') expect(explain(row).length, row.id).toBeGreaterThan(0)
  }
})

test('the signature reader respects nested types, closures, escaped names and failures', () => {
  const fields = (id) => explain(resolve(id)).map(([field]) => field)
  expect(fields('Map.lookup')).toContain('m: std.Map<K, V>')
  expect(fields('Vec.fold')).toContain('f: |U, T| -> U from { f }')
  expect(fields('Vec.push')).toEqual(['mut v: std.Vec<T>', 'move x: T', '→ ()', 'T: ?Discard'])
  expect(fields('sys.Fs.rename')).toContain('r#from: str')
  expect(fields('sys.Fs.read_text')).toContain('fails { IoError, std.Malformed }')
  expect(fields('rand.Rng.below')).toContain('requires n > 0')
})

test('all routes, examples, related entries and generated links resolve', () => {
  const routes = new Set([
    'std',
    'about',
    'modules',
    'examples',
    'all',
    'types',
    ...topics.map(([id]) => 'topic/' + id),
  ])
  for (const id of routes) {
    if (['std', 'about'].includes(id)) continue
    const entries = directory(id)[2]
    expect(entries.length, id).toBeGreaterThan(0)
    for (const item of entries) expect(item?.id, id).toBeTruthy()
  }
  for (const id of runnable) {
    expect(examples.get(id)?.source, id).toContain('test "')
    expect(resolve(id).runnable, id).toBe(true)
  }
  for (const [id, example] of examples) {
    expect(resolve(id).example, id).toBe(example)
    for (const key of example.see) expect(resolve(key)?.id, id + ' → ' + key).toBeTruthy()
  }
  function check(html, id) {
    expect(html, id).not.toContain('<script')
    expect(html, id).not.toContain('>undefined<')
    for (const [, key] of html.matchAll(/href="#([^"]+)"/g)) {
      if (routes.has(key) || key.startsWith('search/')) continue
      expect(resolve(key)?.id, id + ' → ' + key).toBeTruthy()
    }
  }
  check(home(), 'home')
  for (const item of all) check(detail(item), item.id)
})

test('comments and handwritten examples are rendered as text', () => {
  const original = resolve('Vec.push')
  const malicious = '<script>alert("x")</script>'
  const html = detail({
    ...original,
    doc: malicious,
    intro: malicious,
    example: { ...original.example, source: malicious },
  })
  expect(html).not.toContain('<script')
  expect(html).toContain('&lt;script&gt;')
})

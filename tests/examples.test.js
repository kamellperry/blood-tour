import { test, expect } from 'bun:test'
import { lessons } from '../src/lessons.js'
import { programs } from '../src/programs.js'
import { runWasm } from '../src/wasm.js'
import { evaluate } from '../src/compiler.js'
import { readFileSync, readdirSync } from 'node:fs'

const wasm = new WebAssembly.Module(readFileSync(process.env.BLOOD_WASM || 'blood.wasm'))
const libs = readdirSync('compiler/lib')
  .sort()
  .map((file) => readFileSync('compiler/lib/' + file, 'utf8'))
function run(code, mode = 'run') {
  return evaluate(wasm, mode, code, libs)
}

for (const lesson of lessons) {
  test(lesson.title, () => {
    expect(runWasm(programs[lesson.code])).toBe(lesson.output)
    expect(run(lesson.code + '\n// edited')).toBe(lesson.output)
    if (lesson.code.includes('test "')) expect(run(lesson.code, 'test')).toContain('✓')
  })
}
function example(slug) {
  return lessons.find((p) => p.slug === slug).code
}
test('edits change output', () => {
  const code = example('variables-and-numbers').replace(
    'stock += delivery',
    'stock += delivery\n stock -= 3',
  )
  expect(run(code)).toBe('14 records')
  expect(run(example('strings-and-interpolation').replace('* copies', '* copies + 4'))).toContain(
    '$22',
  )
  expect(run(example('hello-blood').replace('Hello, world!', 'Welcome to Side B!\\n9 to 5'))).toBe(
    'Welcome to Side B!\n9 to 5',
  )
  expect(
    run(
      example('counting-with-ranges')
        .replace('1..=count', '0..count')
        .replace('$track', '${track+1}'),
    ),
  ).toBe('Track 1\nTrack 2\nTrack 3\nTrack 4')
})
test('errors point back to the edited program', () => {
  expect(() => run(example('moving-a-string').replace('move copy', 'move title'))).toThrow(
    /mov|consum/i,
  )
  expect(() => run(example('borrowing-a-queue').replace('mut songs', 'songs'))).toThrow('mut')
  expect(() =>
    run(example('one-state-at-a-time').replace('Stopped', 'Paused { track: u64 }\n Stopped')),
  ).toThrow(/exhaust|Paused|arm/i)
  expect(() => run(example('writing-your-first-test').replace('* 60', '* 61'), 'test')).toThrow(
    /assert/i,
  )
  expect(() => run(example('test-the-promise').replace('full + 1', 'full'), 'test')).toThrow(
    /assert/i,
  )
  expect(() =>
    run(
      'namespace tour\npub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } { missing() }',
    ),
  ).toThrow(/missing|unresolved|unknown/i)
  expect(() =>
    run(
      'namespace tour\npub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } { while true {} }',
    ),
  ).toThrow(/step|budget/i)
})
test('follow-up exercises', () => {
  expect(
    run(example('protect-a-rule-with-a-constructor').replace('min(n, 100)', 'clamp(n, 10, 90)')),
  ).toBe('90%')
  expect(run(example('choose-who-sets-the-default').replace('oops', '18446744073709551616'))).toBe(
    'Page 12, accepted false',
  )
  expect(run(example('choose-who-sets-the-default').replace('oops', ' 0 '))).toBe(
    'Page 0, accepted true',
  )
  expect(run(example('name-the-unit-you-count').replace('caf\\u{e9}', 'cafe\\u{301}'))).toBe(
    '6 bytes, 5 scalars',
  )
  expect(run(example('looking-up-an-item').replace('= 2', '= 1'))).toBe('Playing Nightfall')
  expect(
    run(
      example('an-in-memory-filesystem').replace(
        'std.sys.write_text',
        'std.sys.Stdio.write_out("${playlist()}\\n")?\n std.sys.write_text',
      ),
    ),
  ).toBe('empty\nOrbit')
})

test('compiler checks return types and runs an arbitrary entry', () => {
  const number = (expression) =>
    evaluate(wasm, 'tour.entry', 'namespace tour; pub fn entry() -> u64 { ' + expression + ' }', [])
  expect(number('20 + 22')).toBe('42')
  expect(number('6 * 7 + 1')).toBe('43')
  expect(() => number('true')).toThrow(/type|u64|bool/i)
})

test('invalid source cannot become a library input', () => {
  expect(() => run('namespace tour\0namespace std', 'test')).toThrow('NUL')
  expect(() => run('x'.repeat(65537), 'test')).toThrow('64 KiB')
})

test('main is resolved by Blood, including single-line sources', () => {
  expect(run('namespace tour; pub fn main() -> u8 { 42 }')).toBe('42')
  expect(() => run('namespace tour; pub fn main() -> u8 { true }')).toThrow(/type_mismatch/)
  expect(() => run('namespace tour\npub fn main() { missing() }')).toThrow('main.blood:2:17')
  expect(() => run(lessons[0].code.slice(0, -3))).toThrow(/unclosed/)
})

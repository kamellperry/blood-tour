import { test, expect } from 'bun:test'
import { lessons } from '../src/lessons.js'
import { methodPages } from '../src/reference.js'
import { compilerVersion, programs } from '../src/programs.js'
import catalog from '../src/std/catalog.json'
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

test('precompiled lessons match the standard library release', () => {
  expect(compilerVersion).toBe(catalog.version)
  expect(Object.keys(programs).length).toBe(lessons.length)
})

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
  expect(run(example('variables-and-numbers').replace('= 10', '= 14'))).toBe('Start 14, left 13')
  expect(run(example('strings-and-interpolation').replace('= 65', '= 121'))).toBe(
    'Time left: 2m 1s',
  )
  expect(run(example('hello-blood').replace('Hello, world!', 'Hello,\\nworld!'))).toBe(
    'Hello,\nworld!',
  )
  expect(run(example('counting-with-ranges').replace('0..3', '1..=3'))).toBe('1 |\n2 ||\n3 |||')
})

test('add a second test, see it fail, and repair the function in the browser', () => {
  const p = lessons.find((p) => p.slug === 'writing-your-first-test')
  const [test, fix, boundary] = p.sections
    .flat()
    .filter((b) => b.lines)
    .map((b) => b.lines.join('\n'))
  expect(run(p.code, 'test')).toContain('✓ less than a minute')
  const failing = p.code + '\n' + test
  expect(() => run(failing, 'test')).toThrow(/two full minutes/)
  const fixed = failing.replace(/priv fn duration[^]*?\n}/, fix)
  expect(run(fixed, 'test')).toContain('✓ two full minutes')
  expect(run(fixed)).toBe('2m 5s')
  const offByOne = fixed.replace('seconds / 60', 'seconds / 61')
  expect(run(offByOne, 'test')).toContain('✓ two full minutes')
  expect(() => run(offByOne + '\n' + boundary, 'test')).toThrow(/exactly one minute/)
  expect(run(fixed + '\n' + boundary, 'test')).toContain('✓ exactly one minute')
})

test('errors point back to the edited program', () => {
  expect(() => run(example('moving-a-string').replace('move copy', 'move header'))).toThrow(
    'use_after_move',
  )
  expect(() =>
    run(example('borrowing-a-queue').replace('extend(mut jobs,', 'extend(jobs,')),
  ).toThrow('convention_mismatch')
  const preview = example('borrow-for-a-preview').replace(
    'let level = first_word(line)',
    'let level = first_word(line)\n        logs.push("wait")',
  )
  expect(() => run(preview)).toThrow('live_view')
  expect(() =>
    run(example('one-state-at-a-time').replace('    Done', '    Stopped\n    Done')),
  ).toThrow(/exhaust|Stopped|arm/i)
  expect(() => run(example('test-the-promise').replace('full + 1', 'full'), 'test')).toThrow(
    /assert/i,
  )
  expect(() => run('namespace tour\npub fn main() { missing() }')).toThrow(
    /missing|unresolved|unknown/i,
  )
  expect(() => run('namespace tour\npub fn main() { while true {} }')).toThrow(/step|budget/i)
})

test('boundaries in the chapter experiments', () => {
  const parse = example('choose-who-sets-the-default')
  expect(run(parse.replace('12s', '18446744073709551616'))).toBe('Number too large')
  expect(run(parse.replace('12s', ' 0 '))).toBe('Starting a 0s timer')
  expect(run(example('name-the-unit-you-count').replace('boundary(4)', 'boundary(5)'))).toContain(
    'Prefix: café',
  )
  expect(run(example('looking-up-an-item').replace('= [0, 60]', '= []'))).toBe('No saved times')
  expect(run(example('growing-a-vector').replace('[10, 20]', '[]'))).toBe('Count: 1\n45s')
  expect(
    run(
      example('an-in-memory-filesystem').replace(
        '        std.sys.write_text("preset.txt", "90")?',
        '',
      ),
    ),
  ).toBe('Saved: unavailable')
})

test('each reference example offered in the playground runs in isolation', () => {
  for (const page of methodPages.filter((p) => p.code)) {
    expect(run(page.code, 'test'), page.slug).toBe('✓ ' + page.title)
  }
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

test('text helpers and the filesystem agree about valid UTF-8', () => {
  const code = example('an-in-memory-filesystem')
  expect(() => run(code.replace('std.sys.write_text', 'std.sys.Fs.write_text'))).toThrow(
    /write_text/,
  )
  expect(
    run(
      code.replace(
        'std.sys.write_text("preset.txt", "90")',
        'std.sys.Fs.write("preset.txt", [255])',
      ),
    ),
  ).toBe('Saved: unavailable')
  expect(
    run(
      `namespace tour
test "text files" {
    provide { std.sys.MemFs } {
        assert (try std.sys.write_text("p", "café 🌊")) is .Ok(_)
        assert (std.sys.Fs.read_text("p") ?? "") == "café 🌊"
        assert (try std.sys.Fs.write("p", [192, 128])) is .Ok(_)
        let malformed = try {
            let _ = std.sys.Fs.read_text("p")?
            false
        } catch {
            std.Malformed { at } => at == 0,
            std.sys.IoError { .. } => false,
        }
        assert malformed
    }
}`,
      'test',
    ),
  ).toBe('✓ text files')
})

test('splitting a preset handles blank fields and Windows line endings', () => {
  const code = example('split-text').replace(
    'short=30\\nlong=60\\n',
    'short=\\r\\nbad\\nlong = 60\\n',
  )
  expect(run(code)).toBe('short: s\nBad line: bad\nlong: 60s')
  expect(
    run(
      `namespace tour
test "fields" {
    let line = "#one,,three,"
    assert line.starts_with("#")
    assert line.ends_with(",")
    assert line.contains("three")
    let fields = line.split(",")
    assert fields[1].is_empty()
    assert std.text.join(fields, ",") == line
    assert line.split("").len() == 1
    assert "".lines().is_empty()
}`,
      'test',
    ),
  ).toBe('✓ fields')
})

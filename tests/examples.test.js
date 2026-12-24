import { test, expect } from 'bun:test'
import { lessons } from '../src/lessons.js'
import { programs } from '../src/programs.js'
import { runWasm } from '../src/wasm.js'
import { interpret } from '../src/interpreter.js'

for (const lesson of lessons) {
  test(lesson.title, () => {
    expect(runWasm(programs[lesson.code])).toBe(lesson.output)
    expect(interpret(lesson.code + '\n// edited')).toBe(lesson.output)
    if (lesson.code.includes('test "')) expect(interpret(lesson.code, 'test')).toContain('✓')
  })
}
function example(title) {
  return lessons.find((p) => p.title === title).code
}
test('edits change output', () => {
  const code = example('Variables and numbers').replace(
    'stock += delivery',
    'stock += delivery\n stock -= 3',
  )
  expect(interpret(code)).toBe('14 records')
  expect(
    interpret(example('Strings and interpolation').replace('* copies', '* copies + 4')),
  ).toContain('$22')
  expect(interpret(example('Hello, Blood').replace('Side A!', 'Side B!\\n9 to 5'))).toBe(
    'Welcome to Side B!\n9 to 5',
  )
  expect(
    interpret(
      example('Counting with ranges')
        .replace('1..=count', '0..count')
        .replace('$track', '${track+1}'),
    ),
  ).toBe('Track 1\nTrack 2\nTrack 3\nTrack 4')
})
test('errors point back to the edited program', () => {
  expect(() => interpret(example('Moving a string').replace('move copy', 'move title'))).toThrow(
    'moved',
  )
  expect(() => interpret(example('Borrowing a queue').replace('mut songs', 'songs'))).toThrow('mut')
  expect(() =>
    interpret(example('One state at a time').replace('Stopped', 'Paused { track: u64 }\n Stopped')),
  ).toThrow('.Paused')
  expect(() =>
    interpret(example('Writing your first test').replace('* 60', '* 61'), 'test'),
  ).toThrow('Assertion failed')
  expect(() => interpret(example('Test the promise').replace('full + 1', 'full'), 'test')).toThrow(
    'n = 1',
  )
  expect(() => interpret('namespace tour\npub fn main() { missing() }')).toThrow('main.blood:2:17')
  expect(() => interpret('namespace tour\npub fn main() { while true {} }')).toThrow('Step limit')
})
test('follow-up exercises', () => {
  expect(
    interpret(
      example('Protect a rule with a constructor').replace('min(n, 100)', 'clamp(n, 10, 90)'),
    ),
  ).toBe('90%')
  expect(
    interpret(example('Choose who sets the default').replace('oops', '18446744073709551616')),
  ).toBe('Page 12, accepted false')
  expect(interpret(example('Choose who sets the default').replace('oops', ' 0 '))).toBe(
    'Page 0, accepted true',
  )
  expect(interpret(example('Name the unit you count').replace('caf\\u{e9}', 'cafe\\u{301}'))).toBe(
    '6 bytes, 5 scalars',
  )
  expect(interpret(example('Looking up an item').replace('= 2', '= 1'))).toBe('Playing Nightfall')
  expect(
    interpret(
      example('An in-memory filesystem').replace(
        'std.sys.write_text',
        'std.sys.Stdio.write_out("${playlist()}\\n")?\n std.sys.write_text',
      ),
    ),
  ).toBe('empty\nOrbit')
})

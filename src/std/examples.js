import { json } from './json.js'
import { vectors } from '../vec.js'
import { collections } from './collections.js'
import { text } from './text.js'
import { numbers } from './numbers.js'
import { systems } from './systems.js'

// Each example is a complete Blood file. Copy, download and the verifier use the same string.
export const examples = new Map()

function add(name, intro, body, { notes = '', keys = '', see = '', group, before = '' } = {}) {
  const id = name.startsWith('@') ? name.slice(1) : 'std.' + name
  if (examples.has(id)) throw Error('Duplicate example for ' + id)
  const code =
    body.startsWith('pub fn ') || body.startsWith('test "')
      ? body
      : 'test "use ' +
        name.replace(/^@/, '') +
        '" {\n' +
        body
          .split('\n')
          .map((line) => (line ? '    ' + line : ''))
          .join('\n') +
        '\n}'
  const source = 'namespace tour\n\n' + (before ? before + '\n\n' : '') + code
  examples.set(id, { intro, source, notes, keys, see: see.split(' ').filter(Boolean), group })
}

const vectorNotes = {
  push: {
    keys: 'append add element insert end grow list array push back',
    notes:
      'Read `mut v` as permission to change the vector. In a call like `times.push(45)`, Blood supplies that permission for the receiver. The second argument, `move x`, becomes part of the vector. A number can be copied. To hand over a named string, write `names.push(move name)`.\n\nThe function returns `()`. Keep using `times` after the call. Assigning the result back to `times` would be a type error.',
    see: 'Vec.pop Vec.insert Vec.append_copy Vec.len ownership',
  },
  pop: { keys: 'remove last element stack', see: 'Vec.try_pop Vec.remove Option' },
  new: { keys: 'create initialize empty list', see: 'Vec.with_capacity Vec.filled Vec.push' },
  get: { keys: 'look up item index safely', see: 'Vec.get_view Vec.get_cloned NotFound' },
  slice: { keys: 'subarray copy range', see: 'Vec.view_range Vec.view_of slice' },
  push_bytes: { keys: 'append byte buffer', see: 'Vec.push_byte Vec.push_str bytes.of_str' },
  map: { keys: 'transform each element', see: 'Vec.filter Vec.fold Vec.from_fn' },
  len: { keys: 'length count size', see: 'Vec.cap Vec.is_empty slice.len' },
  view_of: { keys: 'borrow as slice reference', see: 'slice Vec.view_of_mut ownership' },
}
for (const v of vectors) {
  const source =
    v.name === 'push'
      ? v.source.replace(
          '    times.push(45)',
          '    // The new value goes after 20, at index 2.\n    times.push(45)',
        )
      : v.source
  add('Vec.' + v.name, v.description, source, { group: v.group, ...vectorNotes[v.name] })
}
collections(add)
text(add)
numbers(add)
systems(add)

json(add)

add(
  '@reading',
  'Each example is a complete Blood file. The assertions show the expected result. Change one to see the compiler report a failure.',
  `test "a ticket has two halves" {
    // The suffix gives the number a concrete type.
    let tickets = 3u64
    let halves = tickets * 2

    // Change 6 to 7 and run the test again.
    assert halves == 6
}`,
  {
    keys: 'why tests how read example namespace tour assert run download syntax getting started',
    notes:
      '`namespace tour` tells Blood where the names in this file belong. The examples use a small package called `tour` so they can run independently of your own project.\n\nThe string after `test` names the check. Blood runs the statements between its braces. `let` gives a value a name. The `==` operator compares two values, and `assert` fails the test when that comparison is false.\n\nChoose Edit and change the last number. A failed test means the answer differs from your expectation. Reset restores the original example. To use an example in another package, change the namespace to match your package.',
    see: 'ownership documentation u64 test.assert_eq',
  },
)
add(
  '@failures',
  'Choose whether to provide a default, save a failure for later, or pass it to the caller.',
  `let pages: Vec<u64> = [10, 25]
// Missing values count as zero here.
assert (pages.get(9) ?? 0) == 0

// Keep both possible outcomes when the cause matters.
let saved = try pages.get(9)
assert saved is .Err(_)

// The helper passes a failure on to its caller.
assert (try first_page(pages)) is .Ok(10)`,
  {
    before:
      'priv fn first_page(pages: Vec<u64>) -> u64 fails { std.NotFound } {\n    pages.get(0)?\n}',
    keys: 'errors question mark ? ?? try catch fails fail handle result propagate optional',
    notes:
      '`Vec.get` can raise `std.NotFound`. The double question mark supplies a replacement at this call site. With `try` the same call gives a `Result` that you can inspect. A single trailing question mark lets a failure leave the current function.\n\nA function declares which failures can leave it with `fails { std.NotFound }`. A test can propagate a failure directly. That makes the test fail.\n\nThe question mark in `T: ?Discard` is a different use of the symbol. There it relaxes a constraint on a type.',
    see: 'Vec.get NotFound Result Option Discard',
  },
)

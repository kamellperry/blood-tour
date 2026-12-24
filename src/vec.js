import signatures from './vec-signatures.json'

export const vectors = []
const browser = new Set([
  'new',
  'push',
  'pop',
  'len',
  'get',
  'set',
  'is_empty',
  'clear',
  'swap',
  'get_view',
  'get_cloned',
  'filled',
  'filter',
  'try_pop',
  'append_copy',
  'append_cloned',
  'map',
  'count',
  'any',
  'all',
  'find',
  'find_index',
  'reverse',
  'truncate',
  'append_move',
  'fold',
  'for_each',
  'from_fn',
  'view_of',
  'view_of_mut',
  'slice_mut',
  'slice',
  'byte',
  'push_byte',
  'push_bytes',
  'push_str',
  'push_str_range',
  'view_range',
  'to_str',
  'to_str_ascii',
  'to_str_range',
  'into_str',
  'push_scalar',
  'push_i64',
  'push_u64',
])

function add(group, name, description, code) {
  const [signature, file] = signatures[name]
  const source = code.startsWith('pub fn')
    ? code
    : 'test "Vec.' +
      name +
      '" {\n' +
      code
        .split('\n')
        .map((line) => '    ' + line)
        .join('\n') +
      '\n}'
  vectors.push({ name, group, description, source, signature, file, browser: browser.has(name) })
}

const create = 'Create a vector'
const read = 'Read and search'
const change = 'Change the contents'
const order = 'Order and compare'
const iterate = 'Transform and combine'
const buffer = 'Bytes and text'
const binary = 'Binary numbers'
const io = 'Operating system I/O'
const linear = 'Linear values and atomics'
const v = 'let v: Vec<u64> = [10, 20, 30]\n'
const b = 'let b: Vec<u8> = [65, 66, 67]\n'
const empty = 'let b: Vec<u8> = []\n'

add(
  create,
  'new',
  'Create an empty vector. Supply the element type if the surrounding code doesn’t tell Blood what to store.',
  'let v = Vec.new<u64>()\nassert v.len() == 0',
)
add(
  create,
  'filled',
  'Start with `n` copies of one value. For a grid, the length is the number of rows times the number of columns.',
  'let v = Vec.filled(4, 7u64)\nassert v.len() == 4\nassert v[3] == 7',
)
add(
  create,
  'from_fn',
  'Call a function for each index from zero up to `n`, excluding `n`. Use this to give each slot a different value. A failure stops construction.',
  'let v = Vec.from_fn(3) { i => i * 10 }\nassert v[2] == 20',
)
add(
  create,
  'with_capacity',
  'Reserve space for at least `cap` items. The length stays zero until you put something in the vector.',
  'let v = Vec.with_capacity<u64>(8)\nassert v.cap() >= 8\nassert v.len() == 0',
)
add(
  create,
  'with_capacity_default',
  'Create an empty vector with room for at least `cap` items of a type that implements Default. No slots are filled.',
  'let v = Vec.with_capacity_default<u64>(8)\nassert v.cap() >= 8\nassert v.is_empty()',
)
add(
  create,
  'reserve',
  'Make room for `spare` more elements beyond the current length. Existing items keep their indices, even if the vector moves to a larger allocation.',
  v + 'v.reserve(20)\nassert v.cap() >= 23\nassert v.len() == 3',
)
add(
  read,
  'len',
  'Count the elements currently stored. The final valid index of a nonempty vector is one less than this number.',
  v + 'assert v.len() == 3',
)
add(
  read,
  'cap',
  'Return the number of elements the current storage can hold before it needs to grow.',
  v + 'assert v.cap() >= v.len()',
)
add(
  read,
  'is_empty',
  'Return true if the length is zero. Check this before subtracting one from a length.',
  'let v: Vec<u64> = []\nassert v.is_empty()\nv.push(1)\nassert !v.is_empty()',
)
add(
  read,
  'get_view',
  'Borrow the item at index `i`. If the position is missing, return None. Finish using the view before you change the vector.',
  v + 'if v.get_view(1) is .Some(n) {\n    assert n == 20\n}\nassert v.get_view(3) is .None',
)
add(
  read,
  'get_cloned',
  'Return an owned copy of item `i` inside an Option. Missing positions return None. You can change the vector while keeping the copy.',
  v +
    'let saved = v.get_cloned(1)\nv[1] = 90\nassert saved is .Some(20)\nassert v.get_cloned(3) is .None',
)
add(
  read,
  'get',
  'Copy the item at position `i`. A missing position raises `std.NotFound`. Use `get_cloned` for an Option instead.',
  v + 'let n = v.get(1) ?? 0\nassert n == 20\nassert (v.get(3) ?? 0) == 0',
)
add(
  read,
  'contains',
  'Check whether at least one item equals `x`. Comparison uses the element type’s equality rule.',
  v + 'assert v.contains(20)\nassert !v.contains(15)',
)
add(
  read,
  'index_of',
  'Find the first position of `x`. Raise `std.NotFound` if no item equals it.',
  v + 'assert v.index_of(20)? == 1',
)
add(
  read,
  'find',
  'Copy the first item for which the condition holds. Return None if no item matches.',
  v + 'let result = v.find { n => n > 15 }\nassert result is .Some(20)',
)
add(
  read,
  'find_index',
  'Return the position of the first item that passes the test, or None when nothing matches.',
  v + 'let position = v.find_index { n => n > 15 }\nassert position is .Some(1)',
)
add(
  read,
  'binary_search',
  'Find an index of `x` in an already sorted vector. Raise `std.NotFound` for a missing value. Sort before searching.',
  v + 'assert v.binary_search(30)? == 2',
)
add(
  read,
  'view_of',
  'Borrow all items as a read-only slice. This avoids copying the vector.',
  v + 'let s = v.view_of()\nassert s.len == 3\nassert s[0] == 10',
)
add(
  read,
  'view_of_mut',
  'Borrow the elements as a mutable slice. Edits through the slice change the original vector.',
  v + 'let s = v.view_of_mut()\ns[1] = 9\nassert v[1] == 9',
)
add(
  read,
  'slice',
  'Copy the items from `from` up to, but excluding, `to` into a new vector. Keep both bounds within the original length.',
  v + 'let copy = v.slice(1, 3)\nv[1] = 5\nassert copy[0] == 20',
)
add(
  read,
  'slice_mut',
  'Borrow the range `from..to` for editing. An inverted range or an end past the length stops the program.',
  v + 'let s = v.slice_mut(1, 3)\ns[0] = 8\nassert v[1] == 8',
)
add(
  change,
  'push',
  'Append one item to the end of a vector. The vector is the receiver and `x` is the new element. The length increases by one. For an owned string variable, write `names.push(move name)`.',
  'let times: Vec<u64> = [10, 20]\ntimes.push(45)\nassert times.len() == 3\nassert times[2] == 45',
)
add(
  change,
  'try_push',
  'Append only if existing storage has room and can be written without copying. Otherwise return Err with the original item.',
  'let v = Vec.with_capacity<u64>(4)\nlet result = v.try_push(7)\nassert result is .Ok(_)\nassert v[0] == 7',
)
add(
  change,
  'pop',
  'Remove and return the last item. An empty vector raises `std.NotFound`. Use `try_pop` when an empty vector is expected.',
  v + 'let n = v.pop() ?? 0\nassert n == 30\nassert v.len() == 2',
)
add(
  change,
  'try_pop',
  'Remove the last item and return it in an Option. An empty vector returns None.',
  v + 'assert v.try_pop() is .Some(30)\nv.clear()\nassert v.try_pop() is .None',
)
add(
  change,
  'set',
  'Replace the value at index `i` with `x`. An index outside the vector raises `std.NotFound`. To add a new slot, use `push`.',
  v + 'let result = try v.set(0, 99)\nassert result is .Ok(_)\nassert v[0] == 99',
)
add(
  change,
  'replace',
  'Write `x` at index `i` and give the previous item back to the caller. On a missing index, drop the new value and raise `std.NotFound`.',
  v + 'let old = v.replace(1, 99)?\nassert old == 20\nassert v[1] == 99',
)
add(
  change,
  'take',
  'Move out the item at `i` and leave the type’s default value in its place. A missing position raises `std.NotFound`.',
  v + 'let old = v.take(1)?\nassert old == 20\nassert v[1] == 0',
)
for (const suffix of ['', '_copy']) {
  const constraint = suffix ? ' This version requires elements that implement Copy.' : ''
  add(
    change,
    'insert' + suffix,
    'Insert `x` before index `i`. The current length is a valid insertion position. Larger indices raise `std.NotFound`.' +
      constraint,
    v + 'v.insert' + suffix + '(1, 15)?\nassert v[1] == 15\nassert v[2] == 20',
  )
  add(
    change,
    'remove' + suffix,
    'Remove and return item `i`, shifting later items one position to the left. A missing index raises `std.NotFound`.' +
      constraint,
    v + 'let old = v.remove' + suffix + '(1)?\nassert old == 20\nassert v[1] == 30',
  )
}
add(
  change,
  'try_remove',
  'Remove item `i` and close the gap. Return None when the index is outside the vector.',
  v + 'assert v.try_remove(1) is .Some(20)\nassert v.try_remove(5) is .None',
)
add(
  change,
  'swap',
  'Exchange the elements at `i` and `j`. Both positions must already exist.',
  v + 'v.swap(0, 2)\nassert v[0] == 30\nassert v[2] == 10',
)
add(
  change,
  'swap_remove',
  'Remove item `i` and fill its place with the last item. Choose this when order doesn’t matter. Missing indices raise `std.NotFound`.',
  v + 'let old = v.swap_remove(0)?\nassert old == 10\nassert v[0] == 30',
)
add(
  change,
  'copy_within',
  'Copy `count` elements starting at `from` over the items starting at `at`. The ranges can overlap but both must fit.',
  v + 'v.copy_within(1, 0, 2)\nassert v[1] == 10\nassert v[2] == 20',
)
add(
  change,
  'drop_front',
  'Discard the first `n` elements. Asking for more than the length empties the vector.',
  v + 'v.drop_front(2)\nassert v[0] == 30\nassert v.len() == 1',
)
add(
  change,
  'truncate',
  'Keep at most the first `len` elements. A larger limit does not add any elements.',
  v + 'v.truncate(2)\nassert v.len() == 2\nassert v[1] == 20',
)
add(
  change,
  'clear',
  'Remove every item and leave an empty vector you can fill again.',
  v + 'v.clear()\nassert v.len() == 0\nv.push(8)\nassert v[0] == 8',
)
add(
  iterate,
  'append_move',
  'Append the items of another vector in order. This consumes the second vector, transferring its items without cloning them.',
  v + 'let more: Vec<u64> = [40, 50]\nv.append_move(move more)\nassert v[4] == 50',
)
add(
  iterate,
  'append_copy',
  'Append the elements of a second vector of Copy values. Both vectors remain usable.',
  v +
    'let more: Vec<u64> = [40, 50]\nv.append_copy(more)\nassert v[4] == 50\nassert more.len() == 2',
)
add(
  iterate,
  'append_cloned',
  'Clone each item from `more` and append the copies. The caller keeps the original items.',
  'let v: Vec<str> = ["red"]\nlet more: Vec<str> = ["blue"]\nv.append_cloned(more)\nassert v[1] == "blue"\nassert more[0] == "blue"',
)
add(
  iterate,
  'extend',
  'Consume an iterator and append the items it yields in order.',
  'let codes: Vec<std.text.Char> = []\ncodes.extend("Hi".chars())\nassert codes[0] == 72\nassert codes.len() == 2',
)
add(
  iterate,
  'filter',
  'Make a new vector of matching items. The original keeps all its items.',
  v + 'let kept = v.filter { n => n > 10 }\nassert kept.len() == 2\nassert v.len() == 3',
)
add(
  iterate,
  'retain',
  'Keep only the accepted items in the original vector. If the test fails, earlier removals still take effect.',
  v + 'v.retain { n => n >= 20 }\nassert v.len() == 2\nassert v[0] == 20',
)
add(
  iterate,
  'map',
  'Apply the function to every item and return a new vector of the results.',
  v + 'let twice = v.map { n => n * 2 }\nassert twice[1] == 40',
)
add(
  iterate,
  'fold',
  'Start with `init`. Combine the running answer with each item from left to right and return the final answer.',
  v + 'let sum = v.fold(0u64) { total, n => total + n }\nassert sum == 60',
)
add(
  iterate,
  'for_each',
  'Run a function once for each item. Use this when the function does work and returns no value.',
  v + 'v.for_each { n => assert n > 0 }',
)
add(
  iterate,
  'drain_with',
  'Consume the vector and give each owned element to the function in sequence.',
  v + 'v.drain_with { move n => assert n > 0 }',
)
add(
  iterate,
  'count',
  'Count how many items satisfy a condition without keeping another vector.',
  v + 'let n = v.count { item => item > 10 }\nassert n == 2',
)
add(
  iterate,
  'all',
  'Check that every element satisfies a condition. The answer for an empty vector is true.',
  v + 'let positive = v.all { n => n > 0 }\nassert positive',
)
add(
  iterate,
  'any',
  'Check whether at least one element satisfies a condition. The answer for an empty vector is false.',
  v + 'let large = v.any { n => n > 25 }\nassert large',
)
add(
  order,
  'reverse',
  'Reverse the order of the items in place.',
  v + 'v.reverse()\nassert v[0] == 30\nassert v[2] == 10',
)
const unsorted = 'let v: Vec<u64> = [9, 2, 7]\n'
for (const suffix of ['', '_unstable']) {
  const stable = suffix ? 'Equal items may change order.' : 'Equal items keep their relative order.'
  add(
    order,
    'sort' + suffix,
    'Put the vector in ascending order. ' + stable,
    unsorted + 'v.sort' + suffix + '()\nassert v[0] == 2\nassert v[2] == 9',
  )
  add(
    order,
    'sort' + suffix + '_by',
    'Use your comparison function to order the items. ' + stable,
    unsorted + 'v.sort' + suffix + '_by { a, b => b.cmp(a) }\nassert v[0] == 9\nassert v[2] == 2',
  )
}
add(
  order,
  'sort_by_key',
  'Sort the vector by a key you compute for each item. Items with equal keys keep their relative order.',
  'let v: Vec<str> = ["long", "a", "bb"]\nv.sort_by_key { s => s.len() }\nassert v[0] == "a"',
)
add(
  order,
  'sort_u64',
  'Sort a vector of unsigned 64-bit integers from smallest to largest.',
  unsorted + 'v.sort_u64()\nassert v[0] == 2',
)
add(
  order,
  'dedup',
  'Collapse adjacent equal elements to one item. Sort first if you also want to bring distant duplicates together.',
  'let v: Vec<u64> = [1, 1, 2, 1]\nv.dedup()\nassert v.len() == 3',
)
add(
  order,
  'dedup_by',
  'Keep the first element of each adjacent run your comparison considers equal.',
  'let v: Vec<str> = ["a", "b", "cc"]\nv.dedup_by { a, b => a.len() == b.len() }\nassert v.len() == 2\nassert v[0] == "a"',
)
add(
  order,
  'insert_top_k',
  'Consider `cand` for an ordered list of at most `limit` items. Return true from the comparison when the first item should come earlier.',
  'let v: Vec<u64> = [9, 5]\nv.insert_top_k(7, 2) { a, b => a > b }\nassert v[1] == 7\nassert v.len() == 2',
)

add(
  buffer,
  'byte',
  'Read one byte at index `i`. Use a position below the current length.',
  b + 'assert b.byte(0) == 65',
)
add(
  buffer,
  'with_capacity_u8',
  'Create an empty byte vector with room for at least `cap` bytes.',
  'let b = Vec.with_capacity_u8(16)\nassert b.len() == 0\nassert b.cap() >= 16',
)
add(
  buffer,
  'zeroed_u8',
  'Create a vector with `n` bytes, all zero.',
  'let b = Vec.zeroed_u8(3)\nassert b.len() == 3\nassert b[2] == 0',
)
add(
  buffer,
  'resize_u8',
  'Change the length to `new_len`. The extra slots receive `fill` if the vector grows.',
  b + 'b.resize_u8(5, 32)\nassert b[4] == 32',
)
add(
  buffer,
  'consume',
  'Discard the first `count` bytes, keeping the allocation. The count must fit within the current length.',
  b + 'b.consume(1)\nassert b[0] == 66\nassert b.len() == 2',
)
add(
  buffer,
  'reserve_u8',
  'Make room for `spare` additional bytes. The length stays the same.',
  b + 'b.reserve_u8(8)\nassert b.cap() >= 11',
)
add(
  buffer,
  'grow_u8',
  'Request a total capacity of at least `want` bytes, including the bytes already in the vector.',
  b + 'b.grow_u8(100)\nassert b.cap() >= 100',
)
add(
  buffer,
  'into_buf',
  'Transfer the byte storage into the underlying buffer. The old vector is consumed.',
  b + 'let raw = Vec.into_buf(move b)\nassert raw.len() == 3',
)
add(
  buffer,
  'into_str',
  'Consume the byte vector and interpret it as UTF-8. Invalid text raises `std.Malformed`.',
  b + 'assert (try Vec.into_str(move b)) is .Ok("ABC")',
)
add(
  buffer,
  'to_str',
  'Copy valid UTF-8 into an owned string, leaving the bytes available. Invalid text raises `std.Malformed`.',
  b + 'assert (try b.to_str()) is .Ok("ABC")\nassert b.len() == 3',
)
add(
  buffer,
  'to_str_ascii',
  'Read the bytes as ASCII text. A byte outside the ASCII range raises `std.Malformed`.',
  b + 'assert (try b.to_str_ascii()) is .Ok("ABC")',
)
add(
  buffer,
  'to_str_range',
  'Copy bytes in `from..to` into a string. Keep the range within the vector and use UTF-8 boundaries.',
  b + 'assert (try b.to_str_range(1, 3)) is .Ok("BC")',
)
add(
  buffer,
  'view_range',
  'Borrow the bytes between two valid offsets. The end offset is exclusive.',
  b + 'let part = b.view_range(1, 3)\nassert part[0] == 66\nassert part.len == 2',
)
add(
  buffer,
  'view_span',
  'Borrow the bytes described by an offset and a length. The span must fit within the vector.',
  b +
    'let span = std.bytes.Span { off: 1, len: 2 }\nlet part = b.view_span(span)\nassert part[0] == 66',
)
add(
  buffer,
  'copy_from_slice',
  'Overwrite `count` bytes at `at`, reading from offset `from` in the source slice. Both ranges must fit.',
  b + 'b.copy_from_slice(0, "xyz", 1, 2)\nassert (try b.to_str()) is .Ok("yzC")',
)
add(
  buffer,
  'copy_from_str',
  'Copy `count` bytes of string `s` from byte offset `from` into the existing bytes at `at`. Both ranges must fit.',
  b + 'b.copy_from_str(1, "xyz", 0, 2)\nassert (try b.to_str()) is .Ok("Axy")',
)
add(
  buffer,
  'push_byte',
  'Append a single byte to the vector.',
  b + 'b.push_byte(68)\nassert (try b.to_str()) is .Ok("ABCD")',
)
add(
  buffer,
  'push_bytes',
  'Append a slice of bytes, preserving their order.',
  b + 'b.push_bytes("DE")\nassert (try b.to_str()) is .Ok("ABCDE")',
)
add(
  buffer,
  'push_str',
  'Append the UTF-8 bytes of a string.',
  empty + 'b.push_str("hi")\nassert b.len() == 2',
)
add(
  buffer,
  'push_str_range',
  'Append `count` bytes of a string starting at offset `from`. Count bytes even when a letter occupies more than one.',
  empty + 'b.push_str_range("hello", 1, 3)\nassert (try b.to_str()) is .Ok("ell")',
)
add(
  buffer,
  'push_scalar',
  'Encode a Unicode scalar as UTF-8 and return the number of bytes added. An invalid input writes the replacement character.',
  empty + 'let size = b.push_scalar(233)\nassert size == 2\nassert (try b.to_str()) is .Ok("é")',
)
add(
  buffer,
  'push_hex',
  'Append a number as hexadecimal text. Choose the minimum digit count and uppercase or lowercase letters.',
  empty + 'b.push_hex(255, 4, .Upper)\nassert (try b.to_str()) is .Ok("00FF")',
)
add(
  buffer,
  'push_hex_decoded',
  'Decode pairs of hex digits into bytes. Invalid digits or an odd count raise `std.Malformed` and leave the length unchanged.',
  empty +
    'let n = b.push_hex_decoded("4142")?\nassert n == 2\nassert (try b.to_str()) is .Ok("AB")',
)
add(
  buffer,
  'push_i64',
  'Append a signed integer as decimal text, including its minus sign if negative.',
  empty + 'b.push_i64(-42)\nassert (try b.to_str()) is .Ok("-42")',
)
add(
  buffer,
  'push_u64',
  'Append an unsigned integer as decimal text. For an eight-byte binary value, choose a byte order instead.',
  empty + 'b.push_u64(42)\nassert (try b.to_str()) is .Ok("42")',
)
add(
  buffer,
  'write_spare_u8',
  'Allow the callback to append up to `max_add` bytes through a sequential writer. Return the number written. A failed callback restores the old length.',
  empty +
    'let n = b.write_spare_u8(4) { mut out =>\n    out.push(65)\n}\nassert n == 1\nassert b[0] == 65',
)
add(
  buffer,
  'write_zeroed_u8',
  'Give the callback a zero-filled region for up to `max_add` bytes. The callback returns the number to keep, which must fit inside that region.',
  empty +
    'let n = b.write_zeroed_u8(3) { mut out =>\n    out[1] = 65\n    2\n}\nassert n == 2\nassert b[0] == 0\nassert b[1] == 65',
)
add(
  buffer,
  'truncate_zeroize',
  'Wipe discarded bytes as you shorten the vector. The retained prefix stays unchanged.',
  b + 'b.truncate_zeroize(1)\nassert b.len() == 1\nassert b[0] == 65',
)
add(
  buffer,
  'zeroize',
  'Wipe the full backing allocation, including spare capacity, and reset the length to zero.',
  b + 'b.zeroize()\nassert b.is_empty()',
)

for (const width of [16, 24, 32, 64]) {
  for (const order of ['be', 'le']) {
    const suffix = 'u' + width + '_' + order
    const count = width / 8
    const first = order === 'be' ? 'most' : 'least'
    const offset = order === 'be' ? count - 1 : 0
    const units = width === 24 ? 'the low 24 bits of a u32' : 'a ' + width + '-bit unsigned integer'
    add(
      binary,
      'push_' + suffix,
      'Append ' + units + ' as ' + count + ' bytes, ' + first + ' significant byte first.',
      empty +
        'b.push_' +
        suffix +
        '(258)\nassert b.len() == ' +
        count +
        '\nassert b[' +
        offset +
        '] == 2',
    )
    add(
      binary,
      'put_' + suffix,
      'Overwrite ' +
        count +
        ' bytes starting at `at` with ' +
        units +
        ', ' +
        first +
        ' significant byte first. The whole range must already exist.',
      'let b = Vec.zeroed_u8(' +
        (count + 1) +
        ')\nb.put_' +
        suffix +
        '(1, 258)\nassert b[0] == 0\nassert b[' +
        (offset + 1) +
        '] == 2',
    )
  }
}

add(
  linear,
  'new_linear',
  'Create an empty vector whose element type may require explicit cleanup. The ordinary `new` also accepts linear items.',
  'let v = Vec.new_linear<u64>()\nassert v.is_empty()',
)
add(
  linear,
  'len_linear',
  'Count elements even when you can’t discard an item. The ordinary `len` also works with linear types.',
  v + 'assert v.len_linear() == 3',
)
add(
  linear,
  'is_empty_linear',
  'Check whether a vector that may hold linear items is empty.',
  v + 'assert !v.is_empty_linear()',
)
add(
  linear,
  'push_linear',
  'Take ownership of a new item and append it. This spelling accepts linear values.',
  v + 'v.push_linear(40)\nassert v[3] == 40',
)
add(
  linear,
  'pop_linear',
  'Transfer the last item to the caller, raising `std.NotFound` when the vector is empty. The caller must consume a linear result.',
  v + 'let n = v.pop_linear()?\nassert n == 30',
)
add(
  linear,
  'view_linear',
  'Borrow a slice of the elements, including values that require explicit cleanup.',
  v + 'let s = v.view_linear()\nassert s.len == 3',
)
add(
  linear,
  'into_empty',
  'Consume an empty vector. If it still has elements, the error contains the original vector so you can finish dealing with them.',
  'let v: Vec<u64> = []\nlet result = Vec.into_empty(move v)\nassert result is .Ok(_)',
)
for (const width of [32, 64]) {
  const name = 'zeroed_atomic_u' + width
  add(
    linear,
    name,
    'Create `n` atomic ' +
      width +
      '-bit counters initialized to zero. Atomic operations coordinate access between threads.',
    'let counters = Vec.' +
      name +
      '(3)\nlet cells = counters.view_of()\nassert cells[1].load(.Relaxed) == 0',
  )
}

function stream(name, description, fdType, params, ret = 'u64') {
  add(
    io,
    name,
    description,
    `pub fn example_${name}(mut bytes: Vec<u8>, fd: ${fdType}) -> ${ret}
    needs { std.os.Libc }
    fails { std.os.Errno }
{
    bytes.${name}(fd, ${params})?
}`,
  )
}
stream(
  'read_at',
  'Append up to `len` bytes from file offset `at` using a raw descriptor. The file’s own read position stays where it was. The example asks for the first 128 bytes.',
  'i32',
  '0, 128',
)
for (const borrowed of [false, true]) {
  const fd = borrowed ? 'std.os.BorrowedFd' : 'std.os.Fd'
  const name = borrowed ? 'read_from_borrowed_fd' : 'read_from_fd'
  const kind = borrowed ? 'a borrowed descriptor' : 'an open file descriptor'
  stream(
    name,
    'Read once from ' +
      kind +
      ' into the spare end of the vector. The argument `min_spare` is a minimum amount of free space to prepare. It doesn’t limit the read.',
    fd,
    '4096',
  )
  stream(
    name + '_upto',
    'Read from ' +
      kind +
      ' once, appending at most `max_bytes` bytes. Return the number actually read. A short read can occur before the end of the file.',
    fd,
    '4096',
  )
}
stream(
  'recv_from_fd',
  'Receive one datagram from a POSIX socket. The probe limits how many bytes can be appended. A packet may contain zero bytes. The result describes the packet and its sender.',
  'std.os.Fd',
  '1024',
  'std.sys.DatagramInfo',
)

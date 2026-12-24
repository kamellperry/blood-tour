export function text(add) {
  add(
    '@str',
    'A string of UTF-8 text. Store a title or a path as `str`. Use bytes for data that might contain invalid text.',
    `let title = "café"
assert title.len() == 5
assert title.byte(3) == 195
assert title.byte(4) == 169`,
    {
      notes:
        'The first three letters use one byte each. The final `é` uses two. A byte offset tells you where a character starts in memory. It does not tell you its position in the alphabet or even its position on the screen.\n\nYou can call functions from `std.text` as methods. The expressions `title.len()` and `std.text.len(title)` count the same bytes. Use `char_count` for Unicode scalar values and `grapheme_count` for user-perceived characters.',
      keys: 'string strings utf8 length unicode interpolation concatenate',
      see: 'text.len text.char_count text.grapheme_count text.push bytes.of_str bytes.to_str',
    },
  )
  add(
    'text',
    'Create, search and change UTF-8 strings. Many functions take a string first, so you can call them with a dot.',
    `let line = "North,South"
let parts = line.split(",")
assert parts[0] == "North"
assert std.text.join(parts, " / ") == "North / South"`,
    { keys: 'string str text split join', see: 'str text.trim text.split text.len text.chars' },
  )
  const str = (name, intro, body, see = '', keys = '', notes = '') =>
    add('text.' + name, intro, body, { see, keys, notes })
  str(
    'len',
    'Return the number of UTF-8 bytes as a `u64`. Use this value as the exclusive end of a byte range.',
    `assert "".len() == 0
assert "e".len() == 1
assert "é".len() == 2`,
    'text.char_count text.grapheme_count text.byte Vec.len',
    'string length count bytes size str.len',
    'For a string the compiler already knows the byte length. It can return it without scanning the text. To count scalars it must walk the bytes.',
  )
  str(
    'is_empty',
    'Check whether a string has zero bytes. A space is still text.',
    'assert "".is_empty()\nassert !" ".is_empty()',
    'text.trim text.len',
  )
  str(
    'byte',
    'Read one UTF-8 byte at a zero-based offset. Passing an index equal to or greater than the byte length traps.',
    `let word = "Hi"
assert word.byte(0) == 72
assert word.byte(1) == 105`,
    'text.len bytes.of_str text.chars',
    'string byte at index ascii code',
  )
  str(
    'push',
    'Append text to the same string. The caller keeps the changed string.',
    `let path = "field"
path.push(".txt")
assert path == "field.txt"`,
    'text.join text.concat Vec.push_str',
    'append string concatenate combine add text',
    'The binding uses `let`. Blood permits local mutation without a `let mut` declaration. The `mut` in the signature marks the parameter that changes.',
  )
  str(
    'concat',
    'Return two strings joined end to end. Keep the originals.',
    `let prefix = "Sun"
let name = std.text.concat(prefix, "rise")
assert name == "Sunrise"
assert prefix == "Sun"`,
    'text.push text.join',
    'combine concatenate strings',
  )
  str(
    'contains',
    'Check for a substring. The comparison is case-sensitive.',
    'assert "sparrow".contains("row")\nassert !"sparrow".contains("Row")',
    'text.find text.starts_with',
    'string includes substring search',
  )
  str(
    'starts_with',
    'Check whether the first bytes match a prefix.',
    'assert "src/lib.blood".starts_with("src/")',
    'text.ends_with text.strip_prefix',
    'string prefix',
  )
  str(
    'ends_with',
    'Check a suffix without slicing the string.',
    'assert "lib.blood".ends_with(".blood")',
    'text.starts_with path.extension',
    'string suffix',
  )
  str(
    'find',
    'Find the byte offset of the first occurrence. Missing text raises `std.NotFound`.',
    `let title = "café noir"
assert title.find("noir")? == 6
assert (title.find("tea") ?? 99) == 99`,
    'text.contains text.byte NotFound',
    'string substring index search offset',
    'The space is byte 5 because `é` takes two bytes. The first letter of `noir` starts at byte 6. A match at the beginning returns zero, so zero is a poor fallback for a missing match.',
  )
  str(
    'split',
    'Make a vector of owned strings, one per field. Adjacent separators leave an empty field.',
    `let fields = "one,,three".split(",")
assert fields.len() == 3
assert fields[1] == ""`,
    'text.join text.split_once text.split_whitespace',
    'split string into list fields delimiter',
  )
  str(
    'split_once',
    'Separate a string at the first occurrence and keep the rest intact. A missing separator raises `std.NotFound`.',
    `let pair = "time=12=pm".split_once("=")?
assert pair.before == "time"
assert pair.after == "12=pm"`,
    'text.split text.Pair',
  )
  str(
    'split_whitespace',
    'Collect the words in a string. Consecutive whitespace does not create empty fields.',
    `let words = "  one   two ".split_whitespace()
assert words.len() == 2
assert words[1] == "two"`,
    'text.words_views text.split',
    'words whitespace tokenize',
  )
  str(
    'join',
    'Put a separator between strings. It appears only between adjacent items.',
    `let cities: Vec<str> = ["Oslo", "Lima"]
assert std.text.join(cities, " + ") == "Oslo + Lima"`,
    'text.split text.push',
    'join strings concatenate list',
  )
  str(
    'lines',
    'Split text at line endings. A final newline does not add a trailing empty line.',
    String.raw`let rows = "one\r\ntwo\n".lines()
assert rows.len() == 2
assert rows[1] == "two"`,
    'text.lines_views text.split sys.Fs.read_text',
    'split lines newline crlf',
  )
  str(
    'trim',
    'Copy a string without surrounding ASCII whitespace. Spaces between words are preserved.',
    String.raw`let raw = "  first name\t"
assert raw.trim() == "first name"
assert raw.starts_with(" ")`,
    'text.trim_view bytes.trim_ascii',
    'strip whitespace trim string spaces',
  )
  str(
    'trim_view',
    'Borrow the trimmed portion of a string. Keep the original unchanged while the view is in use.',
    `let raw = "  tea "
let short = raw.trim_view()
assert short.len() == 3`,
    'text.trim ownership',
    'zero copy string slice',
  )
  str(
    'replace',
    'Build a new string with matching text replaced.',
    `let name = "a-b-c"
assert name.replace("-", "/") == "a/b/c"
assert name == "a-b-c"`,
    'text.find text.split',
    'substitute string replace',
  )
  str(
    'lower',
    'Return a new string using simple lowercase mappings.',
    'assert "HÉLLO".lower() == "héllo"',
    'text.upper text.eq_fold',
    'lowercase string',
  )
  str(
    'upper',
    'Return a new string using simple uppercase mappings.',
    'assert "café".upper() == "CAFÉ"',
    'text.lower text.eq_fold',
    'uppercase string',
  )
  str(
    'chars',
    'Iterate over Unicode scalar values, decoding each one as you go. The iterator borrows the text.',
    `let word = "café"
let count = 0u64
for _ in word.chars() {
    count += 1
}
assert count == 4`,
    'text.char_indices text.char_count text.Char',
    'string characters iterate loop unicode',
  )
  str(
    'char_indices',
    'Walk the string as pairs of byte offset and Unicode scalar. The next offset can advance by more than one.',
    `let word = "éa"
let offsets: Vec<u64> = []
for pair in word.char_indices() {
    offsets.push(pair.0)
}
assert offsets[1] == 2`,
    'text.chars text.is_char_boundary',
    'character offsets unicode',
  )
  str(
    'char_count',
    'Count Unicode scalar values. A combining mark counts separately from its base letter.',
    `assert "é".char_count() == 1
assert "e\\u{301}".char_count() == 2`,
    'text.len text.grapheme_count text.chars',
    'count characters string length unicode scalar',
  )
  str(
    'grapheme_count',
    'Count groups of scalars that a reader generally sees as a single character.',
    String.raw`let accented = "e\u{301}"
assert accented.char_count() == 2
assert accented.grapheme_count() == 1`,
    'text.char_count text.len',
    'visible string length count characters combining marks',
  )
  str(
    'is_char_boundary',
    'Check whether a byte offset falls between complete Unicode scalars.',
    `let word = "éa"
assert !word.is_char_boundary(1)
assert word.is_char_boundary(2)`,
    'text.floor_char_boundary text.char_indices',
    'string slice offset utf8 unicode',
  )
  str(
    'floor_char_boundary',
    'Move an offset back to a safe place to cut the string. An offset on a boundary stays put.',
    `let word = "café"
assert word.floor_char_boundary(4) == 3
assert word.floor_char_boundary(5) == 5`,
    'text.is_char_boundary text.len',
    'truncate string unicode prefix',
  )
  str(
    'Char',
    'A Unicode scalar represented by a restricted `u32`. Check an integer before treating it as a scalar.',
    `assert std.text.Char.check(65u32) is .Some(_)
assert std.text.Char.check(0xd800u32) is .None`,
    'text.from_scalar text.chars u32',
    'character unicode scalar code point char',
    'A scalar can be larger than a byte. Surrogate code points and values above U+10FFFF cannot form a `Char`.',
  )
  str(
    'from_scalar',
    'Encode a Unicode scalar as a string. An invalid number gives the replacement character.',
    `assert std.text.from_scalar(65) == "A"
assert std.text.from_scalar(233) == "é"`,
    'text.Char text.chars bytes.of_str',
    'code point number to character',
  )
  str(
    'from_utf8',
    'Read a vector of UTF-8 bytes and return a string. Invalid input raises `std.Malformed`.',
    `let data: Vec<u8> = [65, 66]
assert std.text.from_utf8(data)? == "AB"`,
    'bytes.to_str text.from_utf8_lossy',
    'decode bytes to string',
  )
  str(
    'from_utf8_lossy',
    'Decode bytes for display, replacing invalid sequences with a replacement character.',
    `let raw: Vec<u8> = [65, 255, 66]
assert std.text.from_utf8_lossy(raw) == "A�B"`,
    'bytes.to_str bytes.validate_utf8',
    'invalid utf8 decode loss',
  )

  add(
    'bytes',
    'Read, validate and transform raw bytes. Byte-oriented APIs can work with data that is not valid UTF-8.',
    `let raw: Vec<u8> = [65, 66, 67]
assert std.bytes.is_ascii(raw)
assert std.bytes.to_str(raw)? == "ABC"`,
    {
      keys: 'byte array binary utf8 encoding decoding',
      see: 'u8 bytes.of_str bytes.to_str bytes.Bytes slice',
    },
  )
  str(
    'rfind',
    'Find the byte offset of the last occurrence of a substring. A missing substring raises `std.NotFound`.',
    `assert "ab-ab".rfind("ab")? == 3
assert ("ab-ab".rfind("x") ?? 9) == 9`,
    'text.find text.contains NotFound',
    'last index search backwards reverse find',
  )
  str(
    'eq_ignore_ascii_case',
    'Compare strings without distinguishing the case of ASCII letters.',
    `assert std.text.eq_ignore_ascii_case("GET", "get")
assert !std.text.eq_ignore_ascii_case("É", "é")`,
    'text.lower text.upper',
    'case insensitive compare',
  )
  str(
    'Pair',
    'The two pieces on either side of a separator. The separator itself belongs to neither piece.',
    `let pair = "key=red".split_once("=")?
assert pair.before == "key"
assert pair.after == "red"`,
    'text.split_once text.split',
  )
  const decode = `let decoded = std.text.decode_char("é", 0)
assert decoded.c == 233
assert decoded.len == 2`
  str(
    'Decoded',
    'A Unicode scalar and the number of UTF-8 bytes it occupied in the input.',
    decode,
    'text.decode_char bytes.decode_utf8_at',
  )
  str(
    'decode_char',
    'Decode one Unicode scalar at a byte offset. Start at a character boundary inside the string.',
    decode,
    'text.is_char_boundary text.Decoded text.chars',
  )
  str(
    'next_grapheme',
    'Give the byte offset immediately after the grapheme that starts at the supplied boundary.',
    `let text = "e\\u{301}x"
assert text.next_grapheme(0) == 3`,
    'text.grapheme_count text.chars',
    'grapheme cluster next visible character',
    'Here the first letter is followed by a combining accent. Together they take three UTF-8 bytes. The next grapheme starts at the letter x.',
  )
  str(
    'Ascii',
    'A byte between 0 and 127 inclusive. Check a byte before treating it as a complete ASCII character.',
    `assert std.text.Ascii.check(65u8) is .Some(_)
assert std.text.Ascii.check(200u8) is .None`,
    'text.push_ascii text.Char bytes.is_ascii',
  )
  str(
    'push_ascii',
    'Append a single ASCII byte to the end of a string.',
    `let label = "A"
std.text.push_ascii(mut label, 66)
assert label == "AB"`,
    'text.Ascii text.push_char text.push',
  )
  str(
    'push_char',
    'Encode one Unicode scalar at the end of a string.',
    `let word = "caf"
std.text.push_char(mut word, std.text.Char(233))
assert word == "café"`,
    'text.Char text.push text.from_scalar',
  )
  str(
    'camel_case',
    'Separate capitalized words with a byte you choose. The result is lowercase.',
    `assert std.text.camel_case("ByteSlice", '_') == "byte_slice"`,
    'text.lower text.upper',
    'snake case camel case identifier',
  )
  str(
    'ascii_lower',
    'Turn one uppercase ASCII letter into lowercase. Other bytes pass through unchanged.',
    `assert std.text.ascii_lower('A') == 'a'
assert std.text.ascii_lower('9') == '9'`,
    'text.ascii_upper text.lower',
  )
  str(
    'ascii_upper',
    'Turn one lowercase ASCII letter into uppercase. Other bytes pass through unchanged.',
    `assert std.text.ascii_upper('a') == 'A'
assert std.text.ascii_upper('9') == '9'`,
    'text.ascii_lower text.upper',
  )
  for (const [name, test, yes, no] of [
    ['alpha', 'a letter', 'Q', '4'],
    ['alnum', 'a letter or digit', '4', '!'],
    ['lower', 'a lowercase letter', 'a', 'A'],
    ['upper', 'an uppercase letter', 'A', 'a'],
    ['digit', 'a decimal digit', '9', 'x'],
  ])
    str(
      'is_ascii_' + name,
      'Check whether one byte represents ' + test + ' in ASCII.',
      `assert std.text.is_ascii_${name}('${yes}')
assert !std.text.is_ascii_${name}('${no}')`,
      'text.Ascii bytes.is_ascii',
    )

  const bytes = (name, intro, body, see = '', keys = '', notes = '') =>
    add('bytes.' + name, intro, body, { see, keys, notes })
  bytes(
    'of_str',
    'Copy the UTF-8 bytes of a string into a new `Vec<u8>`.',
    `let raw = std.bytes.of_str("é")
// One character can occupy more than one byte.
assert raw.len() == 2
assert raw[0] == 195
assert raw[1] == 169`,
    'bytes.to_str text.byte text.len Vec.push_str',
    'string to bytes encode convert utf8 str bytes',
    'The output owns its storage. To read bytes without keeping a copy, a function that accepts `[u8]` can borrow the string directly.',
  )
  bytes(
    'to_str',
    'Validate a byte slice and copy it into an owned string. A bad sequence raises `std.Malformed`.',
    `let raw: Vec<u8> = [195, 169]
let word = std.bytes.to_str(raw)?
assert word == "é"`,
    'bytes.of_str bytes.validate_utf8 text.from_utf8_lossy Malformed',
    'decode bytes to string utf8 convert text',
    'The `?` forwards a failure. You can inspect the error’s `at` field when you need the byte position. To accept damaged input for display, use `std.text.from_utf8_lossy`.',
  )
  bytes(
    'is_valid_utf8',
    'Tell whether the entire slice can be read as UTF-8 without allocating a string.',
    `let incomplete: Vec<u8> = [195]
assert !std.bytes.is_valid_utf8(incomplete)
assert std.bytes.is_valid_utf8("é")`,
    'bytes.validate_utf8 bytes.to_str',
    'check valid utf8',
  )
  bytes(
    'validate_utf8',
    'Check the bytes without copying. The failure records where validation stopped.',
    `let raw: Vec<u8> = [65, 255]
let result = try std.bytes.validate_utf8(raw)
assert result is .Err(std.Malformed { at: 1 })`,
    'bytes.is_valid_utf8 Malformed',
    'check invalid utf8 error offset',
  )
  bytes(
    'decode_utf8_at',
    'Decode one scalar at a byte offset. Advance by the returned byte count to get to the next scalar.',
    `let point = std.bytes.decode_utf8_at("éa", 0)?
assert point.len == 2`,
    'text.Decoded text.chars bytes.validate_utf8',
    'decode unicode character',
  )
  bytes(
    'is_ascii',
    'Check whether every byte fits in seven bits.',
    `assert std.bytes.is_ascii("cafe")
assert !std.bytes.is_ascii("café")`,
    'bytes.is_valid_utf8 text.byte',
    'ascii check',
  )
  bytes(
    'count_byte',
    'Count individual bytes equal to the given value.',
    `let data: Vec<u8> = [5, 3, 5]
assert std.bytes.count_byte(data, 5) == 2`,
    'bytes.find_byte',
  )
  bytes(
    'find_byte',
    'Search a byte range. If the byte is absent, the answer is the end of the range.',
    `let data: Vec<u8> = [8, 4, 2]
assert std.bytes.find_byte(data, 0, 3, 4) == 1
assert std.bytes.find_byte(data, 0, 3, 7) == 3`,
    'bytes.find text.find',
    'byte index search',
  )
  bytes(
    'eq',
    'Compare two slices by length and contents.',
    `let data: Vec<u8> = [65, 66]
assert std.bytes.eq(data, "AB")`,
    'slice.eq',
  )
  bytes(
    'trim_ascii',
    'Borrow the part of a byte slice between leading and trailing ASCII whitespace.',
    `let data = "  blue  "
assert std.bytes.eq(std.bytes.trim_ascii(data), "blue")`,
    'text.trim text.trim_view',
  )
  const buf = 'let buf = std.bytes.Bytes.new()\n'
  bytes(
    'Bytes',
    'A growable I/O buffer that owns its storage. Reuse it to read or assemble data in chunks.',
    buf + 'buf.push_str("hi")\nbuf.push_byte(33)\nassert buf.to_str()? == "hi!"',
    'bytes.Bytes.new bytes.Bytes.view_of bytes.Bytes.clear Vec',
    'buffer byte array growable',
  )
  bytes('Bytes.new', 'Start with an empty byte buffer.', buf + 'assert buf.len() == 0')
  bytes(
    'Bytes.is_empty',
    'Check whether the buffer holds any bytes. A buffer with reserved space can still be empty.',
    buf + 'assert buf.is_empty()\nbuf.push_byte(0)\nassert !buf.is_empty()',
    'bytes.Bytes.clear bytes.Bytes.len',
  )
  bytes(
    'Bytes.with_capacity',
    'Create an empty byte buffer with room for at least the requested number of bytes.',
    'let chunk = std.bytes.Bytes.with_capacity(64)\nassert chunk.len() == 0\nassert chunk.cap() >= 64',
    'bytes.Bytes.cap bytes.Bytes.new',
  )
  bytes(
    'Bytes.len',
    'Count the filled bytes, excluding unused capacity.',
    buf + 'buf.push_str("é")\nassert buf.len() == 2',
  )
  bytes(
    'Bytes.push_byte',
    'Append a single byte to a buffer.',
    buf + 'buf.push_byte(65)\nassert buf.byte(0) == 65',
  )
  bytes(
    'Bytes.push_str',
    'Copy a string’s UTF-8 bytes onto the end of a buffer.',
    buf + 'buf.push_str("sky")\nassert buf.len() == 3',
  )
  bytes(
    'Bytes.push_bytes',
    'Append the contents of a borrowed byte slice.',
    buf + 'let data: Vec<u8> = [65, 66]\nbuf.push_bytes(data)\nassert buf.len() == 2',
  )
  bytes(
    'Bytes.view_of',
    'Borrow the filled portion of the buffer. Finish using it before growing the buffer.',
    buf + 'buf.push_str("yes")\nassert std.bytes.eq(buf.view_of(), "yes")',
    'slice ownership',
  )
  bytes(
    'Bytes.to_str',
    'Validate the buffer and return a new UTF-8 string. The buffer remains usable.',
    buf + 'buf.push_str("up")\nassert buf.to_str()? == "up"\nassert buf.len() == 2',
    'bytes.to_str bytes.Bytes.into_str',
  )
  bytes(
    'Bytes.clear',
    'Reset the length to zero for the next use.',
    buf + 'buf.push_str("old")\nbuf.clear()\nassert buf.len() == 0',
  )
}

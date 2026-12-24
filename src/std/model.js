import catalog from './catalog.json'
import browser from './browser.json'
import { examples } from './examples.js'

export const version = catalog.version
export const count = Object.keys(catalog.entries).length
export const comments = Object.values(catalog.entries).filter((item) => item.doc).length
const runnable = new Set(browser)
export const exampleCount = [...examples.values()].filter((item) =>
  item.source.includes('test "'),
).length
export const inBrowser = runnable.size

export const topics = [
  [
    'basics',
    'Language basics',
    'str bool array slice tuple unit ownership Copy Clone Box documentation',
  ],
  [
    'collections',
    'Collections',
    'Vec Map Set VecDeque slice BTreeMap BTreeSet SecureMap BinaryHeap Range iter',
  ],
  [
    'strings',
    'Text and bytes',
    'str text bytes bytes.Bytes u8 text.len text.char_count text.grapheme_count text.split text.trim bytes.of_str bytes.to_str bytes.validate_utf8',
  ],
  [
    'numbers',
    'Numbers',
    'u8 u16 u32 u64 i8 i16 i32 i64 f32 f64 num num.parse_i32 num.parse_u64 num.clamp',
  ],
  [
    'errors',
    'Options and failures',
    'failures Option Result NotFound Overflow Malformed DivByZero sys.IoError Option.unwrap_or Result.ok',
  ],
  [
    'files',
    'Files and paths',
    'sys.Fs sys.MemFs sys.Fs.read_text sys.Fs.read sys.write_text sys.Fs.write sys.Fs.exists path path.join path.file_name path.extension path.parent',
  ],
  [
    'io',
    'Input and output',
    'sys.Stdio sys.Stdio.write_out sys.Stdio.eprintln sys.Stdio.read_all_bytes sys.Stdio.Capture sys.Env sys.Env.arg sys.Env.var io',
  ],
  [
    'time',
    'Time and randomness',
    'time time.Duration time.millis time.seconds sys.Clock sys.Clock.now sys.Clock.sleep sys.Clock.Test rand rand.Rng rand.seeded rand.Rng.below rand.Rng.shuffle',
  ],
  [
    'json',
    'JSON',
    'json Json json.decode json.encode json.decode_bytes json.Value json.Value.get json.Bad',
  ],
  [
    'testing',
    'Testing',
    'test test.assert_eq sys.MemFs sys.Stdio.Capture sys.Clock.Test sys.Env.Empty documentation',
  ],
]
export const common = [
  ['Create a growable list', 'Vec'],
  ['Add an item to a list', 'Vec.push'],
  ['Get the bytes of a string', 'bytes.of_str'],
  ['Convert a byte to an integer', 'u8.to_i32'],
  ['Read a text file', 'sys.Fs.read_text'],
  ['Look up a key', 'Map.lookup'],
  ['Parse a number', 'num.parse_u64'],
  ['Handle a missing value', 'Option.unwrap_or'],
]
export const types = [
  'str',
  'bool',
  'u8',
  'u16',
  'u32',
  'u64',
  'i8',
  'i16',
  'i32',
  'i64',
  'f32',
  'f64',
  'slice',
  'array',
  'tuple',
  'unit',
]
const guides = {
  reading: 'Reading an example',
  failures: 'Handling a failure',
  ownership: 'Reading a signature',
  documentation: 'Documentation comments',
}
const names = {
  slice: '[T]',
  array: '[T; N]',
  unit: '()',
  tuple: '(T, U)',
}
const introductions = {
  'std.sys': 'Services for the filesystem, process, clock, terminal and other host facilities.',
  'std.path': 'Work with file names, extensions and directories as strings.',
  'std.json': 'Read and write JSON documents, values and typed records.',
  'std.time': 'Represent a time span, format dates and read instants.',
  'std.rand': 'Generate repeatable sequences of numbers and shuffle collections.',
  'std.iter': 'Create ranges and work with iterators.',
  'std.test': 'Assertions, temporary resources and tools for testing programs.',
  'std.io': 'Read and write buffered data.',
  'std.tasks': 'Run concurrent work with tasks and scopes.',
  'std.sync': 'Coordinate access to shared data.',
  'std.hash': 'Compute hashes and work with hash algorithms.',
  'std.url': 'Parse and assemble URLs.',
  'std.enc': 'Encode and decode binary data.',
  'std.log': 'Record events from a program.',
  'std.mem': 'Inspect memory layout and work with storage.',
  'std.ffi': 'Call functions at a foreign language boundary.',
  'std.os': 'Operating system interfaces.',
  'std.rt': 'Low-level support used by the Blood runtime.',
}
const typeNames = new Set(
  types.map((name) => (/^([uif]\d+|bool|slice)$/.test(name) ? 'std.' : '') + name),
)
export const kinds = {
  fn: 'Function',
  struct: 'Struct',
  enum: 'Enum',
  trait: 'Trait',
  refined: 'Refined type',
  const: 'Constant',
  service: 'Service',
  layer: 'Layer',
  bundle: 'Bundle',
  module: 'Module',
  primitive: 'Primitive',
  guide: 'Guide',
}
export const items = new Map()
function insert(id, entry = {}) {
  const short = id.replace(/^std\./, '')
  const name = short.split('.').at(-1)
  const parent = id.includes('.') ? id.slice(0, id.lastIndexOf('.')) : 'std'
  const example = examples.get(id)
  const kind =
    entry.kind || (typeNames.has(id) ? 'primitive' : Object.hasOwn(guides, id) ? 'guide' : 'module')
  const label = guides[id] || names[short] || short
  const intro = example?.intro || introductions[id] || entry.doc || ''
  const item = {
    id,
    name,
    short,
    label,
    parent,
    kind,
    intro,
    example,
    runnable: runnable.has(id),
    children: [],
    ...entry,
  }
  items.set(id, item)
  if (parent !== 'std') {
    if (!items.has(parent)) insert(parent)
    items.get(parent).children.push(item)
  }
}
for (const [id, entry] of Object.entries(catalog.entries)) insert(id, entry)
for (const id of examples.keys()) if (!items.has(id)) insert(id)
items.get('str').children = items
  .get('std.text')
  .children.filter(
    (item) => item.kind === 'fn' && /\(\s*(?:mut |move )?\w+: (?:view )?str[,)]/.test(item.sig),
  )
export const all = [...items.values()]
export function resolve(key) {
  return items.get(key) || items.get('std.' + key)
}

const aliases = {
  'growable list': 'Vec',
  'array list': 'Vec',
  'new list': 'Vec.new',
  'create vector': 'Vec.new',
  'add to vector': 'Vec.push',
  'add item to vector': 'Vec.push',
  'append to vector': 'Vec.push',
  'append to list': 'Vec.push',
  'push to vector': 'Vec.push',
  'first element': 'Vec.get',
  'first item': 'Vec.get',
  'get element': 'Vec.get',
  'get item': 'Vec.get',
  'length of vector': 'Vec.len',
  'length of list': 'Vec.len',
  'load file': 'sys.Fs.read_text',
  'read file as text': 'sys.Fs.read_text',
  'read file into string': 'sys.Fs.read_text',
  'open text file': 'sys.Fs.read_text',
  'load file as bytes': 'sys.Fs.read',
  'read file as bytes': 'sys.Fs.read',
  'read binary file': 'sys.Fs.read',
  'write text file': 'sys.write_text',
  'save file': 'sys.write_text',
  'write to file': 'sys.write_text',
  'get length of string': 'text.len',
  'length of string': 'text.len',
  'count bytes': 'text.len',
  'count characters': 'text.char_count',
  'split string': 'text.split',
  'join strings': 'text.join',
  'read lines': 'text.lines',
  'split into lines': 'text.lines',
  'byte array': 'bytes',
  'byte buffer': 'bytes.Bytes',
  'get bytes from string': 'bytes.of_str',
  'get bytes of string': 'bytes.of_str',
  'convert string to bytes': 'bytes.of_str',
  'convert bytes to string': 'bytes.to_str',
  'utf8 bytes': 'bytes.of_str',
  'to bytes': 'bytes.of_str',
  'iterate over bytes': 'bytes.of_str',
  'print line': 'sys.Stdio.write_out',
  'write to stdout': 'sys.Stdio.write_out',
  'read stdin': 'sys.Stdio.read_all_bytes',
  'random integer': 'rand.Rng.below',
  'random number': 'rand.Rng.below',
  'parse json': 'json.decode',
  'read json': 'json.decode',
  'write json': 'json.encode',
  'parse float': 'num.parse_f64',
  'check for overflow': 'u64.checked_add',
  'absolute value': 'i32.abs',
  'square root': 'f64.sqrt',
  'handle failure': 'failures',
  'handle errors': 'failures',
  'handle error': 'failures',
  catch: 'failures',
  'documentation comments': 'documentation',
  'doc comments': 'documentation',
  'doc comment': 'documentation',
  'test example': 'reading',
  example: 'reading',
  'test block': 'reading',

  string: 'str',
  'string bytes': 'bytes.of_str',
  'str to vec': 'bytes.of_str',
  byte: 'u8',
  to_i32: 'u8.to_i32',
  len: 'Vec.len',
  'parse string': 'num.parse_i32',
  'string length': 'text.len',
  'str length': 'text.len',
  'str.len': 'text.len',
  'string to bytes': 'bytes.of_str',
  'str to bytes': 'bytes.of_str',
  'bytes to string': 'bytes.to_str',
  'bytes to str': 'bytes.to_str',
  'read file': 'sys.Fs.read_text',
  'open file': 'sys.Fs.read_text',
  'read a file': 'sys.Fs.read_text',
  'read text file': 'sys.Fs.read_text',
  'read bytes': 'sys.Fs.read',
  print: 'sys.Stdio.write_out',
  println: 'sys.Stdio.write_out',
  stdout: 'sys.Stdio.write_out',
  'write file': 'sys.write_text',
  'parse integer': 'num.parse_i32',
  'parse number': 'num.parse_i32',
  'string to int': 'num.parse_i32',
  'convert integer': 'num',
  cast: 'num',
  'byte to integer': 'u8.to_i32',
  append: 'Vec.push',
  push: 'Vec.push',
  list: 'Vec',
  vector: 'Vec',
  dictionary: 'Map',
  hashmap: 'Map',
  index: 'Vec.get',
  length: 'Vec.len',
  '[]': 'slice',
  '()': 'unit',
  '?': 'failures',
  '??': 'failures',
  json: 'json',
  try: 'failures',
  fails: 'failures',
  '///': 'documentation',
  docs: 'documentation',
  mut: 'ownership',
  move: 'ownership',
  borrow: 'ownership',
  '?discard': 'Discard',
}
for (const [phrase, id] of common) aliases[phrase.toLowerCase()] = id
const searchIndex = all.map((item) => {
  const { short, name, example, intro, kind } = item
  const path = short.toLowerCase()
  const words = (
    path.replace(/[._]/g, ' ') +
    ' ' +
    (example?.keys || '') +
    ' ' +
    kind
  ).toLowerCase()
  return {
    item,
    path,
    leaf: name.toLowerCase(),
    words,
    body: (words + ' ' + intro.replace(/[\x60[\]]/g, ' ')).toLowerCase(),
  }
})

export function search(query) {
  let q = query
    .trim()
    .replaceAll('::', '.')
    .replace(/^std\./i, '')
    .replace(/^\.|(\(\))$/g, '')
    .replace(/<.*>/, '')
    .trim()
  if (!q && query.trim() === '()') q = '()'
  if (/^\[.+\]$/.test(q)) q = q.includes(';') ? 'array' : 'slice'
  if (!q) return []
  const raw = q
  q = q.toLowerCase().replace(/^(string|str)\./, 'text.')
  const phrase = q.includes(' ')
    ? q
        .replace(/[?.!]+$/, '')
        .replace(/^(?:how (?:do i|can i|to)|can i) /, '')
        .split(/\s+/)
        .filter((t) => !['a', 'an', 'the'].includes(t))
        .join(' ')
    : q
  const conversion = phrase.match(
    /^(?:convert |cast )?([uif]\d+)\s+(?:to|as|into|->)\s+([uif]\d+)$/,
  )
  let intent
  if (conversion) intent = resolve(conversion[1] + '.to_' + conversion[2])
  else if (Object.hasOwn(aliases, q)) intent = resolve(aliases[q])
  else if (Object.hasOwn(aliases, phrase)) intent = resolve(aliases[phrase])
  const tokens = phrase
    .split(/\s+/)
    .filter(
      (w) => !['the', 'a', 'an', 'in', 'how', 'do', 'i', 'to', 'of', 'and', 'with'].includes(w),
    )
  const results = []
  for (const { item, path, leaf, words, body } of searchIndex) {
    let rank
    if (raw === item.short) rank = 0
    else if (item === intent) rank = 1
    else if (path === q) rank = 2
    else if (leaf === q) rank = 3
    else if (path.endsWith('.' + q)) rank = 4
    else if (leaf.startsWith(q) || path.startsWith(q)) rank = 5
    else if (path.includes(q)) rank = 6
    else if (tokens.length && tokens.every((t) => words.includes(t))) rank = 7
    else if (q.length > 2 && tokens.length && tokens.every((t) => body.includes(t))) rank = 8
    else continue
    results.push({
      item,
      score: rank * 100 + (item.example ? 0 : 15) + Math.min(14, path.length / 4),
    })
  }
  return results.sort((a, b) => a.score - b.score).map((result) => result.item)
}

export function sourceLink(item) {
  return (
    'https://github.com/anomalyco/blood/blob/v' +
    version +
    '/' +
    item.file +
    (item.line ? '#L' + item.line : '')
  )
}

export function summary(item) {
  if (!item.intro) {
    if (item.kind === 'module')
      return 'Browse ' + item.children.length + ' entries in this namespace.'
    return item.sig
  }
  let text = item.intro
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replaceAll('`', '')
    .replace(/\s+/g, ' ')
    .trim()
  text = text.split(/(?<=\.) (?=[A-Z])/)[0]
  return text.length > 135 ? text.slice(0, 132).replace(/\s+\S*$/, '') + '…' : text
}

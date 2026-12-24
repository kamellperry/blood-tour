// Split only at the outer level. A comma inside Map<K, V>, (A, B) or |A, B| belongs to the type.
function argumentsOf(text) {
  const parts = []
  let depth = 0,
    closure = false,
    start = 0
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if ('(<[{'.includes(c)) depth++
    if (')>]}'.includes(c) && text[i - 1] !== '-') depth--
    if (c === '|') closure = !closure
    if (c === ',' && !closure && !depth) {
      parts.push(text.slice(start, i).trim())
      start = i + 1
    }
  }
  if (text.slice(start).trim()) parts.push(text.slice(start).trim())
  return parts
}

const roles = {
  'std.Vec.push': {
    v: 'The vector that grows. A method call supplies this argument before the dot.',
    x: 'The new last element. The vector takes ownership of it.',
  },
  'std.Vec.pop': { v: 'The vector to shorten by one element.' },
  'std.Vec.len': { v: 'The vector whose elements you want to count.' },
  'std.Vec.get': {
    v: 'The vector to read. It stays available after this call.',
    i: 'The zero-based index. The last valid index is one less than the length.',
  },
  'std.Vec.get_view': {
    v: 'The vector that owns the item.',
    i: 'The zero-based index. A missing position gives you `.None`.',
  },
  'std.Vec.new': { T: 'The element type. Write `Vec.new<u8>()` to make a list of bytes.' },
  'std.Vec.with_capacity': {
    cap: 'Space to reserve, measured in elements. The new vector still has length zero.',
  },
  'std.Vec.map': {
    v: 'The original vector. The call only reads it.',
    f: 'The operation to apply to each item. Each result becomes an element of the new vector.',
  },
  'std.Map.get': {
    m: 'The map to search.',
    k: 'The key to find. The key type must support equality and hashing.',
  },
  'std.Map.insert': {
    m: 'The map to update.',
    k: 'The key to store.',
    v: 'The value to associate with that key.',
  },
  'std.text.len': { s: 'The string whose encoded bytes you want to count.' },
  'std.text.byte': { s: 'The string to read.', i: 'An offset in bytes, starting at zero.' },
  'std.bytes.of_str': { s: 'The source text. Its UTF-8 bytes are copied into a new vector.' },
  'std.bytes.to_str': { bytes: 'A borrowed slice of bytes. Blood checks their UTF-8 encoding.' },
  'std.sys.Fs.read_text': { path: 'The file name as text, resolved by the active filesystem.' },
  'std.sys.Fs.read': { path: 'The path to read. The result contains the original bytes.' },
  'std.sys.write_text': {
    path: 'The destination file.',
    text: 'The contents to write, encoded as UTF-8.',
  },
  'std.rand.Rng.below': {
    r: 'The generator to advance.',
    n: 'The first integer outside the range. It must be greater than zero.',
  },
}

export function explain(item) {
  if (item.kind !== 'fn') return []
  const { sig, id } = item
  const head = sig.match(/\bfn\s+[\w.#]+(?:<([^()]*)>)?\s*\(/)
  if (!head) return []
  const start = head.index + head[0].length
  let end = start,
    depth = 1
  for (; end < sig.length; end++) {
    if (sig[end] === '(') depth++
    if (sig[end] === ')' && !--depth) break
  }
  if (depth) return []
  const rows = []
  const params = argumentsOf(sig.slice(start, end))
  for (const param of params) {
    const parts = param.match(/^(?:\.\.\.)?(?:(move|mut|view)\s+)?(?:r#)?(\w+):\s*(.+)$/)
    if (!parts) return []
    const [, mode, name, type] = parts
    let role = roles[id]?.[name]
    if (!role) {
      if (mode === 'mut') role = 'The function can change this value. The caller keeps it.'
      else if (mode === 'move')
        role =
          'The function takes this value. Pass ownership with `move` unless the type can be copied.'
      else if (type.startsWith('|') || type.startsWith('fn('))
        role = 'A function you supply. The type describes its inputs and result.'
      else if (type.startsWith('[') && !type.includes(';'))
        role = 'A slice to read. Its owner keeps the underlying data.'
      else if (name === 's' && type === 'str' && id.startsWith('std.num.parse_'))
        role =
          'The text to parse. Trim leading and trailing spaces first if your input allows them.'
      else if (name === 'x' && item.name.startsWith('to_'))
        role = 'The value to convert. The original stays available.'
      else role = 'An input the function can read. The caller keeps the value.'
    }
    rows.push([param, role])
  }
  if (params.length === 0)
    rows.push(['()', 'Call with empty parentheses. There are no input values.'])
  const suffix = sig.slice(end + 1).trim()
  const ret =
    suffix
      .match(/^->\s*(.+?)(?=\s+(?:fails|needs|requires|ensures|where|from|=)\b|$)/)?.[1]
      ?.split(' = ')[0] || '()'
  rows.push([
    '→ ' + ret,
    ret === '()'
      ? 'Returns unit. There is no result to store.'
      : ret.startsWith('view ')
        ? 'The result borrows data from an existing value.'
        : 'The type of the result when the call succeeds.',
  ])
  const service = suffix.match(/\bneeds\s+(\{[^}]*\}|\w+)/)?.[1]
  const errors = suffix.match(/\bfails\s+(\{[^}]*\}|\w+)/)?.[1]
  if (service)
    rows.push([
      'needs ' + service,
      'The caller must provide these services, directly or through its own environment.',
    ])
  if (errors)
    rows.push(['fails ' + errors, 'Handle a failure here or use `?` to pass it to the caller.'])
  const requirement = suffix.match(/\brequires\s+(.+?)(?:\s+ensures\s|$)/)?.[1]
  if (requirement)
    rows.push(['requires ' + requirement, 'This condition must hold before the call.'])
  for (const variable of argumentsOf(head[1] || '')) {
    const [name, bound] = variable.split(/:\s*/)
    const role =
      roles[id]?.[name] ||
      (bound === '?Discard'
        ? 'Ordinarily, `' +
          name +
          '` must be safe to drop when it goes out of scope. The question mark allows a type that requires explicit cleanup, such as an open file.'
        : bound
          ? 'The type you use for `' + name + '` must satisfy the listed traits.'
          : 'A type chosen for this call. Each occurrence of `' +
            name +
            '` stands for that same type.')
    rows.push([variable, role])
  }
  return rows
}

// The tour accepts a subset of Blood. Parse it as data, never as JavaScript.
const precedence = new Map([
  ['??', 1],
  ['||', 2],
  ['&&', 3],
  ['==', 4],
  ['!=', 4],
  ['is', 4],
  ['<', 5],
  ['>', 5],
  ['<=', 5],
  ['>=', 5],
  ['..', 6],
  ['..=', 6],
  ['+', 7],
  ['-', 7],
  ['*', 8],
  ['/', 8],
  ['%', 8],
])

export function diagnostic(source, at, message) {
  const before = source.slice(0, at)
  return Error(
    'main.blood:' +
      before.split('\n').length +
      ':' +
      (at - before.lastIndexOf('\n')) +
      '\n' +
      message,
  )
}

function lex(source) {
  const tokens = []
  const pattern =
    /\s+|\/\/[^\n]*|[A-Za-z_]\w*|\d+(?:\.\d+)?(?:[ui]64)?|\.\.=?|=>|->|\?\?|&&|\|\||[!=<>+*%/-]=|./guy
  let pos = 0
  function scan(stopAtBrace = false) {
    while (pos < source.length) {
      const at = pos
      pattern.lastIndex = pos
      const text = pattern.exec(source)[0]
      pos = pattern.lastIndex
      if (/^\s|^\/\//.test(text)) continue
      if (text === '}' && stopAtBrace) return
      if (text === '"') {
        const parts = []
        let value = ''
        while (pos < source.length && source[pos] !== '"') {
          const c = source[pos++]
          if (c === '\\') {
            const u = /^u\{([\da-f]{1,6})\}/i.exec(source.slice(pos))
            if (u) {
              value += String.fromCodePoint(parseInt(u[1], 16))
              pos += u[0].length
            } else {
              const escapes = { n: '\n', r: '\r', t: '\t', '"': '"', '\\': '\\', 0: '\0' }
              if (!Object.hasOwn(escapes, source[pos]))
                throw diagnostic(source, pos, 'Unknown escape sequence.')
              value += escapes[source[pos++]]
            }
          } else if (c !== '$') value += c
          else if (source[pos] === '$') {
            pos++
            value += '$'
          } else {
            parts.push(value)
            value = ''
            const start = tokens.length
            if (source[pos] === '{') {
              pos++
              scan(true)
            } else {
              const name = /^[a-z_]\w*/i.exec(source.slice(pos))?.[0]
              if (!name)
                throw diagnostic(source, pos, 'Use $$ for a dollar sign or $name for a value.')
              tokens.push({ text: name, at: pos })
              pos += name.length
            }
            parts.push(tokens.splice(start))
          }
        }
        if (pos >= source.length)
          throw diagnostic(source, at, 'Close this string with a double quote.')
        pos++
        tokens.push({ text, at, parts: [...parts, value] })
      } else {
        tokens.push({ text, at })
        if (text === '{' && stopAtBrace) {
          scan(true)
          tokens.push({ text: '}', at: pos - 1 })
        }
      }
    }
    if (stopAtBrace) throw diagnostic(source, pos, 'Expected a closing brace.')
  }
  scan()
  return tokens
}

export function parse(source) {
  const functions = new Map(),
    types = new Map(),
    tests = []
  let tokens = lex(source),
    index = 0
  const peek = () => tokens[index] ?? { text: '', at: source.length }
  const is = (t) => peek().text === t
  const error = (message) => {
    throw diagnostic(source, peek().at, message)
  }
  function take(t) {
    if (t !== undefined && !is(t)) error('Expected ' + t + ' here.')
    if (!peek().text) error('Unexpected end of file.')
    return tokens[index++]
  }
  const eat = (t) => is(t) && take()
  const name = () => (/^[a-z_]\w*$/i.test(peek().text) ? take().text : error('Expected a name.'))
  function path() {
    let s = name()
    while (eat('.')) s += '.' + name()
    return s
  }
  function list(end, item, optionalComma = false) {
    const items = []
    while (!eat(end)) {
      items.push(item())
      if (!eat(',') && !optionalComma && !is(end)) error('Expected a comma or ' + end + '.')
    }
    return items
  }
  function type() {
    const n = path()
    if (eat('<')) list('>', type)
    return n
  }
  function pattern() {
    if (eat('.')) return { tag: name(), names: eat('(') ? list(')', name) : [] }
    if (eat('(')) return { names: list(')', name) }
    return { names: [name()] }
  }
  function block() {
    const at = take('{').at,
      items = []
    while (!eat('}')) {
      const at = peek().at
      if (eat('let')) {
        const bind = pattern(),
          annotation = eat(':') ? type() : null
        take('=')
        const value = expr()
        items.push({
          kind: 'let',
          at,
          bind,
          annotation,
          value,
          otherwise: eat('else') ? block() : null,
        })
      } else if (eat('for')) {
        const variable = name()
        take('in')
        items.push({ kind: 'for', at, variable, range: expr(), body: block() })
      } else if (eat('while')) items.push({ kind: 'while', at, condition: expr(), body: block() })
      else if (eat('provide')) {
        take('{')
        const providers = list('}', path)
        items.push({ kind: 'provide', providers, at, body: block() })
      } else if (is('break') || is('continue')) items.push({ kind: take().text, at })
      else if (is('return') || is('fail') || is('assert')) {
        const kind = take().text
        items.push({ kind, at, value: kind === 'return' && is('}') ? null : expr() })
      } else {
        const target = expr()
        if (['=', '+=', '-=', '*=', '/=', '%='].includes(peek().text))
          items.push({ kind: 'assign', target, at, op: take().text, value: expr() })
        else items.push(target)
      }
      eat(';')
    }
    return { kind: 'block', at, items }
  }
  function prefix() {
    const { at, text, parts } = take()
    if (text === '"') {
      const values = parts.map((part) => {
        if (typeof part === 'string') return part
        const prev = tokens,
          cursor = index
        tokens = part
        index = 0
        const value = expr()
        if (peek().text) error('Unexpected token in the interpolation.')
        tokens = prev
        index = cursor
        return value
      })
      return { kind: 'string', at, values }
    }
    if (/^\d/.test(text))
      return {
        kind: 'literal',
        at,
        value: text.includes('.') ? Number(text) : BigInt(text.replace(/[iu]64$/, '')),
      }
    if (text === 'true' || text === 'false') return { kind: 'literal', at, value: text === 'true' }
    if (text === '(') {
      const value = expr()
      take(')')
      return value
    }
    if (text === '[') return { kind: 'array', at, items: list(']', () => expr()) }
    if (text === 'all') {
      take('{')
      return { kind: 'array', at, items: list('}', () => expr()) }
    }
    if (text === 'if') {
      const condition = expr(),
        yes = block()
      return {
        kind: 'if',
        at,
        condition,
        yes,
        no: eat('else') ? (is('if') ? prefix() : block()) : null,
      }
    }
    if (text === 'match') {
      const value = expr()
      take('{')
      const arms = list(
        '}',
        () => {
          const bind = pattern()
          take('=>')
          return { bind, body: is('{') ? block() : expr() }
        },
        true,
      )
      return { kind: 'match', at, value, arms }
    }
    if (['-', '!', 'try', 'move', 'mut'].includes(text)) return { kind: text, at, value: expr(9) }
    if (text === '.')
      return { kind: 'variant', at, tag: name(), items: eat('(') ? list(')', () => expr()) : [] }
    if (!/^[a-z_]\w*$/i.test(text)) throw diagnostic(source, at, 'Unexpected ' + text + '.')
    if (types.get(text)?.kind === 'struct' && eat('{')) {
      const fields = list(
        '}',
        () => {
          const key = name()
          return [key, eat(':') ? expr() : { kind: 'name', at, key }]
        },
        true,
      )
      return { kind: 'record', type: text, fields, at }
    }
    return { kind: 'name', key: text, at }
  }
  function expr(min = 0) {
    let left = prefix()
    while (true) {
      const { text, at } = peek()
      if (eat('.')) left = { kind: 'field', at, object: left, key: name() }
      else if (eat('[')) {
        left = { kind: 'index', at, object: left, key: expr() }
        take(']')
      } else if (eat('(')) left = { kind: 'call', at, callee: left, args: list(')', () => expr()) }
      else if (eat('?')) left = { kind: 'propagate', at, value: left }
      else if (is('<') && (left.key === 'new' || left.key === 'Option')) {
        take()
        list('>', type)
      } else if (is('{') && left.kind === 'field' && ['filter', 'map'].includes(left.key)) {
        take()
        const arg = name()
        take('=>')
        left = { kind: 'closure', at, object: left.object, operation: left.key, arg, value: expr() }
        take('}')
      } else if ((precedence.get(text) ?? -1) >= min) {
        take()
        if (text === 'is') left = { kind: 'is', at, left, bind: pattern() }
        else left = { kind: 'binary', at, left, op: text, right: expr(precedence.get(text) + 1) }
      } else return left
    }
  }
  function field() {
    eat('priv') || eat('pub')
    const key = name()
    take(':')
    return { key, type: type(), initial: eat('=') ? expr() : null }
  }
  take('namespace')
  path()
  eat(';')
  while (peek().text) {
    if (eat('@')) {
      take('derive')
      take('(')
      list(')', path)
      continue
    }
    eat('pub') || eat('priv')
    const { text, at } = take()
    if (text === 'fn') {
      const key = path()
      if (eat('<')) list('>', name)
      take('(')
      const params = list(')', () => ({
        mode: eat('mut') ? 'mut' : eat('move') ? 'move' : null,
        ...field(),
      }))
      const result = eat('->') ? type() : null
      while (is('needs') || is('fails')) {
        take()
        take('{')
        list('}', type)
      }
      if (functions.has(key)) error('Duplicate function ' + key + '.')
      functions.set(key, { key, at, params, result, body: block() })
    } else if (text === 'test') {
      const title = take('"').parts.join('')
      tests.push({ title, body: block() })
    } else if (text === 'struct' || text === 'enum') {
      const key = name()
      take('{')
      const fields = list(
        '}',
        text === 'struct'
          ? field
          : () => ({ key: name(), fields: eat('{') ? list('}', field, true) : [] }),
        true,
      )
      types.set(key, { kind: text, fields })
    } else
      throw diagnostic(
        source,
        at,
        'Unexpected declaration ' + text + '. The browser supports the syntax used in the tour.',
      )
  }
  return { functions, types, tests }
}

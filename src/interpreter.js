import { parse, diagnostic } from './parser.js'

const maxU64 = (1n << 64n) - 1n
const moved = Symbol()
const variant = (tag, ...items) => ({ tag, items })
const some = (value) => (value === undefined ? variant('None') : variant('Some', value))
class Failure {
  constructor(value) {
    this.value = value
  }
}
class Return {
  constructor(value) {
    this.value = value
  }
}
const stop = Symbol(),
  next = Symbol()

class Scope {
  constructor(parent) {
    this.parent = parent
    this.locals = new Map()
  }
  define(name, value, writable = true) {
    this.locals.set(name, { value, writable })
  }
  find(name) {
    return this.locals.get(name) ?? this.parent?.find(name)
  }
}

function path(node) {
  if (node.kind === 'name') return node.key
  if (node.kind === 'field') return path(node.object) + '.' + node.key
  return ''
}

function* range(start, end, inclusive) {
  for (let i = start; i < end || (inclusive && i === end); i++) yield i
}

function bind(pattern, value, scope) {
  if (pattern.tag && pattern.tag !== value?.tag) return false
  const values = pattern.tag ? value.items : pattern.names.length > 1 ? value : [value]
  pattern.names.forEach((key, i) => scope.define(key, values[i]))
  return true
}

export function interpret(source, mode = 'run') {
  if (source.length > 32768) throw Error('Keep the example under 32 KiB.')
  const { functions, types, tests } = parse(source)
  let output = '',
    steps = 100000,
    allocated = 0,
    fs = null
  function problem(node, message) {
    throw diagnostic(source, node.at, message)
  }
  function check(node, value, type) {
    if (!type) return value
    const valid =
      type === 'u64'
        ? typeof value === 'bigint' && value >= 0n && value <= maxU64
        : type === 'i64'
          ? typeof value === 'bigint' && BigInt.asIntN(64, value) === value
          : type === 'str'
            ? typeof value === 'string'
            : type === 'bool'
              ? typeof value === 'boolean'
              : type === 'Vec'
                ? Array.isArray(value)
                : type === 'Option'
                  ? ['Some', 'None'].includes(value?.tag)
                  : types.get(type)?.kind === 'struct'
                    ? value?.type === type
                    : true
    if (!valid) problem(node, 'Expected ' + type + '.')
    return value
  }
  function slot(node, scope, write = false) {
    if (node.kind !== 'name')
      problem(node, 'This operation needs a local variable in the tour interpreter.')
    const s = scope.find(node.key)
    if (!s) problem(node, 'Unknown name ' + node.key + '.')
    if (s.value === moved) problem(node, node.key + ' has already been moved.')
    if (write && !s.writable) problem(node, node.key + ' is borrowed. Use mut to change it.')
    return s
  }
  function math(node, a, op, b) {
    if (op === '==') return a === b
    if (op === '!=') return a !== b
    if (typeof a !== typeof b) problem(node, 'Use the same type on both sides of ' + op + '.')
    if (op === '<') return a < b
    if (op === '>') return a > b
    if (op === '<=') return a <= b
    if (op === '>=') return a >= b
    if (!['number', 'bigint'].includes(typeof a)) problem(node, 'Expected numbers.')
    if (op === '..' || op === '..=') return range(a, b, op === '..=')
    if ((op === '/' || op === '%') && !b) problem(node, 'Division by zero.')
    const value =
      op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : op === '/' ? a / b : a % b
    if (typeof value === 'bigint' && (value > maxU64 || value < -(1n << 63n)))
      problem(node, 'Integer overflow.')
    return value
  }
  function invoke(node, fn, args, caller) {
    if (fn.params.length !== args.length)
      problem(node, fn.key + ' expects ' + fn.params.length + ' arguments.')
    const scope = new Scope()
    fn.params.forEach((param, i) => {
      const arg = args[i]
      const mode = ['mut', 'move'].includes(arg.kind) ? arg.kind : null
      if (mode !== param.mode)
        problem(
          arg,
          param.mode
            ? 'Pass this argument with ' + param.mode + '.'
            : 'This parameter only borrows its argument.',
        )
      const v = evaluate(arg, caller)
      check(arg, v, param.type)
      const variants = types.get(param.type)
      if (variants?.kind === 'enum') {
        if (!variants.fields.some((f) => f.key === v?.tag))
          problem(arg, 'Unknown variant of ' + param.type + '.')
        v.type = param.type
      }
      scope.define(param.key, v, !!mode)
    })
    let result
    try {
      result = evaluate(fn.body, scope)
    } catch (e) {
      if (!(e instanceof Return)) throw e
      result = e.value
    }
    return check(fn.body, result, fn.result)
  }
  function call(node, scope) {
    const { callee, args } = node,
      key = path(callee)
    if (functions.has(key)) return invoke(callee, functions.get(key), args, scope)
    const values = () => args.map((arg) => evaluate(arg, scope))
    if (key === 'std.sys.Stdio.write_out') {
      output += check(node, values()[0], 'str')
      if (output.length > 65536) problem(node, 'Output exceeded 64 KiB.')
      return
    }
    if (key === 'std.num.clamp') {
      const [n, lower, upper] = values()
      return n < lower ? lower : n > upper ? upper : n
    }
    if (key === 'std.num.min' || key === 'std.num.max') {
      const [a, b] = values()
      return (key.endsWith('min') ? a < b : a > b) ? a : b
    }
    if (key === 'std.num.parse_u64') {
      const [text] = values()
      if (!/^\d+$/.test(text) || BigInt(text) > maxU64) throw new Failure('Invalid u64')
      return BigInt(text)
    }
    if (key === 'Map.new') return new Map()
    if (key === 'Option.Some') return some(values()[0])
    if (key === 'std.sys.Fs.read_text' || key === 'std.sys.write_text') {
      if (!fs) problem(node, 'Use provide { std.sys.MemFs } for in-memory files.')
      const [file, content] = values()
      if (key === 'std.sys.write_text') {
        fs.set(file, content)
        return
      }
      if (!fs.has(file)) throw new Failure('File not found')
      return fs.get(file)
    }
    if (callee.kind !== 'field') problem(callee, 'Unknown function ' + key + '.')
    const object = callee.object,
      method = callee.key
    const receiver = evaluate(object, scope)
    const fn = functions.get(receiver?.type + '.' + method)
    if (fn)
      return invoke(
        callee,
        fn,
        [{ kind: 'literal', value: receiver, at: object.at }, ...args],
        scope,
      )
    const [a, b] = values()
    if (
      method === 'len' &&
      (typeof receiver === 'string' || Array.isArray(receiver) || receiver instanceof Map)
    )
      return BigInt(
        typeof receiver === 'string'
          ? new TextEncoder().encode(receiver).length
          : (receiver.size ?? receiver.length),
      )
    if (method === 'is_empty') return (receiver.size ?? receiver.length) === 0
    if (method === 'is_some') return receiver.tag === 'Some'
    if (method === 'is_none') return receiver.tag === 'None'
    if (method === 'clone' && typeof receiver === 'string') return receiver
    if (method === 'trim' && typeof receiver === 'string') return receiver.trim()
    if (method === 'chars' && typeof receiver === 'string') return receiver[Symbol.iterator]()
    if (method === 'lookup' && receiver instanceof Map) return some(receiver.get(a))
    if ((method === 'get_view' || method === 'get_cloned') && Array.isArray(receiver))
      return some(receiver[a])
    if (method === 'push' || method === 'insert') {
      const target = slot(object, scope, true)
      if (method === 'push' && typeof receiver === 'string') {
        target.value += check(node, a, 'str')
        return
      }
      if (method === 'push' && Array.isArray(receiver)) {
        if (a === receiver) problem(node, 'Cannot add a vector to itself.')
        receiver.push(a)
        return
      }
      if (method === 'insert' && receiver instanceof Map) {
        receiver.set(a, b)
        return
      }
    }
    problem(callee, 'The tour interpreter does not support this call. Try blood run locally.')
  }

  function evaluate(node, scope) {
    if (!node) return
    if (--steps < 0) problem(node, 'Step limit reached. Check your loop and try again.')
    const run = (n) => evaluate(n, scope)
    switch (node.kind) {
      case 'literal':
        return node.value
      case 'string': {
        const pieces = node.values.map((v) => (typeof v === 'string' ? v : run(v)))
        for (const v of pieces) {
          if (!['string', 'number', 'bigint', 'boolean'].includes(typeof v))
            problem(node, 'Interpolate a string, number or boolean.')
          allocated += String(v).length
        }
        if (allocated > 4000000) problem(node, 'Text limit reached.')
        return pieces.join('')
      }
      case 'array':
        return node.items.map(run)
      case 'name':
        return slot(node, scope).value
      case 'mut':
        return slot(node.value, scope, true).value
      case 'move': {
        const s = slot(node.value, scope, true),
          v = s.value
        s.value = moved
        return v
      }
      case 'block': {
        const local = new Scope(scope)
        let result
        for (const item of node.items) result = evaluate(item, local)
        return result
      }
      case 'let': {
        const value = check(node, run(node.value), node.annotation)
        if (!bind(node.bind, value, scope)) return run(node.otherwise)
        if (node.annotation && !node.bind.tag) scope.find(node.bind.names[0]).type = node.annotation
        return
      }
      case 'assign': {
        const s = slot(node.target, scope, true),
          v = run(node.value)
        s.value = check(node, node.op === '=' ? v : math(node, s.value, node.op[0], v), s.type)
        return
      }
      case 'binary': {
        if (node.op === '??') {
          let v
          try {
            v = run(node.left)
          } catch (e) {
            if (e instanceof Failure) return run(node.right)
            throw e
          }
          return v?.tag === 'None' ? run(node.right) : v?.tag === 'Some' ? v.items[0] : v
        }
        const left = run(node.left)
        if (node.op === '&&') return left && run(node.right)
        if (node.op === '||') return left || run(node.right)
        return math(node, left, node.op, run(node.right))
      }
      case 'is':
        return bind(node.bind, run(node.left), scope)
      case '-':
        return -run(node.value)
      case '!':
        return !check(node, run(node.value), 'bool')
      case 'if': {
        const local = new Scope(scope)
        const ok = check(node, evaluate(node.condition, local), 'bool')
        return evaluate(ok ? node.yes : node.no, local)
      }
      case 'for':
      case 'while': {
        const range = node.range ? run(node.range) : null
        const iterator = range?.[Symbol.iterator]?.()
        if (node.range && !iterator) problem(node, 'Expected a range or collection.')
        while (true) {
          const local = new Scope(scope)
          if (iterator) {
            const value = iterator.next()
            if (value.done) break
            local.define(node.variable, value.value)
          } else if (!check(node, run(node.condition), 'bool')) break
          try {
            evaluate(node.body, local)
          } catch (e) {
            if (e === stop) break
            if (e !== next) throw e
          }
        }
        return
      }
      case 'break':
        throw stop
      case 'continue':
        throw next
      case 'call':
        return call(node, scope)
      case 'record': {
        const fields = new Map(node.fields),
          record = new Map()
        for (const f of types.get(node.type).fields) {
          const expr = fields.get(f.key) ?? f.initial
          if (!expr) problem(node, 'Missing field ' + f.key + '.')
          record.set(f.key, check(node, run(expr), f.type))
          fields.delete(f.key)
        }
        if (fields.size) problem(node, 'Unknown field ' + fields.keys().next().value + '.')
        return { type: node.type, record }
      }
      case 'field': {
        if (path(node) === 'Option.None') return variant('None')
        const v = run(node.object)
        if (!v?.record?.has(node.key)) problem(node, 'Unknown field ' + node.key + '.')
        return v.record.get(node.key)
      }
      case 'index': {
        const v = run(node.object),
          i = run(node.key)
        if (!Array.isArray(v) || typeof i !== 'bigint' || i < 0 || i >= v.length)
          problem(node, 'Index out of bounds.')
        return v[i]
      }
      case 'variant':
        return variant(node.tag, ...node.items.map(run))
      case 'match': {
        const value = run(node.value),
          local = new Scope(scope)
        for (const field of types.get(value?.type)?.fields ?? []) {
          if (!node.arms.some((a) => a.bind.tag === field.key || a.bind.names.includes('_')))
            problem(node, 'Missing case .' + field.key + '.')
        }
        for (const arm of node.arms)
          if (bind(arm.bind, value, local)) return evaluate(arm.body, local)
        problem(node, 'No matching case.')
      }
      case 'closure': {
        const items = run(node.object)
        if (!Array.isArray(items)) problem(node, 'Expected a vector.')
        return items[node.operation]((v) => {
          const local = new Scope(scope)
          local.define(node.arg, v)
          return evaluate(node.value, local)
        })
      }
      case 'provide': {
        const old = fs
        for (const provider of node.providers) {
          if (provider === 'std.sys.MemFs') fs = new Map()
          else if (provider !== 'std.tasks.PoolTasks')
            problem(node, 'Unsupported service ' + provider + '.')
        }
        try {
          return run(node.body)
        } finally {
          fs = old
        }
      }
      case 'try':
        try {
          return some(run(node.value))
        } catch (e) {
          if (e instanceof Failure) return some()
          throw e
        }
      case 'propagate':
        return run(node.value)
      case 'fail':
        throw new Failure(run(node.value))
      case 'return':
        throw new Return(run(node.value))
      case 'assert':
        if (run(node.value) !== true) {
          let detail = ''
          for (let local = scope; local; local = local.parent) {
            for (const [name, slot] of local.locals)
              if (typeof slot.value === 'bigint') detail += ' ' + name + ' = ' + slot.value + '.'
          }
          problem(
            node,
            'Assertion failed. ' +
              source.slice(node.at).split('\n')[0].trim() +
              '\n' +
              detail.trim(),
          )
        }
        return
      default:
        problem(node, 'Unsupported syntax.')
    }
  }

  try {
    if (mode === 'test') {
      if (!tests.length) throw Error('No tests found.')
      for (const test of tests) evaluate(test.body, new Scope())
      return tests.map((t) => '✓ ' + t.title).join('\n')
    }
    if (!functions.has('main')) throw Error('Define pub fn main() to run this example.')
    invoke({ at: 0 }, functions.get('main'), [], new Scope())
    return output.trimEnd()
  } catch (e) {
    if (e instanceof Failure) throw Error('Unhandled failure. Use ?? to supply a fallback.')
    if (e === stop || e === next) throw Error('Use break and continue inside a loop.')
    throw e
  }
}

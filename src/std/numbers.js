const integers = ['u8', 'u16', 'u32', 'u64', 'i8', 'i16', 'i32', 'i64']
const floats = ['f32', 'f64']
const bits = (type) => Number(type.slice(1))
function limits(type) {
  const size = 1n << BigInt(bits(type))
  return type.startsWith('u') ? [0n, size - 1n] : [-size / 2n, size / 2n - 1n]
}
const uses = {
  u8: 'One byte. Use it for raw file data, color channels and UTF-8 code units.',
  u16: 'Useful for quantities that exceed one byte, such as a network port.',
  u32: 'Use it for a nonnegative value with a fixed 32-bit representation. A Unicode scalar also fits in this type.',
  u64: 'The type returned by collection lengths. Use it for byte offsets and indices.',
  i8: 'A small signed value. Use it for compact differences that can go below zero.',
  i16: 'A signed value that fits into two bytes. One example is a sample of 16-bit audio.',
  i32: 'A signed integer that occupies four bytes. It can hold every possible byte, including 255.',
  i64: 'Use it for signed counts, changes or time deltas that can exceed the range of an i32.',
}

export function numbers(add) {
  add(
    'bool',
    'A condition has one of two values, `true` or `false`. Combine conditions with `&&` and `||`, and negate with `!`.',
    `let active = true
let paused = false
assert active && !paused`,
    { keys: 'boolean condition true false logical and or', see: 'num.parse_bool Option.is_some' },
  )
  add(
    'num',
    'Compare values or parse text into numbers. Parsing reads digits. A conversion method starts with a value that is already numeric.',
    `let value = std.num.parse_u64("42") ?? 0
assert value.to_i32() == 42i32`,
    {
      keys: 'numbers integer convert cast parse numeric types math',
      see: 'num.parse_i32 num.parse_u64 u8.to_i32 num.clamp',
    },
  )
  for (const type of integers) {
    const [min, max] = limits(type)
    const first = type.startsWith('i') ? '-3' : '12'
    const signed = type.startsWith('i') ? 'signed' : 'unsigned'
    const range = min.toLocaleString('en-US') + ' to ' + max.toLocaleString('en-US')
    add(
      type,
      uses[type] + ' The range is ' + range + '.',
      `let value: ${type} = ${first}
assert value + 1 == ${Number(first) + 1}`,
      {
        keys:
          signed +
          ' integer ' +
          bits(type) +
          ' bit numeric number convert cast ' +
          (type === 'u8' ? 'byte octet' : ''),
        notes:
          'A suffix fixes the type of a literal. For example, `12' +
          type +
          '` has type `' +
          type +
          '`. You can also use a type annotation on the binding.\n\nOrdinary addition traps on overflow. Use `checked_add` to handle it as a failure, `saturating_add` to stop at a limit, or `wrapping_add` for modular arithmetic.',
        see: [
          type + '.MAX',
          type + '.checked_add',
          type + '.saturating_add',
          type + '.wrapping_add',
          'num.parse_' + type,
          type === 'i32' ? 'i32.to_u8' : type + '.to_i32',
        ].join(' '),
      },
    )
    for (const [name, n] of [
      ['MIN', min],
      ['MAX', max],
    ]) {
      const value = 'std.' + type + '.' + name
      add(
        type + '.' + name,
        'The ' +
          (name === 'MIN' ? 'smallest' : 'largest') +
          ' value of `' +
          type +
          '` is `' +
          n +
          '`.',
        'let limit: ' + type + ' = ' + value + '\nassert limit == ' + n,
        { keys: 'minimum maximum bounds limit', see: type + ' ' + type + '.checked_add' },
      )
    }
    add(
      'num.parse_' + type,
      'Read a decimal string as `' +
        type +
        '`. Invalid digits raise `std.Malformed`. A value outside the range raises `std.Overflow`.',
      `let n: Option<${type}> = try std.num.parse_${type}("${first}")
assert n is .Some(${first})
assert (std.num.parse_${type}("12px") ?? 0) == 0`,
      {
        keys: 'parse number string to integer convert decimal',
        see: type + ' Malformed Overflow text.trim',
        notes:
          'The first call asks `try` for an option. If either failure occurs, you get `.None`. The second uses `??` to choose a fallback. A fallback of zero loses the distinction between invalid input and the string `"0"`.',
      },
    )
    const upper = 'std.' + type + '.MAX'
    const lower = 'std.' + type + '.MIN'
    const a = 'let a: ' + type + ' = 12\n'
    if (type.startsWith('i')) {
      add(
        type + '.abs',
        'Return the magnitude of a signed integer. Its most negative value has no positive counterpart in the same type.',
        'let change: ' + type + ' = -7\nassert change.abs() == 7',
        {
          keys: 'absolute value magnitude positive',
          notes: 'Use checked_neg to handle the minimum explicitly when your input can reach it.',
          see: type + '.checked_neg ' + type + '.MIN',
        },
      )
      add(
        type + '.checked_neg',
        'Reverse the sign or report overflow for the most negative value.',
        'let change: ' +
          type +
          ' = -7\nassert change.checked_neg()? == 7\nassert (try ' +
          lower +
          '.checked_neg()) is .Err(_)',
        { keys: 'negate negative', see: type + '.abs ' + type + '.MIN Overflow' },
      )
    } else {
      add(
        type + '.isqrt',
        'Return the greatest integer whose square fits within the input.',
        'let area: ' + type + ' = 15\nassert area.isqrt() == 3\nassert (area + 1).isqrt() == 4',
        { keys: 'integer square root floor', see: 'f64.sqrt' },
      )
      add(
        type + '.checked_neg',
        'Negating an unsigned integer fits in the same type only when the value is zero.',
        'let zero: ' +
          type +
          ' = 0\nassert zero.checked_neg()? == 0\nassert (try (zero + 1).checked_neg()) is .Err(_)',
        { keys: 'negate negative', see: type + ' Overflow' },
      )
    }
    const ops = [
      [
        'checked_add',
        'Add two numbers and report overflow as a failure. Use this when the caller needs to know that the exact sum did not fit.',
        a + 'assert a.checked_add(3)? == 15\nassert (try ' + upper + '.checked_add(1)) is .Err(_)',
      ],
      [
        'checked_sub',
        'Subtract the second value from the first. A result below the minimum or above the maximum raises `std.Overflow`.',
        a + 'assert a.checked_sub(3)? == 9\nassert (try ' + lower + '.checked_sub(1)) is .Err(_)',
      ],
      [
        'checked_mul',
        'Multiply and handle an out-of-range product as a failure.',
        a + 'assert a.checked_mul(3)? == 36\nassert (try ' + upper + '.checked_mul(2)) is .Err(_)',
      ],
      [
        'checked_div',
        'Divide integers. A divisor of zero produces a failure. Only the whole-number part of the quotient remains.',
        a +
          'assert a.checked_div(5)? == 2\nlet missing: Option<' +
          type +
          '> = try a.checked_div(0)\nassert missing is .None',
      ],
      [
        'checked_rem',
        'Return the remainder of integer division. A divisor of zero produces a failure.',
        a +
          'assert a.checked_rem(5)? == 2\nlet missing: Option<' +
          type +
          '> = try a.checked_rem(0)\nassert missing is .None',
      ],
      [
        'wrapping_add',
        'Keep the low ' +
          bits(type) +
          ' bits of the sum. Adding one to the maximum cycles back to the minimum.',
        'assert ' + upper + '.wrapping_add(1) == ' + lower,
      ],
      [
        'wrapping_sub',
        'Keep the low ' +
          bits(type) +
          ' bits of the difference. One below the minimum wraps to the maximum.',
        'assert ' + lower + '.wrapping_sub(1) == ' + upper,
      ],
      [
        'wrapping_mul',
        'Keep the low ' +
          bits(type) +
          ' bits of the product. An overflowing multiplication can produce a smaller value.',
        'assert ' + upper + '.wrapping_mul(2) == ' + (min < 0 ? '-2' : max - 1n),
      ],
      [
        'saturating_add',
        'Add and stop at the closest representable limit on overflow.',
        'assert ' + upper + '.saturating_add(1) == ' + upper,
      ],
      [
        'saturating_mul',
        'Multiply and stop at the closest representable limit on overflow.',
        'assert ' + upper + '.saturating_mul(2) == ' + upper,
      ],
    ]
    for (const [method, intro, code] of ops) {
      add(type + '.' + method, intro, code, {
        keys: 'overflow arithmetic ' + method.replace('_', ' '),
        see: type + ' ' + type + '.MAX ' + type + '.MIN Overflow',
        notes: ['checked_div', 'checked_rem'].includes(method)
          ? 'An explicit `Option` tells `try` to give you `.None` on failure. Use this form if all you need to know is whether the operation succeeded.'
          : '',
      })
    }
  }

  for (const type of [...integers, ...floats]) {
    for (const target of [...integers, ...floats]) {
      if (type === target) continue
      const inputFloat = type[0] === 'f'
      const outputFloat = target[0] === 'f'
      const fits =
        !inputFloat &&
        !outputFloat &&
        limits(type)[0] >= limits(target)[0] &&
        limits(type)[1] <= limits(target)[1]
      const narrow = !inputFloat && !outputFloat && bits(type) > bits(target)
      let desc
      if (inputFloat && !outputFloat)
        desc =
          'The fractional part drops toward zero. Out-of-range values saturate at the nearest limit. NaN becomes zero.'
      else if (outputFloat && inputFloat)
        desc =
          bits(type) < bits(target)
            ? 'Widening preserves the value that was already stored. It cannot recover digits previously lost to rounding.'
            : 'The result can lose precision because fewer bits are available.'
      else if (outputFloat)
        desc =
          bits(type) <= (target === 'f32' ? 24 : 53)
            ? 'Every integer in this type’s range has an exact representation in the target float.'
            : 'Large integers can round to a nearby representable value. Check the precision before using the result as an identifier.'
      else if (fits)
        desc = 'Every value in the source range fits exactly. The numeric value stays the same.'
      else if (narrow)
        desc =
          'The conversion keeps the low ' +
          bits(target) +
          ' bits. Check the bounds first when out-of-range input should produce an error.'
      else
        desc =
          'A change of sign representation can change the value. Compare against the target bounds first if the value must stay the same.'
      const value = inputFloat ? (outputFloat ? '7.5' : '7.75') : type === 'u8' ? '255' : '42'
      const expected = inputFloat
        ? outputFloat
          ? '7.5'
          : '7'
        : type === 'u8' && target === 'i8'
          ? '-1'
          : value
      let code = `let input: ${type} = ${value}
let result = input.to_${target}()
assert result == ${expected}${outputFloat && !expected.includes('.') ? '.0' : ''}${target}`
      if (narrow && target === 'u8')
        code +=
          '\n// 256 needs nine bits. Its lowest eight bits are zero.\nlet high: ' +
          type +
          ' = 256\nassert high.to_u8() == 0'
      add(
        type + '.to_' + target,
        'Convert a `' + type + '` value to `' + target + '`. ' + desc,
        code,
        {
          notes:
            type === 'u8' && target === 'i32'
              ? 'The byte 255 becomes the integer 255. The suffix on `255i32` sets the type of the expected value. To read a number written as text, use `std.num.parse_i32`.'
              : '',
          keys:
            'convert integer cast number ' +
            type +
            ' to ' +
            target +
            ' ' +
            (type === 'u8' ? 'byte ' : '') +
            (outputFloat ? 'float' : ''),
          see: type + ' ' + target + ' ' + target + '.to_' + type + ' num.parse_' + target,
        },
      )
    }
  }
  for (const type of floats) {
    const f = 'let x: ' + type + ' = '
    add(
      type,
      'A ' +
        bits(type) +
        '-bit floating-point number. ' +
        (type === 'f32'
          ? 'Use it when the size of each element matters, as in a large array of measurements.'
          : 'Use it when you need more precision than a 32-bit float can hold.'),
      f + '1.5\nassert x * 2.0 == 3.0',
      {
        keys: 'float real double decimal number',
        see: type + '.sqrt ' + type + '.is_finite ' + type + '.round num.parse_' + type,
      },
    )
    add(
      'num.parse_' + type,
      'Parse a decimal string into a `' + type + '`. Malformed text raises `std.Malformed`.',
      `let n = std.num.parse_${type}("1.25")?
assert n == 1.25${type}`,
      { keys: 'convert string to float decimal', see: type + ' Malformed' },
    )
    for (const [name, description, value, expected] of [
      ['sqrt', 'Compute the square root. A negative input produces NaN.', '9.0', '3.0'],
      ['abs', 'Return the magnitude, removing the sign.', '-2.5', '2.5'],
      ['ceil', 'Round toward positive infinity.', '-2.5', '-2.0'],
      ['floor', 'Round toward negative infinity.', '-2.5', '-3.0'],
      [
        'round',
        'Round to the nearest integer value, with ties away from zero. The result stays a float.',
        '2.5',
        '3.0',
      ],
      ['trunc', 'Drop the fractional part by rounding toward zero.', '-1.75', '-1.0'],
      ['exp', 'Raise the natural base e to this power.', '0.0', '1.0'],
      [
        'ln',
        'Take the natural logarithm. For a finite real result the argument must be positive.',
        '1.0',
        '0.0',
      ],
      ['is_finite', 'Return false for an infinity or NaN.', '3.0', 'true'],
    ])
      add(type + '.' + name, description, f + value + '\nassert x.' + name + '() == ' + expected, {
        see: type + ' ' + type + '.is_nan',
        keys: 'math float ' + name,
      })
    add(
      type + '.is_nan',
      'Check for a not-a-number value. An equality comparison with NaN cannot detect it.',
      `let invalid = std.${type}.NAN
assert invalid.is_nan()`,
      { keys: 'float nan check', see: type + '.is_finite' },
    )
  }
  for (const [method, word, result] of [
    ['min', 'smaller', 3],
    ['max', 'larger', 8],
  ]) {
    add(
      'num.' + method,
      'Return the ' + word + ' of two ordered values.',
      'assert std.num.' + method + '(3u64, 8u64) == ' + result,
      { see: 'num.clamp Ord' },
    )
  }
  add(
    'num.clamp',
    'Keep a number between two inclusive limits. Values inside the range pass through unchanged.',
    `let volume = 120u64
assert std.num.clamp(volume, 0, 100) == 100`,
    { keys: 'bound limit range minimum maximum', see: 'num.min num.max' },
  )
  add(
    'num.parse_bool',
    'Read the exact lowercase words `true` and `false`. Other spellings raise `std.Malformed`.',
    `assert std.num.parse_bool("true")?
assert (try std.num.parse_bool("True")) is .Err(_)`,
    { keys: 'string to boolean', see: 'bool Malformed' },
  )
}

function provide(layer, code) {
  return (
    'provide { std.sys.' +
    layer +
    ' } {\n' +
    code
      .split('\n')
      .map((line) => '    ' + line)
      .join('\n') +
    '\n}'
  )
}

export function systems(add) {
  const some = 'let seat: Option<u64> = .Some(12)\n'
  const none = 'let empty: Option<u64> = .None\n'
  add(
    'Option',
    'A value that can be present (`.Some`) or absent (`.None`). Use an option when absence is an ordinary outcome.',
    `let ages: Vec<u64> = [25, 31]
let found = ages.get_cloned(0)
let age = match found {
    .Some(n) => n,
    .None => 0,
}
assert age == 25
assert ages.get_cloned(2) is .None`,
    {
      keys: 'optional nullable null nil missing value some none',
      notes:
        'The vector contains two elements, at positions zero and one. Looking up position two is a perfectly valid question. The method returns `.None`, so the caller can decide what to do.\n\nUse `match` when the two cases need different work. Use `unwrap_or` when all you need is a replacement value.',
      see: 'Option.unwrap_or Option.map Vec.get_cloned Result',
    },
  )
  add(
    'Option.is_some',
    'Check whether the option holds a value. You can inspect it again after this call.',
    some + 'assert seat.is_some()\nassert seat is .Some(12)',
    { see: 'Option.is_none Option.unwrap_or' },
  )
  add('Option.is_none', 'Check whether the option is empty.', none + 'assert empty.is_none()', {
    see: 'Option.is_some Option.take',
  })
  add(
    'Option.unwrap_or',
    'Take the value, or use a fallback if the option is empty.',
    some + none + 'assert seat.unwrap_or(1) == 12\nassert empty.unwrap_or(1) == 1',
    { keys: 'default fallback optional none', see: 'Option Option.map Result.unwrap_or' },
  )
  add(
    'Option.map',
    'Transform the value inside `.Some`. An empty option passes through without calling the function.',
    some +
      none +
      `let next = seat.map { move n => n + 1 }
assert next is .Some(13)
assert empty.map { move n => n + 1 } is .None`,
    { see: 'Option.unwrap_or Result.map' },
  )
  add(
    'Option.take',
    'Move the old option out of its slot and leave `.None` behind.',
    some + 'assert seat.take() is .Some(12)\nassert seat is .None',
    { see: 'Option.is_none ownership' },
  )
  add(
    'Option.ok_or',
    'Turn a missing value into an error you choose.',
    none + 'let result = empty.ok_or("unassigned")\nassert result is .Err("unassigned")',
    { see: 'Result Result.ok' },
  )
  const error = 'let error: Result<u64, str> = .Err("closed")\n'
  const success = 'let count: Result<u64, str> = .Ok(3)\n'
  add(
    'Result',
    'An outcome stored as data. `.Ok` holds a value and `.Err` holds the reason it failed.',
    `let seats: Vec<u64> = [14]
let first = try seats.get(0)
let last = try seats.get(8)
assert first is .Ok(14)
assert last is .Err(_)`,
    {
      notes:
        '`get` declares one possible failure, `std.NotFound`. Writing `try` captures it in a `Result<u64, std.NotFound>`. The underscore in `.Err(_)` matches the error without binding a name to it.\n\nWhen a call declares several failures, use `try { … } catch { … }` to handle them individually. If the cause does not matter, you can ask `try` for an `Option` with a type annotation.',
      keys: 'ok err error handling failure try catch fails propagate question mark',
      see: 'Result.ok Result.unwrap_or Option NotFound Vec.get i32.checked_div',
    },
  )
  add(
    'Result.is_ok',
    'Check for success without taking the value.',
    success + 'assert count.is_ok()',
    { see: 'Result.is_err Result.ok' },
  )
  add('Result.is_err', 'Check whether the outcome is a failure.', error + 'assert error.is_err()', {
    see: 'Result.is_ok',
  })
  add(
    'Result.ok',
    'Keep a successful value and discard the error information on failure.',
    success + error + 'assert count.ok() is .Some(3)\nassert error.ok() is .None',
    { see: 'Option Option.ok_or' },
  )
  add(
    'Result.unwrap_or',
    'Get the successful value or supply a replacement for any error.',
    success + error + 'assert count.unwrap_or(0) == 3\nassert error.unwrap_or(0) == 0',
    { keys: 'default fallback error', see: 'Option.unwrap_or Result.ok' },
  )
  add(
    'Result.map',
    'Transform a successful result and pass any error through unchanged.',
    success +
      error +
      `assert count.map { move n => n * 2 } is .Ok(6)
assert error.map { move n => n * 2 } is .Err("closed")`,
    { see: 'Option.map Result.ok' },
  )
  add(
    'Option.get',
    'Take the contained value. An empty option raises `std.NotFound`.',
    some + none + 'assert seat.get()? == 12\nassert (try empty.get()) is .Err(_)',
    { see: 'Option.unwrap_or NotFound' },
  )
  add(
    'Option.filter',
    'Keep the value only when the condition holds.',
    some + 'assert seat.filter { n => n > 20 } is .None',
    { see: 'Option.map Option.is_some' },
  )
  add(
    'Result.error',
    'Copy the error out of a failed result. On success this operation raises `std.NotFound`.',
    error + 'assert error.error()? == "closed"',
    { see: 'Result.ok Result.is_err' },
  )
  add(
    'num.digit_value',
    'Read one ASCII digit or letter as a value from 0 to 35. An unrecognized byte gives 255.',
    `assert std.num.digit_value('7') == 7
assert std.num.digit_value('A') == 10
assert std.num.digit_value('!') == 255`,
    {
      notes:
        'Check that the result is smaller than the base you are using. The value 10 is valid for hexadecimal but too large for decimal.',
      see: 'text.is_ascii_digit num.parse_u8',
    },
  )
  add(
    'sys.Fs.rename',
    'Move a file from its old path to a new one in the same filesystem.',
    provide(
      'MemFs',
      `std.sys.write_text("old.txt", "x")?
std.sys.Fs.rename("old.txt", "new.txt")?
assert std.sys.Fs.read_text("new.txt")? == "x"
assert !std.sys.Fs.exists("old.txt")?`,
    ),
    { see: 'sys.write_text sys.Fs.exists sys.MemFs' },
  )
  add(
    'path.split_paths_in',
    'Split a search path into directories, using the separator of the chosen platform.',
    `let paths = std.path.split_paths_in(.Posix, "/bin:/usr/bin")
assert paths.len() == 2
assert paths[1] == "/usr/bin"`,
    { see: 'path.join path.PathFlavor' },
  )
  add(
    'time.is_leap',
    'Check whether a Gregorian year includes February 29.',
    `assert std.time.is_leap(2000)
assert !std.time.is_leap(1900)`,
    { see: 'time.days_in_month' },
  )
  add(
    'time.days_in_month',
    'Count the days in a month for a particular year.',
    `assert std.time.days_in_month(2024, 2) == 29
assert std.time.days_in_month(2025, 2) == 28`,
    { see: 'time.Month time.is_leap' },
  )
  add(
    'time.Month',
    'A month number from January (1) through December (12).',
    `assert std.time.Month.check(12u8) is .Some(_)
assert std.time.Month.check(13u8) is .None`,
    { see: 'time.days_in_month time.Date' },
  )
  add(
    'time.weekday',
    'Look up the day of the week for a calendar date.',
    `let date = std.time.Date { year: 1970, month: 1, day: 1 }
assert std.time.weekday(date) is .Thu`,
    { see: 'time.Date time.Weekday' },
  )

  add(
    'NotFound',
    'A lookup that required a value came up empty.',
    `let tags: Vec<str> = ["draft"]
let result: Result<str, std.NotFound> = try tags.get(1)
assert result is .Err(_)`,
    {
      notes:
        'If a missing tag is an everyday case for your program, `get_view` returns an option. Use `get` when you want an owned copy and a failure you can propagate.',
      see: 'Vec.get Vec.get_view Option',
    },
  )
  add(
    'Malformed',
    'The input is not in the format an operation expected. The `at` field points to the offending byte.',
    `let input: Vec<u8> = [65, 255]
let result = try std.bytes.validate_utf8(input)
assert result is .Err(std.Malformed { at: 1 })`,
    {
      keys: 'invalid format bad input utf8 error',
      see: 'bytes.validate_utf8 text.from_utf8 num.parse_i32',
    },
  )
  add(
    'Overflow',
    'The mathematical result is outside the range of the destination type.',
    `let result: Result<u8, std.Overflow> = try std.u8.MAX.checked_add(1)
assert result is .Err(_)`,
    { keys: 'range arithmetic error', see: 'u8.checked_add u8.wrapping_add u8.saturating_add' },
  )
  add(
    'Range',
    'An unsigned integer range with an inclusive start and an exclusive end.',
    `let span = std.iter.range(2, 5)
assert span.cur == 2
assert span.end == 5`,
    { keys: 'for range iterate loop bounds', see: 'iter.range iter.range_inclusive' },
  )
  add(
    'iter.range',
    'Iterate from `start` up to, but excluding, `end`.',
    `let total = 0u64
for n in std.iter.range(2, 5) {
    total += n
}
assert total == 2 + 3 + 4`,
    { keys: 'for loop index range exclusive', see: 'Range iter.range_inclusive' },
  )
  add(
    'iter.range_inclusive',
    'Include the last value when iterating over a range.',
    `let total = 0u64
for n in std.iter.range_inclusive(2, 5) {
    total += n
}
assert total == 2 + 3 + 4 + 5`,
    { keys: 'for loop index range inclusive', see: 'Range iter.range' },
  )
  add(
    '@documentation',
    'Attach prose to a declaration with `///`. Blood can show the summary in a package listing and the full comment beside a signature.',
    `test "a pair has two items" {
    assert pairs(3) == 6
}`,
    {
      before:
        '/// Count the individual items in a set of pairs.\n///\n/// Each pair contributes two items.\n///\n/// ```blood\n/// assert pairs(3) == 6\n/// ```\npub fn pairs(n: u64) -> u64 {\n    n * 2\n}',
      notes:
        'Put the comment immediately above the function. Use the first line to tell a reader what they get. A blank `///` line separates the summary from a longer explanation. Three backticks mark the example inside the comment.\n\nIn a package named `tour`, run `blood map tour --docs --json` for the listing and `blood show tour.pairs --docs` for the full comment. A plain `//` comment stays in the source. A second package in the same workspace can read the full comment on this public function when it depends on `tour`.\n\nIn Blood 0.0.22, `blood test` checks the separate test block. A fenced example inside a comment is just text. Keep an executable test beside it when the example matters.',
      keys: 'doc comments documentation rustdoc triple slash markdown fences examples doctest show map',
      see: 'test.assert_eq ownership Vec.push',
    },
  )
  files(add)
  systemServices(add)
  random(add)
}

function files(add) {
  const fs = (code) => provide('MemFs', code)
  const create =
    '// Make a file in memory so this test has something to read.\nlet saved = try std.sys.write_text("note.txt", "Rain")\nassert saved is .Ok(_)\n'
  const read = 'let text = std.sys.Fs.read_text("note.txt") ?? "unavailable"\nassert text == "Rain"'
  const notes =
    '`std.sys.Fs` is a service. The surrounding `provide` block supplies an in-memory filesystem for this test. The file disappears when the block ends. A program that needs a real file can request `needs { std.sys.Fs }` from its caller.\n\nThe test checks that the write succeeded. The read uses `??` to supply a fallback string on failure. When you need to preserve the cause, pass the failure to the caller with `?` or handle it with `try` and `catch`.'
  add(
    'sys.Fs',
    'The operations a program can request from its filesystem. The surrounding program chooses where the files live.',
    fs(create + read),
    {
      notes,
      keys: 'read write files io filesystem disk service',
      see: 'sys.Fs.read_text sys.Fs.read sys.write_text sys.MemFs path.join',
    },
  )
  add(
    'sys.MemFs',
    'A temporary filesystem for tests. Each `provide` block gets a fresh one.',
    fs(create + read) + '\n' + fs('assert !std.sys.Fs.exists("note.txt")?'),
    {
      keys: 'mock file filesystem test fake disk memory provide layer',
      see: 'sys.Fs sys.Fs.exists sys.write_text',
    },
  )
  add(
    'sys.Fs.read_text',
    'Read an entire file as UTF-8 text. Invalid UTF-8 raises `std.Malformed`. A filesystem failure raises `std.sys.IoError`.',
    fs(create + read),
    {
      notes,
      keys: 'read file open text string load contents read_to_string readfile fs',
      see: 'sys.Fs.read sys.write_text sys.MemFs Malformed',
    },
  )
  add(
    'sys.Fs.read',
    'Read the file into a new `Vec<u8>`. Use this for binary data or when you want to choose the text encoding yourself.',
    fs(
      create +
        'let data = std.sys.Fs.read("note.txt") ?? []\nassert data.len() == 4\nassert data[0] == 82',
    ),
    {
      keys: 'read file bytes raw binary load buffer disk data',
      notes:
        'The first byte is 82 because the UTF-8 encoding of the capital letter R is a single byte with that value. This call makes no attempt to decode the entire file as text.',
      see: 'sys.Fs.read_text sys.Fs.write bytes.to_str Vec',
    },
  )
  add(
    'sys.Fs.write',
    'Write bytes from a vector to a file. Reading the file back gives a new vector with the same bytes.',
    fs(
      'let colors: Vec<u8> = [0, 127, 255]\nassert (try std.sys.Fs.write("swatch.bin", colors)) is .Ok(_)\nlet saved = std.sys.Fs.read("swatch.bin") ?? []\nassert saved[2] == 255',
    ),
    {
      keys: 'write file binary buffer bytes save disk',
      see: 'sys.Fs.read sys.write_text sys.MemFs',
    },
  )
  add(
    'sys.write_text',
    'Write a string to a file as UTF-8. Writing to the same path replaces the old contents.',
    fs('assert (try std.sys.write_text("note.txt", "Forecast")) is .Ok(_)\n' + create + read),
    {
      keys: 'write text file string save create disk',
      notes,
      see: 'sys.Fs.read_text sys.Fs.write sys.MemFs',
    },
  )
  add(
    'sys.Fs.exists',
    'Test whether a path exists in the active filesystem.',
    fs(
      'assert !std.sys.Fs.exists("note.txt")?\n' + create + 'assert std.sys.Fs.exists("note.txt")?',
    ),
    { see: 'sys.Fs.remove sys.MemFs' },
  )
  add(
    'sys.Fs.remove',
    'Remove a file by its path. This example only affects a temporary file in memory.',
    fs(create + 'std.sys.Fs.remove("note.txt")?\nassert !std.sys.Fs.exists("note.txt")?'),
    { keys: 'delete file unlink', see: 'sys.Fs.exists sys.MemFs' },
  )
  add(
    'path.join',
    'Build a path from two components. An absolute child path replaces the base.',
    `assert std.path.join("art", "red.png") == "art/red.png"
assert std.path.join("art", "/red.png") == "/red.png"`,
    {
      keys: 'combine file paths directory folder',
      see: 'path.parent path.file_name path.extension',
    },
  )
  for (const [name, part, expected] of [
    ['file_name', 'last component', 'red.png'],
    ['extension', 'extension after the last dot', 'png'],
    ['parent', 'parent directory', 'art'],
  ]) {
    add(
      'path.' + name,
      'Get the ' + part + ' of a path. A missing component raises `std.NotFound`.',
      'assert std.path.' + name + '("art/red.png")? == "' + expected + '"',
      { keys: 'filename path file folder suffix directory basename', see: 'path.join NotFound' },
    )
  }
}

function systemServices(add) {
  const capture = (code) => provide('Stdio.Capture', code)
  const output =
    'std.sys.Stdio.write_out("ready\\n")?\nassert std.sys.Stdio.Capture.stdout_text()? == "ready\\n"'
  const input =
    'std.sys.Stdio.Capture.feed_text("red")\nlet data = std.sys.Stdio.read_all_bytes(16)?\nassert data.to_str()? == "red"'
  const stdio = {
    keys: 'print println terminal console output stdout write text',
    see: 'sys.Stdio.Capture sys.Stdio.Capture.stdout_text sys.Stdio.eprintln sys.Stdio.read_all_bytes',
    notes:
      'The string supplies UTF-8 bytes to the operation. `\\n` adds the line break. The `?` passes an output failure to the caller.\n\nHere `provide` directs output to a buffer the test can inspect. Outside the test, a function can ask its caller for `needs { std.sys.Stdio }`.',
  }
  add(
    'sys.Stdio',
    'The service a program uses to read from standard input and write to standard output or standard error.',
    capture(output),
    { ...stdio, see: 'sys.Stdio.write_out sys.Stdio.eprintln sys.Stdio.read_all_bytes' },
  )
  add(
    'sys.Stdio.write_out',
    'Write bytes to standard output. Supply the line break yourself if you want one.',
    capture(output),
    stdio,
  )
  add(
    'sys.Stdio.Capture',
    'Keep standard input and output in memory so a test can supply a response or inspect what was printed.',
    capture(output),
    { see: 'sys.Stdio.Capture.feed_text sys.Stdio.Capture.stdout_text sys.Stdio.write_out' },
  )
  add(
    'sys.Stdio.Capture.stdout_text',
    'Read the output captured so far as UTF-8. A second read includes the same bytes.',
    capture(output + '\nassert std.sys.Stdio.Capture.stdout_text()? == "ready\\n"'),
    { see: 'sys.Stdio.Capture sys.Stdio.write_out' },
  )
  add(
    'sys.Stdio.eprintln',
    'Write a line to standard error. The line break is added for you.',
    capture(
      'std.sys.Stdio.eprintln("missing path")\nassert std.sys.Stdio.Capture.stderr_text()? == "missing path\\n"',
    ),
    { keys: 'print error stderr', see: 'sys.Stdio.write_out sys.Stdio.Capture' },
  )
  add(
    'sys.Stdio.read_all_bytes',
    'Read standard input until it ends. The byte limit bounds how much data the call accepts.',
    capture(input),
    {
      keys: 'read stdin input bytes terminal',
      see: 'sys.Stdio.Capture.feed_text bytes.Bytes.to_str',
    },
  )
  add(
    'sys.Stdio.Capture.feed_text',
    'Append text to the simulated standard input for a test.',
    capture(input),
    { see: 'sys.Stdio.read_all_bytes sys.Stdio.Capture' },
  )
  add(
    'sys.Env.arg',
    'Look up a command-line argument. Index zero selects the first argument after the program name.',
    provide('Env.Empty', 'let path = std.sys.Env.arg(0)\nassert path is .None'),
    {
      notes:
        'The empty environment here lets you test the case where the user supplied no arguments.',
      keys: 'cli arguments args argv command line flags',
      see: 'sys.Env.Empty sys.Env.var Option',
    },
  )
  add(
    'sys.Env.var',
    'Look up an environment variable by name. Handle an absent value with an option.',
    provide(
      'Env.Empty',
      'let color = std.sys.Env.var("COLOR")\nassert color.unwrap_or("red") == "red"',
    ),
    { keys: 'env variable environment getenv', see: 'sys.Env.Empty sys.Env.arg Option.unwrap_or' },
  )
  add(
    'sys.Env.Empty',
    'Supply an environment with no variables or command-line arguments.',
    provide(
      'Env.Empty',
      'assert std.sys.Env.arg(0) is .None\nassert std.sys.Env.var("HOME") is .None',
    ),
    { see: 'sys.Env.var sys.Env.arg' },
  )
  const clock = provide(
    'Clock.Test',
    `let start = std.sys.Clock.now()
std.sys.Clock.sleep(std.time.millis(5))
assert std.sys.Clock.now() - start == 5_000_000`,
  )
  const timer = {
    keys: 'timer elapsed duration sleep now milliseconds',
    see: 'sys.Clock.now sys.Clock.Test sys.Clock.sleep time.millis',
    notes:
      'With `std.sys.Clock.Test`, sleeping advances simulated time immediately. Subtract two readings of `now` to measure elapsed nanoseconds.',
  }
  add(
    'sys.Clock.now',
    'Read the clock in nanoseconds for measuring elapsed time. The starting point is arbitrary.',
    clock,
    timer,
  )
  add(
    'sys.Clock.Test',
    'A clock you can advance from a test. A fresh instance starts at zero.',
    clock,
    timer,
  )
  add('sys.Clock.sleep', 'Ask the active clock to wait for a duration.', clock, timer)
  add(
    'sys.Clock.Test.advance',
    'Move the simulated clock forward by a positive duration.',
    provide(
      'Clock.Test',
      'std.sys.Clock.Test.advance(std.time.seconds(2))\nassert std.sys.Clock.now() == 2_000_000_000',
    ),
    timer,
  )
  add(
    'time.Duration',
    'A signed span of time. Its `ns` field counts nanoseconds.',
    `let delay = std.time.millis(2)
assert delay.ns == 2_000_000`,
    { see: 'time.seconds time.millis time.nanos sys.Clock.sleep' },
  )
  for (const [unit, input, n] of [
    ['seconds', '2', '2_000_000_000'],
    ['millis', '3', '3_000_000'],
    ['nanos', '5', '5'],
  ]) {
    add(
      'time.' + unit,
      'Build a duration from ' +
        { seconds: 'seconds', millis: 'milliseconds', nanos: 'nanoseconds' }[unit] +
        '.',
      'let delay = std.time.' + unit + '(' + input + ')\nassert delay.ns == ' + n,
      { see: 'time.Duration sys.Clock.sleep' },
    )
  }
  add(
    'test.assert_eq',
    'Compare the actual value with the expected one and print a label if they differ.',
    `let sides = 3u64
std.test.assert_eq("triangle sides", sides, 3)`,
    {
      keys: 'test equality assertion unit test assert',
      notes:
        'The test runner supplies the assertions service. An ordinary `assert sides == 3` is sufficient when the comparison explains itself.',
      see: 'documentation Eq',
    },
  )
}

function random(add) {
  const seed = 'let rng = std.rand.seeded(42)\n'
  const repeat = seed + 'let again = std.rand.seeded(42)\nassert rng.next() == again.next()'
  const related = {
    keys: 'random seed reproducible pseudo random number generator prng',
    notes:
      'A draw changes the state of the generator. Create it before the loop to produce a sequence. Creating it again with the same seed inside the loop would repeat the first draw.',
    see: 'rand.seeded rand.Rng.next rand.Rng.below rand.Rng.unit rand.Rng.shuffle',
  }
  add('rand.Rng', 'A generator that keeps track of the next pseudorandom draw.', repeat, related)
  add(
    'rand.seeded',
    'Start a repeatable pseudorandom sequence. Use a fixed seed to reproduce a test.',
    repeat,
    related,
  )
  add('rand.Rng.next', 'Draw a 64-bit unsigned integer and advance the generator.', repeat, related)
  add(
    'rand.Rng.below',
    'Draw a uniformly distributed integer from zero up to, but excluding, the positive bound.',
    seed + 'let roll = 1 + rng.below(6)\nassert roll >= 1 && roll <= 6',
    {
      keys: 'random index integer random number choice bounded dice',
      notes:
        'A six-sided die has outcomes 1 through 6. `below(6)` produces 0 through 5, so add one. If the bound is a collection length, make sure the collection is not empty first.',
      see: 'rand.seeded rand.Rng.range_u64 rand.Rng.shuffle',
    },
  )
  for (const type of ['u64', 'i32', 'f32', 'f64']) {
    const f = type[0] === 'f'
    const from = f ? '2.0' : '2'
    const to = f ? '5.0' : '5'
    add(
      'rand.Rng.range_' + type,
      'Draw a `' +
        type +
        '` between two limits. With increasing bounds the upper limit is excluded.',
      seed +
        'let value = rng.range_' +
        type +
        '(' +
        from +
        ', ' +
        to +
        ')\nassert value >= ' +
        from +
        ' && value < ' +
        to,
      related,
    )
  }
  for (const name of ['unit', 'unit_f32']) {
    add(
      'rand.Rng.' + name,
      'Draw a floating-point value from zero up to, but excluding, one.',
      seed + 'let fraction = rng.' + name + '()\nassert fraction >= 0.0 && fraction < 1.0',
      related,
    )
  }
  add(
    'rand.Rng.shuffle',
    'Reorder the elements of a mutable slice in place.',
    seed +
      `let cards: Vec<u64> = [1, 2, 3, 4]
rng.shuffle(mut cards)
assert cards.len() == 4
assert cards[0] + cards[1] + cards[2] + cards[3] == 10`,
    {
      notes:
        'A shuffle can return the original order by chance. The assertions check properties that hold for every ordering.',
      keys: 'randomize permute shuffle list array random order',
      see: 'rand.seeded rand.Rng.below slice',
    },
  )
}

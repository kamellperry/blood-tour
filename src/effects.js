import { editor, program, listing, table } from './pages.js'

const limit = `priv struct OutOfRange { seconds: u64 }

priv fn checked(seconds: u64) -> u64 fails { OutOfRange } {
    if seconds > 3600 { fail OutOfRange { seconds } }
    seconds
}`
const parse = `priv fn parse(text: str) -> u64
    fails { std.Malformed, std.Overflow }
{
    std.num.parse_u64(text.trim())?
}`

export const effects = [
  {
    slug: 'effects',
    title: 'Read a function signature',
    keywords:
      'effect function return type needs service fails errors propagation write output Stdio IoError ?',
    intro:
      'Suppose you call a function named `save`. Can it write a file? What could go wrong? Before opening its body, look at the part of the declaration that describes how you can call it. That’s its signature.',
    code: program(
      'announce("Ready")?',
      `priv fn announce(message: str)
    needs { std.sys.Stdio }
    fails { std.sys.IoError }
{
    std.sys.Stdio.write_out("$message\\n")?
}`,
    ),
    output: 'Ready',
    sections: [
      [
        '',
        listing(
          'priv fn save(path: str, text: str)\n    needs { std.sys.Fs }\n    fails { std.sys.IoError }',
        ),
        'The two inputs are strings. There’s no return arrow, so a successful call has no useful value to give back. The function asks for a filesystem. It may report an input or output error. The signature says what it’s allowed to do. Only the body can tell you which file it writes.',
      ],
      [
        'Follow one write through two calls',
        'Here’s a smaller example you can run. The helper has the same shape, this time with access to the standard streams.',
        editor,
        'Remove `needs` and its braces from `main` only. Blood checks the whole chain of calls. A function that calls `announce` needs a way to supply the standard streams, even if it never writes a byte directly.',
        'Restore that line and remove the question mark from the call to `announce`. Listing the possible error in a signature doesn’t decide what to do at the call. Put the question mark back to send the error up to the caller.',
      ],
      [
        'When a function also returns a value',
        listing(
          'priv fn load(path: str) -> str\n    needs { std.sys.Fs }\n    fails { std.sys.IoError, std.Malformed }',
        ),
        'Read from left to right. On success the caller gets text. To do the work, the function needs a filesystem. The read might fail, or the file might contain bytes that aren’t valid UTF-8. The order of the clauses matters.',
      ],
    ],
  },
  {
    slug: 'where-to-handle-failure',
    title: 'Report a failure',
    aliases: ['?'],
    keywords:
      'error handling exceptions exception throw fail fails error propagation question mark ? custom error struct try Result Ok Err unwrap',
    intro:
      'The timer has a one-hour limit. A request for 3,601 seconds is too long. The function that detects the problem knows the offending number, but only the caller knows what to tell the user.',
    code: program(
      `let request = try checked(3601)
let message = match request {
    .Ok(n) => "Set for \${n}s",
    .Err(problem) => "\${problem.seconds}s exceeds one hour"
}
std.sys.Stdio.write_out("$message\\n")?`,
      limit,
      `test "one hour is allowed" {
    let result = try checked(3600)
    assert result is .Ok(3600)
}

test "anything longer fails" {
    let result = try checked(3601)
    assert result is .Err(_)
}`,
    ),
    output: '3601s exceeds one hour',
    sections: [
      ['', editor],
      [
        'Keep the evidence',
        'The struct describes a problem and carries the bad number with it. The word `fails` belongs in the function declaration. The word `fail` in the body stops the function with a particular value of that error type.',
        'Here `try checked(3601)` puts the outcome into a value of type `Result<u64, OutOfRange>`. You already know how to inspect an enum. Match the success case to get the seconds, or the error case to get the problem.',
        'Try changing `>` to `>=`. Run the program and then the tests. The program still reports 3,601 as invalid. The first test shows why that single run wasn’t enough.',
      ],
      [
        'Pass the decision to your caller',
        'A helper that only prepares text may have no useful response to the problem. This version forwards the same error.',
        listing(
          'priv fn describe(n: u64) -> str fails { OutOfRange } {\n    let seconds = checked(n)?\n    "Set for ${seconds}s"\n}',
        ),
        'On success, `seconds` is a number. On failure, `describe` ends at the question mark. The caller gets the original error, including the number that caused it.',
        'Use an Option when an item may simply be absent. Use a failure when the caller may need a reason. An invalid request and a missing preset call for different messages.',
      ],
    ],
  },
  {
    slug: 'choose-who-sets-the-default',
    title: 'Parse input and handle errors',
    keywords:
      'parse int integer string to number error handling convert trim try catch fallback default ?? Malformed Overflow parse_u64',
    intro:
      'A command-line argument arrives as text. To use it as a number of seconds, you need to account for two mistakes. The input might contain a letter, or the digits might describe a number too large to store.',
    code: program(
      `let input = "12s"
let message = try {
    let n = parse(input)?
    "Starting a \${n}s timer"
} catch {
    std.Malformed { at } => "Expected a digit at byte $at",
    std.Overflow { .. } => "Number too large"
}
std.sys.Stdio.write_out("$message\\n")?`,
      parse,
      `test "allow surrounding spaces" {
    let value = parse("  12  ") ?? 0
    assert value == 12
}`,
    ),
    output: 'Expected a digit at byte 2',
    sections: [
      ['', editor],
      [
        'Why byte 2?',
        'After `trim` removes surrounding whitespace, the parser sees a 1 at offset 0 and a 2 at offset 1. The s is the first invalid byte. A space before the digits would disappear before parsing, so the reported offset refers to the trimmed text.',
        'The question mark inside the try block takes a failure to the matching catch branch. The first pattern keeps the field named `at`. The two dots in the second pattern mean we don’t need any fields from that error.',
        'Try `" 30 "`, then `"18446744073709551616"`. That last number is one more than the largest unsigned 64-bit integer. Both failure paths return a string, so the code that prints the answer can stay in one place.',
      ],
      [
        'When a default is enough',
        'If the input controls an optional display setting, it may be fine to use a default for either error. The two question marks supply the value to use if the call fails.',
        listing('let width = parse(input) ?? 80'),
        'An explicit request to run a timer is different. Starting an 80-second countdown after a typo gives the user a plausible but wrong result. Report the failure and let them decide.',
        table(
          ['Write', 'When the call fails'],
          ['`parse(input)?`', 'Send the error to the enclosing handler or caller.'],
          ['`parse(input) ?? 80`', 'Use 80 in place of a parsed number.'],
          ['`try { … } catch { … }`', 'Choose a response for each kind of error.'],
        ),
      ],
    ],
  },
  {
    slug: 'an-in-memory-filesystem',
    title: 'Test a file without a disk',
    keywords:
      'service layer dependency injection provide filesystem file IO read write std.sys.Fs MemFs mock',
    intro:
      'A timer saves a preset in a file. You want to test the write and the read together, and you don’t want a test to change anybody’s real settings. Give the code its own temporary filesystem.',
    code: program(
      `provide { std.sys.MemFs } {
    std.sys.write_text("preset.txt", "90")?
    let value = load()
    std.sys.Stdio.write_out("Saved: $value\\n")?
}`,
      `priv fn load() -> str needs { std.sys.Fs } {
    std.sys.Fs.read_text("preset.txt") ?? "unavailable"
}`,
      `test "a fresh filesystem starts empty" {
    provide { std.sys.MemFs } {
        assert load() == "unavailable"
        let result = try std.sys.write_text("preset.txt", "30")
        assert result is .Ok(_)
        assert load() == "30"
    }
}`,
    ),
    output: 'Saved: 90',
    sections: [
      ['', editor],
      [
        'Which filesystem does load use?',
        'A service describes available operations. Here `std.sys.Fs` offers file operations. A layer supplies an implementation of a service. The layer named `std.sys.MemFs` keeps files in memory.',
        'Notice where the names differ. The filesystem service has a `read_text` operation, so you call `std.sys.Fs.read_text` directly. Its write operation expects bytes. The helper `std.sys.write_text` converts a string to bytes and calls `std.sys.Fs.write` for you.',
        'The `provide` block chooses that layer for every call inside the block. The helper asks for the service by name. It doesn’t need a parameter for the fake filesystem, a flag for test mode, or a special version of the function.',
        'Press **Test**. A new block starts with an empty filesystem. Move the first assertion below the write. Now it fails, because every call in that block sees the same file.',
      ],
      [
        'Where do the errors go?',
        'The write can fail and the question mark forwards that failure. A read failure becomes “unavailable”. That makes a useful label for a preview. It would be a poor way to decide whether an existing file was safe to overwrite.',
        'In a [local program](#files), you can handle a failed read separately from invalid text. Try writing a single invalid byte with `std.sys.Fs.write("preset.txt", [255])?` in place of the first write. The file now exists, but the text read fails. The fallback hides the difference.',
      ],
    ],
  },
  {
    slug: 'your-own-service',
    title: 'Define a service',
    keywords: 'service layer mock fake testing deterministic dependency injection interface',
    intro:
      'Imagine a device that reports a temperature. The alarm should turn on at 80 degrees. You can test that exact temperature without waiting for the device to get hot.',
    code: program(
      `provide { AtLimit } {
    let hot = alarm()
    std.sys.Stdio.write_out("Alarm: $hot\\n")?
}`,
      `priv service Sensor {
    fn degrees() -> u64
}

priv layer AtLimit: Sensor {
    fn degrees() -> u64 { 80 }
}

priv layer Cool: Sensor {
    fn degrees() -> u64 { 20 }
}

priv fn alarm() -> bool needs { Sensor } {
    Sensor.degrees() >= 80
}`,
      `test "alarm threshold" {
    provide { Cool } { assert !alarm() }
    provide { AtLimit } { assert alarm() }
}`,
    ),
    output: 'Alarm: true',
    sections: [
      ['', editor],
      [
        'Substitute the reading',
        'Change the layer in `main` from AtLimit to Cool. The output changes. Both tests still pass because each test chooses its own source. To catch a change in the threshold from 80 to 79, add a layer that returns 79 and check that the alarm stays off.',
        'The service declaration gives the operation a name and a type. Each layer supplies a body for that operation. The alarm can call it because its signature requests the service.',
      ],
      [
        'Would a number work instead?',
        'Here it would. If the caller already has the reading, a function like `alarm(degrees: u64)` is easier to test. A service earns its place when code needs to ask for new readings as it runs or when several helpers need the same source.',
        'That’s the situation with a clock. We’ll use the system clock in the [terminal timer](#clock) and pass ordinary numbers to the function that calculates what to display.',
      ],
    ],
  },
]

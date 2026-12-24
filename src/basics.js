import { editor, listing, program, shell, table } from './pages.js'

export const basics = [
  {
    slug: 'variables-and-numbers',
    title: 'Variables and types',
    keywords:
      'let mut const binding assignment integer cast conversion signed unsigned overflow number float decimal negative division',
    intro:
      'A timer needs two numbers. One remembers how long you asked it to run. The other changes every second. What happens to the first number when you change the second?',
    code: program(`let start: u64 = 10
let left = start
left -= 1
std.sys.Stdio.write_out("Start $start, left $left\\n")?`),
    output: 'Start 10, left 9',
    sections: [
      [
        '',
        editor,
        'The first line creates a variable. Its name is `start`, its type is `u64` and its initial value is 10. The second line gives `left` a copy of that number. The compiler already knows its type, so you can leave the annotation out.',
        'The third line means `left = left - 1`. An ordinary local variable declared with `let` can change. You’ll see `mut` later when a function needs to [change a caller’s value](#borrowing-a-queue).',
        'The next examples use `namespace tour`. Leave the timer project intact. If you’re working locally, open a terminal in the parent directory and create a second package for experiments.',
        shell('blood new tour\ncd tour'),
        'For each example, replace the whole contents of `main.blood` in this folder. Run `blood run` to see its output. If it has tests, run `blood test` too.',
      ],
      [
        'Pick a type for the job',
        'A type determines which values fit and what operations make sense. If you’ve used JavaScript, a single Number usually covers both a count and a fraction. In Blood you choose how to represent each.',
        table(
          ['Use', 'When you need'],
          ['`u8`', 'One byte, with values from 0 through 255.'],
          [
            '`u64`',
            'A count or an index. The u means unsigned, so it can’t hold a negative value.',
          ],
          ['`i64`', 'A signed whole number, such as a change of −3 degrees.'],
          ['`f64`', 'A floating-point approximation, such as 0.25 seconds.'],
          ['`bool`', 'A choice between `true` and `false`.'],
          ['`str`', 'Text, including a string of digits like `"10"`.'],
        ),
        'Try setting `start` to 0. Subtracting one would produce a negative value. Checked arithmetic stops the program here. It’s a reason to check the value before subtracting, even if you expect it to be positive.',
      ],
      [
        'Convert on purpose',
        'A byte always fits in a `u64`. The compiler still needs to know which type to use when you add them. In this fragment, the conversion makes both operands the same type.',
        listing('let first: u8 = 12\nlet total: u64 = 1000 + first.to_u64()'),
        'Converting the other way needs more care. Check that the number fits before narrowing it. Turning text into a number is a different operation called [parsing](#choose-who-sets-the-default).',
      ],
    ],
  },
  {
    slug: 'number-conversions',
    title: 'Integers and fractions',
    keywords:
      'divide division remainder integer math float f64 i64 decimals negative unsigned overflow underflow wrap bit byte type cast convert suffix',
    intro:
      'Split five seconds into two equal turns. If the clock can only show whole seconds, each turn gets two seconds and you have one left. A clock that shows fractions can give each turn two and a half. The type you choose determines which calculation Blood does.',
    code: program(
      `let seconds: u64 = 5
let whole = seconds / 2
let share = seconds.to_f64() / 2.0
let change: i64 = 2 - 5
std.sys.Stdio.write_out("Whole seconds: $whole\\n")?
std.sys.Stdio.write_out("Exactly 2.5: \${share == 2.5}\\n")?
std.sys.Stdio.write_out("Change: $change\\n")?`,
      '',
      `test "a byte holds at most 255" {
    assert 255u64.to_u8() == 255
    assert 300u64.to_u8() == 44
}`,
    ),
    output: 'Whole seconds: 2\nExactly 2.5: true\nChange: -3',
    sections: [
      ['', editor],
      [
        'Choose the calculation before you divide',
        'In JavaScript, `5 / 2` on ordinary numbers gives 2.5. In the first calculation here, both operands are integers. Blood drops the fractional part. Converting the answer afterward would give you 2.0. The fraction is already gone.',
        'The second calculation first converts five to a floating-point number. The type `f64` can represent 2.5 exactly. Many fractions, including one tenth, only have a nearby approximation. That’s one reason to keep elapsed time in whole units such as milliseconds.',
        'Change the calculation of `share` to `(seconds / 2).to_f64()`. The second line now says false. The browser library can calculate and compare fractions. Use the local toolchain to print a floating-point value directly.',
        'The last line shows the change from five seconds to two. The difference is negative, so the code uses a signed integer. Change `i64` to `u64` and run it again. An unsigned value has no way to represent −3.',
      ],
      [
        'Why did 300 become 44?',
        'Press **Test**. The suffix in `300u64` gives the number its type right where you write it. The method `to_u8()` then converts it to a single byte. There are only 256 distinct values in a byte, from 0 through 255.',
        'Checked arithmetic stops when a result doesn’t fit. An integer conversion follows a different rule. It wraps. The low eight bits of 300 represent 44. There’s no error to catch.',
        'If callers expect a value between 0 and 255, check both limits before converting a signed number. Here the return value tells the caller whether the conversion succeeded.',
        listing(
          'priv fn as_byte(n: i64) -> Option<u8> {\n    if n < 0 || n > 255 { return .None }\n    .Some(n.to_u8())\n}',
        ),
        'You’ll meet [if](#choices-with-if) and [Option](#looking-up-an-item) shortly. For now, try adding the function above `main` and putting `assert as_byte(300) is .None` inside the test.',
      ],
    ],
  },
  {
    slug: 'strings-and-interpolation',
    title: 'Build a string',
    keywords:
      'string strings concat concatenate append push interpolation newline escape format template literal char character byte quotes single double',
    intro:
      'Suppose a command prints “Time left” followed by a number. You can assemble the entire line before you write it. That gives you one value to compare in a test.',
    code: program(`let seconds: u64 = 65
let line = "Time left: ${'\$'}{seconds / 60}m"
line.push(" ${'\$'}{seconds % 60}s")
std.sys.Stdio.write_out("$line\\n")?`),
    output: 'Time left: 1m 5s',
    sections: [
      ['', editor],
      [
        'Insert a value or an expression',
        'Inside a quoted string, `$line` inserts a variable’s value. Use `${seconds / 60}` to calculate a value first. This is called string interpolation.',
        'The braces also set a boundary between a name and the text after it. Compare `"$seconds left"` with `"${seconds}s left"`. In the second version, the letter s belongs to the text.',
      ],
      [
        'Single quotes and double quotes',
        "In JavaScript either kind of quote can surround a string. Blood uses double quotes for text, even a single letter. A single-quoted character represents a number. In a byte comparison, `'q'` means 113, the ASCII code for q.",
        listing("let text = \"q\"\nlet key: u8 = 'q'\nlet accent: u32 = 'é'"),
        'The last line stores the Unicode number 233. In the string `"é"`, that same character takes two bytes. The [text and bytes chapter](#name-the-unit-you-count) shows you how to count each.',
      ],
      [
        'Append to an existing string',
        'The dot in `line.push(...)` calls a method, a function associated with the value before the dot. For a string, `push` adds text at the end. It changes `line` in place. You don’t assign its result back to the variable.',
        'Use interpolation when you know all the pieces at once. Use `push` when you discover pieces one at a time, for instance while reading a file.',
        'To put a literal dollar sign in a message, write `$$`. To include a quotation mark, write `\\"`. Try printing a price and then a second line with a tab between the amount and the currency. Use `\\n` for a newline and `\\t` for a tab.',
      ],
    ],
  },
  {
    slug: 'choices-with-if',
    title: 'Decisions with if',
    keywords:
      'conditions boolean else equality compare expression ternary and or not branch early return',
    intro:
      'At one second the display should say “1 second”. At zero it should say “Done”. Decide how those two cases differ before handling all other times.',
    code: program(
      'std.sys.Stdio.write_out("${label(2)}\\n")?',
      `priv fn label(n: u64) -> str {
    if n == 0 { return "Done" }
    let unit = if n == 1 { "second" } else { "seconds" }
    "$n $unit"
}`,
      `test "countdown labels" {
    assert label(2) == "2 seconds"
    assert label(1) == "1 second"
    assert label(0) == "Done"
}`,
    ),
    output: '2 seconds',
    sections: [
      ['', editor],
      [
        'Two uses of if',
        'The first `if` checks a condition. If the comparison is true, `return` ends the function immediately. The rest of the function only has to handle positive numbers.',
        'The second `if` produces a value. Whichever branch runs supplies the string assigned to `unit`. An expression is any piece of code that produces a value. Both branches here must give you the same type.',
        'Remove the final s from the plural string and run **Test**. Find the input that broke. Change the argument in `main` to 1 and press **Run**. A correct result for one input can hide a broken branch.',
      ],
      [
        'Combine conditions',
        'A comparison produces a Boolean. Compare with `==` or `!=`. Use `&&` for “and,” `||` for “or,” and `!` for “not.” Blood expects a Boolean condition. A number on its own won’t do.',
        listing('let urgent = n > 0 && n <= 5'),
        'The left side runs first. For `&&`, a false left side already decides the result. That lets you check a divisor before using it, as in `d != 0 && n % d == 0`.',
      ],
    ],
  },
  {
    slug: 'counting-with-ranges',
    title: 'For loops and ranges',
    keywords: 'iterate iteration collection for in range index inclusive exclusive break continue',
    intro:
      'A clock display needs three marks for three elapsed seconds. Start with an empty string and add a mark each time the loop runs.',
    code: program(`let marks = ""
for i in 0..3 {
    marks.push("|")
    std.sys.Stdio.write_out("$i $marks\\n")?
}`),
    output: '0 |\n1 ||\n2 |||',
    sections: [
      ['', editor],
      [
        'Which numbers are included?',
        'The range `0..3` starts at 0 and stops before 3. Each time through the loop, `i` names the next number. The string starts empty only once, so each line keeps the marks from the line before it.',
        'Replace `0..3` with `1..=3`. You still get three lines, now numbered 1, 2 and 3. The equals sign includes the last value. Compare that with `1..3` before you run it.',
        'The first form is useful for positions in a collection. If there are three entries, their positions are 0, 1 and 2. A collection with no entries gives the range `0..0`, so the loop never runs.',
      ],
      [
        'Skip one pass or stop altogether',
        'Insert `if i == 1 { continue }` before `marks.push` in the original program. It skips the rest of that pass. Replace `continue` with `break` to leave the entire loop instead.',
        'If the number doesn’t matter, write `for _ in 0..3` and remove the reference to `i` from the output. The underscore tells Blood you won’t use that value.',
      ],
    ],
  },
  {
    slug: 'repeating-with-while',
    title: 'Count down to zero',
    keywords: 'while loop decrement countdown stop underflow',
    intro:
      'A range counts up. For the countdown, keep a variable for the seconds left and repeat while that number is positive.',
    code: program(`let left: u64 = 3
while left > 0 {
    std.sys.Stdio.write_out("$left\\n")?
    left -= 1
}
std.sys.Stdio.write_out("Done\\n")?`),
    output: '3\n2\n1\nDone',
    sections: [
      ['', editor],
      [
        'Trace the last two steps',
        'When `left` is 1, the condition is true. The body prints 1, then subtracts one. At the next check, `left` is 0. The body never runs with 0, so it can’t accidentally subtract one more.',
        'Set `left` to 0 at the start. The program goes straight to “Done”. This is a useful way to test a loop. Choose an input that makes it run zero times, then once, then several times.',
        'Leave the decrement inside the loop. If nothing changes the condition, the loop can keep running forever. The browser stops long programs, but you should still be able to explain why your own loop ends.',
      ],
      [
        'Where did the time go?',
        'The lines arrive almost at once. An iteration takes as long as its instructions take to execute. A real second requires a clock. We’ll [add one on the command line](#clock) after you’ve seen how to ask for a service.',
      ],
    ],
  },
]

import { editor, listing, program, table } from './pages.js'

const timer = `priv struct Timer {
    seconds: u64
    paused: bool = false
}`

export const data = [
  {
    slug: 'albums-and-structs',
    title: 'Group values in a struct',
    keywords: 'record object properties fields struct default values shorthand',
    intro:
      'You want to pause a timer without losing the time left. Now you need to keep a number and a Boolean together. A struct gives that pair a name and names each part.',
    code: program(
      `let timer = Timer { seconds: 30 }
timer.paused = true
std.sys.Stdio.write_out("Left: \${timer.seconds}\\n")?
std.sys.Stdio.write_out("Paused: \${timer.paused}\\n")?`,
      timer,
    ),
    output: 'Left: 30\nPaused: true',
    sections: [
      ['', editor],
      [
        'Define a type, then make a value',
        'The declaration above `main` describes a type called `Timer`. Each line between its braces declares a field. Blood knows which type belongs in each field and can spot a misspelling like `timer.pause` before you run the program.',
        'The expression on the right of `let timer =` constructs one value of that type. You have to supply the seconds. The declaration supplies `false` for the other field unless you give it a different value.',
        'Remove the assignment to `timer.paused`. What changes in the output? Next, put `paused: true` inside the braces after `seconds: 30,`. Both forms produce a paused timer, but only the first version changes it after construction.',
      ],
      [
        'Read a field inside a string',
        'The dot selects a field. Use braces for the whole expression in `${timer.seconds}`. Without braces Blood reads just the name after the dollar sign. It would try to display the whole timer followed by the literal text “.seconds”.',
        'If you already have a variable called `seconds`, you can write `Timer { seconds }`. That’s shorthand for `Timer { seconds: seconds }`.',
      ],
    ],
  },
  {
    slug: 'methods-and-receivers',
    title: 'Write a method',
    keywords: 'receiver self this dot method mut update state',
    intro:
      'Every second, a timer can do one of two things. It counts down, or it stays where it is because it’s paused or already at zero. Put that decision in one place so every caller gets the same behavior.',
    code: program(
      `let watch = Timer { seconds: 2 }
watch.tick()
std.sys.Stdio.write_out("\${watch.seconds}\\n")?`,
      timer +
        `

priv fn Timer.tick(mut t: Timer) {
    if !t.paused && t.seconds > 0 {
        t.seconds -= 1
    }
}`,
      `test "pause and resume" {
    let watch = Timer { seconds: 1, paused: true }
    watch.tick()
    assert watch.seconds == 1
    watch.paused = false
    watch.tick()
    assert watch.seconds == 0
}`,
    ),
    output: '1',
    sections: [
      ['', editor],
      [
        'What does the dot supply?',
        'Look at `Timer.tick`. Its first parameter has type `Timer`. That makes it a method on that type. The name `t` is yours to choose. There’s no hidden variable called `this`.',
        'You can spell `watch.tick()` as `Timer.tick(mut watch)`. The value before the dot supplies the first argument, called the receiver. The method declaration says `mut` because it can change that argument. The dot form supplies that permission automatically.',
        'Remove `mut` from the declaration. Blood now treats the parameter as read-only and points at the write to its field. Put it back before running the test.',
      ],
      [
        'What did the test miss?',
        'A one-second timer reaches zero after one tick. Does it stay there? Add another `watch.tick()` and another assertion for zero at the end of the test. Now remove the check for positive seconds in the method and see which call fails.',
      ],
    ],
  },
  {
    slug: 'one-state-at-a-time',
    title: 'Enums and pattern matching',
    keywords:
      'enum variant union switch case match destructuring exhaustive patterns state machine',
    intro:
      'A timer with zero seconds left and a pause flag set raises a question. Is it paused, or has it finished? If you never want to make that decision, give “finished” a state of its own.',
    code: program(
      `let text = describe(.Paused(12))
std.sys.Stdio.write_out("$text\\n")?`,
      `priv enum State {
    Running { seconds: u64 }
    Paused { seconds: u64 }
    Done
}

priv fn describe(state: State) -> str {
    match state {
        .Running(n) => "$n seconds left",
        .Paused(n) => "Paused at \${n}s",
        .Done => "Done"
    }
}`,
    ),
    output: 'Paused at 12s',
    sections: [
      ['', editor],
      [
        'One value, one case',
        'A struct keeps all its fields at once. An enum holds one of several possible cases, called variants. Only two cases here carry a number. If we used two flags, one for paused and one for done, we’d have to decide what to display when both were true. A single value of `State` can’t be both paused and done.',
        'In `main` the call supplies the number 12. The compiler knows that `describe` expects a State, so the shorter spelling `.Paused(12)` is enough. If the surrounding code doesn’t tell Blood the type, use `State.Paused(12)`.',
        'Change the argument to `.Done`. There are no parentheses because this case carries nothing. Try giving it a number to see how the compiler enforces that rule.',
      ],
      [
        'Take the value apart',
        'A pattern describes what to look for. Blood compares the value against the patterns in order. When the paused case matches, the name `n` stands for the number inside it. That name is available only on the right side of that branch.',
        'The matching branch supplies the result of `match`. All three branches produce strings, so the whole expression can be the result of `describe`.',
        'Add a variant named `Ready` to the enum and press **Run**. Blood checks every possible case, including ones that your current call never uses. Add a branch that returns a message for Ready.',
        'There’s still a way to construct a running timer with zero seconds. Later we’ll [check a value when we construct it](#protect-a-rule-with-a-constructor).',
      ],
    ],
  },
  {
    slug: 'growing-a-vector',
    title: 'Vectors and indexing',
    keywords:
      'append to a vector add item array list push length insert Vec grow iterate remove pop',
    intro:
      'A vector is an ordered list that can grow. Here `times` starts with two durations, 10 and 20 seconds. Calling `times.push(45)` adds a third. Run the program to see the new length and the order of the items.',
    code: program(`let times: Vec<u64> = [10, 20]
times.push(45)
std.sys.Stdio.write_out("Count: \${times.len()}\\n")?
for seconds in times {
    std.sys.Stdio.write_out("\${seconds}s\\n")?
}`),
    output: 'Count: 3\n10s\n20s\n45s',
    sections: [
      ['', editor],
      [
        'Why write the type?',
        'In `Vec<u64>`, the part between angle brackets tells Blood what kind of value the vector holds. Every item must be a `u64`. Change `push(45)` to `push("45")` and run the program. The quotes turn the number into a string. The compiler points to the mismatch before the program can run.',
        'Remove the quotes again. Now replace the first line inside `main` with the line below. The brackets are empty, so there’s no first item to tell you what the list will hold. The type still tells you. This time the loop visits just the 45 you pushed.',
        listing('let times: Vec<u64> = []'),
      ],
      [
        'Read and change one item',
        'Choose **Reset**. Each item has a position called an index. Counting starts at zero, so the three items are at indices 0, 1 and 2. Insert these lines just after `times.push(45)`.',
        listing('times[0] = 15\nlet last = times[times.len() - 1]'),
        'The first line replaces 10 with 15. The length stays at 3, so the second line reads index 2 and stores 45 in `last`. To see it, add `assert last == 45` below the new lines and run the program. To add a fourth item, use `push` again. There’s no item at index 3 to replace yet.',
        'That expression for the last index assumes the list isn’t empty. If you don’t know whether a position exists, [ask the vector](#looking-up-an-item) before you use it.',
        'Use [pop](#vec-methods/pop) to remove the last item, [find](#vec-methods/find) to search by a condition, or [append_move](#vec-methods/append_move) to add a second vector. The [Vec reference](#vec-methods) lists the rest.',
      ],
    ],
  },
  {
    slug: 'looking-up-an-item',
    title: 'Handle a missing value',
    keywords: 'Option Some None null undefined lookup get get_cloned get_view safe index bounds',
    intro:
      'An empty list of saved times is perfectly ordinary. What should a function return when you ask for the first time? Returning zero would make an empty list look like a list with a zero in it.',
    code: program(`let times: Vec<u64> = [0, 60]
let result = times.get_cloned(0)
let text = match result {
    .Some(n) => "First time: \${n}s",
    .None => "No saved times"
}
std.sys.Stdio.write_out("$text\\n")?`),
    output: 'First time: 0s',
    sections: [
      ['', editor],
      [
        'Make absence part of the return type',
        'Replace `[0, 60]` with `[]`. Both versions run. The visible difference comes from the return type of the lookup, `Option<u64>`.',
        'Option is an enum in the standard library. One variant holds a value of the requested type. The other says there was nothing to return. That makes the difference between zero and missing explicit.',
        'The name `get_cloned` tells you that a successful lookup returns a copy. The [ownership chapter](#ownership) explains when a borrowed value is a better choice.',
      ],
      [
        'When you only need one case',
        'Replace the match and the write with this block. If the vector is empty there’s no output. The name inside the pattern only exists where it’s safe to use it.',
        listing('if result is .Some(n) {\n    std.sys.Stdio.write_out("First time: ${n}s\\n")?\n}'),
        'If you really do want to treat absence as zero, `let seconds = result ?? 0` gives you a plain number. Use that shortcut only when the caller can afford to lose the distinction.',
      ],
    ],
  },
  {
    slug: 'split-text',
    title: 'Split text into lines and fields',
    keywords:
      'lines str.lines split str.split string parse read text file newline fields format contains starts_with ends_with trim join delimiter separator',
    intro:
      'A timer can save named presets as plain text. Put one preset on each line, with an equals sign between the name and the number. What should happen if someone leaves out the equals sign?',
    code: program(
      `let text = "short=30\\nlong=60\\n"
for line in text.lines() {
    let fields = line.split("=")
    if fields.len() == 2 {
        let name = fields[0].trim()
        let seconds = fields[1].trim()
        std.sys.Stdio.write_out("$name: \${seconds}s\\n")?
    } else {
        std.sys.Stdio.write_out("Bad line: $line\\n")?
    }
}`,
      '',
      `test "a trailing newline ends the last line" {
    let lines = "one\\ntwo\\n".lines()
    assert lines.len() == 2
    assert lines[1] == "two"
}`,
    ),
    output: 'short: 30s\nlong: 60s',
    sections: [
      ['', editor],
      [
        'Make one decision per line',
        'The call to `lines()` returns a vector of strings. It removes the line endings, including the carriage return in a Windows line ending. A newline at the end of the file closes the last line. Press **Test** to check that it doesn’t create another.',
        'For the first line, `split("=")` returns `["short", "30"]`. Both items are strings. The length check keeps us from asking for the second item when there’s only one. Change `short=30` to `short`. The program reports the bad line and goes on to print the next preset.',
        'Try `short = 30`. Calling `trim()` on each part removes surrounding space. Now try `short=`. The split still returns two items, but the second string is empty. Checking the number of fields only tells you how many separators were present.',
      ],
      [
        'What counts as a valid preset?',
        'Reject an empty name with `name.is_empty()`. If you allow comments, skip a line when `line.starts_with("#")` is true. Put that check at the top of the loop and use `continue` to go straight to the next line.',
        'The program still accepts `short=soon`. To do arithmetic you’ll need to [parse the seconds](#choose-who-sets-the-default). Later you’ll replace the first string with the contents of [a real file](#files). The loop can stay the same.',
        'For the opposite operation, `std.text.join(fields, "=")` puts a separator between each pair of items. If you need to store the presets by name, a map lets you retrieve them without scanning every line again.',
      ],
    ],
  },
  {
    slug: 'look-up-a-value-by-name',
    title: 'Maps and keys',
    keywords: 'dictionary hashmap object map key value insert lookup update get frequency',
    intro:
      'You can store timer presets in a vector, but then you have to remember which position means “tea”. A map lets you use the name itself as the key.',
    code: program(`let presets = Map.new<str, u64>()
presets.insert("tea", 180)
presets.insert("coffee", 240)
presets.insert("tea", 210)

let name = "tea"
if presets.lookup(name) is .Some(seconds) {
    std.sys.Stdio.write_out("$name: \${seconds}s\\n")?
} else {
    std.sys.Stdio.write_out("Unknown preset\\n")?
}`),
    output: 'tea: 210s',
    sections: [
      ['', editor],
      [
        'What happened to 180?',
        'The first type in `Map.new<str, u64>()` names the keys. The second names their values. Inserting “tea” a second time replaces the value associated with that key. Look up “coffee” to check that it still has its own value.',
        'Change the name to “Tea”. These are exact string keys, so a difference in case gives you a missing entry. The lookup returns an Option. As with a vector, you can decide whether a missing entry means an error, a default, or simply nothing to do.',
      ],
      [
        'Choose a collection',
        'If you want to remember every reading, push each one into a vector. If you want the latest reading for each sensor, insert it into a map keyed by sensor name. Replacing the old value is exactly what you need in the second case.',
      ],
    ],
  },
  {
    slug: 'arrays-and-slices',
    title: 'Arrays and slices',
    keywords: 'fixed length [T] slice subarray array range mutate in place edit',
    intro:
      'A row of four readings has a fixed size. You want to total the middle two without copying them into a new collection. Pass a slice to a function that can sum any number of readings.',
    code: program(
      `let row: [u64; 4] = [10, 20, 30, 40]
let middle = sum(row[1..3])
std.sys.Stdio.write_out("$middle\\n")?`,
      `priv fn sum(values: [u64]) -> u64 {
    let total: u64 = 0
    for n in values { total += n }
    total
}`,
      `test "empty range" {
    let row: [u64; 2] = [8, 9]
    assert sum(row[1..1]) == 0
}`,
    ),
    output: '50',
    sections: [
      ['', editor],
      [
        'Read the brackets',
        table(
          ['Spelling', 'Meaning'],
          ['`[u64; 4]`', 'An array of exactly four numbers. The length belongs to its type.'],
          ['`Vec<u64>`', 'An owned sequence that can grow or shrink at runtime.'],
          ['`[u64]`', 'A slice. It refers to a contiguous region of someone else’s storage.'],
        ),
        'The slice starts at index 1 and ends just before index 3. That selects 20 and 30. Change the range to `0..4` for the whole array. The function doesn’t need to know how long the array was.',
        'For a slice such as `values`, read its length with `values.len`. The length is a field, so there are no parentheses. On a vector, `times.len()` calls a method.',
        'Try replacing the type on `row` in `main` with `Vec<u64>`. The same call still works because both collections can lend a slice. The end may equal the length, but it can’t exceed it.',
      ],
      [
        'Change every element in place',
        'To double the readings before you sum them, add this line just before the call to `sum`.',
        listing('for n in mut row { n *= 2 }'),
        'Each pass now gives you permission to change one element of the original row. A plain `for n in row` gives you a read-only element. Neither loop needs to know the last index.',
      ],
    ],
  },
  {
    slug: 'grid',
    title: 'Store a rectangular grid',
    keywords:
      '2d array board matrix width height rows columns coordinates indexing row major bounds cells Vec.filled',
    intro:
      'A screen has rows and columns. A vector has one index. To keep a rectangle in one vector, store the first row, then the next row, and keep going until you reach the bottom.',
    code: program(
      `let width: u64 = 4
let height: u64 = 3
let cells = Vec.filled(width * height, 0u64)
if index(2, 1, width, height) is .Some(i) {
    cells[i] = 7
    std.sys.Stdio.write_out("Index $i holds \${cells[i]}\\n")?
}`,
      `priv fn index(x: u64, y: u64, w: u64, h: u64) -> Option<u64> {
    if x >= w || y >= h { return .None }
    .Some(y * w + x)
}`,
      `test "the right edge belongs to the next row" {
    assert index(3, 0, 4, 3) is .Some(3)
    assert index(4, 0, 4, 3) is .None
    assert index(0, 1, 4, 3) is .Some(4)
}`,
    ),
    output: 'Index 6 holds 7',
    sections: [
      [
        '',
        listing(
          '       x=0   1   2   3\ny=0      0   1   2   3\ny=1      4   5   6   7\ny=2      8   9  10  11',
          null,
          'text',
        ),
        'These numbers are indices. For column 2 in row 1, skip one whole row of four cells, then move two places to the right. The answer is 6. That’s where the program will write a 7.',
        editor,
      ],
      [
        'Allocate the cells',
        'The first argument to `Vec.filled` is the length. The second is the initial value for each slot. The suffix in `0u64` gives zero a type, so the result is a vector of unsigned integers. For dimensions supplied by a user, set a maximum size before multiplying and allocating.',
        'Changing a cell uses ordinary indexed assignment. To visit the whole rectangle, put one loop inside the other. The inner loop finishes a row before the outer loop moves down.',
        listing(
          'for y in 0..height {\n    for x in 0..width {\n        let value = cells[y * width + x]\n        std.sys.Stdio.write_out("$value ")?\n    }\n    std.sys.Stdio.write_out("\\n")?\n}',
        ),
      ],
      [
        'Test both coordinates',
        'What would happen if you only checked whether the final index was below 12? Column 4 in row 0 would turn into index 4, the first cell of row 1. The vector wouldn’t catch your mistake.',
        'The test rules out that input. Add another assertion for the first row below the bottom edge. For a neighbor to the left, check that `x > 0` before subtracting one. Otherwise the subtraction itself can fail before your function gets a chance to check the bounds.',
      ],
    ],
  },
]

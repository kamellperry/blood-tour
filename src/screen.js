import { editor, listing, program, shell, table } from './pages.js'

const picture = `priv fn draw(levels: [u64], width: u64) -> str {
    let text = ""
    for i in 0..levels.len {
        let level = levels[i]
        let mark = if level == 0 { "." } else if level == 1 { "+" } else { "#" }
        text.push(mark)
        if (i + 1) % width == 0 {
            text.push("\\n")
        }
    }
    text
}`
const drawingTest = `test "two rows of three" {
    let levels: Vec<u64> = [0, 2, 0, 1, 1, 1]
    assert draw(levels[0..6], 3) == ".#.\\n+++\\n"
}`
const animation = `namespace screen

pub fn main()
    needs { std.sys.Clock, std.sys.Stdio }
    fails { std.sys.IoError }
{
    let levels: Vec<u64> = [0, 2, 0, 1, 1, 1]
    for frame in 0..6 {
        levels.swap(0, 1)
        let text = draw(levels[0..6], 3)
        let up = if frame == 0 { "" } else { "\\u{1b}[2A" }
        std.sys.Stdio.write_out("$up$text")?
        std.sys.Clock.sleep(std.time.millis(250))
    }
}`

const keys = `namespace keys

priv fn quit(bytes: [u8]) -> bool {
    for byte in bytes {
        if byte == 'q' || byte == 3 { return true }
    }
    false
}

pub fn main()
    needs { std.sys.Stdio, std.sys.Tty, std.sys.Poll }
    fails { std.sys.IoError }
{
    let input = std.os.from_raw(0)
    defer { let _ = std.os.into_raw(move input) }

    let poller = std.sys.Poll.open()?
    defer { let _ = try std.sys.Poll.close(mut poller) }
    std.sys.Poll.register(mut poller, 0,
        std.sys.Token { raw: 1 },
        std.sys.Interest.of(.Readable))?

    let saved = std.sys.Tty.raw_mode(input)?
    defer { let _ = try std.sys.Tty.restore(input, saved) }

    let events: Vec<std.sys.PollEvent> = []
    let bytes = std.bytes.Bytes.new()
    for i in 0..20 {
        std.sys.Stdio.write_out("\\rUpdate $i   q to quit  ")?
        let n = std.sys.Poll.wait(
            mut poller, mut events, .Some(250000000))?
        if n == 0 { continue }
        bytes.clear()
        if std.sys.Stdio.read_in(mut bytes)? == 0 { break }
        if quit(bytes.view_of()) { break }
    }
    std.sys.Stdio.write_out("\\r\\n")?
}

test "quit even after another key" {
    assert quit("xq")
    assert !quit("x")
}`

const rolls = `namespace rolls

priv fn sample(seed: u64) -> Vec<u64> {
    let rng = std.rand.seeded(seed)
    let rolls: Vec<u64> = []
    for _ in 0..6 {
        rolls.push(rng.below(6) + 1)
    }
    rolls
}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    for value in sample(17) {
        std.sys.Stdio.write_out("$value\\n")?
    }
}

test "each roll is a valid face" {
    for seed in 0..100 {
        let values = sample(seed)
        assert values.len() == 6
        for n in values { assert n >= 1 && n <= 6 }
    }
}`

export const screen = [
  {
    slug: 'separate-a-message-from-its-destination',
    title: 'Draw a grid as text',
    keywords: 'render draw terminal ASCII frame grid string buffer flush output screen',
    intro:
      'A terminal can display a grid if you give it one character per cell and a newline after each row. Build that string in a function. You can then check the entire picture with one assertion.',
    code: program(
      'let levels: Vec<u64> = [0, 2, 0, 1, 1, 1]\nlet text = draw(levels[0..6], 3)\nstd.sys.Stdio.write_out(text)?',
      picture,
      drawingTest,
    ),
    output: '.#.\n+++',
    sections: [
      ['', editor],
      [
        'When does a row end?',
        'Each position in the [grid](#grid) holds a brightness level. The drawing function chooses a character for that level. It expects a positive width and enough cells to fill complete rows.',
        'The index starts at zero. After writing the character at index 2, you’ve written three characters. That’s why the test for the end of a row uses `i + 1`. The remainder is zero after every complete row.',
        'Pass 2 as the width in `main`. Predict the three rows before you run it. Add a second test for that layout. The newline after the final row is hard to see in the output panel, but it matters in a string comparison.',
      ],
      [
        'Keep the work in the right place',
        'A pure function gives you the same result for the same inputs and has no effects outside the calculation. The formatter for the timer worked that way. So does `draw`. Keeping the calculation pure gives you a place to test a change without starting a terminal session.',
        'Only `main` needs standard output. You can call `draw` from a test, write the returned text to a file, or send it to a terminal in one call. That also saves a call to the operating system for every single cell.',
        'If the width comes from outside the program, reject zero before calculating a remainder, and decide what to do with a partial row. For a fixed-size display, check that the length equals width times height.',
      ],
    ],
  },
  {
    slug: 'redraw',
    title: 'Update a terminal display',
    keywords:
      'ANSI escape cursor home animation loop frames redraw terminal screen clear Tty size resize rows columns',
    intro:
      'Printing six pictures normally leaves six pictures in your terminal history. To update the same two rows, move the cursor back up before writing the next picture.',
    sections: [
      [
        'Reuse the drawing function',
        'Use a terminal that understands ANSI cursor commands on macOS or Linux. The book’s output panel displays text without moving the cursor.',
        shell('blood new screen\ncd screen'),
        'Create a second file beside the generated one. This is the drawing function and test from the previous page with the new namespace.',
        listing('namespace screen\n\n' + picture + '\n\n' + drawingTest, 'draw.blood'),
        'Replace the generated entry file with the loop below.',
        listing(animation, 'main.blood'),
        shell('blood test\nblood run'),
        'A hash mark should alternate between the first two columns. The second row stays put. The program ends by itself.',
      ],
      [
        'Follow the cursor',
        'After the first write, the cursor is at the start of the line below the image. The escape character `\\u{1b}` followed by `[2A` asks the terminal to move up two lines. The first frame skips this step so you don’t write over your prompt.',
        'Each frame has exactly the same width and height. If a later row gets shorter, pad it with spaces to erase the end of the previous row. If a line wraps, moving up two rows won’t reach the old starting point. Leave at least one spare column.',
        'Keep the screen update separate from elapsed time. A `sleep` in this small loop makes it easy to see the changes. For work that depends on a steady rate, [measure elapsed time](#clock) before deciding how much to advance.',
      ],
    ],
  },
  {
    slug: 'keyboard',
    title: 'Read a key without waiting for Enter',
    keywords:
      'keyboard get read key raw mode terminal input nonblocking events polling stdin Tty Poll keypress q Ctrl C defer cleanup restore',
    intro:
      'If the loop waits for a full line of input, the display stops updating until someone presses Enter. Give the terminal two ways to wake the loop. A key can arrive, or a short wait can expire.',
    sections: [
      [
        'Try it in a terminal',
        'Use a fresh package on macOS or Linux. Run it in a normal interactive terminal with input and output attached to that terminal. An editor’s output pane or a pipe may have no terminal settings to change.',
        shell('blood new keys\ncd keys'),
        'This program temporarily turns off line editing and echo. It handles q and Ctrl-C itself. It also stops after twenty updates even if you don’t press a key. If a forced stop leaves the terminal acting strangely, type `stty sane` and press Ctrl-J to restore normal settings.',
        listing(keys, 'main.blood'),
        shell('blood test\nblood build -o keys\n./keys'),
        'Press q while the number is changing. You should see your shell prompt again. Run the program a second time and leave it alone. It should finish after about five seconds.',
      ],
      [
        'Start at the bottom of the loop',
        'Read the test first. Although `quit` expects a slice of bytes, you can pass `"xq"`. Blood lends the string’s UTF-8 bytes to the function. The single-quoted q in the comparison stands for byte 113.',
        'The last call asks whether any byte means quit. A single read can deliver more than one key, so checking only the first byte can miss a q. With raw input, Ctrl-C arrives as byte 3. Arrow keys often arrive as sequences of bytes and need a decoder that can remember part of a sequence across reads.',
        'The call to `wait` lets the operating system put the program to sleep until input is readable or the timeout expires. The last argument, `.Some(250000000)`, specifies 250 million nanoseconds. That’s a quarter of a second. An empty result means there’s nothing to read. Calling `read_in` anyway could block.',
        'This example has only one input source. We registered descriptor 0, standard input, with a token of 1. With more sources, inspect the returned events to see which token is ready. Key presses can wake the loop early, so don’t use the update counter as a clock.',
      ],
      [
        'Put the terminal back',
        'The last write sends `\\r\\n`. In raw mode, a newline alone can move the cursor down without taking it back to the left edge. The carriage return makes the next shell prompt start in the first column.',
        'Each `defer` schedules cleanup when the enclosing scope exits. Look for three pairs of operations. The deferred calls run in reverse order, starting with the last thing we acquired.',
        table(
          ['Value', 'What it holds', 'When the function exits'],
          ['`saved`', 'The earlier terminal settings', '`restore` puts them back.'],
          [
            '`poller`',
            'The list of sources to watch',
            '`close` releases the operating system resources.',
          ],
          [
            '`input`',
            'A wrapper around standard input',
            '`into_raw` returns the number and leaves input open.',
          ],
        ),
        'That order also applies if a later operation returns an error with `?`. In `let _ = try …` the try turns a possible failure into a result. The underscore deliberately discards that result. A program that needs to report a failed restore should check that result. A trap or a forced process kill can bypass cleanup entirely.',
        'The file descriptor is a linear value. Only wrap descriptor 0 once. The final `into_raw` consumes that wrapper. Closing it instead would close the process’s standard input.',
      ],
      [
        'Find the available space',
        'To inspect the current dimensions, put these lines inside the loop, in place of its first write. The fields count character cells. Resizing the window should change the numbers on the next update.',
        listing(
          'let size = std.sys.Tty.winsize(input)?\nstd.sys.Stdio.write_out("\\r${size.cols} by ${size.rows}   q to quit  ")?',
        ),
        'For a larger interface, start with `blood guide ui` and look up the terminal packages. They handle details such as decoding keys and drawing styled text.',
      ],
    ],
  },
  {
    slug: 'random',
    title: 'Repeat a random sequence',
    keywords:
      'random numbers pseudorandom generator RNG seeded reproducible simulation deterministic rand below probability',
    intro:
      'An intermittent bug is much easier to investigate if you can replay the choices that led to it. Give a pseudorandom number generator a known starting value, called a seed.',
    sections: [
      [
        '',
        shell('blood new rolls\ncd rolls'),
        listing(rolls, 'main.blood'),
        shell('blood run\nblood run\nblood test'),
        'Compare the six numbers from each run. The generator starts in the same state and receives the same calls, so you get the same sequence with this toolchain. Now change 17 to 18. The numbers may change, but every one should still be a valid die roll.',
      ],
      [
        'Choose the range carefully',
        'The call `rng.below(6)` selects a whole number from 0 through 5. Adding one makes a die face. To choose an index in a nonempty vector, use its length as the bound and leave the result alone. Never pass a bound of zero.',
        'Create the generator outside the loop. Each call changes its state. Recreating it with the same seed for every draw would repeat the first value.',
        'When a test fails, record the seed and the inputs that affect the order of calls. A fixed seed helps you repeat a problem. Testing many seeds helps you discover one. The checks here can catch a value outside the range, but they can’t show that all six faces are equally likely.',
      ],
    ],
  },
]

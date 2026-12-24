import { listing, shell } from './pages.js'
import { displayFile, durationTests } from './book.js'

const display = displayFile
  .replace('namespace timer', 'namespace timer.display')
  .replace('priv fn', 'pub fn')
const argumentsBody = `    let args = std.os.args()
    if args.len() != 1 {
        std.sys.Stdio.eprintln("Usage: countdown SECONDS")
        return 2
    }
    let seconds = try {
        std.num.parse_u64(args[0])?
    } catch {
        _ => {
            std.sys.Stdio.eprintln("Use a whole number of seconds")
            return 2
        }
    }
    if seconds > 3600 {
        std.sys.Stdio.eprintln("Choose at most 3600 seconds")
        return 2
    }`

const timerTests = durationTests.replaceAll('duration(', 'timer.display.duration(')

const cli = `namespace timer

pub fn main() -> u8
    needs { std.sys.Env, std.sys.Stdio }
    fails { std.sys.IoError }
{
${argumentsBody}
    let text = timer.display.duration(seconds)
    std.sys.Stdio.write_out("$text\\n")?
    0
}

${timerTests}`

const countdown = `priv fn remaining(start: u64, length: u64) -> u64
    needs { std.sys.Clock }
{
    let elapsed = (std.sys.Clock.now() - start) / 1000000000
    if elapsed >= length { 0 } else { length - elapsed }
}

priv fn run_timer(seconds: u64)
    needs { std.sys.Clock, std.sys.Stdio }
    fails { std.sys.IoError }
{
    let start = std.sys.Clock.now()
    let previous = seconds + 1
    while previous > 0 {
        let left = remaining(start, seconds)
        if left != previous {
            let text = timer.display.duration(left)
            std.sys.Stdio.write_out("\\r$text    ")?
            previous = left
        }
        if left > 0 { std.sys.Clock.sleep(std.time.millis(50)) }
    }
    std.sys.Stdio.write_out("\\nDone\\n")?
}

test "a late update never wraps below zero" {
    provide { std.sys.Clock.Test } {
        let start = std.sys.Clock.now()
        assert remaining(start, 2) == 2
        std.sys.Clock.Test.advance(std.time.millis(1250))
        assert remaining(start, 2) == 1
        std.sys.Clock.Test.advance(std.time.seconds(4))
        assert remaining(start, 2) == 0
    }
}`

const live = cli
  .replace('std.sys.Env, std.sys.Stdio', 'std.sys.Env, std.sys.Stdio, std.sys.Clock')
  .replace(/    let text = timer\.display[^]+?\n    0/, '    run_timer(seconds)?\n    0')

const notes = `namespace notes

pub fn main() -> u8
    needs { std.sys.Env, std.sys.Fs, std.sys.Stdio }
    fails { std.sys.IoError }
{
    let args = std.os.args()
    if args.len() == 0 {
        std.sys.Stdio.eprintln("Supply a text file")
        return 2
    }
    let text = try {
        std.sys.Fs.read_text(args[0])?
    } catch {
        std.Malformed { .. } => {
            std.sys.Stdio.eprintln("Expected UTF-8 text")
            return 1
        }
        std.sys.IoError { path, .. } => {
            std.sys.Stdio.eprintln("Could not read $path")
            return 1
        }
    }
    std.sys.Stdio.write_out("Read \${text.len()} bytes\\n")?
    0
}`

const pipes = `namespace count

pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError }
{
    let bytes = std.bytes.Bytes.new()
    let lines: u64 = 0
    while true {
        bytes.clear()
        let n = std.sys.Stdio.read_in(mut bytes)?
        if n == 0 { break }
        for byte in bytes.view_of() {
            if byte == '\\n' { lines += 1 }
        }
    }
    std.sys.Stdio.write_out("$lines newlines\\n")?
}`

export const terminal = [
  {
    slug: 'arguments',
    title: 'Read command-line arguments',
    keywords:
      'CLI command line args argv std.os.args std.sys.Env stderr stdout exit code command program terminal',
    intro:
      'Return to the timer project. The next time you want to change the duration, you’ll type a number after the program name. You won’t have to edit the source.',
    sections: [
      [
        'Start from two files',
        'Work in the [timer package](#your-first-project) on your computer. This chapter uses your operating system. The examples assume a macOS or Linux terminal.',
        'Keep the public function from [Export a function](#namespaces). If you chose to leave it private, here’s the version you need in the project root.',
        listing(display, 'display.blood'),
        'Replace the contents of the entry file with the following program. Keep the package entry set to `timer.main`.',
        listing(cli, 'main.blood'),
      ],
      [
        'Pass text to your program',
        shell('blood test\nblood run -- 125\nblood run -- 12s\nblood run'),
        'The first run prints `2m 5s`. The next one asks for a whole number. The last one shows the usage message. The two dashes tell the Blood command where its own options end and the program’s arguments begin.',
        'The service `std.sys.Env` lets us ask for command-line arguments. The result is a vector of strings. The name of the executable is left out, so element zero is the first thing you typed after it.',
        'The length check comes first. It prevents an invalid index when there’s no argument, and it catches an accidental second argument. Then the parser checks the digits. Finally the program enforces its own limit.',
      ],
      [
        'Talk to the terminal and the shell',
        'A terminal shows both normal output and diagnostic messages. A shell can send those streams to different places. Use standard output for a result someone might want to save. The call to `eprintln` sends the advice to standard error.',
        shell('blood build -o countdown\n./countdown 125\n./countdown banana\necho $?'),
        'The return type of `main` is now `u8`. Zero tells the shell the program succeeded. Here we chose 2 for a usage mistake. The last command displays that status. Run it immediately after the command you want to check.',
      ],
    ],
  },
  {
    slug: 'clock',
    title: 'Make the timer keep time',
    keywords:
      'clock time sleep wait delay monotonic elapsed time std.sys.Clock test fake clock countdown timer fps drift',
    intro:
      'You could print a number, sleep for a second, and repeat. That also counts time spent formatting the number and waiting for the terminal. After enough steps the display falls behind. Instead, ask the clock how long the timer has been running.',
    sections: [
      [
        'Start with a test you don’t have to wait for',
        'In the [timer project](#arguments), create a file beside `display.blood` and `main.blood`. Start with this test and run `blood test`.',
        listing(
          'namespace timer\n\n' + countdown.slice(countdown.indexOf('test "')),
          'clock.blood',
        ),
        'The compiler can’t find `remaining` yet. Read the three expectations. At the start there are two seconds left. After 1.25 seconds there’s still part of a second to go. After a long pause the answer should stay at zero.',
        'The test clock advances only when you tell it to. It starts with a fresh reading each time you provide the layer. You can make the test cover an hour by changing a number.',
      ],
      [
        'Calculate what the display should say',
        'Add the following function below the test in the same file. Run `blood test` again before you write any terminal code.',
        listing(countdown.slice(0, countdown.indexOf('priv fn run_timer'))),
        'The clock gives us nanoseconds from a fixed starting point. Only the difference between two readings matters. This is a monotonic clock, so changing the wall clock on the computer won’t change the interval.',
        'There are one billion nanoseconds in a second. Integer division counts only complete seconds. Checking the elapsed time before subtracting prevents an unsigned number from going below zero.',
      ],
      [
        'Write only when the number changes',
        'Append this function to `clock.blood`.',
        listing(
          countdown.slice(countdown.indexOf('priv fn run_timer'), countdown.indexOf('test "')),
        ),
        'The initial value of `previous` is one larger than the request so even a zero-second timer gets its first write. The argument check in `main` limits requests to 3,600 seconds.',
        'A carriage return, `\\r`, moves the cursor to the start of the current line. Extra spaces erase digits left over from a longer time. The sleep gives other work a chance to run between checks. It controls how often you look, while the clock controls which number you print.',
      ],
      [
        'Connect the clock to main',
        'In `main.blood` add `std.sys.Clock` to the list of services. Replace the two lines that format and print the result with `run_timer(seconds)?`. Leave the final zero and the tests in place. Here’s the complete entry file for comparison.',
        listing(live, 'main.blood'),
        shell('blood check\nblood test\nblood run -- 3\nblood run -- 0\nblood build -o countdown'),
        'The first run should update a single line and finish with “Done”. The second should finish immediately. You now have a command you can run as `./countdown 30` without starting the compiler.',
      ],
    ],
  },
  {
    slug: 'files',
    title: 'Read a text file',
    keywords: 'file path open read_text filesystem std.sys.Fs write_text IO UTF-8 read file',
    intro:
      'A path can be valid and still point at data you can’t read as text. Write a small command that distinguishes a missing file from a file containing invalid UTF-8.',
    sections: [
      [
        'Use a separate package',
        'Start in the parent directory of your other projects. The next commands create a fresh folder and a sample file in it.',
        shell("blood new notes\ncd notes\nprintf 'Hello\\n' > note.txt"),
        'Replace the generated entry file. The manifest already names `notes.main`.',
        listing(notes, 'main.blood'),
        shell(
          "blood run -- note.txt\nblood run -- missing.txt\nprintf '\\377' > binary.dat\nblood run -- binary.dat",
        ),
        'The first file has six bytes, including the newline. The missing file takes the input/output branch and includes its path in the message. The byte in the third file can’t start a valid UTF-8 sequence.',
      ],
      [
        'Split the file into lines',
        'For a small file, read the whole string as above and then call [lines](#split-text). Replace the final write in `main` with this loop. Keep the final zero, which reports success to the shell.',
        listing('for line in text.lines() {\n    std.sys.Stdio.write_out("Read: $line\\n")?\n}'),
        shell("printf 'one\\ntwo\\n' > lines.txt\nblood run -- lines.txt"),
        'You should see “Read: one” and “Read: two” on separate lines. To read a row of a grid, keep the line intact. To read a pair of fields, split the line at the separator before using either part.',
      ],
      [
        'Write a file',
        'To save a string, call `std.sys.write_text` inside a function that has the filesystem service and handles input/output errors. The following line creates or replaces a file. Choose a new name if that file matters to you.',
        listing('std.sys.write_text("copy.txt", text)?'),
        'Place that line after the catch block in `main`. When the read fails, both branches return before the write. To test this behavior without changing files, use [an in-memory filesystem](#an-in-memory-filesystem).',
        'Reading the whole file is convenient when the input is small. For a stream that might not fit in memory, process a chunk at a time.',
      ],
    ],
  },
  {
    slug: 'stdin',
    title: 'Read standard input',
    keywords:
      'stdin pipe read_in bytes buffer stream chunks read line terminal input EOF standard input',
    intro:
      'A pipe lets you use one program’s output as another’s input. Build a command that counts newline bytes. It should give the same answer whether the operating system delivers everything at once or in many chunks.',
    sections: [
      [
        '',
        shell('blood new count\ncd count'),
        listing(pipes, 'main.blood'),
        shell(
          "blood build -o count-lines\nprintf 'first\\nsecond\\n' | ./count-lines\nprintf 'first\\nsecond' | ./count-lines",
        ),
        'The first command with a pipe prints `2 newlines`. The second prints `1 newlines`. It has a second line of text but no newline after it. This program counts separators. Decide whether that’s the definition you want before you change the loop.',
      ],
      [
        'What survives the next read?',
        'The buffer owns raw bytes. A read appends to it. Clearing it at the top of the loop discards the previous contents and keeps the allocated space available for reuse. Remove the clear and you’ll count old bytes again whenever the next read succeeds.',
        'A read of zero bytes signals the end of input. A short read only tells you how many bytes arrived this time. Keep reading until zero, even if the previous chunk held just one byte.',
        'The call to `view_of` lends the loop a slice of type `[u8]`. The borrow ends before the next clear. A newline has a single byte, so this counter still works if the chunks split a multibyte character. A text decoder would have to preserve a partial character for the next read.',
      ],
    ],
  },
]

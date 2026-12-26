import { editor, listing, program, shell, table } from './pages.js'

const print = 'std.sys.Stdio.write_out'
const greeting = `pub fn greet() -> str {
    "hello from timer\\n"
}`
const greetTest = `test "greets" {
    assert greet() == "hello from timer\\n"
}`
const generated = `namespace timer

${greeting}

pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    ${print}(greet())?
}

${greetTest}
`

export const gettingStarted = [
  {
    slug: 'hello-blood',
    title: 'Hello, world!',
    intro:
      'Press **Run** to print “Hello, world!” Then replace “world” with your name and run it again.',
    code: program('std.sys.Stdio.write_out(\n    "Hello, world!\\n"\n)?', '', '', 'timer'),
    output: 'Hello, world!',
    keywords: 'print println std.sys.Stdio.write_out console.log start blank file',
    sections: [
      ['', editor],
      [
        'Where does the program start?',
        'When you press **Run**, the book starts the program by calling `main`. A function is a group of instructions you can call by name. In `pub fn main()`, the empty parentheses tell you this function takes no arguments.',
        'The indented call to `write_out` sends text to the output window. Follow the name from left to right. `std` is the standard library that ships with Blood. `sys` groups the parts that talk to your system. `Stdio` provides standard input and output. `write_out` is the operation you’re calling.',
        'The text between the quotes is a string. The two characters `\\n` in the source stand for one newline in the output.',
        'Try putting `\\n` after the comma instead of the space. Now “Hello,” and your name appear on separate lines. Both came from the same call.',
      ],
      [
        'What do `needs` and `fails` do?',
        'Before a Blood program runs, a compiler checks the source and translates it into instructions the computer can execute. It can catch a misspelled function name. It can’t know whether the terminal will still be there when the program tries to print.',
        'For example, you can send output to another program that quits before it reads everything. A write can fail even when your code is correct.',
        'Read `needs { std.sys.Stdio }` as “I need access to the standard input and output streams.” Here the book supplies an output window. On your computer the same code usually writes to a terminal.',
        'The question mark after the call means “if the write fails, stop here and pass the error back.” The `fails` line names the error that can leave this function. You’ll get to choose a different response when we [handle failures](#where-to-handle-failure).',
      ],
      [
        'What to write in a new file',
        'The first line groups names under `timer`. That makes the full name of this function `timer.main`. The word `fn` introduces the function and `pub` lets code outside its namespace use it.',
        'We chose `timer` because we’re going to build a countdown timer. First you’ll turn 125 seconds into the text “2m 5s”. Then you’ll make the display count down and test what happens when it reaches zero.',
        'You can [open a blank file](#playground/blank) and type this program yourself. To save it as a project on your computer, start with the next page.',
      ],
    ],
  },
  {
    slug: 'installation',
    title: 'Installation',
    intro:
      'Install the command-line tools to work with more than one file and build a program you can run from a terminal. The [browser editor](#hello-blood) works without an installation.',
    sections: [
      [
        'Check for an existing installation',
        shell('blood --version'),
        'If the first line starts with `blood 0.0.23`, go straight to [creating a project](#your-first-project). This book uses that release throughout. Blood is in pre-alpha and examples can change between releases.',
        'If you have a different release on macOS or Linux, you can keep it. Use `blood toolchain install 0.0.23` and set `export BLOOD_TOOLCHAIN=0.0.23` in this terminal for the examples.',
        'If you started the timer with an older release and Blood rejects its version pin, look for `toolchain` in `workspace.blood` or, for a standalone package, `package.blood`. Change that field to `toolchain: "0.0.23"` and run `blood test` again.',
      ],
      [
        'What you need',
        table(
          ['System', 'Requirements'],
          [
            'Apple Silicon Mac',
            'macOS 15 or later. Run `xcode-select --install` if you need the command line tools.',
          ],
          [
            'Linux',
            'Clang 16 or later and glibc 2.27 or later. Check the [CPU requirements](https://github.com/anomalyco/blood/tree/v0.0.23#get-started) for x86-64 or arm64.',
          ],
          [
            'Windows',
            'Windows 10 or 11 on x86-64. Use the [Windows instructions](https://github.com/anomalyco/blood/blob/v0.0.23/docs/windows-bootstrap.md) for experimental support. The shell commands below assume macOS or Linux.',
          ],
        ),
      ],
      [
        'Install on macOS or Linux',
        'Open a terminal in an empty directory. Download the installer for this release and read it before you run it.',
        shell(
          'curl -fL -o install.sh \\\n  https://raw.githubusercontent.com/anomalyco/blood/v0.0.23/tools/install/install.sh\nless install.sh',
        ),
        'Press `q` to leave the viewer. If you’re happy with the script, run it. The second command tells this terminal where to look for the compiler.',
        shell(
          'sh install.sh --version 0.0.23\nexport PATH="$HOME/.blood/bin:$PATH"\nblood --version',
        ),
        'Check for `blood 0.0.23`. If a new terminal reports “command not found,” add the export line to your shell’s startup file. For Zsh, that’s `~/.zshrc`.',
        'If you prefer a manual installation, choose the [release archive](https://github.com/anomalyco/blood/releases/tag/v0.0.23) for your processor. Keep the compiler and its `std-store` directory together. That directory contains the standard library.',
      ],
    ],
  },
  {
    slug: 'your-first-project',
    title: 'Create a project',
    keywords: 'initialize init blank folder package manifest build binary commands',
    intro:
      'Choose a directory where you keep projects. The following commands create a new folder called `timer` and run the program Blood puts inside it.',
    sections: [
      [
        '',
        shell('blood new timer\ncd timer\nblood run'),
        'You should see `hello from timer`. If the folder already exists, use another parent directory so you can follow along with the same name.',
        'Open the whole `timer` folder in your editor. You’ll work with two files first. You can ignore the Git settings and `AGENTS.md`.',
      ],
      [
        'How Blood finds the first function',
        'Open `package.blood`. This file describes a package, the group of source files that Blood checks and builds together.',
        listing(
          'Package {\n    name: "timer"\n    version: "0.1.0"\n    entry: "timer.main"\n}',
          'package.blood',
        ),
        'The entry tells `blood run` which function to call. Split `timer.main` at the dot. Look for `namespace timer`, then look for a function called `main`. The filename itself doesn’t pick the starting point.',
        listing(generated, 'main.blood'),
        'This time the call to `write_out` contains `greet()`. Blood calls `greet` first, then gives the text it returns to `write_out`. The last block checks the text without printing it.',
      ],
      [
        'Make a change you can see',
        'Replace `hello from timer` with `Ready` in the first string only. Save the file, then run both commands from inside the folder.',
        shell('blood run\nblood test'),
        'The program prints `Ready`. The test fails because it still expects the old greeting. Change the string in the assertion to `"Ready\\n"` and run `blood test` again. The result should include `passed=1`.',
        'Keep this folder. On the next three pages, each editor shows a complete replacement for `main.blood`. To follow along locally, replace that file and leave `package.blood` alone.',
      ],
      [
        'Build a standalone program',
        shell('blood check\nblood build -o countdown\n./countdown'),
        'The check looks for mistakes across the package, including code the test didn’t call. The build creates an executable. After an edit, build again to update that file. Use `blood run` during development to avoid running an old build.',
      ],
    ],
  },
]

const format = `priv fn duration(seconds: u64) -> str {
    let minutes = seconds / 60
    let rest = seconds % 60
    "\${minutes}m \${rest}s"
}`
const tests = `test "less than a minute" {
    assert duration(5) == "0m 5s"
}

test "two full minutes and five seconds" {
    assert duration(125) == "2m 5s"
}`
const body = 'let text = duration(125)\nstd.sys.Stdio.write_out("$text\\n")?'
export const displayFile = `namespace timer

${format}
`
const minuteCheck = `test "exactly one minute" {
    assert duration(60) == "1m 0s"
}`
export const durationTests = tests + '\n\n' + minuteCheck
const entryFile = program(body, '', durationTests, 'timer')

export const functions = [
  {
    slug: 'starter-editor',
    title: 'Returning a value',
    intro:
      'If a function returns a string, where does the string go? In the starter project there are two answers. The program prints it. The test compares it with another string.',
    code: program(
      'let message = greet()\nstd.sys.Stdio.write_out(message)?',
      'priv fn greet() -> str {\n    "Ready\\n"\n}',
      'test "the timer is ready" {\n    assert greet() == "Ready\\n"\n}',
      'timer',
    ),
    output: 'Ready',
    sections: [
      [
        '',
        'We’ve given the returned string a name. Press **Run**, then **Test**. Only one of those buttons calls `main`.',
        editor,
      ],
      [
        'Follow the value',
        'In `let message = greet()`, Blood evaluates the right side first. It jumps to the body of `greet` and gets back a string. The name `message` now refers to that value.',
        'The arrow in `greet() -> str` tells the compiler what kind of value to expect. The last expression in a function is its result. You can write `return "Ready\\n"` instead when you want to leave a function early.',
        'Add a second line containing `std.sys.Stdio.write_out(message)?` just below the first. You’ll see the greeting twice even though `main` called `greet` only once.',
      ],
      [
        'Which function needs the terminal?',
        'The helper only makes text. That’s why it has no `needs` or `fails` here. Keeping output in `main` also means the test can check the exact string without opening a terminal.',
        'We changed the helper to `priv` because we’ll only call it inside this package and namespace. You’ll see what that allows when you [add a second file](#multiple-files).',
      ],
    ],
  },
  {
    slug: 'functions-and-results',
    title: 'Function parameters',
    intro:
      'Replace the fixed greeting with a function that can display any number of seconds. Start with a small goal. Given the number 5, return the text “5s”.',
    code: program(
      'let text = duration(5)\nstd.sys.Stdio.write_out("$text\\n")?',
      'priv fn duration(seconds: u64) -> str {\n    "\${seconds}s"\n}',
      'test "five seconds" {\n    assert duration(5) == "5s"\n}',
      'timer',
    ),
    output: '5s',
    sections: [
      ['', editor],
      [
        'Give the input a name',
        'The name inside the parentheses, `seconds`, is a parameter. Each call supplies its own value. Change `duration(5)` in `main` to `duration(125)`. The program now prints `125s` and the test still checks five seconds.',
        'The colon separates the name from its type. A `u64` is a whole number that can be zero or positive. It uses 64 bits of storage. Try calling the function with `"5"`. The compiler refuses because the quotes turn the digit into text.',
      ],
      [
        'Put the number into a string',
        'The dollar sign asks Blood to insert a value into the string. In `${seconds}s` the braces mark where the name ends and the letter s begins. Without them, Blood would look for a variable called `secondss`.',
        'The caller decides whether to add a newline. This lets another caller use the duration in the middle of a sentence. Change the message in `main` to `"Time left: $text\\n"` to see the difference.',
      ],
    ],
  },
  {
    slug: 'writing-your-first-test',
    title: 'Let a test guide the change',
    keywords:
      'how to write tests test driven development TDD failing assert unit test boundary cases',
    intro:
      'A display that says “125s” makes you do the arithmetic. Let’s show “2m 5s” instead. Write down what you want for five seconds too, so both cases use the same format.',
    code: program(
      body,
      'priv fn duration(seconds: u64) -> str {\n    "0m \${seconds}s"\n}',
      tests.split('\n\n')[0],
      'timer',
    ),
    output: '0m 125s',
    sections: [
      [
        'Start with one passing test',
        'The first change adds a fixed `0m` to the old answer. Press **Test**. Blood runs the block named “less than a minute.” An assertion fails if the expression after `assert` is false. Here `==` compares the two strings.',
        editor,
      ],
      [
        'Expose the mistake',
        'Press **Run**. The test passed, but the program prints `0m 125s`. Add this second test at the bottom of the editor, outside the other braces.',
        listing(tests.split('\n\n')[1]),
        'Press **Test** again. Look for the name of the second test in the error. A syntax error would mean Blood couldn’t run your test yet. In the browser you should see `two full minutes and five seconds: error assertion_failed`. The test ran and caught the mistake.',
      ],
      [
        'Fix the calculation',
        'Replace the entire `duration` function with this version. Leave both tests in place.',
        listing(format),
        'Dividing two whole numbers with `/` gives the number of complete minutes. The remainder operator `%` gives the seconds left over. For 125 seconds, two minutes use up 120 and leave five.',
        'Run the tests, then run the program. Both checks should pass and the display should say `2m 5s`.',
      ],
      [
        'Check the minute boundary',
        'There’s a mistake neither test would catch. Imagine a version that waits until the count goes above 60 before showing the first minute. It gets both 5 and 125 right. Which input would make it fail?',
        'Try changing `seconds / 60` to `seconds / 61`. Leave the remainder alone. Run both tests. Then add a third test and run all three.',
        listing(minuteCheck),
        'Only “exactly one minute” fails. Put 60 back and check that all three pass.',
        'On the next page you’ll move the calculation to a separate file and use the same tests to check that the move didn’t change what it does.',
      ],
    ],
  },
  {
    slug: 'multiple-files',
    title: 'Add a second file',
    keywords: 'export function import module file split private pub priv same namespace',
    intro:
      'You can move a function into another file without changing how you call it. Blood looks at the package and the namespace when it resolves the name.',
    sections: [
      [
        'Move the function, then run the tests',
        'Use your local [timer project](#your-first-project). The browser editor works with one file at a time. Create `display.blood` next to `main.blood`. Move the whole `duration` function into it and add the namespace at the top.',
        listing(displayFile, 'display.blood'),
        'Leave the call and the tests in `main.blood`. If you’re starting here, these two files and the original `package.blood` are all you need.',
        listing(entryFile, 'main.blood'),
        shell('blood test\nblood run'),
        'All three tests should pass. The program should still print `2m 5s`. If you see a duplicate definition, check that you moved the function instead of leaving a copy in each file.',
      ],
      [
        'Why there’s no import',
        'Both files are part of the same package. Both begin with `namespace timer`. When Blood sees `duration(125)`, it can find `timer.duration` in either file. You don’t register the file in the manifest or call `display.duration`.',
        'Blood discovers test blocks in sibling source files too. Move the last test into a new `display_tests.blood` starting with `namespace timer`. Run `blood test --list` to find it. Put the test back in `main.blood` before continuing.',
        'A private function like this one can be called from sibling files in the same namespace. A private method attached to a type has a narrower rule. It stays in the file where you define it.',
        'Rename `display.blood` to `format.blood` and run the tests again. Nothing about the name `timer.duration` changed. Rename the file back for the next page.',
      ],
    ],
  },
  {
    slug: 'namespaces',
    title: 'Export a function',
    keywords:
      'how to import export functions modules namespace visibility private public pub fn priv',
    intro:
      'Write `pub fn` to make a function public. To call it from another namespace, include the namespace in the call, as in `timer.display.duration(125)`. You don’t import the file.',
    sections: [
      [
        'Try crossing the boundary',
        'In the [two-file project](#multiple-files), change the first line of `display.blood` to `namespace timer.display`. Keep `priv` for now. In `main.blood` change every call, including the calls in tests, to `timer.display.duration(...)`. Keep the original numbers inside the parentheses.',
        shell('blood check'),
        'Blood reports that the function is private. Naming it precisely solves the lookup problem, but the function still belongs to another namespace.',
      ],
      [
        'Make it public',
        'Change only `priv` to `pub` in the declaration. The completed file looks like this.',
        listing(
          displayFile
            .replace('namespace timer', 'namespace timer.display')
            .replace('priv fn', 'pub fn'),
          'display.blood',
        ),
        listing(entryFile.replaceAll('duration(', 'timer.display.duration('), 'main.blood'),
        shell('blood check\nblood test\nblood run'),
        'All three tests pass again. There’s no separate export list. A lowercase name can be public, and a capital letter doesn’t make a private name public.',
      ],
      [
        'Which should you choose?',
        table(
          ['Where is the caller?', 'Declaration and call'],
          [
            'Same file or sibling file in the same package and namespace',
            '`priv fn duration` and `duration(125)`',
          ],
          ['Another namespace', '`pub fn duration` and `timer.display.duration(125)`'],
          ['Another package', 'Declare a [dependency](#packages), then use the public name.'],
        ),
        'For this timer, a second file is enough. Use a separate namespace when you want callers to distinguish two groups of names. Write visibility explicitly. Blood 0.0.23 still accepts a bare function declaration as public.',
      ],
    ],
  },
]

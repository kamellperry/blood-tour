export const setup = {
  install: {
    slug: 'installation',
    title: 'Installation',
    intro:
      'You can work through every example [in your browser](#hello-blood). Install Blood when you want to keep a project on disk, use the full standard library, or build a native executable.',
    sections: [
      [
        'Choose a toolchain',
        'This book uses Blood 0.0.22. Blood is in pre-alpha, so a newer release can change syntax. If you already have Blood, check your version before installing another copy.',
        { language: 'shell', lines: ['blood --version'] },
        'On Apple Silicon, use macOS 15 or later with the Xcode Command Line Tools. On Linux, you need Clang 16 or later and glibc 2.27 or later. Check the [supported processors and release archives](https://github.com/anomalyco/blood/releases/tag/v0.0.22) for your machine.',
        'On Windows 10 or 11, follow the [Windows instructions](https://github.com/anomalyco/blood/blob/v0.0.22/docs/windows-bootstrap.md). Native Windows support is experimental.',
      ],
      [
        'Install on macOS or Linux',
        'Download the installer into an empty folder. Read the script before running it.',
        {
          language: 'shell',
          lines: [
            'curl -fL -o install.sh \\',
            '  https://raw.githubusercontent.com/anomalyco/blood/v0.0.22/tools/install/install.sh',
            'less install.sh',
          ],
        },
        'Press `q` to leave the viewer. The installer puts the compiler and its standard library under `~/.blood`. Add the executable directory to the current shell’s search path.',
        {
          language: 'shell',
          lines: [
            'sh install.sh --version 0.0.22',
            'export PATH="$HOME/.blood/bin:$PATH"',
            'blood --version',
          ],
        },
        'Look for `blood 0.0.22`. If a new terminal can’t find the command, add the `export` line to your shell’s startup file, such as `~/.zshrc` for Zsh.',
      ],
      [
        'Create a package',
        'In a directory where you keep projects, choose a location with no existing `tour` folder.',
        { language: 'shell', lines: ['blood new tour', 'cd tour', 'blood test', 'blood run'] },
        'One test should pass. The program prints `hello from tour`. Open `package.blood` to find the entry point, `tour.main`. Then open `main.blood` and find the function named `main` under `namespace tour`.',
        'Change the string returned by `greet` and save. Run `blood test` again. The old expectation now fails. Decide what the greeting should be, make the function and the test agree, and run `blood check` to check the rest of the package.',
      ],
    ],
  },
  editors: {
    slug: 'editors',
    title: 'Editor setup',
    intro:
      'Open the entire `tour` folder you created during [installation](#installation). The editor needs to see `package.blood` alongside `main.blood`. Any editor that saves plain text will do.',
    sections: [
      [
        'Start with a working terminal',
        'Run these commands in the project folder, inside the editor if it has a terminal. If they work in a separate shell only, restart your editor after updating `PATH`.',
        { language: 'shell', lines: ['blood --version', 'blood check'] },
        'The [upstream editor files](https://github.com/anomalyco/blood/tree/v0.0.22/editors) provide syntax highlighting. To follow the steps below, extract the [source archive](https://github.com/anomalyco/blood/archive/refs/tags/v0.0.22.zip) somewhere outside your project. Open the extracted folder that contains `editors` and `compiler`. All paths below start there.',
      ],
      [
        'VS Code and Cursor',
        'The [TextMate extension](https://github.com/anomalyco/blood/tree/v0.0.22/editors/textmate) handles highlighting, brackets, and comments. With [Bun](https://bun.sh/) installed, run these commands from the extracted folder to build an extension file (VSIX).',
        { language: 'shell', lines: ['cd editors/textmate', 'bun x @vscode/vsce package'] },
        'In the editor’s Extensions menu, choose Install from VSIX and select the generated file. Reopen `main.blood` and check that the language mode says Blood.',
      ],
      [
        'Zed',
        'Open the command palette, run `zed: install dev extension`, and select `editors/zed`, the directory containing `extension.toml`. Open a `.blood` file and check the language selector.',
        'The bundled extension provides syntax highlighting. The separate [shardmods extension](https://github.com/shardmods/zed-blood) adds language server support. Review its setup instructions before choosing it instead.',
      ],
      [
        'Neovim',
        'Add this filetype rule to `init.lua`. Reopen `main.blood` and use `:set filetype?` to confirm that Neovim reports `blood`.',
        { language: 'lua', lines: ['vim.filetype.add({ extension = { blood = "blood" } })'] },
        'Use the [Neovim setup guide](https://github.com/anomalyco/blood/tree/v0.0.22/editors/nvim) to register the Tree-sitter parser.',
      ],
      [
        'Language servers',
        'If your editor accepts a custom language server, set the command to `blood`, the argument to `lsp`, and the root marker to `package.blood`. The editor starts the process. Test it by navigating from the call to `greet()` to its definition. Highlighting alone won’t make that jump work.',
      ],
    ],
  },
  agents: {
    slug: 'agents',
    title: 'Coding agents',
    intro:
      'Blood ships a guide for coding agents and a set of commands for asking the compiler about your project. Give your agent both so it can check a function signature before suggesting a call.',
    sections: [
      [
        'Give the agent the right version',
        'Open the package root in your coding tool. A project created by `blood new` includes `AGENTS.md`. If your tool doesn’t read it automatically, point it there. Link the [Blood skill for 0.0.22](https://github.com/anomalyco/blood/blob/v0.0.22/skills/blood/SKILL.md) or use the installed copy at `~/.blood/toolchains/v0.0.22/share/skill/SKILL.md` on macOS or Linux.',
        'Try a read-only request first. In the project from [installation](#installation), the result should mention `tour.greet` and the test named `greets`.',
        {
          language: 'text',
          lines: [
            'Read AGENTS.md and the Blood skill for my installed version.',
            'Run blood --version and blood show --sig tour.greet.',
            'Explain who calls greet and what its test checks.',
            'Leave my files unchanged.',
          ],
        },
      ],
      [
        'Ask the compiler a narrow question',
        'If the agent proposes a library call you don’t recognize, ask it to quote the signature from the installed toolchain. The first command lists definitions in your file. The second shows one library function. The third explains ownership rules.',
        {
          language: 'shell',
          lines: [
            'blood map --outline main.blood',
            'blood show --sig std.text.join',
            'blood guide ownership',
          ],
        },
      ],
      [
        'Keep the exercise yours',
        'For a hint, paste the diagnostic and ask the agent to explain the first error without writing a solution. For a code change, ask it to run the relevant tests and show the diff. A passing test can miss code it never calls, so finish with a package check.',
        { language: 'shell', lines: ['blood test', 'blood check', 'blood lint'] },
      ],
    ],
  },
}

export const concepts = {
  ownership: {
    slug: 'ownership',
    title: 'Who owns the queue?',
    intro:
      'Imagine a music player with one queue. The screen needs its length. A button adds a song. At closing time, the archive takes the entire queue. Should each operation get the same access?',
    sections: [
      [
        'Reading a value',
        'A value has an owner responsible for it. The owner can lend access to a function for the duration of a call. A plain parameter is a read borrow. The caller keeps the queue, and the function can inspect its contents.',
        {
          language: 'blood',
          lines: ['priv fn count(queue: Vec<str>) -> u64 { queue.len() }', 'let n = count(songs)'],
        },
      ],
      [
        'Changing a value',
        'Appending a song needs exclusive access. The function declares `mut` and the caller agrees by writing it too. Other code can’t keep using a borrowed view into the queue while the queue changes. Growing a vector could move its contents.',
        {
          language: 'blood',
          lines: ['priv fn add(mut queue: Vec<str>) { queue.push("Orbit") }', 'add(mut songs)'],
        },
        'When `add` returns, the caller can read the updated queue.',
      ],
      [
        'Giving a value away',
        'If the archive should own the queue, use `move`. Imagine that `archive` takes a `move queue: Vec<str>` parameter. The second line below is a deliberate error.',
        { language: 'blood', lines: ['archive(move songs)', 'let n = count(songs)'] },
        'Once the queue moves, the old name can no longer supply it. Count first, lend it to the archive instead, or make a separate copy if you actually need two queues. The compiler checks this at the call site.',
      ],
      [
        'What about numbers?',
        'A `u64` is a `Copy` value. Passing its value on can leave a copy behind. A vector owns storage, so a second independent vector takes an explicit clone.',
      ],
    ],
  },
  effects: {
    slug: 'effects',
    title: 'Reading a signature',
    intro:
      'A function can need a filesystem and still promise to return a string, even if the file is missing. Blood gives those two decisions separate names.',
    sections: [
      [
        'What must the caller supply?',
        {
          language: 'blood',
          lines: [
            'priv fn playlist() -> str needs { std.sys.Fs } {',
            '    std.sys.Fs.read_text("list.txt") ?? "empty"',
            '}',
          ],
        },
        '`needs` lists services this function expects its caller to provide. The caller could supply a filesystem backed by memory. The function asks for an operation, so it doesn’t have to choose the device.',
      ],
      [
        'What can escape?',
        'Reading can fail. Here `??` gives every read failure the same answer, `"empty"`. The signature has no `fails` clause because no read error escapes.',
        'That choice loses information. If a missing playlist should be empty but an unreadable playlist should produce a warning, the caller needs to know what went wrong.',
      ],
      [
        'Why the first example has both',
        'Look again at [Hello, world!](#hello-blood). The function asks its caller to supply `Stdio`. The `?` on `write_out` passes a possible `IoError` back to that caller. One clause describes what comes in. The other describes what can go wrong on the way out.',
      ],
    ],
  },
  tasks: {
    slug: 'task-scope',
    title: 'Task lifetimes',
    intro:
      'Suppose you ask two servers for a track listing. You might need both halves of a catalog, or you might be happy with the first copy to arrive. The choice changes how you wait.',
    sections: [
      [
        'When you need both answers',
        '`all` waits for the group. The pair in [Waiting for tasks](#two-tasks-one-result) preserves which result belongs to which expression. This works well when you need both results to continue.',
      ],
      [
        'When one answer is enough',
        '`race` takes the first result, even if it’s a failure. Use `race_ok` when you need the first success. Once a winner emerges, the remaining tasks are asked to stop. Cancellation is cooperative. The enclosing scope still waits for its tasks to finish before it returns. A slow task that ignores cancellation can delay that return.',
      ],
      [
        'What to check locally',
        'The browser’s task service runs sequentially. Use a local project to experiment with timing and cancellation. The concurrency guide includes the task services and the rules for leaving a scope.',
        { language: 'shell', lines: ['blood guide concurrency'] },
      ],
    ],
  },
  practice: {
    slug: 'practice',
    title: 'Build a listening queue',
    intro:
      'Start with a [blank file in the playground](#playground/blank). Build a queue that can answer one question for a listener. What can I play before my train arrives?',
    sections: [
      [
        'Represent a song',
        'Give a song a title and a duration in seconds. Make a list with three durations of 90, 120, and 45 seconds. Keep the songs in that order.',
      ],
      [
        'Choose a rule',
        'Play whole songs in order. Stop at the first song that would exceed the time left. With 210 seconds you can hear two songs. With 209 you can hear only the first, even though the last song would fit.',
      ],
      [
        'Test the boundaries',
        'Write a function that borrows the queue and returns a count. Check an empty queue, zero time, an exact fit, and enough time for every track. Use the same queue in two assertions. If that fails to compile, revisit [borrowing](#borrowing-a-queue).',
      ],
      [
        'Add a display',
        'Print the chosen titles and the unused time. Keep the output call outside the calculation so your tests never have to inspect a printed message.',
        'For a second version, read the time budget from `seconds.txt`. Put just `210` in the file. Use [an in-memory filesystem](#an-in-memory-filesystem) in your test and [parse the number](#choose-who-sets-the-default). Decide what the player should do if the file is missing.',
      ],
    ],
  },
}

export const refs = [
  {
    title: 'Syntax at a glance',
    intro: 'Look up the spelling of a construct, then open a working example.',
    sections: [
      [
        'Names and values',
        'A colon introduces a type. An equals sign supplies a value. Types can often be inferred.',
        {
          language: 'blood',
          lines: [
            'let name: str = "Orion"',
            'let count: u64 = 7',
            'let offset: i64 = -2',
            'let ready: bool = count > 0',
            'count += 1',
            '// This is a comment',
          ],
        },
        'Use `u64` for nonnegative counts, `i64` for signed arithmetic, and `f64` for floating point. Subtracting one from unsigned zero is an error in checked arithmetic. Check that an `i64` is nonnegative before converting it with `.to_u64()`. The conversion turns `-1` into the largest unsigned value. [Try a stock count](#variables-and-numbers).',
      ],
      [
        'Text',
        'Use double quotes for a string, a dollar sign for a name, braces for an expression and two dollar signs for a literal dollar.',
        {
          language: 'blood',
          lines: [
            'let tag = "$name has $count songs"',
            'let next = "Next: ${count + 1}\\n"',
            'let label = "Price: $$5"',
            'label.push(" today")',
          ],
        },
        '`\\n` starts a new line. `.len()` counts UTF-8 bytes. Use `.chars()` to iterate Unicode scalar values. [Compare the two counts](#name-the-unit-you-count).',
      ],
      [
        'Functions and branches',
        {
          language: 'blood',
          lines: [
            'priv fn sign(n: i64) -> str {',
            '    if n < 0 { "negative" } else { "nonnegative" }',
            '}',
          ],
        },
        'The final expression supplies the result. An early `return` exits immediately. Use `==` for equality, `!=` for inequality, `&&` for both and `||` for either. [Use a condition](#choices-with-if).',
      ],
      [
        'Repetition',
        {
          language: 'blood',
          lines: [
            'for i in 0..3 {}  // 0, 1, 2',
            'for i in 1..=3 {}  // 1, 2, 3',
            'while count > 0 { count -= 1 }',
          ],
        },
        'The right end of `..` is excluded. `..=` includes it. `break` stops the loop. `continue` skips to the next pass. [Compare ranges](#counting-with-ranges).',
      ],
      [
        'Collections',
        {
          language: 'blood',
          lines: [
            'let names: Vec<str> = []',
            'names.push("Blue")',
            'let first = names.get_view(0)',
            'if first is .Some(title) {',
            '    assert title == "Blue"',
            '}',
          ],
        },
        'Indexing starts at zero. `names[i]` traps outside the vector. `get_view` returns a borrowed value when present. `get_cloned` gives an independent copy. `Map<K,V>.lookup` returns an option. [Handle a missing item](#looking-up-an-item).',
      ],
      [
        'Reading a signature',
        { language: 'blood', lines: ['pub fn f(x: T) -> U needs { S } fails { E }'] },
        'Read this schematic signature left to right. The exported function borrows a T, returns a U, uses service S and may fail with E. `mut x` lends write access. `move x` transfers ownership. `?` propagates a failure and `??` chooses a fallback. [Read a service declaration](#effects).',
      ],
      [
        'Catching a failure',
        'In [Propagating a failure](#where-to-handle-failure), replace the line that sets `sound` with this expression.',
        {
          language: 'blood',
          lines: [
            'let sound = try { volume(12)? } catch {',
            '    TooLoud { level } => "Cannot play at $level"',
            '}',
          ],
        },
        'The `?` sends the failure to the surrounding `catch`. Matching `TooLoud` gives you the rejected level, so the message can say which setting failed. Change `12` to `8` and the string comes straight from `volume`.',
      ],
      [
        'Function contracts',
        'A volume control that turns the sound down by one needs a positive starting value. `requires` states what the caller must supply. `ensures` names the result and checks a promise about it when the function returns successfully.',
        {
          language: 'blood',
          lines: [
            'namespace tour',
            '',
            'priv fn quieter(volume: u8) -> u8',
            '    requires volume > 0',
            '    ensures { result => result < volume }',
            '{',
            '    volume - 1',
            '}',
            '',
            'pub fn main() -> u8 { quieter(10) }',
          ],
        },
        'Paste this program into the [playground](#playground). You should see `9`. Change `10` to `0`. Blood can prove that this call breaks the contract before it runs. Other violations can trap at runtime. For input you expect might be invalid, [return a failure](#where-to-handle-failure) so the caller can respond.',
      ],
      [
        'Choosing a shape',
        'Use a `struct` when fields coexist. Use an `enum` when only one alternative can hold. Use `Option<T>` for a value that may be absent and `fails` when a caller needs to handle an error. `match` requires all cases. [Match the states of a music player](#one-state-at-a-time).',
      ],
    ],
    slug: 'syntax-at-a-glance',
  },
  {
    title: 'Tools and diagnostics',
    intro:
      'Run these from the folder containing package.blood. Replace the example names with your own.',
    sections: [
      [
        'Edit and verify',
        {
          language: 'shell',
          lines: [
            'blood run',
            'blood test',
            'blood test -k "duration"',
            'blood check',
            'blood lint',
            'blood build',
          ],
        },
        'A filtered test run with no matches exits with code 2. If the summary says cached, Blood reused a previous verdict. Check still matters because a test may never reach your entry point.',
      ],
      [
        'Explore a package',
        {
          language: 'shell',
          lines: [
            'blood map --outline main.blood',
            'blood show --sig std.text.join',
            'blood show --callers tour.main',
            'blood guide list',
            'blood guide std',
          ],
        },
        'A name like `tour.main` is a fully qualified path. Use the name after `namespace` plus the function name. An entry point may have no code callers.',
      ],
      [
        'Common mistakes',
        'Unknown name? Check the namespace, spelling and visibility. Blood uses dots between path segments. A field is `item.name`, while a method call has parentheses, as in `items.len()`.',
        'A type can’t be inferred? Give one binding a type, such as `let n: u64 = 0`. A string prints `.name` literally? Put the whole path inside the interpolation braces.',
        'A moved value is unavailable? Find the last `move` or consuming loop. Borrow if the callee only reads. Clone only when two independent owners really need the data.',
        'An unhandled failure? Decide whether the caller should know. Use `?` with the appropriate `fails` declaration or choose a meaningful local fallback.',
      ],
      [
        'Package boundaries',
        'When splitting a file, keep the same namespace for related definitions. Reserve `pub` for the surface you intend to expose. A workspace groups packages with `workspace.blood`. Each package still owns its manifest.',
        {
          language: 'shell',
          lines: ['blood guide packages', 'blood pkg --help', 'blood toolchain list'],
        },
      ],
    ],
    slug: 'tools-and-diagnostics',
  },
  {
    slug: 'how-the-tour-works',
    title: 'Running in the browser',
    intro:
      'Run starts `main`. Test runs the named test blocks in your file. Use Ctrl+Enter or Command+Enter in the editor to run the program again.',
    sections: [
      [
        'What runs on your device',
        'You can run the original examples right away. When you open a lesson with an editor or the playground, the browser prepares the Blood compiler in the background (about 12 MB). If your browser reports that Data Saver is on, the download waits until you run an edit or a test.',
        'The browser saves the compiler in pieces so you can leave and pick up where you left off. If your browser blocks or clears site storage, it may need to download the compiler again. Your code stays on your device.',
        'Use `namespace tour` and a public `main` function in a single file. The playground uses the same small library as the lessons. It captures standard output, stores files in memory, and runs tasks sequentially. Programs have a step limit. Use a [local project](#installation) for the full library, multiple files, native services, and parallel execution.',
      ],
      [
        'Keep your work',
        'The browser remembers each lesson and your [playground](#playground) separately when site storage is available. Clearing site data clears those drafts. Open a lesson in the playground to experiment on a separate copy. To bring over later changes, reset the copy. Use Download to keep `main.blood` outside the browser.',
        'The offline edition includes the compiler and the original examples. The download leaves your drafts in this browser. Save each edited file separately.',
      ],
      [
        'Read an error',
        'In `main.blood:4:9`, the first number is the line and the second is the column. The editor highlights that spot. On narrow screens a long line can wrap over several rows. If the compiler reports a missing delimiter, check where the surrounding parentheses or braces begin. For a moved value, trace back to the call that took ownership.',
        'Some errors give a function name and an expression number. The number identifies an expression inside the compiler. Search for the function in your file before looking for the problem.',
      ],
    ],
  },
]

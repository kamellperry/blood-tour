export const zed = {
  title: 'Working in Zed',
  intro:
    'To use the full compiler, install Blood and create a practice folder. You can use Zed or another editor. Keep it separate from anything you plan to build yourself.',
  sections: [
    [
      'Make a package',
      'In a terminal, go to a directory where you keep projects. Choose a location without an existing `tour` folder. Run these commands one at a time.',
      ['blood new tour', 'cd tour', 'zed .'],
      'Open the folder, including `package.blood`. Zed uses that context to find the package. Trust only folders you recognize.',
    ],
    [
      'Read the starter',
      'Open `main.blood`. The first line, `namespace tour`, tells Blood where the names in this file live. Follow the call from `main` to `greet`. The text inside the quotes is the value the function gives back.',
      'The file `package.blood` names the package and its entry point, `tour.main`. The hidden `.blood` directory stores compiler data. Edit the source, leave that directory alone.',
    ],
    [
      'Make your first change',
      'Click the triangle by `main` or run the first command below. Expect `hello from tour`. Change one word inside the greeting, save, and run both commands.',
      ['blood run', 'blood test'],
      'The test still expects the old message. Read the failure, decide what the program should promise, and update the assertion to match that decision. Run the test again.',
    ],
    [
      'Try the editor',
      'Command-click the call to `greet` to jump to its definition. Inside a function, type `std.text.jo` and look for the signature of `join`. Undo that experiment. A red underline is useful feedback, but check the saved package before moving on.',
      ['blood check', 'blood lint', 'blood build'],
      'A clean check covers definitions that your tests might never call. Build produces a native executable.',
    ],
  ],
}
export const refs = [
  {
    title: 'Syntax at a glance',
    intro: 'Look up the spelling of a construct, then open a working example.',
    sections: [
      [
        'Names and values',
        'A colon introduces a type. An equals sign supplies a value. Types can often be inferred.',
        [
          'let name: str = "Orion"',
          'let count: u64 = 7',
          'let offset: i64 = -2',
          'let ready: bool = count > 0',
          'count += 1',
          '// This is a comment',
        ],
        'Use `u64` for nonnegative counts, `i64` for signed arithmetic, and `f64` for floating point. Subtracting one from unsigned zero is an error in checked arithmetic. Convert explicitly with `.to_u64()` when the value fits.',
      ],
      [
        'Text',
        'Use double quotes for a string, a dollar sign for a name, braces for an expression and two dollar signs for a literal dollar.',
        [
          'let tag = "$name has $count songs"',
          'let next = "Next: ${count + 1}\\n"',
          'let label = "Price: $$5"',
          'label.push(" today")',
        ],
        '`\\n` starts a new line. `.len()` counts UTF-8 bytes. Use `.chars()` to iterate Unicode scalar values.',
      ],
      [
        'Functions and branches',
        [
          'priv fn sign(n: i64) -> str {',
          '    if n < 0 { "negative" } else { "nonnegative" }',
          '}',
        ],
        'The final expression supplies the result. An early `return` exits immediately. Use `==` for equality, `!=` for inequality, `&&` for both and `||` for either.',
      ],
      [
        'Repetition',
        [
          'for i in 0..3 {}  // 0, 1, 2',
          'for i in 1..=3 {}  // 1, 2, 3',
          'while count > 0 { count -= 1 }',
        ],
        'The right end of `..` is excluded. `..=` includes it. `break` stops the loop. `continue` skips to the next pass.',
      ],
      [
        'Collections',
        [
          'let names: Vec<str> = []',
          'names.push("Blue")',
          'let first = names.get_view(0)',
          'if first is .Some(title) {',
          '    assert title == "Blue"',
          '}',
        ],
        'Indexing starts at zero. `names[i]` traps outside the vector. `get_view` returns a borrowed value when present. `get_cloned` gives an independent copy. `Map<K,V>.lookup` returns an option.',
      ],
      [
        'Reading a signature',
        ['pub fn f(x: T) -> U needs { S } fails { E }'],
        'Read this schematic signature left to right. The exported function borrows a T, returns a U, uses service S and may fail with E. `mut x` lends write access. `move x` transfers ownership. `?` propagates a failure and `??` chooses a fallback.',
      ],
      [
        'Choosing a shape',
        'Use a `struct` when fields coexist. Use an `enum` when only one alternative can hold. Use `Option<T>` for a value that may be absent and `fails` when a caller needs to handle an error. `match` requires all cases.',
      ],
    ],
  },
  {
    title: 'Tools and diagnostics',
    intro:
      'Run these from the folder containing package.blood. Replace the example names with your own.',
    sections: [
      [
        'Edit and verify',
        [
          'blood run',
          'blood test',
          'blood test -k "duration"',
          'blood check',
          'blood lint',
          'blood build',
        ],
        'A filtered test run with no matches exits with code 2. If the summary says cached, Blood reused a previous verdict. Check still matters because a test may never reach your entry point.',
      ],
      [
        'Explore a package',
        [
          'blood map --outline main.blood',
          'blood show --sig std.text.join',
          'blood show --callers tour.main',
          'blood guide list',
          'blood guide std',
        ],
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
        ['blood guide packages', 'blood pkg --help', 'blood toolchain list'],
      ],
    ],
  },
  {
    title: 'Practice in Zed',
    intro:
      'Close the examples. Start with a blank function and try one of these without looking up a solution.',
    sections: [
      [
        'After lesson 4 · A concert ticket',
        'Print an artist, a start time and the number of seats left. Store capacity and tickets sold separately. Return the finished text from a function. Change the number sold and check that the message updates.',
      ],
      [
        'After lesson 10 · A listening log',
        'Given a sequence of track lengths, return the total duration and the count of tracks longer than three minutes. Test empty input, exactly three minutes and one second over.',
      ],
      [
        'After lesson 18 · A small library',
        'Design a catalog that can lend a record once and accept a return. Make it impossible to mistake an unavailable record for an unknown one. Use an in-memory service in a test.',
      ],
      [
        'After the tour · Your own project',
        'Try a falling sand simulator. Start by printing the width and height of a grid, then decide how to represent a grain of sand. Write down what should stay true after one update before deciding how to implement it.',
      ],
      [
        'Go deeper',
        'For a next step, open the source guides below. The offline cards match your installed compiler. The website and main repository can move ahead of it.',
        [
          'blood guide ownership',
          'blood guide concurrency',
          'blood guide perf',
          'blood guide ui',
          'blood guide ffi',
        ],
      ],
    ],
  },
]

export const welcome = {
  title: 'Getting started',
  intro:
    'Press Run to see your first Blood program in action. Change the greeting between the quotes and run it again.',
  sections: [
    [
      'Where the text comes from',
      'The program starts in `main`. It calls `greet()`, which returns the text between the quotes. The final `\\n` moves the cursor to a new line. Try inserting another one before the word `tour`.',
    ],
    [
      'What to learn first',
      'The first four lessons take you inside a record shop. You’ll use variables, strings and functions to print a receipt. Each lesson ends with an exercise and a hint.',
    ],
    [
      'Running in your browser',
      'The original programs run as WebAssembly. When you run an edit, your browser loads the Blood compiler and runs the checked program in Blood’s virtual machine. Your code stays in this tab and its local storage.',
    ],
  ],
}

export const running = {
  title: 'Running examples',
  intro:
    'Each example is a complete main.blood file. Predict what it will print, then press Run or use Ctrl Enter or ⌘ Enter.',
  sections: [
    [
      'Original examples',
      'The Blood 0.0.22 compiler built each example for WebAssembly. Run starts a fresh copy in your browser. Expected shows the original result so you can compare it with Output.',
    ],
    [
      'Your edits and tests',
      'Change the code and press Run. Blood checks your edits in a browser worker. The first edit you run loads the compiler. The offline edition includes it in the HTML file. Test runs the test blocks instead of main. Try changing an assertion to see where it fails. Reset brings back the original, and Undo reset restores your edit.',
    ],
    [
      'What runs here',
      'The browser uses the checker and virtual machine in Blood 0.0.22. The tour supplies a small library for the examples, runs tasks sequentially, captures output in memory and limits execution steps. Use the desktop toolchain for the full standard library, native services and multi-file packages.',
    ],
    [
      'Run the full compiler',
      'Install Blood, then create a practice package once in a folder that has no existing tour directory.',
      ['blood new tour', 'cd tour'],
      'Copy a lesson into main.blood, replacing the starter code. Save the file and run these commands in the package directory.',
      ['blood check', 'blood run', 'blood test'],
    ],
    [
      'When something goes wrong',
      'Read the first error, then look at the line above it. A missing brace can make later lines look wrong. Search the tour with Ctrl K or ⌘ K. To look up a name in the compiler, try these commands.',
      ['blood guide traps', 'blood show --docs std.text.join', "blood map --sig 'std.text.*'"],
    ],
    [
      'Where your work goes',
      'Your code runs in this tab. The tour saves edits and progress in this browser when storage is available. Copy important work to a file before clearing site data.',
    ],
  ],
}

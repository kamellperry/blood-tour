import { listing, shell, table } from './pages.js'
import { vectors } from './vec.js'

export const reference = [
  {
    slug: 'syntax-at-a-glance',
    title: 'Syntax at a glance',
    keywords:
      'syntax reference cheat sheet quick reference types comment whitespace semicolon tuples operator',
    intro:
      'Use these fragments inside a Blood file. Follow a topic link for a complete program and an explanation of the choices behind it.',
    sections: [
      [
        'Files and functions',
        listing(
          'namespace tools\n\n// A comment runs to the end of the line.\npub fn double(n: u64) -> u64 {\n    n * 2\n}',
        ),
        'Each file declares a namespace. Newlines separate statements. The last expression supplies the function result. Use `return` to leave early. A [public function](#namespaces) in another namespace is called by its full name, here `tools.double(3)`.',
        'A line starting with `///` documents the declaration that follows. Use `blood show tools.double --docs` in the package to inspect that text.',
      ],
      [
        'Values',
        table(
          ['Write', 'Meaning'],
          ['`let n: u64 = 3`', '[A local variable](#variables-and-numbers) of a specific type.'],
          ['`let other = n`', 'Infer the type from the value on the right.'],
          ['`n += 1`', 'Add one to a local number.'],
          ['`"${n}s"`', '[Insert a value](#strings-and-interpolation) before the letter s.'],
          ['`"q"`', 'A [string](#strings-and-interpolation) with one letter.'],
          ["`'q'`", 'The numeric value of the character, 113.'],
          [
            '`5u64.to_f64()`',
            '[Convert](#number-conversions) the whole number 5 to a floating-point number.',
          ],
          ['`(x, y)`', 'A tuple. Use `pair.0` and `pair.1` or `let (x, y) = pair`.'],
          ['`[u8; 4]`', 'An [array](#arrays-and-slices) containing four bytes.'],
          ['`[u8]`', 'A borrowed slice of bytes.'],
          ['`Vec<u8>`', 'A [vector](#growing-a-vector) of bytes.'],
          ['`Map.new<str, u64>()`', 'An empty [map](#look-up-a-value-by-name) with string keys.'],
        ),
        'Use `==` for equality, `!=` for inequality, `&&` for “and,” `||` for “or,” and `!` to negate a condition. Integer division discards the fractional part. The remainder operator is `%`.',
      ],
      [
        'Branches and loops',
        listing(
          'let label = if n == 1 { "item" } else { "items" }\nfor i in 0..n { visit(i) }\nwhile n > 0 { n -= 1 }',
        ),
        'The [range](#counting-with-ranges) excludes its end. Include it with `..=`. Use `break` to exit and `continue` to skip the rest of the current pass.',
        listing(
          'let result = match choice {\n    .Some(n) if n > 0 => n,\n    .Some(_) => 0,\n    .None => 0\n}',
        ),
        'The guard after the first pattern adds a condition. An underscore ignores a value. The [match](#one-state-at-a-time) must handle every case.',
      ],
      [
        'Types and methods',
        listing(
          'priv struct Point { x: u64, y: u64 }\npriv enum Mode { Off, On { level: u64 } }\n\npriv fn Point.shift(mut p: Point, dx: u64) {\n    p.x += dx\n}',
        ),
        'Build a [struct](#albums-and-structs) with `Point { x: 1, y: 2 }`. For an [enum](#one-state-at-a-time) choose a variant such as `Mode.On(3)`. Call a [method](#methods-and-receivers) with `p.shift(2)`.',
      ],
      [
        'Who can use a value?',
        table(
          ['Parameter', 'Call', 'Access'],
          ['`x: T`', '`f(x)`', '[Read](#borrowing-a-queue)'],
          ['`mut x: T`', '`f(mut x)`', 'Exclusive write'],
          ['`move x: T`', '`f(move x)`', '[Take ownership](#moving-a-string)'],
        ),
        'On the other side of the arrow, `-> view T` means the result is a [borrowed view](#borrow-for-a-preview). The owner must stay alive and unchanged while you use the result.',
        'A [generic function](#one-function-two-element-types) names the type parameter after the function name. In `fn last<T: std.Clone>` the bound allows the function to clone an item of type T.',
      ],
      [
        'Services, errors, and tests',
        listing(
          'priv fn print(text: str)\n    needs { std.sys.Stdio }\n    fails { std.sys.IoError }\n{\n    std.sys.Stdio.write_out(text)?\n}',
        ),
        'A [service](#effects) supplies operations. A [failure](#where-to-handle-failure) leaves the function through `fail` or `?`. Use `??` for a default and `try { … } catch { … }` to handle particular failures. A [defer](#keyboard) schedules cleanup for scope exit.',
        listing('test "double zero" {\n    assert double(0) == 0\n}'),
        'Put the [test](#writing-your-first-test) beside the function or in a sibling test file in the same namespace. Run `blood test` from the package.',
      ],
    ],
  },
  {
    slug: 'vec-signatures',
    title: 'How to read a Vec signature',
    keywords:
      'Discard ?Discard generic receiver method T trait contract requires mut move view std.Clone std.Copy parameters argument',
    intro:
      'You want to add a name to a list. The example uses one argument, but the library declaration lists two. Where did the other one go?',
    sections: [
      [
        '',
        listing(
          `namespace tour

test "append a name" {
    let names: Vec<str> = []
    let name = "Sam"
    names.push(move name)
    assert names[0] == "Sam"
}`,
          'example.blood',
        ),
        'This is a complete test. Paste it into a [blank playground](#playground/blank) and choose **Test**. Now compare the call with the declaration of [Vec.push](#vec-methods/push).',
        listing(vectors.find((m) => m.name === 'push').signature),
      ],
      [
        'Match each name to a value',
        'The first parameter, `mut v`, is the list being changed. In a method call it goes before the dot. The second, `move x`, is the item being added. That goes inside the parentheses. Write either of the lines below in place of the call in the test.',
        listing('names.push(move name)'),
        listing('std.Vec.push(mut names, move name)'),
        'Both calls transfer the string into the vector. Try adding `assert name == "Sam"` after the call. Blood reports that you used a value after moving it. If you need both strings, use `names.push(name.clone())` and run the test again.',
      ],
      [
        'What does T stand for?',
        'Look at the type of `names`. It’s a vector of strings, so read `T` as `str` everywhere in this call. For a vector of numbers, the very same function could take a `u64`. This is a [generic function](#one-function-two-element-types).',
        'The question mark in `T: ?Discard` relaxes a rule. Ordinarily a function written with `<T>` expects a type that can be dropped when it goes out of scope. This function also accepts a type that has to be handled explicitly, such as an open file descriptor. You can push one into a vector, but you still owe it a close.',
      ],
      [
        'Other marks you’ll see',
        table(
          ['In a signature', 'At the call site'],
          [
            '`T: std.Clone`',
            'The function can make an owned [clone](#moving-a-string) of an item.',
          ],
          [
            '`T: std.Copy`',
            'The function can copy the value just by assigning it. This works for ordinary integers.',
          ],
          [
            '`-> Option<view T>`',
            'A successful [lookup](#vec-methods/get_view) lends you an item. Finish using it before changing the list.',
          ],
          [
            '`fails { std.NotFound }`',
            'Handle the missing item or [pass the failure on](#where-to-handle-failure) with `?`.',
          ],
          [
            '`requires`',
            'Check the following condition before calling. For [copy_within](#vec-methods/copy_within), both regions must fit in the vector.',
          ],
        ),
        'To look up another type, use [blood map and blood show](#tools-and-diagnostics) in your package.',
      ],
    ],
  },
  {
    slug: 'vec-methods',
    title: 'Vec reference',
    keywords: 'std.Vec methods list append add item insert remove array vector collection API push',
    intro:
      'A `Vec<T>` owns an ordered list of elements of type `T`. To add one item, use [push](#vec-methods/push). To add an entire vector, choose [append_move](#vec-methods/append_move) or [append_cloned](#vec-methods/append_cloned).',
    sections: [['', { methods: true }]],
  },
  {
    slug: 'tools-and-diagnostics',
    title: 'Tools and diagnostics',
    keywords:
      'error debugging compile compiler lint check cli commands toolchain version blood test failing test syntax hints map show find standard library api stdlib docs',
    intro:
      'Start with the first error. Later messages often describe consequences of that one mistake. After each change, repeat the command that reported it.',
    sections: [
      [
        'Choose a command',
        'Open a terminal in the folder containing `package.blood` or `workspace.blood`. The project commands below need that starting point. You can check the version and read `blood guide` topics from anywhere.',
        table(
          ['Command', 'What it tells you'],
          ['`blood --version`', 'Which compiler and standard library you’re using.'],
          ['`blood check`', 'Whether the package passes type and ownership checks.'],
          ['`blood lint`', 'Where the compiler sees suspicious or unnecessary code.'],
          ['`blood test --list`', 'Which tests Blood found.'],
          ['`blood test -k "minute"`', 'Whether the tests whose names match “minute” pass.'],
          ['`blood run -- 125`', 'What your entry point does with an argument.'],
          ['`blood build -o demo`', 'Build an executable named demo. Run it with `./demo`.'],
          ['`blood guide list`', 'Which reference topics ship with this compiler.'],
        ),
        'Test output can include cached results. A filter with no matching tests is different from a passing run. Check which tests were picked before trusting the result.',
      ],
      [
        'Find an operation',
        'Suppose you have a vector and want to add an item. Run these commands inside a package such as [timer](#your-first-project). Without a project, `blood map` and `blood show` will tell you they couldn’t find a workspace or package.',
        shell(
          "blood map 'std.Vec.*' --sig --docs\nblood show std.Vec.push --sig\nblood show std.Vec.push",
        ),
        'The quotes keep your shell from expanding the asterisk. Map lists matching names. Show narrows the result to one definition. Use `--callers` instead of `--sig` to find places that call it.',
        'For the public vector functions in this release, [browse the examples](#vec-methods). For other operations, start with the name on the left below. Use an asterisk to see what else belongs to that group.',
        shell("blood map 'std.text.*' --sig\nblood show std.text.split --sig --docs"),
        table(
          ['Name to look up', 'What it does'],
          ['`std.text.split`', 'Break a [string into fields](#split-text) at a separator.'],
          [
            '`std.num.parse_u64`',
            'Read an [unsigned integer](#choose-who-sets-the-default) from text.',
          ],
          ['`std.Vec.push`', 'Add [one item](#vec-methods/push) to a vector.'],
          ['`std.Map.insert`', 'Store a [value under a key](#look-up-a-value-by-name).'],
          ['`std.sys.Fs.read_text`', 'Read a [file](#files) as UTF-8.'],
          ['`std.sys.Stdio.write_out`', 'Send a [string to standard output](#hello-blood).'],
          ['`std.sys.Clock.now`', 'Read the [clock](#clock).'],
        ),
      ],
      [
        'Read a diagnostic',
        'In `main.blood:4:9`, look at line 4, column 9. The compiler may have discovered a missing delimiter there even though you left out the opening quote or brace on an earlier line.',
        table(
          ['If you see', 'Check first'],
          [
            '`unbound_name`',
            'Spelling, [namespace and visibility](#namespaces), then the package dependency.',
          ],
          [
            '`type_mismatch`',
            'The type required by the parameter or return arrow. A quoted number is a string.',
          ],
          [
            '`convention_mismatch`',
            'Which parameter requires [mut or move](#borrowing-a-queue) at the call.',
          ],
          [
            '`use_after_move`',
            'The previous call that [took the value](#moving-a-string). Can it borrow?',
          ],
          [
            '`live_view`',
            'Whether a [borrowed slice](#borrow-for-a-preview) is still needed after a write.',
          ],
          [
            '`service_wiring`',
            'Which [service](#effects) is missing from the function’s needs clause.',
          ],
          [
            '`unhandled_failure`',
            'Which call needs [a handler or a question mark](#where-to-handle-failure).',
          ],
          [
            '`bounds_check`',
            'The index, the actual length, and whether the end of the range is exclusive.',
          ],
        ),
        'An assertion failure means the test ran and the condition was false. A compile error means the program didn’t reach that point. A trap such as `integer_overflow` stops a running program. It isn’t a declared failure you can handle with a catch branch.',
      ],
    ],
  },
  {
    slug: 'how-the-tour-works',
    title: 'Running in the browser',
    keywords:
      'offline download playground limits browser WebAssembly wasm compiler cache storage memory run reset save test',
    intro:
      'The [playground](#playground) and the editors in the book run on your device. Use the playground for your own program and a chapter editor to try a change in context.',
    sections: [
      [
        'Editing and saving',
        'Choose **Run** to call `main`. You can also press Command-Enter or Ctrl-Enter in the editor. **Test** appears when there’s a named test in the file and runs those tests separately.',
        'Each editor keeps its own draft in this browser when storage is available. **Open in playground** makes a separate copy. Edits to that copy stay separate from your chapter. **Reset** restores the original example. You can undo a reset before you edit again.',
        'Use **Download** in the playground to save `main.blood`. Clearing site data can erase drafts. If you run the file locally, match the namespace to your package entry.',
      ],
      [
        'What runs when you press Run?',
        'Unchanged programs are already compiled to WebAssembly. Opening an editor starts preparing the Blood 0.0.23 compiler in the background. If your browser reports Data Saver, preparation waits until an edit or test needs it.',
        'The browser saves complete pieces of the download when possible. If you leave midway, it can request the remaining bytes on your next visit. Private browsing, storage limits or clearing site data can force a new download.',
        'For edits and tests, the compiler checks the source and the Blood virtual machine runs it in a worker. You can keep reading while it runs. The offline edition includes that compiler.',
        { offline: true },
      ],
      [
        'When to install Blood',
        'The browser takes one source file up to 64 KiB and uses a small selection of standard library functions. Short programs can print text, work with collections, provide an in-memory filesystem and run simple tests. Tasks run sequentially. A step limit stops long-running code.',
        'A test in this editor needs to handle failures explicitly. Named tests without parameters work here. For example, use `let result = try checked(5)` and then match the result. Locally, `blood test` can also infer the failures a test propagates.',
        'Use the [local compiler](#installation) for multiple files, the full library, printing floating-point values, parameterized tests, command-line arguments, terminal input, real files, clocks or network access. If a standard function appears to be missing, check its signature locally before changing your program.',
      ],
    ],
  },
  {
    slug: 'sources',
    title: 'Blood documentation',
    keywords:
      'official upstream language guide examples style reference standard library documentation',
    intro:
      'This independent book follows Blood 0.0.23. The links here point to that release so the source, examples and syntax agree with the toolchain used in the chapters.',
    sections: [
      [
        'Language and library',
        table(
          ['For', 'Read'],
          [
            'Setup and releases',
            '[README](https://github.com/anomalyco/blood/tree/v0.0.23) and [0.0.23 downloads](https://github.com/anomalyco/blood/releases/tag/v0.0.23)',
          ],
          [
            'Syntax',
            '[Language guide](https://github.com/anomalyco/blood/blob/v0.0.23/docs/guide/language.md) and [examples](https://github.com/anomalyco/blood/tree/v0.0.23/examples)',
          ],
          [
            'Memory',
            '[Ownership](https://github.com/anomalyco/blood/blob/v0.0.23/docs/guide/ownership.md) and [bytes](https://github.com/anomalyco/blood/blob/v0.0.23/docs/guide/bytes.md)',
          ],
          [
            'Program structure',
            '[Packages](https://github.com/anomalyco/blood/blob/v0.0.23/docs/guide/packages.md) and [services and errors](https://github.com/anomalyco/blood/blob/v0.0.23/docs/guide/effects.md)',
          ],
          [
            'Testing and performance',
            '[Tests](https://github.com/anomalyco/blood/blob/v0.0.23/docs/guide/testing.md), [concurrency](https://github.com/anomalyco/blood/blob/v0.0.23/docs/guide/concurrency.md) and [profiling](https://github.com/anomalyco/blood/blob/v0.0.23/docs/guide/perf.md)',
          ],
          [
            'Conventions',
            '[Style](https://github.com/anomalyco/blood/blob/v0.0.23/docs/guide/style.md) and [naming](https://github.com/anomalyco/blood/blob/v0.0.23/docs/guide/naming.md)',
          ],
          [
            'Definitions',
            '[Standard library source](https://github.com/anomalyco/blood/tree/v0.0.23/std) and [packages maintained with Blood](https://github.com/anomalyco/blood/tree/v0.0.23/pkg)',
          ],
        ),
      ],
      [
        'Find the matching guide offline',
        'Type `blood guide list` in a terminal to see what shipped with your compiler. Try `blood guide std` for common signatures or `blood guide traps` for mistakes the compiler can help you recognize.',
        'The [book repository](https://github.com/kamellperry/blood-tour) contains the chapter sources, the browser library and the checks behind the examples.',
      ],
    ],
  },
]

export const methodPages = vectors.map((method) => ({
  slug: 'vec-methods/' + method.name,
  chapter: 'Vec reference',
  title: 'Vec.' + method.name,
  intro: method.description,
  method,
  aliases: method.name === 'push' ? ['append'] : [],
  keywords: method.name === 'push' ? 'append to a vector add one item array' : method.group,
  ...(method.browser ? { code: 'namespace tour\n\n' + method.source + '\n', testOnly: true } : {}),
}))

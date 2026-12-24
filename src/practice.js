import { editor, listing, program, shell, table } from './pages.js'

const point = `priv struct Point { x: u64, y: u64 }`
const inside = `priv fn inside(p: Point, width: u64, height: u64) -> bool {
    p.x < width && p.y < height
}`
const pageCount = `priv fn pages_for(items: u64, size: u64) -> u64 {
    let full = items / size
    if items % size == 0 { full } else { full + 1 }
}`

export const idioms = [
  {
    slug: 'read-the-call-aloud',
    title: 'Name a decision',
    keywords: 'style idiomatic naming predicate boolean point condition readable',
    intro:
      'You’re reviewing a change that checks whether a cursor fits on a screen. You see `if check(p, 80, 24)`. Does true mean the position is safe, or does it mean the check found a problem?',
    code: program(
      `let p = Point { x: 80, y: 0 }
if inside(p, 80, 24) {
    std.sys.Stdio.write_out("Draw\\n")?
} else {
    std.sys.Stdio.write_out("Skip\\n")?
}`,
      point + '\n\n' + inside,
      `test "last column" {
    assert inside(Point { x: 79, y: 0 }, 80, 24)
    assert !inside(Point { x: 80, y: 0 }, 80, 24)
}`,
    ),
    output: 'Skip',
    sections: [
      ['', editor],
      [
        'Make true mean one thing',
        'A predicate is a function that answers a yes-or-no question. A name like `inside` gives a meaning to true. Now you can read the call and decide whether the code in each branch belongs there.',
        'The parameter names matter too. A width of 80 is a count. A last column of 79 is an index. If the function took a parameter called `last_x` instead, which comparison would you expect?',
        'A function that only renames `n > 0` often makes a reader jump around for little benefit. Extract a decision when several callers need to agree about a rule, especially one with an edge worth testing.',
      ],
    ],
  },
  {
    slug: 'protect-a-rule-with-a-constructor',
    title: 'Check a value at construction',
    keywords: 'constructor invariant validate new type refinement where self check',
    intro:
      'When a timer is running, its remaining time must be positive. At zero it should be done. Put the decision in the function that creates the state so callers don’t have to remember the rule.',
    code: program(
      `let state = State.new(0)
let text = match state {
    .Running(n) => "\${n}s left",
    .Done => "Done"
}
std.sys.Stdio.write_out("$text\\n")?`,
      `priv enum State {
    Running { seconds: u64 }
    Done
}

priv fn State.new(seconds: u64) -> State {
    if seconds == 0 { .Done } else { .Running(seconds) }
}`,
      `test "zero finishes immediately" {
    assert State.new(0) is .Done
    assert State.new(1) is .Running(1)
}`,
    ),
    output: 'Done',
    sections: [
      ['', editor],
      [
        'Who can bypass the constructor?',
        'A constructor is a function that builds a value of a type. Blood uses the ordinary function syntax for it. The call starts with the type name because there isn’t an existing value to put before the dot.',
        'Replace `State.new(0)` in `main` with `State.Running(0)`. It compiles. This constructor gives callers a good default. It can’t enforce the rule while callers can still build the variant directly.',
      ],
      [
        'Ask the type to enforce a limit',
        'A refinement puts a condition on a type. This one describes whole numbers from one through 3,600. The word `self` stands for the value being checked.',
        listing('priv type Seconds = u64 where self >= 1 && self <= 3600'),
        'For input you don’t control, use `Seconds.check(n)`. It gives you an Option so you can handle an invalid request before using the number. A direct conversion that violates the condition can stop the program.',
        'Put the type above `main`. Then add this test at the end of the file. The pattern gives the valid case a name. Inside that branch, the compiler knows the value passed the check.',
        listing(
          'test "valid seconds" {\n    assert Seconds.check(0) is .None\n    if Seconds.check(90) is .Some(n) {\n        let seconds: u64 = n\n        assert seconds == 90\n    } else { assert false }\n}',
        ),
        'Use a constructor when several inputs need to be assembled or interpreted together. A refinement works well when the rule is a condition on one value.',
      ],
    ],
  },
  {
    slug: 'handle-absence-first',
    title: 'Return early when data is missing',
    keywords: 'guard let else early return Option pattern Some None nested if',
    intro:
      'A program displays the first line of a report, unless the report is empty or the first line is blank. Both cases have short answers. Handle them before you build the normal result.',
    code: program(
      `let lines: Vec<str> = ["  Status  ", "Ready"]
let title = heading(lines)
std.sys.Stdio.write_out("$title\\n")?`,
      `priv fn heading(lines: Vec<str>) -> str {
    let .Some(first) = lines.get_view(0) else {
        return "Empty report"
    }
    let text = first.trim()
    if text.len() == 0 { return "Untitled" }
    "Report: $text"
}`,
      `test "missing and blank are different" {
    assert heading([]) == "Empty report"
    assert heading(["   "]) == "Untitled"
}`,
    ),
    output: 'Report: Status',
    sections: [
      ['', editor],
      [
        'What’s known after the first return?',
        'The declaration asks Blood to match the result against a pattern. The else block has to leave that path. By the time you reach `first.trim()`, the name exists and refers to an actual line.',
        'After the second return, you know the trimmed text contains at least one byte. The last expression can use that fact without repeating the checks.',
        'If both branches need comparable amounts of work, use a match and put them side by side. Early returns help most when a few exceptional inputs can be settled immediately.',
      ],
    ],
  },
  {
    slug: 'test-the-promise',
    title: 'Test a rule over many inputs',
    keywords: 'unit property testing assertions edge case boundary TDD counterexample test loop',
    intro:
      'A results page has room for ten items. Eleven items need two pages, but ten need only one. A few examples help you design the function. How would you check it for every count from zero to a hundred?',
    code: program(
      'let n = pages_for(11, 10)\nstd.sys.Stdio.write_out("$n pages\\n")?',
      pageCount,
      `test "around a page boundary" {
    assert pages_for(9, 10) == 1
    assert pages_for(10, 10) == 1
    assert pages_for(11, 10) == 2
}

test "every item fits and every page is needed" {
    for n in 0..=100 {
        let pages = pages_for(n, 10)
        assert pages * 10 >= n
        if pages > 0 {
            assert (pages - 1) * 10 < n
        }
    }
}`,
    ),
    output: '2 pages',
    sections: [
      ['', editor],
      [
        'Check the answer in a different way',
        'The function uses division and a remainder. The second test uses multiplication to ask two independent questions. Is there room for everything? Would taking away one page leave too little room?',
        'Replace `full + 1` with `full`. You now have too few pages in some cases. Restore it, then change the first branch to `full + 1`. You now have an extra page for exact multiples. Which assertion can catch each bug?',
        'The loop covers a finite set. It doesn’t prove the implementation correct for every possible integer. It’s especially useful here because it includes zero, several exact multiples, and their neighbors.',
      ],
      [
        'Find the missing assumption',
        'The size has to be positive. A zero divisor stops the program. Keep the fixed value of 10 for this example. If your program accepts a user setting, [validate it](#protect-a-rule-with-a-constructor) before division.',
        'To test changing sizes, wrap the existing loop in `for size in 1..=20` and replace each 10 inside it with `size`. When an input exposes a mistake, keep that specific input as its own named test.',
      ],
    ],
  },
  {
    slug: 'practice',
    title: 'Build a seat map',
    keywords: 'practice independent project terminal grid exercise application',
    intro:
      'Write a program that reserves seats in a small theater. You’ll use a grid, reject invalid requests, print a map and keep the rules in a separate file. Start with one seat and a failing test.',
    sections: [
      [
        'Decide what the caller should observe',
        shell('blood new seats\ncd seats'),
        'Keep the generated package file. Replace the greeting and its test. Create a sibling file called `room.blood` with the same namespace. Put the rules there and leave argument parsing and output in `main.blood`.',
        'Use zero-based column and row numbers. A dot represents an available seat and a hash represents a reserved one. Write a test that creates a one-seat room, reserves that seat and checks the whole resulting string, including its newline.',
        'Run `blood test`. The first error might be a missing name. Write only enough of the type and functions to let the test run. Once you have a failing assertion, make it pass before adding another case.',
      ],
      [
        'Grow the example one case at a time',
        table(
          ['Request', 'Expected behavior'],
          [
            'Reserve column 2, row 1 in a 4 by 3 room.',
            'Only the third character of the second row changes.',
          ],
          ['Reserve it again.', 'Report that it’s occupied. Keep the map unchanged.'],
          [
            'Reserve column 4, row 0.',
            'Report a position outside the room. The next row must stay untouched.',
          ],
          ['Cancel an existing reservation.', 'Make exactly one seat available again.'],
        ),
        'Decide whether a single Boolean can explain all the failures. If you need different messages for a full seat and an invalid position, give each outcome a name. Test those decisions without printing anything.',
        'For the first request, the output should look like this.',
        listing('....\n..#.\n....', null, 'text'),
      ],
      [
        'Make it usable from a terminal',
        'Accept a column and a row after the program name. Give a useful error for missing text or an invalid number. A single run can start with an empty room. If reservations should survive the next run, decide [what to save](#files) and test that [reading the lines](#split-text) restores the same map.',
        'Use [arguments](#arguments) for the two coordinates, [grid indexing](#grid) for storage, [typed failures](#where-to-handle-failure) for invalid requests, and [drawing](#separate-a-message-from-its-destination) to produce a testable string.',
        'Finish by running `blood check` and `blood test`. Build the executable and try the first request. Can you change the symbol for a reserved seat without touching the reservation function? If so, the two files have a useful division of work.',
      ],
    ],
  },
]

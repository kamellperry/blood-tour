import { editor, listing, program, table } from './pages.js'

export const ownership = [
  {
    slug: 'ownership',
    title: 'Who owns the memory?',
    keywords:
      'ownership JavaScript garbage collection GC stack heap memory management allocation lifetime destructor resource linear',
    intro:
      'Imagine passing a list of jobs to a function that counts them. When the function returns, you expect to keep using the list. Now imagine passing the same list to a function that takes over all the work. How could you tell those two calls apart?',
    sections: [
      [
        '',
        listing('let count = count_jobs(jobs)\nsubmit(move jobs)'),
        'In Blood, the first call lends the list to the function. The second transfers it. The difference matters because somebody has to clean up the memory that holds the jobs.',
      ],
      [
        'Where does the list live?',
        'A local number takes a fixed amount of space. You can picture it in a function’s temporary work area, called a stack frame. When the function returns, the program can reuse that space.',
        'A vector can grow long after you create it. The vector keeps track of a separate block of storage, usually on the heap, where the elements live. The heap lets a block outlast the call that created it. That’s how a function can build a list, return it and leave you with a usable value.',
        'If nobody releases that block, you leak memory. If you release it too early, someone reading the first job could find unrelated data there. If two pieces of code both try to release it, the second can damage the allocator’s bookkeeping.',
      ],
      [
        'If you’re used to JavaScript',
        'Two variables can refer to the same JavaScript array. As long as your program can still reach the array through either variable, it has to stay alive. A garbage collector does the work of finding storage that the program can no longer reach and reclaiming it.',
        'That saves you from tracking every reference by hand. The runtime decides when to spend time reclaiming memory. It can also be hard to tell from a call alone whether the function will change a shared array.',
      ],
      [
        'How Blood decides when to clean up',
        'Blood tracks which value owns the storage as it checks your program. It can arrange cleanup when that owner goes out of scope. If the function returns the vector, ownership passes to its caller and the vector survives the return. Ordinary values need no garbage collector.',
        'A borrow lets other code use the storage for a limited time. The compiler checks that the owner stays around for as long as any borrower needs it.',
        table(
          ['Parameter', 'Call', 'What the caller can do afterward'],
          ['`jobs: Vec<Job>`', '`count(jobs)`', 'Keep using the same list.'],
          ['`mut jobs: Vec<Job>`', '`extend(mut jobs)`', 'Use the updated list.'],
          [
            '`move jobs: Vec<Job>`',
            '`submit(move jobs)`',
            'Use a value returned by the call, or start a new list.',
          ],
        ),
        'Some resources require a specific final action. An open file descriptor is a small number, but it also represents an open file in the operating system. Blood can mark its type `linear`, which means the compiler checks that someone consumes it, for example by closing it or returning it to a caller. We’ll use that rule in the [keyboard example](#keyboard).',
      ],
    ],
  },
  {
    slug: 'borrowing-a-queue',
    title: 'Read or change a borrowed value',
    keywords: 'mut mutable reference read borrow exclusive borrow convention_mismatch alias',
    intro:
      'A build has two jobs left. Both need five more seconds. One function changes their budgets and another adds them up. You can tell which function writes to the list by reading the calls in `main`.',
    code: program(
      `let jobs: Vec<Job> = [
    Job { name: "lint", seconds: 10 },
    Job { name: "compile", seconds: 45 },
]
extend(mut jobs, 5)
let total = total_seconds(jobs)
std.sys.Stdio.write_out("Total: \${total}s\\n")?`,
      `priv struct Job { name: str, seconds: u64 }

priv fn extend(mut jobs: Vec<Job>, extra: u64) {
    for job in mut jobs {
        job.seconds += extra
    }
}

priv fn total_seconds(jobs: Vec<Job>) -> u64 {
    let total: u64 = 0
    for job in jobs { total += job.seconds }
    total
}`,
    ),
    output: 'Total: 65s',
    sections: [
      ['', editor],
      [
        'Who agrees to a change?',
        'In `extend`, the parameter grants permission to edit the vector. The loop then lends each job to the body so it can update that job’s seconds. The caller gets the updated vector back simply by continuing to use the same variable.',
        'Remove `mut` from the call to `extend`. The compiler reports `convention_mismatch`. The function asks for permission to write, but the caller only offers a read. Remove it from the parameter as well. Now Blood objects to the loop inside the function.',
        'Put both words back. Try the same change with the total instead. A local variable like `total` belongs to this call. You can change it without anyone else’s permission.',
      ],
      [
        'Why only one writer?',
        'Suppose a reader remembers where the first job lives. Meanwhile a writer appends a job. If the new list no longer fits, the vector may have to move its elements into a larger block. The reader’s address could now point into abandoned storage.',
        'Blood allows many readers or one writer at a time. A loop reading the vector counts as a reader. To add jobs based on the existing list, collect them separately and append them after the loop finishes.',
      ],
    ],
  },
  {
    slug: 'moving-a-string',
    title: 'Move, copy, or clone',
    keywords: 'move use_after_move ownership transfer clone Copy derive copy assignment',
    intro:
      'The report below needs the original build name and a longer version with the test results. Make a copy of the name, then let the report function change that copy.',
    code: program(
      `let stats = Stats { passed: 14, failed: 0 }
let header = "Build #42"
let copy = header.clone()
let report = finish(move copy, move stats)
std.sys.Stdio.write_out("Original: $header\\n")?
std.sys.Stdio.write_out("Report: $report\\n")?
std.sys.Stdio.write_out("Failed: \${stats.failed}\\n")?`,
      `@derive(Copy)
priv struct Stats { passed: u64, failed: u64 }

priv fn finish(move draft: str, move stats: Stats) -> str {
    draft.push(" (\${stats.passed} passed, \${stats.failed} failed)")
    draft
}`,
    ),
    output: 'Original: Build #42\nReport: Build #42 (14 passed, 0 failed)\nFailed: 0',
    sections: [
      ['', editor],
      [
        'Follow the string',
        'The call to `clone` gives you an independent value. The call to `finish` transfers that new value to the parameter named `draft`. When the function returns its draft, the variable named `report` becomes the owner.',
        'Remove the line that creates `copy`. Change the first argument to `move header`. Blood now reports `use_after_move` where the program tries to print the original. If you only want the finished report, remove that write too. Now you don’t need a clone at all.',
        'A [vector of strings](#vec-signatures) also takes ownership when you append a name. Use `names.push(move name)` to hand it over. If you still need the original, pass `name.clone()` instead.',
        'Moving a long string lets the recipient reuse its storage. Cloning may need another allocation and a copy of the bytes. Before you clone inside a loop, ask if the caller really needs an independent value on every pass.',
      ],
      [
        'Why can we still read the count?',
        'The second argument also says `move`. But both fields of Stats are numbers, and the declaration asks Blood to derive Copy. This lets the compiler duplicate the value, so the last line can still read the failed count.',
        'Remove `@derive(Copy)` and run again. This time the same call transfers the Stats value. You could put the annotation back, or change `finish` to borrow the counts by removing `move` from that parameter and its call. What does the function actually need to do with those numbers?',
        'A type containing an owned string can’t derive Copy. Duplicating a pointer to heap storage would leave two owners responsible for the same memory.',
      ],
    ],
  },
  {
    slug: 'borrow-for-a-preview',
    title: 'Borrow a slice of a string',
    keywords: 'view lifetime live_view slice to_owned string substring reference',
    intro:
      'A log line starts with a severity word. To decide whether the line describes an error, you only need to read the letters before the first space. A view lets you do that without allocating another string.',
    code: program(
      `let logs: Vec<str> = ["ERROR disk full"]
if logs.get_view(0) is .Some(line) {
    let level = first_word(line)
    std.sys.Stdio.write_out("$level\\n")?
    logs.push("INFO cleanup started")
}`,
      `priv fn first_word(line: str) -> view str {
    let end: u64 = 0
    while end < line.len() && line.byte(end) != ' ' {
        end += 1
    }
    line[0..end]
}`,
      `test "a line with no space" {
    assert first_word("INFO") == "INFO"
}`,
    ),
    output: 'ERROR',
    sections: [
      ['', editor],
      [
        'How long can the view last?',
        'First the vector lends you a line. Then `first_word` lends you a slice of that line. The return type `view str` tells the caller that the result still depends on storage owned somewhere else.',
        'The search compares one byte at a time with a [single-quoted space](#strings-and-interpolation). It stops at a space or at the end of the line. A space occupies one byte in UTF-8 and can’t occur inside a longer character. That makes it a safe place to cut. A line without a space gives you the entire line.',
        'Move the call to `logs.push` just above the write. The compiler reports `live_view`. The view would have to survive a possible move of the vector’s storage. After the write it’s safe to grow the vector because nobody uses that view again.',
      ],
      [
        'Keep the word after the list changes',
        'Leave the push before the write. Replace just the line that creates the level with this one.',
        listing('let level = first_word(line).to_owned()'),
        'Now the word owns its bytes. It can outlive the list. The compiler works out the last use of the original borrow without any lifetime annotations.',
        'A function can lend part of a parameter back to its caller. It can’t return a view into a local string it created and then discarded. Return an owned string in that case.',
      ],
    ],
  },
  {
    slug: 'name-the-unit-you-count',
    title: 'Bytes, characters, and UTF-8',
    keywords: 'unicode string slice chars grapheme length utf8 emoji len byte floor_char_boundary',
    intro:
      'How many letters are in “café”? Four. How many bytes do you need to save it? That depends on how the last letter was written.',
    code: program(
      `let a = "caf\\u{e9}"
let b = "cafe\\u{301}"
measure(a)?
measure(b)?
measure("👋🏽")?
let end = a.floor_char_boundary(4)
std.sys.Stdio.write_out("Prefix: \${a[0..end]}\\n")?`,
      `priv fn measure(text: str)
    needs { std.sys.Stdio }
    fails { std.sys.IoError }
{
    let count: u64 = 0
    for _ in text.chars() { count += 1 }
    std.sys.Stdio.write_out("$text: \${text.len()} bytes, $count scalars\\n")?
}`,
    ),
    output:
      'café: 5 bytes, 4 scalars\ncafé: 6 bytes, 5 scalars\n👋🏽: 8 bytes, 2 scalars\nPrefix: caf',
    sections: [
      ['', editor],
      [
        'What the two counts measure',
        'UTF-8 encodes a Unicode scalar value in one to four bytes. A byte is eight bits. A scalar is a number assigned to a unit of text such as a letter or an accent. Blood stores a string as UTF-8. Its length counts bytes. The iterator returned by `chars()` yields the scalars as numbers of type `u32`.',
        'The first spelling uses a single é. In the second, a plain e comes before a combining accent. The notation `\\u{301}` puts that accent in the string. Both words look the same, yet their bytes differ.',
        'What a reader perceives as one character can contain several scalars. A grapheme cluster is the Unicode approximation of that unit. The hand and its skin tone form one cluster. Even a cluster count won’t tell you how many columns a terminal uses to draw the text.',
      ],
      [
        'Where can you cut?',
        'In the first word, bytes 0, 1 and 2 store c, a and f. Bytes 3 and 4 together store é. Replace `a.floor_char_boundary(4)` with `4u64`. The slice ends in the middle of é, so Blood stops with `utf8_boundary`.',
        'Restore the example. Given a budget of four bytes, `floor_char_boundary` backs up to offset 3. Now change both uses of `a` in the last two lines to `b`. The slice is valid but the accent disappears. A byte budget is useful for a file format. For display, prefer a break between words or use a grapheme-aware algorithm.',
      ],
    ],
  },
]

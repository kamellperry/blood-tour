import { editor, listing, program, shell } from './pages.js'

export const abstractions = [
  {
    slug: 'one-function-two-element-types',
    title: 'Generic functions',
    keywords: 'type parameter generics bounds Clone T angle brackets constraint',
    intro:
      'A list of names and a list of numbers can share the same rule for finding the last item. They can even share the same code. The part that changes is the type of the answer.',
    code: program(
      `let names: Vec<str> = ["Ada", "Kai"]
let times: Vec<u64> = [45, 90]
if last(names) is .Some(name) {
    std.sys.Stdio.write_out("$name\\n")?
}
if last(times) is .Some(n) {
    std.sys.Stdio.write_out("\${n}s\\n")?
}`,
      `priv fn last<T: std.Clone>(items: Vec<T>) -> Option<T> {
    if items.len() == 0 { return .None }
    items.get_cloned(items.len() - 1)
}`,
      `test "an empty list has no last element" {
    let empty: Vec<str> = []
    assert last(empty) is .None
}`,
    ),
    output: 'Kai\n90s',
    sections: [
      ['', editor],
      [
        'Read the signature twice',
        'For the first call, replace every `T` in the signature with `str`. The function accepts a vector of strings and returns an optional string. For the second call, substitute `u64`. The type of the result follows the type of the input.',
        'The letter T is a type parameter. Unlike the ordinary parameter `items`, it stands for a type the compiler works out at each call. A function that takes type parameters is called generic.',
      ],
      [
        'What operations can the function use?',
        'The implementation asks for an owned copy of an element. The constraint `T: std.Clone` tells Blood that every type used here must allow cloning. Remove that constraint, leaving `last<T>`. The compiler can no longer justify the call to `get_cloned` for every possible element type.',
        'If a caller needs temporary access, you can change the result to `Option<view T>` and the lookup to `get_view`. Try that change with the simpler `last<T>`. The caller now has to keep the vector available while it uses the answer.',
      ],
    ],
  },
  {
    slug: 'traits',
    title: 'Traits and implementations',
    keywords: 'trait interface impl Self generic bound method polymorphism',
    intro:
      'A menu can list both files and commands. Each item knows how to describe itself. The menu needs only the description, so it shouldn’t have to inspect every kind of item.',
    code: program(
      `let file = File { path: "todo.txt" }
let action = Command { key: "q" }
std.sys.Stdio.write_out(row(file))?
std.sys.Stdio.write_out(row(action))?`,
      `priv trait Named {
    fn name(item: Self) -> str
}

priv struct File { path: str }
priv struct Command { key: str }

impl Named for File {
    fn name(item: Self) -> str { item.path.clone() }
}

impl Named for Command {
    fn name(item: Self) -> str { "Press \${item.key} to quit" }
}

priv fn row<T: Named>(item: T) -> str {
    "- \${item.name()}\\n"
}`,
    ),
    output: '- todo.txt\n- Press q to quit',
    sections: [
      ['', editor],
      [
        'A promise the compiler can check',
        'A trait lists operations that a type agrees to provide. Inside the trait, `Self` stands for the type that will make that promise. Each implementation supplies its own body for the function.',
        'The helper `row` can use the method because its type parameter has the Named constraint. Remove the implementation for Command and run again. Blood refuses the second call. A matching field name alone wouldn’t satisfy the trait.',
        'A file borrows its path from the parameter. The method promises to return an owned string, so it clones the path. The command builds a new string and already owns it.',
      ],
      [
        'Trait or enum?',
        'With a small, fixed set of cases, an enum and a match put all the behavior in one place. Choose a trait when you want another type to participate without changing the code that uses the operation.',
        'Try adding a Directory type. Give it a name method through the same trait and pass a directory to `row`. You shouldn’t have to edit the menu function.',
      ],
    ],
  },
  {
    slug: 'an-inline-filter',
    title: 'Closures and filters',
    keywords: 'callback lambda arrow function closure capture filter map predicate',
    intro:
      'Keep the readings that reach a threshold. You know how to walk the vector with a loop. Here the vector does the walking and you supply the decision it should make for each reading.',
    code: program(`let readings: Vec<u64> = [14, 30, 19, 31]
let limit: u64 = 30
let high = readings.filter { value => value >= limit }
for value in high {
    std.sys.Stdio.write_out("$value\\n")?
}
std.sys.Stdio.write_out("Original count: \${readings.len()}\\n")?`),
    output: '30\n31\nOriginal count: 4',
    sections: [
      ['', editor],
      [
        'Where did limit come from?',
        'The expression between braces is a closure. The name on the left of the arrow is the input for this call. The expression on the right produces the Boolean that decides whether to keep it.',
        'The closure can also use `limit` from its surroundings. Using a local variable that way is called capturing it. Change `>=` to `>`. The reading exactly at the threshold is the one that disappears.',
        'In Blood 0.0.23 a stored function can’t capture local variables. You can pass this comparison directly to `filter`. To save the threshold for later, put `limit` in a struct and make the comparison a method.',
      ],
      [
        'Check the cost',
        'Filter builds a new vector containing copies of the matching values. The original still has four entries. If you only need the count, a loop can avoid allocating the second list.',
        listing('let count: u64 = 0\nfor n in readings {\n    if n >= limit { count += 1 }\n}'),
        'When you only need the number of matches, [Vec.count](#vec-methods/count) avoids storing another list.',
      ],
    ],
  },
]

const total = `priv fn total(items: Vec<u64>) -> u64 {
    let result: u64 = 0
    for n in items { result += n }
    result
}`
const scoped = `namespace jobs

${total}

pub fn main()
    needs { std.sys.Stdio }
    fails { std.sys.IoError }
{
    provide { std.tasks.PoolTasks } {
        scope {
            let job = fork { total([3, 4]) }
            let here = total([10, 20])
            let there = std.tasks.Task.join_ok(move job)
            std.sys.Stdio.write_out("\${here + there}\\n")?
        }
    }
}`
export const concurrency = [
  {
    slug: 'two-tasks-one-result',
    title: 'Wait for two results',
    keywords: 'concurrency parallel async await all tasks thread spawn tuple destructure',
    intro:
      'Two batches of readings can be processed independently. The final report needs both totals. Express that dependency with `all` and give each answer a name.',
    code: program(
      `provide { std.tasks.PoolTasks } {
    let (first, second) = all {
        total([3, 4]),
        total([10, 20])
    }
    std.sys.Stdio.write_out("$first + $second = \${first + second}\\n")?
}`,
      total,
    ),
    output: '7 + 30 = 37',
    sections: [
      ['', editor],
      [
        'Keep the results in order',
        'The result is a tuple, a fixed group of values. The pair of names on the left takes it apart. The first name receives the result of the first expression, whichever task finishes first.',
        'Swap the two expressions and run again. The sum stays the same but the report switches the two numbers. Writing the report after both calculations gives the output a predictable order.',
        'The browser runs this example sequentially. On a native target the task pool can schedule independent work on different threads. Concurrency describes what can make progress independently. Parallelism is what happens when some of it actually runs at the same time.',
      ],
      [
        'When is it worth it?',
        'For two additions the scheduling overhead can easily exceed the work. Start with the straightforward loop. Measure a larger workload locally before assuming that more tasks make it faster.',
        'Each calculation here owns its inputs and returns an answer. Neither task needs to change the other’s data. That makes combining the answers much easier than coordinating writes to a shared total.',
      ],
    ],
  },
  {
    slug: 'task-scope',
    title: 'Task lifetimes and cancellation',
    keywords: 'fork join scope cancel timeout race race_ok PoolTasks task channel mutex parallel',
    intro:
      'Sometimes you have work you can do yourself while another task runs. Start that task, keep a handle to it, and wait at the point where its answer becomes necessary.',
    sections: [
      [
        'Run this one locally',
        shell('blood new jobs\ncd jobs'),
        listing(scoped, 'main.blood'),
        shell('blood run'),
        'The result should be 37. The fork produces a handle. The next line calculates 30 in the current task. Joining the handle waits for the other total, 7. Only then can the addition happen.',
        'The handle is linear. Joining takes ownership so you can’t join the same handle twice. We use `join_ok` because this task declares no failures. For a task that can fail, `join` returns a Result you have to inspect.',
      ],
      [
        'What happens when you stop waiting?',
        'The scope waits for its tasks before it exits. This matters when a task borrows a local variable. Letting the task survive the scope could leave it reading storage that was already gone.',
        'Use `all` when every answer matters. A failure requests cancellation of the remaining work. Use `race` when the first result is enough, even if it’s an error. Use `race_ok` when you need a success and can tolerate one attempt failing.',
        'Cancellation is a request. A task blocked in an operation that ignores it may keep the scope waiting. When you split a long computation into tasks, give each one a chance to observe cancellation between chunks.',
        'The guide works in any directory. Run the second command inside the `jobs` package so Blood can find the standard library for this project.',
        shell('blood guide concurrency\nblood show std.tasks.Task.join'),
      ],
    ],
  },
]

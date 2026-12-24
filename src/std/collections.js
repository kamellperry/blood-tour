export function collections(add) {
  add(
    'Vec',
    'An ordered list that can grow. A `Vec<T>` owns its elements, and each element has the same type `T`.',
    `let stops: Vec<str> = ["Hill", "Lake"]
stops.push("Depot")
assert stops.len() == 3
assert stops[0] == "Hill"`,
    {
      keys: 'vector list dynamic array append grow collection',
      notes:
        'The annotation `Vec<str>` tells Blood what belongs in the list. Indexing starts at zero. After the push, the last stop sits at index 2. A direct index outside the list traps. Try `get_view` when the position might be missing.\n\nPass a slice, `[T]`, to a function that only needs to read a span of elements. Use `mut Vec<T>` when it needs to add or remove items.',
      see: 'Vec.new Vec.push Vec.get_view slice array ownership',
    },
  )
  add(
    'slice',
    'A borrowed span of elements. A slice carries a length and gives a function access to data owned elsewhere.',
    `let days = [2u64, 4, 7]
assert first_day(days) == 2
assert days[2] == 7`,
    {
      before:
        'priv fn first_day(days: [u64]) -> u64 {\n    if days.len() == 0 { return 0 }\n    days[0]\n}',
      notes:
        'The square brackets in `[u64]` describe a slice. The caller keeps its data. The function can read the elements but cannot resize the collection. Use `mut [u64]` to edit existing slots.\n\nA `Vec<u64>` or a fixed array can supply this argument. To keep a separate collection after the borrow ends, use `std.slice.to_vec`.',
      keys: 'read only borrow view contiguous subarray [T] span list',
      see: 'Vec.view_of slice.len slice.to_vec array ownership',
    },
  )
  add(
    '@array',
    'A fixed number of elements of one type. In `[u8; 3]`, the number 3 is part of the type.',
    `let rgb: [u8; 3] = [20, 60, 90]
rgb[1] = 80
assert rgb[1] == 80
assert rgb.len() == 3`,
    {
      notes:
        'Choose an array when the number of slots is part of your design. The slots can change, but the length cannot. A function that takes a slice can read arrays of different lengths.',
      keys: 'fixed size array length [T; N] index',
      see: 'slice Vec slice.len',
    },
  )
  add(
    '@tuple',
    'A fixed set of values that can have different types. Read each part by its position.',
    `let seat = ("East", 12u64)
assert seat.0 == "East"
assert seat.1 == 12`,
    { keys: 'pair return multiple values', see: 'array Option' },
  )
  add(
    '@unit',
    'The single value `()` represents a result with no information to carry.',
    `let seats: Vec<u64> = []
let result: () = seats.push(8)
assert seats[0] == 8`,
    {
      notes:
        'A function with no return type after the parameters returns unit. The useful effect here is a change to `seats`.',
      keys: 'void nothing returns no result',
      see: 'Vec.push bool',
    },
  )
  add(
    '@ownership',
    'A function can read a value, change it through a borrow, or take ownership. The signature says which one it needs.',
    `let route: Vec<str> = ["North"]
let stop = "West"
route.push(move stop)
let saved = route.clone()
route.clear()
assert saved[1] == "West"`,
    {
      notes:
        'A plain parameter borrows its argument for reading. A `mut` parameter can change the caller’s value. A `move` parameter takes the value. Method calls supply `mut` for the receiver automatically.\n\nHere `stop` moves into the vector. Using it again would be an error. Cloning the vector makes a separate copy, so clearing `route` leaves `saved` alone.',
      keys: 'mut move borrow borrowing clone copy ownership mutable reference',
      see: 'Clone Copy Vec.push Vec.clear slice',
    },
  )
  add(
    'Copy',
    'A type whose values can be copied when an operation takes ownership. Integers are a common example.',
    `let count = 12u64
let counts: Vec<u64> = []
counts.push(count)
assert count == counts[0]`,
    {
      notes:
        'You can still read `count` after the call. With an owned string, choose whether to move it into the vector or make a clone.',
      see: 'Clone ownership Vec.push',
    },
  )
  add(
    'Clone',
    'A type whose value can be duplicated explicitly with `.clone()`.',
    `let draft: Vec<str> = ["April"]
let saved = draft.clone()
draft[0] = "May"
assert saved[0] == "April"`,
    {
      notes:
        'Cloning a vector copies its contents. Pass a borrow when you only need to read the original.',
      keys: 'duplicate deep copy',
      see: 'Copy ownership Vec.get_cloned',
    },
  )
  add(
    'Box',
    'A container that owns a single value and can give it back. After `take` the box is empty.',
    `let label = std.Box.new("fragile")
assert label.take() == "fragile"
assert label.is_empty()`,
    { keys: 'heap single value', see: 'Box.new Box.take Option' },
  )
  add(
    'Box.new',
    'Store one value in a new box.',
    `let n = std.Box.new(42u64)
assert n.get() == 42`,
    { see: 'Box.get Box.take' },
  )
  add(
    'Box.get',
    'Clone the stored value without emptying the box.',
    `let n = std.Box.new("Ada")
let name = n.get()
assert name == "Ada"
assert !n.is_empty()`,
    { see: 'Box.take Box.view' },
  )
  add(
    'Box.take',
    'Move the value out of a nonempty box. Check `is_empty` first if another call might have taken it.',
    `let n = std.Box.new(21u64)
assert n.take() == 21
assert n.is_empty()`,
    { see: 'Box.get Box.is_empty' },
  )

  const list = 'let marks: Vec<u64> = [2, 5, 8]\n'
  const slice = (name, desc, code, options) => add('slice.' + name, desc, list + code, options)
  slice(
    'len',
    'Count the elements in a borrowed slice. A slice of three `u64` values has length three, regardless of how many bytes they occupy.',
    'assert std.slice.len(marks) == 3',
    { keys: 'size length count', see: 'Vec.len text.len' },
  )
  slice(
    'is_empty',
    'Check whether the slice contains no elements.',
    'assert !std.slice.is_empty(marks)',
  )
  slice(
    'any',
    'Stop at the first element that meets a condition. An empty slice gives `false`.',
    'assert std.slice.any(marks) { n => n > 7 }',
    { see: 'slice.all slice.find_index' },
  )
  slice(
    'all',
    'Check every element. An empty slice passes because there is no counterexample.',
    'assert std.slice.all(marks) { n => n > 0 }',
    { see: 'slice.any' },
  )
  slice(
    'find_index',
    'Get the first matching position as an `Option`. Position zero is a valid result.',
    'let found = std.slice.find_index(marks) { n => n > 4 }\nassert found is .Some(1)',
    { see: 'Option slice.any' },
  )
  slice(
    'to_vec',
    'Copy the elements into an independent vector. Later writes to the original leave the copy alone.',
    'let saved = std.slice.to_vec(marks)\nmarks[0] = 9\nassert saved[0] == 2',
    { keys: 'convert slice into vector owned', see: 'Vec.view_of Clone' },
  )
  slice(
    'fill',
    'Replace every slot with a copy of the same value.',
    'std.slice.fill(mut marks, 7)\nassert marks[0] == 7 && marks[2] == 7',
  )
  slice(
    'swap',
    'Exchange two elements in place. Both positions must exist.',
    'std.slice.swap(mut marks, 0, 2)\nassert marks[0] == 8 && marks[2] == 2',
  )
  slice(
    'copy_from',
    'Copy as many elements as fit and return the number copied. The destination comes first.',
    'let pair: Vec<u64> = [3, 4]\nlet n = std.slice.copy_from(mut marks, pair)\nassert n == 2 && marks[2] == 8',
  )
  slice(
    'eq',
    'Compare lengths and elements in order.',
    'let same: Vec<u64> = [2, 5, 8]\nassert std.slice.eq(marks, same)',
  )
  add(
    'slice.sort',
    'Reorder a mutable slice in ascending order.',
    'let scores: Vec<u64> = [3, 1, 2]\nstd.slice.sort(mut scores)\nassert scores[0] == 1 && scores[2] == 3',
    { see: 'Vec.sort Ord' },
  )

  add(
    'slice.rotate',
    'Swap two adjacent spans without changing the order inside either span.',
    'let letters: Vec<u8> = [1, 2, 3, 4]\nstd.slice.rotate(mut letters, 0, 1, 4)\nassert letters[0] == 2 && letters[3] == 1',
    {
      notes:
        'The first span runs from a up to m. The second runs from m up to b. The ending index b is excluded. Use ordered indices with b no greater than the length.',
      see: 'slice.swap Vec.reverse',
    },
  )
  const map = 'let rooms = Map.new<str, u64>()\nrooms.insert("east", 4)\n'
  add(
    'Map',
    'Store a value under a unique key. A `Map<str, u64>` uses strings to look up numbers.',
    map +
      'rooms.insert("east", 9)\nassert rooms.lookup("east") is .Some(9)\nassert rooms.lookup("west") is .None',
    {
      keys: 'dictionary hash hashmap key value pairs table',
      see: 'Map.insert Map.lookup Map.get Map.remove SecureMap Set',
      notes:
        'A second insertion under the same key replaces the old value. Use `lookup` when missing keys are routine. Use `get` when a missing key should raise a failure.\n\nFor untrusted keys, consider `std.SecureMap`. The ordinary map uses a predictable hash.',
    },
  )
  add(
    'Map.new',
    'Make an empty map. The first type names the keys and the second names the values.',
    'let rooms = Map.new<str, u64>()\nassert rooms.len() == 0',
    { see: 'Map.insert Map.lookup' },
  )
  const dict = (name, desc, code, options) => add('Map.' + name, desc, map + code, options)
  dict(
    'insert',
    'Add a key and value, replacing the value if the key exists.',
    'rooms.insert("east", 6)\nassert rooms.get("east")? == 6',
    { keys: 'set update replace add dictionary', see: 'Map.put Map.get' },
  )
  dict(
    'put',
    'Store a value and return its entry index. Replacing an existing value keeps its position.',
    'let index = rooms.put("east", 6)\nassert index == 0 && rooms.len() == 1',
    { see: 'Map.insert' },
  )
  dict(
    'is_empty',
    'Check whether the map contains no key-value pairs.',
    'assert !rooms.is_empty()\nrooms.clear()\nassert rooms.is_empty()',
    { see: 'Map.len Map.clear' },
  )
  dict(
    'index_of_opt',
    'Look up the position of a key, returning an empty option when absent.',
    'assert rooms.index_of_opt("east") is .Some(0)\nassert rooms.index_of_opt("north") is .None',
    { see: 'Map.lookup Map.keys' },
  )
  dict('len', 'Count distinct keys.', 'rooms.insert("west", 2)\nassert rooms.len() == 2')
  dict(
    'contains',
    'Check whether a key exists without cloning its value.',
    'assert rooms.contains("east")\nassert !rooms.contains("north")',
    { keys: 'has key exists', see: 'Map.lookup' },
  )
  dict(
    'get',
    'Return a copy of the value. A missing key raises `std.NotFound`.',
    'assert rooms.get("east")? == 4\nassert (rooms.get("north") ?? 0) == 0',
    {
      notes:
        'The question mark passes a failure to the caller. The double question mark supplies a local fallback. Choose a fallback only when it is safe to treat a missing key that way.',
      see: 'Map.lookup Map.get_view NotFound',
    },
  )
  dict(
    'lookup',
    'Return `.Some(value)` for a known key and `.None` for a missing key.',
    'assert rooms.lookup("east") is .Some(4)\nassert rooms.lookup("west") is .None',
    { see: 'Map.get Map.contains Option' },
  )
  dict(
    'remove',
    'Take the old value out of the map. The final entry can move into the gap.',
    'assert rooms.remove("east") is .Some(4)\nassert rooms.remove("east") is .None',
    { keys: 'delete erase key', see: 'Map.shift_remove Map.clear' },
  )
  dict(
    'clear',
    'Remove every key and value while keeping the map available for reuse.',
    'rooms.clear()\nassert rooms.len() == 0',
  )
  dict(
    'keys',
    'Make a vector of the current keys.',
    'let names = rooms.keys()\nassert names[0] == "east"',
    { see: 'Map.values Map.keys_view' },
  )
  dict(
    'values',
    'Make a vector of the values in entry order.',
    'let sizes = rooms.values()\nassert sizes[0] == 4',
    { see: 'Map.keys Map.values_view' },
  )
  const set = 'let seen = std.Set.new<u64>()\nassert seen.insert(5)\n'
  add(
    'Set',
    'Keep one copy of each distinct item. Use a set when membership matters and there is no separate value to store.',
    set + 'assert !seen.insert(5)\nassert seen.len() == 1',
    { keys: 'deduplicate distinct unique hashset', see: 'Set.insert Set.contains Set.remove Map' },
  )
  add(
    'Set.new',
    'Create an empty set of the given element type.',
    'let seen = std.Set.new<u64>()\nassert seen.len() == 0',
  )
  add(
    'Set.is_empty',
    'Return true if the set has no members.',
    'let seen = std.Set.new<u64>()\nassert seen.is_empty()\nassert seen.insert(5)\nassert !seen.is_empty()',
    { see: 'Set.len Set.new Set.insert' },
  )
  add(
    'Set.insert',
    'Return `true` only for the first insertion of an item.',
    set + 'assert !seen.insert(5)\nassert seen.insert(6)',
  )
  add(
    'Set.contains',
    'Check for a member without changing the set.',
    set + 'assert seen.contains(5)\nassert !seen.contains(7)',
  )
  add(
    'Set.remove',
    'Remove a member and report whether it existed.',
    set + 'assert seen.remove(5)\nassert !seen.remove(5)',
  )
  add(
    'Set.len',
    'Count the distinct items.',
    set + 'assert !seen.insert(5)\nassert seen.len() == 1',
  )
  const queue = 'let line = std.VecDeque.new<str>()\nline.push_back("Kim")\nline.push_back("Lou")\n'
  for (const [name, intro] of Object.entries({
    VecDeque:
      'A queue with efficient insertion and removal at both ends. Add at the back and take from the front to serve the oldest item first.',
    'VecDeque.new': 'Create an empty double-ended queue.',
    'VecDeque.push_back': 'Place a new item after the current last item.',
    'VecDeque.pop_front': 'Take the first item. An empty queue returns `.None`.',
  }))
    add(
      name,
      intro,
      queue +
        'assert line.pop_front() is .Some("Kim")\nassert line.pop_front() is .Some("Lou")\nassert line.pop_front() is .None',
      { keys: 'queue fifo deque', see: 'VecDeque.push_back VecDeque.pop_front Option' },
    )
}

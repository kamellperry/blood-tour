export function json(add) {
  const config = `@derive(std.Json)
priv struct Settings {
    width: u64,
    title: str,
}`
  add(
    'json',
    'Convert between JSON text and Blood values. Use a struct for a known shape or `std.json.Value` for one you need to inspect.',
    String.raw`let scores = std.json.decode<Vec<u64>>("[12, 8]")?
assert scores.len() == 2
assert scores[0] == 12`,
    {
      keys: 'json parse serialize deserialize stringify decode encode',
      see: 'Json json.decode json.encode json.Value json.Bad',
    },
  )
  add(
    'Json',
    'A type that Blood can read from JSON and write back. Add `@derive(std.Json)` to a struct to generate the implementation.',
    `let settings = Settings {width: 80, title: "Notes"}
let text = std.json.encode(settings)
let copy = std.json.decode<Settings>(text)?
assert copy.title == "Notes"
assert copy.width == 80`,
    {
      before: config,
      keys: 'json derive serialize struct config file',
      see: 'json.decode json.encode json.Bad',
    },
  )
  add(
    'json.decode',
    'Read a complete JSON string into the type inside the angle brackets. Invalid syntax or a value of the wrong type raises `std.json.Bad`.',
    String.raw`let text = "{\"width\":80,\"title\":\"Notes\"}"
let settings = std.json.decode<Window>(text)?
assert settings.width == 80`,
    {
      before: config.replace('Settings', 'Window'),
      notes:
        'The backslashes keep each quote inside the Blood string. When the text comes from a file, you can pass the string returned by `std.sys.Fs.read_text` directly.\n\nWhen you know the expected fields, decoding into a struct lets the compiler check later uses of those fields.',
      keys: 'parse json string deserialize read config settings',
      see: 'json.decode_bytes json.encode json.Value json.Bad sys.Fs.read_text',
    },
  )
  add(
    'json.decode_bytes',
    'Decode JSON directly from a slice of bytes. Supply the result type just as you would with `decode`.',
    `let body = std.bytes.of_str("[2,4]")
let numbers = std.json.decode_bytes<Vec<u64>>(body)?
assert numbers[1] == 4`,
    { keys: 'parse json bytes', see: 'json.decode sys.Fs.read bytes.of_str' },
  )
  add(
    'json.encode',
    'Serialize a Blood value to compact JSON text.',
    `let scores: Vec<u64> = [3, 5, 8]
assert std.json.encode(scores) == "[3,5,8]"`,
    { keys: 'serialize json stringify write', see: 'json.encode_pretty json.decode Json' },
  )
  add(
    'json.encode_pretty',
    'Format JSON with whitespace so a reader can see the structure.',
    String.raw`let sizes: Vec<u64> = [10, 20]
let saved = std.json.encode_pretty(sizes)
assert saved.contains("\n")
assert std.json.decode<Vec<u64>>(saved)?[1] == 20`,
    { see: 'json.encode json.decode' },
  )
  const value = String.raw`let data = std.json.decode<std.json.Value>("{\"city\":\"Lima\"}")?
let city = data.get("city")?
assert city.as_str() is .Some("Lima")`
  add(
    'json.Value',
    'One of the values a JSON document can contain. Reach for this when you cannot describe the whole document with a single known type.',
    value,
    {
      keys: 'dynamic json object dictionary',
      see: 'json.Value.get json.Value.as_str json.Value.as_u64 json.decode',
    },
  )
  add(
    'json.Value.get',
    'Look up a member of a JSON object by key. A missing key raises `std.NotFound`.',
    value + '\nassert (try data.get("port")) is .Err(_)',
    { see: 'json.Value.as_str json.Value.as_u64 NotFound' },
  )
  add(
    'json.Value.at',
    'Read a JSON array element by its zero-based index. A missing element raises \u201Cstd.NotFound\u201D.',
    'let data = std.json.decode<std.json.Value>("[10,20]")?\nassert data.at(1)?.as_u64() is .Some(20)\nassert (try data.at(2)) is .Err(_)',
    { see: 'json.Value.get json.Value.as_u64 NotFound' },
  )
  add(
    'json.Value.as_str',
    'Return the string in a JSON string value. Other kinds give you `.None`.',
    value,
    { see: 'json.Value.get Option' },
  )
  add(
    'json.Value.as_u64',
    'Read a JSON number as an exact unsigned integer. A negative value cannot fit.',
    `let count = std.json.decode<std.json.Value>("42")?
let change = std.json.decode<std.json.Value>("-1")?
assert count.as_u64() is .Some(42)
assert change.as_u64() is .None`,
    { see: 'json.Value.get u64 Option' },
  )
  add(
    'json.Bad',
    'A JSON decoding failure. Inspect `at` for the byte offset where the decoder stopped.',
    `let result = try std.json.decode<u64>("false")
assert result is .Err(_)
if result is .Err(issue) {
    assert issue.at == 0
}`,
    { keys: 'json error invalid parse', see: 'json.decode Result' },
  )
}

import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Ordinary 0.0.23 builds skip *_tests.blood. Include only the compiler's
// in-memory workspace and linker helpers in the drive batch.
const root = resolve(process.argv[2], 'compiler')
function helper(file, start, end) {
  const source = readFileSync(resolve(root, file), 'utf8')
  const from = source.indexOf(start)
  const to = source.indexOf(end, from)
  if (from < 0 || to < 0) throw Error('Missing upstream compiler helper in ' + file)
  return source.slice(from, to).trim()
}

const runner = readFileSync(new URL('./runner.blood', import.meta.url), 'utf8')
const request = helper('drive/query_v2_tests.blood', 'fn evidence_request()', '\n\ntest "')
const link = helper('drive/defer_e2e_tests.blood', 'pub fn link_test_main(', '\n\npriv fn dfr_run_entry(')
const check = helper(
  'check/try_catch_join_e2e_tests.blood',
  'namespace blood.check;',
  '/// Load, check, close, link, and run ',
)
writeFileSync(resolve(root, 'drive/tour_runner.blood'), [runner, request, link, check].join('\n\n') + '\n')

import { runWasm } from './wasm.js'

export function evaluate(module, entry, source, library) {
  if (source.includes('\0')) throw Error('Remove the NUL character from the source.')
  if (new TextEncoder().encode(source).length > 65536) throw Error('Program exceeds 64 KiB.')
  const response = runWasm(module, [entry, source, ...library].join('\0'))
  if (response === 'ok') return ''
  if (response.startsWith('ok ')) return response.slice(3)
  const diagnostic = /^diag (\d+) (.*)$/s.exec(response)
  if (diagnostic) {
    const [, offset, message] = diagnostic
    const bytes = new TextEncoder().encode(source)
    if (+offset > bytes.length) throw Error(message)
    const lines = new TextDecoder().decode(bytes.subarray(0, +offset)).split('\n')
    throw Error('main.blood:' + lines.length + ':' + (lines.at(-1).length + 1) + ' ' + message)
  }
  throw Error(response.replace(/^error /, '') || 'The Blood compiler returned no result.')
}

// Blood reserves main for platform entry. Give it a callable name of equal length
// so the capture layer can supply Stdio without shifting diagnostic offsets.
export function runSource(module, source, mode, entry, library) {
  if (mode === 'test') return evaluate(module, 'test', source, library)
  const renamed = source.replace(/^(\s*(?:pub\s+)?fn\s+)main(?=\s*\()/m, '$1tRun')
  if (renamed === source) throw Error('Define fn main() in the tour namespace.')
  return evaluate(module, 'tour.tour_browser_entry', renamed + '\n' + entry, library)
}

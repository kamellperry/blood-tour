export function runWasm(encoded, source = '') {
  const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
  const module = new WebAssembly.Module(bytes)
  const output = []
  let total = 0
  const exit = Symbol()
  const input = new TextEncoder().encode(source)
  let cursor = 0
  const wasi = {
    fd_read(fd, vec, count, read) {
      if (fd !== 0) return 8
      const memory = instance.exports.memory.buffer
      const view = new DataView(memory)
      const before = cursor
      for (let i = 0; i < count && cursor < input.length; i++, vec += 8) {
        const start = view.getUint32(vec, true)
        const n = Math.min(input.length - cursor, view.getUint32(vec + 4, true))
        new Uint8Array(memory, start, n).set(input.subarray(cursor, cursor + n))
        cursor += n
      }
      view.setUint32(read, cursor - before, true)
      return 0
    },
    fd_write(fd, vec, count, written) {
      if (fd !== 1 && fd !== 2) return 8
      const memory = instance.exports.memory.buffer
      const view = new DataView(memory)
      let size = 0
      for (let i = 0; i < count; i++, vec += 8) {
        const start = view.getUint32(vec, true)
        const n = view.getUint32(vec + 4, true)
        size += n
        total += n
        if (total > 65536) throw Error('Output exceeded 64 KiB.')
        output.push(new Uint8Array(memory, start, n).slice())
      }
      view.setUint32(written, size, true)
      return 0
    },
    proc_exit(code) {
      if (code) throw Error('Blood exited with status ' + code)
      throw exit
    },
  }
  const instance = new WebAssembly.Instance(module, { wasi_snapshot_preview1: wasi })
  try {
    instance.exports._start()
  } catch (e) {
    if (e !== exit) throw e
  }
  const bytesOut = new Uint8Array(total)
  let offset = 0
  for (const chunk of output) {
    bytesOut.set(chunk, offset)
    offset += chunk.length
  }
  return new TextDecoder().decode(bytesOut).trimEnd()
}

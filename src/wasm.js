// Blood's WASI executables only import fd_write and proc_exit.
export function runWasm(encoded) {
  const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
  const module = new WebAssembly.Module(bytes)
  const output = []
  let total = 0
  const exit = Symbol()
  const wasi = {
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

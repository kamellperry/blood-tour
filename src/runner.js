let worker
let pending

function watch(phase) {
  clearTimeout(pending.timer)
  const message =
    phase === 'download'
      ? 'The compiler download stalled. Check your connection and try again.'
      : phase === 'prepare'
        ? 'The compiler took too long to start. Try again.'
        : 'Run timed out. Check your program for an infinite loop.'
  pending.timer = setTimeout(() => stop(message), phase === 'download' ? 90000 : 60000)
}

function start() {
  const source = document.getElementById('worker').textContent
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
  const instance = new Worker(url)
  URL.revokeObjectURL(url)
  instance.onmessage = ({ data }) => {
    if (instance !== worker || !pending) return
    if (data.progress) {
      watch(data.phase)
      pending.progress(data.progress)
      return
    }
    if (data.error) pending.reject(new Error(data.error))
    else pending.resolve(data.output)
    clearTimeout(pending.timer)
    pending = null
  }
  instance.onerror = () =>
    instance === worker && stop('The runner could not load. Reload the page and try again.')
  return instance
}
function stop(reason) {
  worker?.terminate()
  worker = null
  if (pending) {
    clearTimeout(pending.timer)
    pending.reject(new Error(reason))
    pending = null
  }
}
export function warmup() {
  if (pending || navigator.connection?.saveData) return
  try {
    worker ??= start()
    worker.postMessage({ mode: 'warmup', base: document.baseURI })
  } catch {
    // A blocked worker must not prevent reading or editing the lesson.
    stop()
  }
}

export function execute(code, mode, progress) {
  if (pending) stop('Run cancelled.')
  worker ??= start()
  return new Promise((resolve, reject) => {
    pending = { resolve, reject, progress }
    watch('run')
    worker.postMessage({ code, mode, base: document.baseURI })
  })
}

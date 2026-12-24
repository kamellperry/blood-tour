let worker
let pending

function start() {
  const source = document.getElementById('worker').textContent
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
  const instance = new Worker(url)
  URL.revokeObjectURL(url)
  instance.onmessage = ({ data }) => {
    if (instance !== worker || !pending) return
    if (data.progress) {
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
export function execute(code, mode, progress) {
  if (pending) stop('Run cancelled.')
  worker ??= start()
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => stop('Run timed out. Check your connection or look for an infinite loop.'),
      60000,
    )
    pending = { resolve, reject, timer, progress }
    worker.postMessage({ code, mode, base: document.baseURI })
  })
}

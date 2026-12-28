// Birinchi tomon analitika va xato monitoringi: /api/events (server/platform/events.mjs).
// Sahifa yo'li (query/hashsiz) va xato matni yuboriladi; shaxsiy ma'lumot yuborilmaydi.

const MAX_ERRORS_PER_LOAD = 10
const queue = []
const seen = new Set()
let timer = null

function flush() {
  clearTimeout(timer)
  if (!queue.length) return
  const body = JSON.stringify({ events: queue.splice(0, 20) })
  fetch('/api/events', { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body }).catch(() => {})
}

function push(event) {
  if (import.meta.env.DEV) return
  queue.push({ ...event, release: import.meta.env.VITE_RELEASE || '' })
  if (queue.length >= 20) flush()
  else { clearTimeout(timer); timer = setTimeout(flush, 3000) }
}

export function trackPage(path) {
  push({ kind: 'page', path })
}

export function reportError(error, source) {
  const message = `${source}: ${String(error?.message || error || 'Unknown error')}`.slice(0, 500)
  if (seen.has(message) || seen.size >= MAX_ERRORS_PER_LOAD) return
  seen.add(message)
  push({ kind: 'error', path: window.location.pathname, message, stack: String(error?.stack || '').slice(0, 4000) })
}

// Begona skript xatosini (Google kirish oynasi, brauzer kengaytmasi, ilova ichidagi brauzer) brauzer "Script error." deb yashiradi:
// fayl ham, stack ham yo'q. O'z fayllarimiz bir domenda, ularning xatosi doim to'liq keladi, shuning uchun bunisi yozilmaydi.
export const isForeignScriptError = (event) => !event.error && /^script error\.?$/i.test(String(event.message || '').trim())

export function startMonitoring() {
  window.addEventListener('error', event => { if (!isForeignScriptError(event)) reportError(event.error || event.message, 'window') })
  window.addEventListener('unhandledrejection', event => reportError(event.reason, 'promise'))
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush() })
}

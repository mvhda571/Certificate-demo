// Imtihon uchun to'liq ekran. Oddiy brauzerda Fullscreen API, Telegram ichida (Mini App) Telegramning o'z buyruqlari:
// u yerda requestFullscreen yo'q yoki javobsiz osilib qoladi. Hujjat: core.telegram.org/api/web-events
const KEY = 'ca:telegram'
const NATIVE_WAIT_MS = 1200

let version = 0

// main.jsx hash'ni tozalashdan oldin chaqiradi: '#tgWebAppData=...&tgWebAppVersion=8.0'
export function rememberTelegram(hash) {
  const params = new URLSearchParams(String(hash || '').replace(/^#/, ''))
  try {
    if (params.get('tgWebAppData')) sessionStorage.setItem(KEY, params.get('tgWebAppVersion') || '6.0')
    version = Number.parseFloat(sessionStorage.getItem(KEY)) || 0
  } catch {
    version = Number.parseFloat(params.get('tgWebAppVersion')) || 0
  }
  if (version) listen()
}

export const inTelegram = () => version > 0

function post(eventType, eventData = {}) {
  try {
    if (window.TelegramWebviewProxy) window.TelegramWebviewProxy.postEvent(eventType, JSON.stringify(eventData))
    else if (window.parent !== window) window.parent.postMessage(JSON.stringify({ eventType, eventData }), 'https://web.telegram.org')
    else window.external?.notify?.(JSON.stringify({ eventType, eventData }))
  } catch { /* Telegram bu buyruqni bilmasa ham test ishlayveradi */ }
}

// To'liq ekranda Telegram tugmalari sahifa ustida turadi: imtihon sarlavhasi shuncha pastga tushadi (--tg-top).
const inset = { safe_area_changed: 0, content_safe_area_changed: 0 }
function receive(type, data) {
  if (!(type in inset)) return
  inset[type] = Number(data?.top) || 0
  document.documentElement.style.setProperty('--tg-top', `${inset.safe_area_changed + inset.content_safe_area_changed}px`)
}

function listen() {
  window.Telegram = { ...window.Telegram, WebView: { receiveEvent: receive } }
  window.TelegramGameProxy = { receiveEvent: receive }
  window.TelegramGameProxy_receiveEvent = receive
  window.addEventListener('message', (event) => {
    if (event.source !== window.parent || event.origin !== 'https://web.telegram.org') return
    try { const { eventType, eventData } = JSON.parse(event.data); receive(eventType, eventData) } catch { /* begona xabar */ }
  })
}

const settle = (action) => Promise.race([
  Promise.resolve().then(action).catch(() => {}),
  new Promise((resolve) => { setTimeout(resolve, NATIVE_WAIT_MS) }),
])

// Hech qachon xato bermaydi va kutib qolmaydi: to'liq ekran ochilmasa ham test boshlanadi.
export async function enterFullscreen() {
  if (inTelegram()) {
    post('web_app_expand')
    if (version >= 6.2) post('web_app_setup_closing_behavior', { need_confirmation: true })
    if (version >= 7.7) post('web_app_setup_swipe_behavior', { allow_vertical_swipe: false })
    if (version >= 8) { post('web_app_request_fullscreen'); post('web_app_request_safe_area'); post('web_app_request_content_safe_area') }
    return
  }
  if (!document.fullscreenElement) await settle(() => document.documentElement.requestFullscreen())
}

export async function leaveFullscreen() {
  if (inTelegram()) {
    if (version >= 8) post('web_app_exit_fullscreen')
    if (version >= 7.7) post('web_app_setup_swipe_behavior', { allow_vertical_swipe: true })
    if (version >= 6.2) post('web_app_setup_closing_behavior', { need_confirmation: false })
    return
  }
  if (document.fullscreenElement) await settle(() => document.exitFullscreen())
}

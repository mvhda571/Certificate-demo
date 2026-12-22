import { useUserStore } from '../store/useUserStore'

// Brauzerdagi o'quv store'larini akkauntga bog'laydi: kirganda serverdagi nusxa olinadi, o'zgarishlar
// serverga (debounce bilan) yoziladi. Boshqa akkaunt kirsa, oldingi akkauntning ma'lumoti darhol tozalanadi.
const META_KEY = 'certificate-cloud-meta'
const SAVE_DELAY_MS = 1500
const entries = new Map()

const readMeta = () => {
  try { return JSON.parse(localStorage.getItem(META_KEY)) || {} } catch { return {} }
}
const writeMeta = (meta) => {
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)) } catch { /* localStorage yopiq */ }
}
const setDirty = (key, value) => {
  const meta = readMeta()
  meta.dirty = { ...(meta.dirty || {}), [key]: value }
  writeMeta(meta)
}

let currentUserId = ''

async function upload(key) {
  const entry = entries.get(key)
  if (!entry || !currentUserId) return
  const userId = currentUserId
  const response = await fetch('/api/auth/state', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ key, data: entry.pick(entry.store.getState()) }),
  })
  if (!response.ok) throw new Error(`state_save_failed_${response.status}`)
  if (userId === currentUserId && !entry.timer) setDirty(key, false)
}

function scheduleUpload(key) {
  const entry = entries.get(key)
  clearTimeout(entry.timer)
  entry.timer = setTimeout(() => {
    entry.timer = null
    upload(key).catch(error => console.error('[cloud-state]', key, error.message))
  }, SAVE_DELAY_MS)
}

function applyServer(entry, data) {
  entry.applying = true
  try { entry.store.setState(data) } finally { entry.applying = false }
}

async function syncAll(userId) {
  const meta = readMeta()
  if (meta.ownerId && meta.ownerId !== userId) {
    // Boshqa akkauntning ma'lumoti — ko'rsatilmaydi.
    for (const entry of entries.values()) applyServer(entry, entry.empty)
    meta.dirty = {}
  }
  meta.ownerId = userId
  writeMeta(meta)

  const response = await fetch('/api/auth/state', { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' })
  if (!response.ok) throw new Error(`state_load_failed_${response.status}`)
  const { state = {} } = await response.json()
  if (userId !== currentUserId) return
  const dirty = readMeta().dirty || {}
  for (const [key, entry] of entries) {
    const local = entry.pick(entry.store.getState())
    if (dirty[key]) scheduleUpload(key)
    else if (state[key]) applyServer(entry, { ...entry.empty, ...state[key] })
    else if (!entry.isEmpty(local)) scheduleUpload(key)
  }
  for (const entry of entries.values()) entry.load?.().catch(error => console.error('[cloud-state]', error.message))
}

// pick — serverga yuboriladigan qism; empty — bo'sh holat; isEmpty — yuklashga arziydimi.
export function registerCloudStore(key, store, { pick, empty, isEmpty, load }) {
  const entry = { store, pick, empty, isEmpty, load, timer: null, applying: false }
  entries.set(key, entry)
  store.subscribe((state, previous) => {
    if (entry.applying || !currentUserId) return
    if (JSON.stringify(pick(state)) === JSON.stringify(pick(previous))) return
    setDirty(key, true)
    scheduleUpload(key)
  })
}

let started = false
export function startCloudSync() {
  if (started) return
  started = true
  const onUser = ({ isAuthenticated, profile }) => {
    const userId = isAuthenticated ? profile.userId : ''
    if (userId === currentUserId) return
    currentUserId = userId
    if (userId) syncAll(userId).catch(error => console.error('[cloud-state]', error.message))
  }
  useUserStore.subscribe(onUser)
  onUser(useUserStore.getState())
}

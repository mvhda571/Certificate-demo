import { create } from 'zustand'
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
// failed: natijalar serverdan olinmadi — sahifa «hali test yo'q» deb aldamasin (ResultsPage).
export const useCloudStatus = create(() => ({ failed: false }))

// Kalitlar tartibiga bog'liq bo'lmagan matn: Postgres jsonb kalitlarni qayta tartiblaydi, oddiy JSON.stringify esa "o'zgardi" derdi.
export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(item => canonical(item === undefined ? null : item)).join(',')}]`
  if (value && typeof value === 'object') return `{${Object.keys(value).filter(key => value[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`
  return JSON.stringify(value) ?? 'null'
}

async function upload(key, retry = true) {
  const entry = entries.get(key)
  if (!entry || !currentUserId) return
  const userId = currentUserId
  const data = entry.pick(entry.store.getState())
  const text = canonical(data)
  // Serverdagi nusxa bilan bir xil — so'rov yuborilmaydi.
  if (text === entry.synced) return setDirty(key, false)
  const response = await fetch('/api/auth/state', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ key, data, base: entry.version }),
  })
  if (response.status === 409 && retry) {
    // Boshqa qurilma oldinroq yozgan: ikkalasi birlashtiriladi va qayta yuboriladi.
    const remote = await response.json()
    if (userId !== currentUserId) return
    adopt(entry, remote.data, remote.version)
    applyServer(entry, entry.merge(entry.pick(entry.store.getState()), { ...entry.empty, ...remote.data }))
    return upload(key, false)
  }
  if (!response.ok) throw new Error(`state_save_failed_${response.status}`)
  const saved = await response.json().catch(() => ({}))
  if (userId !== currentUserId) return
  entry.version = saved.version || ''
  entry.synced = text
  if (!entry.timer) setDirty(key, false)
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

// Serverdagi nusxani "oxirgi ma'lum holat" deb eslab qoladi.
function adopt(entry, data, version) {
  entry.version = version || ''
  entry.synced = data ? canonical(entry.pick({ ...entry.empty, ...data })) : ''
}

// Kirganda va «Qayta urinish» bosilganda.
export function syncNow() {
  const userId = currentUserId
  useCloudStatus.setState({ failed: false })
  if (!userId) return Promise.resolve()
  return syncAll(userId).catch(error => {
    console.error('[cloud-state]', error.message)
    if (userId === currentUserId) useCloudStatus.setState({ failed: true })
  })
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
  const { state = {}, versions = {} } = await response.json()
  if (userId !== currentUserId) return
  const dirty = readMeta().dirty || {}
  for (const [key, entry] of entries) {
    const local = entry.pick(entry.store.getState())
    adopt(entry, state[key], versions[key])
    if (dirty[key]) {
      // Yuborilmay qolgan o'zgarish: serverdagi yangiroq nusxa ustidan yozilmaydi, birlashtiriladi.
      if (state[key]) applyServer(entry, entry.merge(local, { ...entry.empty, ...state[key] }))
      scheduleUpload(key)
    }
    else if (state[key]) applyServer(entry, { ...entry.empty, ...state[key] })
    else if (!entry.isEmpty(local)) scheduleUpload(key)
  }
  // load bazadagi urinishlarni oladi va ularni qo'llaydigan funksiya qaytaradi. Bu ma'lumot serverdan kelgani uchun
  // qayta yuklanmaydi (avval har sahifa ochilishida 2 ta ortiqcha saqlash so'rovi ketardi).
  await Promise.all([...entries.values()].map(entry => entry.load?.().then(apply => {
    if (userId !== currentUserId) return
    for (const item of entries.values()) item.applying = true
    try { apply() } finally { for (const item of entries.values()) item.applying = false }
  })))
}

// merge(local, remote) — ikki qurilmadagi o'zgarishlarni birlashtirish.
// pick — serverga yuboriladigan qism; empty — bo'sh holat; isEmpty — yuklashga arziydimi.
export function registerCloudStore(key, store, { pick, empty, isEmpty, load, merge = local => local }) {
  const entry = { store, pick, empty, isEmpty, load, merge, synced: '', version: '', timer: null, applying: false }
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
    void syncNow()
  }
  useUserStore.subscribe(onUser)
  onUser(useUserStore.getState())
}

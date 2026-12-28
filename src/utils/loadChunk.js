// Sahifa JS bo'lagini yuklaydi. Yangi deploy'dan keyin eski ochiq oynadagi bo'laklar serverda qolmaydi
// ("Failed to fetch dynamically imported module"): avval yana bir marta urinadi, bo'lmasa sahifani yangilab, yangi versiyani oladi.
const KEY = 'ca:chunk-reload'
const COOLDOWN_MS = 60_000

export const isChunkError = (error) => /dynamically imported module|importing a module script failed|unable to preload|is not a valid javascript mime type/i
  .test(String(error?.message || error || ''))

// Bir daqiqada ko'pi bilan bir marta: yangilash yordam bermasa, sahifa cheksiz yangilanib qolmasin.
function mayReload(storage) {
  try {
    if (Date.now() - Number(storage.getItem(KEY) || 0) < COOLDOWN_MS) return false
    storage.setItem(KEY, String(Date.now()))
    return true
  } catch { return false }
}

export async function loadChunk(load, {
  reload = () => window.location.reload(),
  getStorage = () => window.sessionStorage,
  online = () => navigator.onLine !== false,
  wait = () => new Promise((resolve) => setTimeout(resolve, 600)),
} = {}) {
  try { return await load() } catch (error) { if (!isChunkError(error)) throw error }
  await wait()
  try { return await load() } catch (error) {
    let storage = null
    try { storage = getStorage() } catch { /* brauzer xotirasi yopiq */ }
    if (!isChunkError(error) || !online() || !storage || !mayReload(storage)) throw error
    reload()
    return new Promise(() => {}) // sahifa yangilanguncha "Yuklanmoqda" turadi
  }
}

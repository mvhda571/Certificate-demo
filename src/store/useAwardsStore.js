import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useUserStore } from './useUserStore'

// Nishon mukofotlari (server/platform/awards.mjs). Oxirgi holat brauzerda ham turadi: Nishon rangi sahifa
// ochilganda darhol to'g'ri chiqadi. `ownerId` — kimniki ekani; boshqa akkauntga ko'rsatilmaydi.
const MIN_INTERVAL = 20_000
let lastLoad = 0
// Buzuq javob (yoki brauzerda saqlanib qolgani) reyting sahifasini yiqitmasin.
const isAwards = value => Array.isArray(value?.cups) && Array.isArray(value.fresh) && Boolean(value.week)

export const useAwardsStore = create(persist((set, get) => ({
  ownerId: '',
  awards: null,
  // force: test topshirilgandan keyin darhol. Xato bo'lsa jim: mukofotlarsiz ham sayt ishlayveradi.
  load: async (force = false) => {
    const userId = useUserStore.getState().profile.userId
    if (!userId || (!force && get().ownerId === userId && Date.now() - lastLoad < MIN_INTERVAL)) return
    lastLoad = Date.now()
    try {
      const response = await fetch('/api/awards', { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' })
      if (!response.ok) return
      const awards = await response.json()
      if (!isAwards(awards)) return
      if (useUserStore.getState().profile.userId === userId) set({ ownerId: userId, awards })
    } catch { /* internet yo'q: oxirgi holat qoladi */ }
  },
  markSeen: (award) => {
    set((state) => ({ awards: state.awards && { ...state.awards, fresh: state.awards.fresh.filter(item => item !== award) } }))
    void fetch('/api/awards', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ seen: [award] }),
    }).catch(() => {})
  },
}), {
  name: 'ca-awards',
  partialize: ({ ownerId, awards }) => ({ ownerId, awards: awards && { ...awards, fresh: [] } }),
}))

export function useAwards() {
  const userId = useUserStore(state => state.profile.userId)
  const { ownerId, awards } = useAwardsStore()
  return userId && ownerId === userId && isAwards(awards) ? awards : null
}

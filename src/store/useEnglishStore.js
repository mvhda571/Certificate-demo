import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { registerCloudStore } from '../utils/cloudState'
import { mergeEnglish } from '../utils/mergeState'

// Ingliz tili kitobi progressi. units['a1:3'] = { done: {words: 1}, known: {so'z: 1}, test: eng yaxshi %, text: yozma ish, g, l, sp: bo'lim ichidagi belgilar, xp: {mashq: olingan XP} }.
export const unitKey = (level, unit) => `${level}:${unit}`

export const useEnglishStore = create(persist((set, get) => ({
  units: {},
  readUnit: key => ({ done: {}, known: {}, test: 0, text: '', g: {}, l: {}, sp: {}, xp: {}, ...get().units[key] }),
  patchUnit: (key, patch) => set(state => ({ units: { ...state.units, [key]: { ...get().readUnit(key), ...patch(get().readUnit(key)) } } })),
}), { name: 'certificate-english' }))

registerCloudStore('english', useEnglishStore, {
  pick: ({ units }) => ({ units }),
  empty: { units: {} },
  isEmpty: ({ units }) => !Object.keys(units).length,
  merge: mergeEnglish,
})

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useThemeStore = create(persist((set) => ({
  darkMode: false,
  language: 'uz',
  snow: false, // yangi yil qori (SnowToggle)
  toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
  toggleSnow: () => set((state) => ({ snow: !state.snow })),
  setLanguage: (language) => set({ language }),
}), { name: 'academy-theme' }))

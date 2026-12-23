import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useUserStore } from './useUserStore'

// Progress har akkauntniki alohida: `ownerId` — localStorage'dagi progress kimniki. Kirganda
// serverdagi (app_xp_events) o'qilgan darslar olinadi, shuning uchun boshqa brauzer/qurilmada ham,
// qayta kirganda ham progress 0% bo'lib qolmaydi.
export const useLearningStore = create(persist((set, get) => ({
  ownerId: '',
  completed: {},
  completedCourses: {},
  completeLesson: (subjectId, lessonId, lessonTitle) => set((state) => {
    const key = `${subjectId}:${lessonId}`
    if (state.completed[key]) {
      void useUserStore.getState().addPoints(0, { type: 'study' })
      return state
    }
    // Dars yakunlash progress va streak sifatida serverga yoziladi; XP faqat test to'g'ri javoblari uchun.
    void useUserStore.getState().addPoints(0, {
      type: 'lesson',
      subjectId,
      lessonId: String(lessonId),
      lessonTitle,
    })
    return { completed: { ...state.completed, [key]: true } }
  }),
  completeCourse: (subjectId) => set((state) => ({ completedCourses: { ...state.completedCourses, [subjectId]: true } })),
  // Boshqa akkaunt kirsa, oldingi akkauntning progressi darhol yashiriladi.
  claimFor: (userId) => {
    const { ownerId } = get()
    if (ownerId === userId) return
    // ownerId bo'sh — eski versiyada saqlangan progress; uni shu akkauntga birlashtiramiz.
    set(ownerId ? { ownerId: userId, completed: {}, completedCourses: {} } : { ownerId: userId })
  },
  syncFromServer: async (userId) => {
    const response = await fetch('/api/auth/progress', { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' })
    if (!response.ok) return
    const { lessons = [], courses = [] } = await response.json().catch(() => ({}))
    if (get().ownerId !== userId) return
    const toMap = (keys) => Object.fromEntries(keys.map(key => [key, true]))
    set((state) => ({
      completed: { ...state.completed, ...toMap(lessons) },
      completedCourses: { ...state.completedCourses, ...toMap(courses) },
    }))
  },
}), {
  name: 'certificate-learning',
  partialize: ({ ownerId, completed, completedCourses }) => ({ ownerId, completed, completedCourses }),
}))

let syncedUserId = ''
const syncLearning = ({ isAuthenticated, profile }) => {
  const userId = isAuthenticated ? profile.userId : ''
  if (!userId) { syncedUserId = ''; return }
  if (userId === syncedUserId) return
  syncedUserId = userId
  const learning = useLearningStore.getState()
  learning.claimFor(userId)
  learning.syncFromServer(userId).catch(() => { syncedUserId = '' })
}
useUserStore.subscribe(syncLearning)
syncLearning(useUserStore.getState())

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { registerCloudStore } from '../utils/cloudState'
import { useUserStore } from './useUserStore'
import { useMistakesStore } from './useMistakesStore'
import { notifyTestReward } from '../utils/rewardNotifications'

export const useTestStore = create(persist((set) => ({
  savedTests: [], errorLog: [], attempts: [],
  saveTest: (test) => set((state) => ({ savedTests: state.savedTests.some((item) => item.id === test.id) ? state.savedTests : [...state.savedTests, test] })),
  // `questions` (testdagi barcha savollar) faqat xatolar daftari uchun kerak, urinish bilan saqlanmaydi.
  completeTest: ({ questions, ...attempt }) => set((state) => {
    useMistakesStore.getState().recordTest({ testId: attempt.testId, title: attempt.title, errors: attempt.errors, questions })
    const xp = Math.round((Math.max(0, Math.min(100, attempt.percent || 0)) / 100) * 1000)
    // Server testId/kind/topicId ni haqiqiy testlar ro'yxati bilan tekshiradi; bitta test uchun XP bir marta.
    void useUserStore.getState().addPoints(xp, {
      type: 'test',
      percent: Math.max(0, Math.min(100, attempt.percent || 0)),
      testId: String(attempt.testId || ''),
      kind: attempt.type || 'test',
      title: String(attempt.title || ''),
      ...(attempt.topicId !== undefined && attempt.topicId !== null ? { topicId: String(attempt.topicId) } : {}),
    })
    notifyTestReward(Math.max(0, Math.min(100, attempt.percent || 0)), xp)
    return { attempts: [{ ...attempt, xpEarned: xp }, ...state.attempts], errorLog: [...(attempt.errors || []), ...state.errorLog].slice(0, 50) }
  }),
  clearErrors: () => set({ errorLog: [] }),
}), { name: 'ncp-tests' }))

registerCloudStore('tests', useTestStore, {
  pick: ({ savedTests, errorLog, attempts }) => ({ savedTests: savedTests.slice(-100), errorLog: errorLog.slice(0, 50), attempts: attempts.slice(0, 200) }),
  empty: { savedTests: [], errorLog: [], attempts: [] },
  isEmpty: ({ savedTests, errorLog, attempts }) => !savedTests.length && !errorLog.length && !attempts.length,
})

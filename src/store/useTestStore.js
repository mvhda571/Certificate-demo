import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { registerCloudStore } from '../utils/cloudState'
import { useUserStore } from './useUserStore'
import { useMistakesStore, mistakeEntries, answerRows } from './useMistakesStore'
import { notifyTestReward } from '../utils/rewardNotifications'

// Har urinish serverda alohida qator bo'lib saqlanadi (app_test_attempts) — ustidan yozilmaydi.
const postAttempt = (attempt, questions) => fetch('/api/auth/attempts', {
  method: 'POST',
  credentials: 'same-origin',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify({
    clientId: String(attempt.id), testId: String(attempt.testId || 'unknown'), kind: attempt.type || 'test',
    topicId: attempt.topicId ?? null, title: attempt.title || '', score: Math.max(0, Math.round(attempt.score || 0)),
    total: questions?.length ?? attempt.total ?? null, percent: Math.max(0, Math.min(100, Math.round(attempt.percent || 0))),
    answers: answerRows(questions || [], attempt.errors || []), mistakes: mistakeEntries(attempt), createdAt: attemptDate(attempt),
  }),
}).then(response => { if (!response.ok) throw new Error(`attempt_save_failed_${response.status}`) })

export const attemptDate = attempt => attempt.date || Number(attempt.id) || 0
let lastSave = Promise.resolve()
// Mavzuni yakunlash (server >= 70% urinishni tekshiradi) urinish saqlangandan keyin yuboriladi.
export const attemptSaved = () => lastSave
// Mavzu testidagi eng yaxshi natija (keyinroq olingan past ball mavzuni qayta yopmaydi).
export const bestTopicPercent = (attempts, testId, topicId) => attempts.reduce((best, item) => item.testId === testId && item.type === 'topic' && String(item.topicId) === String(topicId) ? Math.max(best, item.percent || 0) : best, -1)

export const useTestStore = create(persist((set) => ({
  savedTests: [], errorLog: [], attempts: [],
  saveTest: (test) => set((state) => ({ savedTests: state.savedTests.some((item) => item.id === test.id) ? state.savedTests : [...state.savedTests, test] })),
  // `questions` (testdagi barcha savollar) faqat xatolar daftari uchun kerak, urinish bilan saqlanmaydi.
  completeTest: ({ questions, ...input }) => set((state) => {
    const attempt = { date: Date.now(), ...input }
    lastSave = postAttempt(attempt, questions).catch(error => console.error('[attempts]', error.message))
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
  // Kirganda: urinishlar bazadan olinadi, faqat shu brauzerda qolgan eski urinishlar bazaga yuklanadi, xatolar daftari qayta tuziladi.
  load: async () => {
    const response = await fetch('/api/auth/attempts', { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' })
    if (!response.ok) throw new Error(`attempts_load_failed_${response.status}`)
    const { attempts: remote = [] } = await response.json()
    const remoteIds = new Set(remote.map(item => String(item.clientId)))
    const localOnly = useTestStore.getState().attempts.filter(item => !remoteIds.has(String(item.id)))
    localOnly.forEach(item => postAttempt(item, null).catch(() => {}))
    const fromServer = remote.map(item => ({
      id: /^\d+$/.test(item.clientId) ? Number(item.clientId) : item.clientId, date: item.createdAt, title: item.title, testId: item.testId,
      type: item.kind, topicId: item.topicId ?? undefined, score: item.score, total: item.total, percent: item.percent, answers: item.answers, errors: item.mistakes,
    }))
    const attempts = [...fromServer, ...localOnly].sort((a, b) => attemptDate(b) - attemptDate(a))
    useTestStore.setState({ attempts })
    useMistakesStore.getState().rebuild(attempts)
  },
})

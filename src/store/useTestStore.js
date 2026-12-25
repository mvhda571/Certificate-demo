import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { registerCloudStore } from '../utils/cloudState'
import { useUserStore } from './useUserStore'
import { useAwardsStore } from './useAwardsStore'
import { useMistakesStore, mistakeEntries, answerRows } from './useMistakesStore'
import { isSkipped } from '../utils/skipped'
import { mergeById } from '../utils/mergeState'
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
// Mavzu testidagi eng yaxshi natija (keyinroq olingan past ball mavzuni qayta yopmaydi).
export const bestTopicPercent = (attempts, testId, topicId) => attempts.reduce((best, item) => item.testId === testId && item.type === 'topic' && String(item.topicId) === String(topicId) ? Math.max(best, item.percent || 0) : best, -1)

export const useTestStore = create(persist((set) => ({
  savedTests: [], errorLog: [], attempts: [],
  saveTest: (test) => set((state) => ({ savedTests: state.savedTests.some((item) => item.id === test.id) ? state.savedTests : [...state.savedTests, test] })),
  // Natija serverdan keladi (server baholaydi va XP beradi). `server` — /api/tests/submit javobi.
  // Eski (brauzerda tuzilgan) mashqlar faqat shu brauzer tarixiga yoziladi: XP bermaydi, serverga yuborilmaydi.
  completeTest: ({ questions, server, ...input }) => set((state) => {
    const attempt = { date: Date.now(), ...input }
    useMistakesStore.getState().recordTest({ testId: attempt.testId, title: attempt.title, errors: attempt.errors, questions })
    const xp = server?.xpAwarded || 0
    if (server) {
      useUserStore.getState().applyServerReward(server)
      void useAwardsStore.getState().load(true)
      notifyTestReward(Math.max(0, Math.min(100, attempt.percent || 0)), xp)
    }
    return { attempts: [{ ...attempt, xpEarned: xp }, ...state.attempts], errorLog: [...(attempt.errors || []).filter(item => !isSkipped(item)), ...state.errorLog].slice(0, 50) }
  }),
  clearErrors: () => set({ errorLog: [] }),
}), { name: 'ncp-tests' }))

registerCloudStore('tests', useTestStore, {
  pick: ({ savedTests, errorLog, attempts }) => ({ savedTests: savedTests.slice(-100), errorLog: errorLog.slice(0, 50), attempts: attempts.slice(0, 200) }),
  empty: { savedTests: [], errorLog: [], attempts: [] },
  isEmpty: ({ savedTests, errorLog, attempts }) => !savedTests.length && !errorLog.length && !attempts.length,
  merge: (local, remote) => ({
    savedTests: mergeById(local.savedTests, remote.savedTests),
    errorLog: mergeById(local.errorLog, remote.errorLog).slice(0, 50),
    attempts: mergeById(local.attempts, remote.attempts).sort((a, b) => attemptDate(b) - attemptDate(a)),
  }),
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
    return () => {
      // Javobsiz qoldirilgan savollar kartochkalarga tushmasin (eski yozuvlar ham tozalanadi).
      useTestStore.setState(state => ({ attempts, errorLog: state.errorLog.filter(item => !isSkipped(item)) }))
      useMistakesStore.getState().rebuild(attempts)
    }
  },
})

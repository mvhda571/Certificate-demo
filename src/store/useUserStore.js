import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { notifyStreak } from '../utils/rewardNotifications'

const emptyProfile = { name: '', email: '', displayName: '', photoURL: '', googleId: '', userId: '', authProvider: 'local', grade: '', targetGrade: 'A', telegram: '', city: '', examDate: '', premiumUntil: '', role: 'student' }

function dateKey(value) {
  if (!value) return null
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10)
}

function profileFromUser(user) {
  const displayName = user.displayName || [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email.split('@')[0]
  return {
    ...emptyProfile,
    name: displayName,
    displayName,
    email: user.email,
    photoURL: user.photoURL || '',
    userId: user.id,
    authProvider: user.authProvider || 'local',
    targetGrade: user.targetGrade || 'A',
    telegram: user.telegram || '',
    city: user.city || '',
    examDate: dateKey(user.examDate) || '',
    premiumUntil: user.premiumUntil || '',
    learnerStage: user.learnerStage || '',
    focusSubjects: Array.isArray(user.focusSubjects) ? user.focusSubjects : [],
    role: user.role || 'student',
    streak: Number(user.streak) || 0,
    lastStudyDate: dateKey(user.lastStudyDate),
  }
}

export const useUserStore = create(persist((set, get) => ({
  isAuthenticated: false,
  authStatus: 'checking',
  authError: '',
  profile: emptyProfile,
  points: 0,
  pointsSyncStatus: 'idle',
  streakCelebration: 0,
  notifications: true,
  googleCredential: '',
  setAuthenticatedUser: (user, credential = '') => set({
    isAuthenticated: true,
    authStatus: 'ready',
    authError: '',
    googleCredential: credential,
    profile: profileFromUser(user),
    points: Number(user.points ?? user.xp) || 0,
    pointsSyncStatus: 'synced',
  }),
  setProfileFromUser: (user) => set({
    profile: profileFromUser(user),
    points: Number(user.points ?? user.xp) || 0,
  }),
  setPointsFromServer: (points) => set({ points: Number(points) || 0 }),
  realtimeStatus: 'idle',
  setRealtimeStatus: (realtimeStatus) => set({ realtimeStatus }),
  setUnauthenticated: (authError = '') => set({
    isAuthenticated: false,
    authStatus: 'ready',
    authError,
    googleCredential: '',
    profile: emptyProfile,
    points: 0,
    pointsSyncStatus: 'idle',
    streakCelebration: 0,
    realtimeStatus: 'idle',
  }),
  updateProfile: async (profile) => {
    const response = await fetch('/api/auth/profile', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ name: profile.name, telegram: profile.telegram, targetGrade: profile.targetGrade, city: profile.city, examDate: profile.examDate }),
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(result.error || 'profile_update_failed')
    set({ profile: profileFromUser(result.user) })
  },
  changePassword: async ({ currentPassword, newPassword }) => {
    const response = await fetch('/api/auth/password', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(result.error || 'password_change_failed')
  },
  logout: async () => {
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) throw new Error('logout_failed')
    set({ isAuthenticated: false, authStatus: 'ready', authError: '', googleCredential: '', profile: emptyProfile, points: 0, pointsSyncStatus: 'idle', streakCelebration: 0, realtimeStatus: 'idle' })
  },
  addPoints: (points, reward) => {
    const expectedPoints = reward?.type === 'lesson' ? 100
      : reward?.type === 'study' ? 0
        : Math.round((Number(reward?.percent) || 0) * 10)
    if (points !== expectedPoints) {
      console.error('[leaderboard] Reward amount did not match the reward type.')
      set({ pointsSyncStatus: 'error' })
      return Promise.resolve()
    }
    const userId = get().profile.userId
    set({ pointsSyncStatus: 'syncing' })
    return fetch('/api/auth/rewards', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(reward),
    }).then(async (response) => {
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'points_sync_failed')
      if (get().profile.userId !== userId) return
      const newStreak = Number(result.streak) || 0
      if (newStreak > (Number(get().profile.streak) || 0)) notifyStreak(newStreak)
      set((state) => {
        return {
          points: Math.max(state.points, Number(result.xp) || 0),
          profile: {
            ...state.profile,
            streak: newStreak,
            lastStudyDate: dateKey(result.lastStudyDate) || state.profile.lastStudyDate,
          },
          streakCelebration: state.streakCelebration + (newStreak > (Number(state.profile.streak) || 0) ? 1 : 0),
          pointsSyncStatus: 'synced',
        }
      })
    }).catch((error) => {
      console.error('[leaderboard] XP reward was not saved:', error.message)
      if (get().profile.userId === userId) set({ pointsSyncStatus: 'error' })
    })
  },
  toggleNotifications: () => set((state) => ({ notifications: !state.notifications })),
}), {
  name: 'ncp-user',
  version: 5,
  partialize: (state) => ({ notifications: state.notifications }),
  merge: (persisted, current) => ({
    ...current,
    notifications: persisted?.notifications ?? current.notifications,
    isAuthenticated: false,
    authStatus: 'checking',
    authError: '',
    googleCredential: '',
  }),
}))

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { notifyStreak } from '../utils/rewardNotifications'

const emptyProfile = { name: '', email: '', displayName: '', photoURL: '', googleId: '', userId: '', authProvider: 'local', grade: '', targetGrade: 'A', telegram: '', city: '', examDate: '', premiumUntil: '', access: null, firstName: '', lastName: '', prepReason: '', prepReasonNote: '', learnerStage: '', focusSubjects: [], platformGoals: [], referralSource: '', role: 'student', nickname: '', publicName: '' }

const LIVE_FIELDS = ['name', 'displayName', 'email', 'photoURL', 'userId', 'authProvider', 'targetGrade', 'telegram', 'firstName', 'lastName', 'role', 'streak', 'lastStudyDate']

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
    access: user.access || null,
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    prepReason: user.prepReason || '',
    prepReasonNote: user.prepReasonNote || '',
    learnerStage: user.learnerStage || '',
    focusSubjects: Array.isArray(user.focusSubjects) ? user.focusSubjects : [],
    platformGoals: Array.isArray(user.platformGoals) ? user.platformGoals : [],
    referralSource: user.referralSource || '',
    role: user.role || 'student',
    nickname: user.nickname || '',
    publicName: user.publicName || '',
    streak: Number(user.streak) || 0,
    lastStudyDate: dateKey(user.lastStudyDate),
  }
}

export const useUserStore = create(persist((set, get) => {
  // Sessiya serverda tugagan bo'lsa (401 + 'unauthenticated'), foydalanuvchini chiqaramiz va kirish
  // sahifasida "sessiya tugadi" deb ko'rsatamiz. Aks holda XP yoki profil o'zgarishi jimgina yo'qoladi.
  // Eslatma: parol almashtirishdagi 401 'invalid_current_password' — bu sessiya emas, shuning uchun kod tekshiriladi.
  const signOutIfSessionEnded = (response, result) => {
    if (response.status === 401 && result?.error === 'unauthenticated' && get().isAuthenticated) {
      get().setUnauthenticated('errSessionExpired')
      return true
    }
    return false
  }
  return {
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
  // Realtime qatorida faqat ba'zi maydonlar bor (sealProfileQuery): qolganlari — tarif, imtihon sanasi, nik — saqlanib qoladi.
  setProfileFromUser: (user) => set((state) => {
    const next = profileFromUser(user)
    const live = Object.fromEntries(LIVE_FIELDS.map(key => [key, next[key]]))
    return { profile: { ...state.profile, ...live }, points: Number(user.points ?? user.xp) || 0 }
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
  // Faqat berilgan maydonlar yuboriladi (masalan { city } yoki { focusSubjects }).
  updateProfile: async (fields) => {
    const allowed = ['name', 'nickname', 'telegram', 'targetGrade', 'city', 'examDate', 'learnerStage', 'focusSubjects', 'prepReason', 'prepReasonNote', 'platformGoals', 'referralSource']
    const payload = Object.fromEntries(allowed.filter(key => fields[key] !== undefined).map(key => [key, fields[key]]))
    const response = await fetch('/api/auth/profile', {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    })
    const result = await response.json().catch(() => ({}))
    signOutIfSessionEnded(response, result)
    if (!response.ok) throw new Error(result.error || 'profile_update_failed')
    set({ profile: profileFromUser(result.user) })
  },
  // Server'dagi joriy holatni qayta oladi (masalan admin obunani tasdiqlagandan keyin).
  refreshUser: async () => {
    const response = await fetch('/api/auth/me', { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' })
    const result = await response.json().catch(() => ({}))
    if (signOutIfSessionEnded(response, result) || !response.ok) return
    const { user } = result
    if (user) set({ profile: profileFromUser(user), points: Number(user.points ?? user.xp) || 0 })
  },
  setAvatar: async (dataUrl) => {
    const response = await fetch('/api/auth/avatar', {
      method: dataUrl ? 'PUT' : 'DELETE',
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(dataUrl ? { 'Content-Type': 'application/json' } : {}) },
      ...(dataUrl ? { body: JSON.stringify({ image: dataUrl }) } : {}),
    })
    const result = await response.json().catch(() => ({}))
    signOutIfSessionEnded(response, result)
    if (!response.ok) throw new Error(result.error || 'avatar_failed')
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
    signOutIfSessionEnded(response, result)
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
  // Test natijasi (server javobi) bo'yicha XP va streak — yagona manba server.
  applyServerReward: (result) => set((state) => {
    const streak = Number(result?.streak)
    if (Number.isFinite(streak) && streak > (Number(state.profile.streak) || 0)) notifyStreak(streak)
    return {
      points: Number.isFinite(Number(result?.xp)) && result?.xp !== null ? Number(result.xp) : state.points,
      profile: Number.isFinite(streak) && result?.streak !== null ? { ...state.profile, streak, lastStudyDate: dateKey(result.lastStudyDate) || state.profile.lastStudyDate } : state.profile,
    }
  }),
  addPoints: (points, reward) => {
    // Dars va o'qish XP bermaydi (XP faqat server baholagan to'g'ri javoblar uchun).
    const expectedPoints = reward?.type === 'lesson' || reward?.type === 'study' ? 0 : null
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
      if (signOutIfSessionEnded(response, result)) return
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
}}, {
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

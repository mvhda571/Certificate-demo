import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useUserStore } from './useUserStore'
import { notifyLessonXp } from '../utils/rewardNotifications'

export const useLearningStore = create(persist((set) => ({
  completed: {},
  completedCourses: {},
  completeLesson: (subjectId, lessonId, lessonTitle) => set((state) => {
    const key = `${subjectId}:${lessonId}`
    if (state.completed[key]) {
      void useUserStore.getState().addPoints(0, { type: 'study' })
      return state
    }
    void useUserStore.getState().addPoints(100, {
      type: 'lesson',
      eventId: `lesson:${subjectId}:${lessonId}`,
      subjectId,
      lessonId: String(lessonId),
      lessonTitle,
    })
    notifyLessonXp(100)
    return { completed: { ...state.completed, [key]: true } }
  }),
  completeCourse: (subjectId) => set((state) => ({ completedCourses: { ...state.completedCourses, [subjectId]: true } })),
}), { name: 'certificate-learning' }))

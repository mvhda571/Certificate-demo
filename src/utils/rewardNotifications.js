import i18n from 'i18next'
import { toast } from 'sonner'

const options = { duration: 3800 }

export const notifyStreak = (days) => {
  toast.success(i18n.t('ui.toast.streak', { days }), {
    ...options,
    id: 'daily-streak',
    description: i18n.t('ui.toast.streakText'),
  })
}

export const notifyTestReward = (percent, xp) => {
  // Past natijada kubok va tabrik so'zi yozilmaydi.
  const show = percent >= 50 ? toast.success : toast.message
  show(i18n.t(percent >= 50 ? 'ui.toast.reward' : 'ui.toast.rewardLow', { percent, xp }), {
    ...options,
    description: i18n.t('ui.toast.rewardText'),
  })
}

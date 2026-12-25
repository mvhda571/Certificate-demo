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
  toast.success(i18n.t('ui.toast.reward', { percent, xp }), {
    ...options,
    description: i18n.t('ui.toast.rewardText'),
  })
}

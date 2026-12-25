import i18n from 'i18next'
import { premiumErrorText } from './premium'

// Har bir xato matni o'quvchiga keyin nima qilishni aytadi (matnlar: locales, errors.api).
export const apiErrorText = (code) => i18n.exists(`errors.api.${code}`) ? i18n.t(`errors.api.${code}`) : premiumErrorText(code)

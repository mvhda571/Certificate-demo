import manifest from '../data/english/manifest.json'
import photos from '../data/english/photos.json'

export const ENGLISH_PATH = '/subjects/ingliz-tili'
export const ENGLISH_PASS = 70
export const SECTIONS = ['words', 'grammar', 'speaking', 'writing', 'reading', 'listening', 'test']
export const LEVELS = Object.keys(manifest)
// Matn ustidagi surat: public/english/photo/<daraja>-<unit>.webp va izohi photos.json da. Yangi surat shu ikki joyga qo'shiladi.
export const photoOf = (level, unit) => photos[`${level}-${unit}`] || ''
export const unitsOf = level => manifest[level] || []
// A1–A2 o'zbekcha tushuntirilgan, B1 dan boshlab kitob faqat inglizcha.
export const isEnglishOnly = level => level !== 'a1' && level !== 'a2'
export const unitUrl = (level, unit, section) => `${ENGLISH_PATH}/${level}/${unit}${section && section !== 'words' ? `?bolim=${section}` : ''}`

// 7 bo'limdan nechtasi tugagan (foiz). Test faqat o'tish balidan keyin sanaladi.
export const unitProgress = state => Math.round((SECTIONS.filter(section => (section === 'test' ? (state?.test || 0) >= ENGLISH_PASS : state?.done?.[section])).length / SECTIONS.length) * 100)

export const TUTOR_SUBJECTS = [
  // Platforma faqat Milliy sertifikatga tayyorlanadi — IELTS/SAT olib tashlangan.
  ['general', '💬'],
  ['mathematics', '📐'],
  ['language', '✍️'],
  ['literature', '📚'],
  ['history', '🏛️'],
  ['english', '🗣️'],
]

export const subjectEmoji = (subject) => TUTOR_SUBJECTS.find(([id]) => id === subject)?.[1] || '💬'

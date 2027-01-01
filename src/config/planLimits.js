// Tarif cheklovlari — yagona joy. Server ham, sahifalar va narx matnlari ham shu fayldan oladi.
export const PLAN_LIMITS = {
  freeLabOpens: 3, // erkin laboratoriya: har obuna davrida
  labOpens: 2, // boshqa har bir laboratoriya: har obuna davrida
  reentryMinutes: 30, // shu vaqt ichida qayta kirilsa, yangi urinish sanalmaydi
  // Standart va sinovda to'liq ochiq Pro darsliklar (kalitlar: src/data/konspekt/manifest.json).
  openProCourses: ['pro-matematika', 'pro-kimyo', 'pro-biologiya'],
}

/** Ingliz tili: A1 hamma kirgan o'quvchiga ochiq, qolgan darajalarda faqat 1-unit; hammasi Pro'da. */
export const ENGLISH_FREE_LEVEL = 'a1'
export const canOpenEnglishUnit = (access, level, unit) => Boolean(access.pro || level === ENGLISH_FREE_LEVEL || Number(unit) === 1)

/** Pro, admin va cheklovlardan oldin to'laganlar (joriy muddati tugaguncha) laboratoriyaga cheklovsiz kiradi. */
export const hasUnlimitedLabs = access => Boolean(access.pro || access.legacy)

/** Har Pro kursning 1-mavzusi hammaga (muddati tugaganga ham) ochiq. `topicId` berilmasa — butun kurs. */
export const canOpenProTopic = (access, courseKey, topicId) => Boolean(access.pro || Number(topicId) === 1
  || (access.active && PLAN_LIMITS.openProCourses.includes(courseKey)))

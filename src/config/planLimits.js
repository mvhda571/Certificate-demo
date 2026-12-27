// Tarif cheklovlari — yagona joy. Server ham, sahifalar va narx matnlari ham shu fayldan oladi.
export const PLAN_LIMITS = {
  freeLabOpens: 3, // erkin laboratoriya: har obuna davrida
  labOpens: 2, // boshqa har bir laboratoriya: har obuna davrida
  reentryMinutes: 30, // shu vaqt ichida qayta kirilsa, yangi urinish sanalmaydi
  // Standart va sinovda to'liq ochiq Pro darsliklar (kalitlar: src/data/konspekt/manifest.json).
  openProCourses: ['pro-matematika', 'pro-kimyo', 'pro-biologiya'],
}

/** Pro, admin va cheklovlardan oldin to'laganlar (joriy muddati tugaguncha) laboratoriyaga cheklovsiz kiradi. */
export const hasUnlimitedLabs = access => Boolean(access.pro || access.legacy)

/** Oldin to'laganlarda har kursning 1-mavzusi ham avvalgidek ochiq qoladi. `topicId` berilmasa — butun kurs. */
export const canOpenProTopic = (access, courseKey, topicId) => Boolean(access.active && (access.pro
  || PLAN_LIMITS.openProCourses.includes(courseKey) || (access.legacy && Number(topicId) === 1)))

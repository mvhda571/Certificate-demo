import historyPdfNotes from './historyPdfNotes.json'

// Darslik PDF'i asosidagi eski tarix darslari (faqat konspekt: avtomatik yasalgan testlar noto'g'ri bo'lgani uchun olib tashlandi). 6–11-sinflar konspekt kurslariga o'tgan (./konspekt), bu yerda faqat 5-sinf qoldi.
const grades = {
  5: { period: 'Tarixdan hikoyalar', count: 52 },
}

const buildGrades = (notes = {}, period) => Object.fromEntries(Object.entries(grades).map(([grade, data]) => {
  const lessons = historyPdfNotes[grade].map((item, index) => ({ ...item, ...notes[grade]?.[index], id: index + 1, pages: item.pages || index + 1 }))
  return [grade, {
    ...data, period: period || data.period, grade: Number(grade), pdf: `/textbooks/tarix-${grade}.pdf`, lessons,
  }]
}))

export const historyGrades = buildGrades()

// Tarjimalar katta bo'lgani uchun faqat kerakli til tanlanganda yuklanadi.
const translations = {
  ru: () => import('./historyPdfNotes.ru.json').then(module => buildGrades(module.default, 'Рассказы из истории')),
  en: () => import('./historyPdfNotes.en.json').then(module => buildGrades(module.default, 'Stories from History')),
}

export const loadHistoryGrades = async lang => (translations[lang] ? translations[lang]() : historyGrades)

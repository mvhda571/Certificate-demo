import historyPdfNotes from './historyPdfNotes.json'

// Darslik PDF'i asosidagi eski tarix darslari (faqat konspekt: avtomatik yasalgan testlar noto'g'ri bo'lgani uchun olib tashlandi). 6–11-sinflar konspekt kurslariga o'tgan (./konspekt), bu yerda faqat 5-sinf qoldi.
const grades = {
  5: { period: 'Tarixdan hikoyalar', count: 52 },
}

export const historyGrades = Object.fromEntries(Object.entries(grades).map(([grade, data]) => {
  const lessons = historyPdfNotes[grade].map((item, index) => ({ ...item, id: index + 1, pages: item.pages || index + 1 }))
  return [grade, {
    ...data, grade: Number(grade), pdf: `/textbooks/tarix-${grade}.pdf`, lessons,
  }]
}))

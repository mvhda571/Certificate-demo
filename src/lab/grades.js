// Katalogdagi 21 va 22 — universitetning 1- va 2-kursi, qolganlari maktab sinfi.
export const gradeLabel = (t, grade) => (grade > 20 ? t('lab.courseHeading', { n: grade - 20 }) : t('lab.gradeHeading', { grade }))

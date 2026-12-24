// Katalogdagi 21 — maktab dasturidan chuqurroq tajribalar, qolganlari maktab sinfi.
export const gradeLabel = (t, grade) => (grade > 20 ? t('lab.courseHeading') : t('lab.gradeHeading', { grade }))

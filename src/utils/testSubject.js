// Test id prefiksi bo'yicha fan (xatolar daftari uchun).
const SUBJECTS = [['matematika', 'matematika'], ['math', 'matematika'], ['algebra', 'matematika'], ['geometriya', 'matematika'], ['ona-tili', 'ona-tili'], ['adabiyot', 'adabiyot'], ['tarix', 'tarix'], ['fizika', 'fizika'], ['biologiya', 'biologiya'], ['kimyo', 'kimyo']]

// Mock testlar id'si `mock-matematika-8001710` ko'rinishida keladi.
export const subjectOf = testId => SUBJECTS.find(([prefix]) => String(testId || '').replace(/^mock-/, '').startsWith(prefix))?.[1] || 'other'

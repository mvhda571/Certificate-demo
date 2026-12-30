// Test id prefiksi bo'yicha fan (xatolar daftari uchun).
const SUBJECTS = [['matematika', 'matematika'], ['math', 'matematika'], ['algebra', 'matematika'], ['geometriya', 'matematika'], ['ona-tili', 'ona-tili'], ['adabiyot', 'adabiyot'], ['tarix', 'tarix'], ['fizika', 'fizika'], ['biologiya', 'biologiya'], ['kimyo', 'kimyo'], ['huquq', 'huquq'], ...['konstitutsiya', 'fuqarolik', 'jinoyat', 'mamuriy', 'mehnat', 'oila', 'diplomat', 'xalqaro', 'ozbekiston-diplomatiyasi'].map(track => [track, 'huquq'])]

// Mock testlar id'si `mock-matematika-8001710` ko'rinishida, Pro kurslar `pro-kimyo` ko'rinishida keladi.
export const subjectOf = testId => SUBJECTS.find(([prefix]) => String(testId || '').replace(/^(mock|pro)-/, '').startsWith(prefix))?.[1] || 'other'

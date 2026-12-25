// Ona tili va adabiyot essesining rasmiy baholash mezoni: 12 mezon, har biri 0–2 ball (0,5 qadam), jami 24.
// Manba: Bilimni baholash agentligi, uzbmb.uz/upload/file/pdf/milliytest/onatili_check.pdf
// Esse tekshiruvi (server/tutor/essay.mjs) ham, AI Tutor ham mezonlarni faqat shu yerdan oladi.
export const LEVELS = [2, 1.5, 1, 0.5, 0];
export const ESSAY_MAX = 24;
export const ESSAY_REJECTED_POINTS = 2;

// levels — AI daraja tanlaydigan mezon (2 → 0 tartibida); kind — xatolar soni bo'yicha server hisoblaydigan mezon.
export const ESSAY_CRITERIA = [
  { id: 1, name: 'Publitsistik uslub', levels: ['fully publicistic style', 'publicistic, with departures in places', 'only partly publicistic', 'fully artistic (badiiy) style', 'fully colloquial (so‘zlashuv) style'] },
  { id: 2, name: 'Vaziyatning yoritilishi', levels: ['both viewpoints AND the student’s own view are fully covered', 'both viewpoints covered, the student’s own view is missing', 'one viewpoint fully covered', 'only one viewpoint, only partly covered', 'neither viewpoint covered'] },
  { id: 3, name: 'Dalillash', levels: ['both viewpoints supported with evidence', 'only one viewpoint supported with evidence', 'both supported, but some evidence does not fit the situation', 'evidence is present for both, but it does not fit the situation', 'neither viewpoint supported'] },
  { id: 4, name: 'Kirish, asosiy qism va xulosa', levels: ['all three parts fully covered', 'only two parts fully covered', 'two parts covered superficially', 'only one part fully covered', 'only one part, superficially'] },
  { id: 5, name: 'Mantiqiy qurilish va xatboshilar', kind: 'logic', counts: 'errors in text or sentence structure, or in dividing into paragraphs' },
  { id: 6, name: 'Izchillik, fikr takrorlanmasligi', kind: 'repeat', counts: 'places where an idea is repeated' },
  { id: 7, name: 'Imlo', kind: 'spelling', counts: 'spelling errors' },
  { id: 8, name: 'Tinish belgilari', kind: 'punctuation', counts: 'punctuation errors' },
  { id: 9, name: 'Qo‘shimchalarni qo‘llash', kind: 'affix', counts: 'wrongly used affixes' },
  { id: 10, name: 'So‘z qo‘llash', kind: 'word', counts: 'wrong word, needless word repetition, redundant word, omitted word, wrong conjunction or parenthetical' },
  { id: 11, name: 'Lug‘at boyligi', levels: ['varied vocabulary; expressive means and set phrases used effectively', 'no real variety; such means used only in some places', 'varied, but some uses are inappropriate', 'no variety; such means often used inappropriately', 'no variety; such means not used at all'] },
  { id: 12, name: 'Sheva, vulgar, varvarizm va parazit so‘zlar', kind: 'foreign', counts: 'dialect words, vulgarisms, barbarisms, parasite words' },
];

// Rasmiy jadval: 0 xato — 2; 1–2 — 1,5; 3–4 — 1; 5–6 — 0,5; 7 va undan ko'p — 0.
export const pointsForErrors = (count) => LEVELS[Math.min(4, Math.ceil(count / 2))];

const criterionLine = (item) => `${item.id}. ${item.name}: ${item.levels
  ? LEVELS.map((points, i) => `${points} = ${item.levels[i]}`).join('; ')
  : `count ${item.counts}: 0 → 2; 1-2 → 1.5; 3-4 → 1; 5-6 → 0.5; 7 or more → 0${item.id === 5 ? ' (also 0 if there are no paragraphs at all)' : ''}`}.`;
export const rubricText = (filter = () => true) => ESSAY_CRITERIA.filter(filter).map(criterionLine).join('\n');

// Milliy sertifikat formatlari. Manbalar va aniqlik darajasi: docs/milliy-sertifikat-reja.md
// (matematika, kimyo, biologiya, tarix, huquq — rasmiy spetsifikatsiya; ona tili — rasmiy namuna; fizika — ikkilamchi sharhlar).
// Mock imtihon ham, AI Tutor'ning "tasdiqlangan faktlari" ham shu yerdan oladi.
const CLOSED = 'tasks 1-32 closed single-answer (4 options), 33-35 matching (shared options A-F)';
const AB = `${CLOSED}, 36-45 open short-answer with parts a and b`;
const SCIENCE = `${CLOSED}, 36-40 short written answer (tests: 100 minutes), 41-43 written work (80 minutes)`;
const title = (name) => `${name} · Milliy sertifikat formati`;
// Kimyo va biologiya imtihoni ikki qism: testlar va yozma ish, har birining o'z vaqti bor. `to` — qismning oxirgi topshirig'i.
const SCIENCE_PARTS = [{ to: 40, minutes: 100 }, { to: 43, minutes: 80 }];
export const MOCK_FORMATS = {
  matematika: { title: title('Matematika'), total: 45, minutes: 150, split: AB },
  fizika: { title: title('Fizika'), total: 45, minutes: 150, split: AB },
  kimyo: { title: title('Kimyo'), total: 43, minutes: 180, split: SCIENCE, parts: SCIENCE_PARTS },
  biologiya: { title: title('Biologiya'), total: 43, minutes: 180, split: SCIENCE, parts: SCIENCE_PARTS },
  tarix: { title: title('Tarix'), total: 45, minutes: 90, split: AB },
  'ona-tili': { title: title('Ona tili va adabiyot'), total: 45, minutes: 180, split: `${CLOSED}, 36-39 open short-answer, 40-44 open short-answer with parts a and b, 45 essay` },
  huquq: { title: title('Huquq'), total: 45, minutes: 90, split: 'tasks 1-32 closed single-answer (4 options), 33-35 situational closed single-answer (4 options, no matching), 36-45 open with one short answer; no essay' },
};

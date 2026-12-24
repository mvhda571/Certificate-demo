// Milliy sertifikat formatlari. Manbalar va aniqlik darajasi: docs/milliy-sertifikat-reja.md
// (matematika, kimyo, biologiya — rasmiy spetsifikatsiya; fizika, tarix, ona tili — ikkilamchi sharhlar).
// Mock imtihon ham, AI Tutor'ning "tasdiqlangan faktlari" ham shu yerdan oladi.
const CLOSED = 'tasks 1-32 closed single-answer (4 options), 33-35 matching (shared options A-F)';
const AB = `${CLOSED}, 36-45 open short-answer with parts a and b`;
const SCIENCE = `${CLOSED}, 36-40 short written answer (tests: 100 minutes), 41-43 written work (80 minutes)`;
const title = (name) => `${name} · Milliy sertifikat formati`;
export const MOCK_FORMATS = {
  matematika: { title: title('Matematika'), total: 45, minutes: 150, split: AB },
  fizika: { title: title('Fizika'), total: 45, minutes: 150, split: AB },
  kimyo: { title: title('Kimyo'), total: 43, minutes: 180, split: SCIENCE },
  biologiya: { title: title('Biologiya'), total: 43, minutes: 180, split: SCIENCE },
  tarix: { title: title('Tarix'), total: 45, minutes: 90, split: AB },
  'ona-tili': { title: title('Ona tili va adabiyot'), total: 45, minutes: 180, split: `${CLOSED}, 36-44 open short-answer with parts a and b, 45 essay` },
};
// DTM kirish imtihoni variantlari — boshqa imtihon, milliy sertifikat bilan aralashtirilmaydi.
export const DTM_FORMAT = { title: 'Matematika · DTM (kirish imtihoni) variantlari', total: 40, minutes: 90 };

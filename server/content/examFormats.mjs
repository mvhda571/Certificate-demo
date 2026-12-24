// Matematika: rasmiy spetsifikatsiya (uzbmb.uz/upload/file/pdf/mtt/Matematika.pdf) va rasmiy namunaviy test
// (uzbmb.uz/upload/file/pdf/milliytest/matem.pdf) bo'yicha, 2026-12-24 da tekshirilgan.
// Tarix: jami son va vaqt egasidan; turlar bo'yicha taqsimot infoedu.uz sharhidan (rasmiy PDF hali o'qilmagan), shuning uchun `split` yozilmagan.
// Mock imtihon ham, AI Tutor'ning "tasdiqlangan faktlari" ham shu yerdan oladi.
export const MOCK_FORMATS = {
  matematika: {
    title: 'Matematika · Milliy sertifikat formati', total: 45, minutes: 150,
    split: 'tasks 1-32 closed single-answer (4 options), 33-35 matching (shared options A-F), 36-45 open short-answer with parts a and b',
  },
  tarix: { title: 'Tarix · Milliy sertifikat formati', total: 45, minutes: 90 },
};
// DTM kirish imtihoni variantlari — boshqa imtihon, milliy sertifikat bilan aralashtirilmaydi.
export const DTM_FORMAT = { title: 'Matematika · DTM (kirish imtihoni) variantlari', total: 40, minutes: 90 };

// Esse tekshiruvini haqiqiy AI bilan sinash: npm run essay:eval [-- --file=esselar.json]
// Fayl: [{ "task": "vaziyat matni", "essay": "esse", "teacher": 17.5 }] — teacher ustoz qo'ygan ball (24 dan).
// Faylsiz ishga tushirilsa, ataylab qo'yilgan 5 ta xatosi bor namuna tekshiriladi. .env dagi GROQ_API_KEY kerak.
import { readFileSync } from 'node:fs';
import { checkEssay } from '../server/tutor/essay.mjs';

try {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^(GROQ_[A-Z_]+)=(.*)$/);
    if (match && match[2].trim() && process.env[match[1]] === undefined) process.env[match[1]] = match[2].trim();
  }
} catch { /* .env yo'q */ }
if (!process.env.GROQ_API_KEY) { console.error('GROQ_API_KEY topilmadi (.env)'); process.exit(1); }

const SAMPLE = {
  task: 'Ayrim ota-onalar maktabda telefondan foydalanishni butunlay taqiqlash kerak, chunki u darsga xalaqit beradi, deb hisoblaydi. Boshqalar esa telefon zamonaviy o‘quv vositasi, uni taqiqlash emas, to‘g‘ri foydalanishga o‘rgatish kerak, deydi. Siz qanday fikrdasiz?',
  essay: `Bugungi kunda telefon har birimizning hayotimizdan mustahkam joy oldi. Uning maktabdagi o‘rni esa hammon bahslarga sabab bo‘lmoqda.

Bir tomondan, telefon o‘quvchining diqqatini bo‘ladi. Masalan, dars payti kelgan bitta xabar butun sinfni chalg‘itishi mumkin. Shu sababli ko‘plab ota-onalar uni taqiqlashni haqli ravishda talab qiladilar.

Ikkinchi tomondan telefon bilim olish vositasidir. Undagi lug‘at, elektron kitob va video darslar mavzuni tushunishga yordam beradi. Mening sinfdoshim ingliz tilini aynan telefondagi dasturlar yordamida organdi.

Menimcha telefonni butunlay taqiqlash to‘g‘ri emas. Undan faqat o‘qituvchi ruxsati bilan, aniq vazifa uchun foydalanish kerak. Shunda bola ham intizomni, ham texnologiyadan oqilona foydalanishni o‘rganadi.

Xulosa qilib aytganda, muammo telefonda emas, undan foydalanish madaniyatida. Maktab va ota-ona birgalikda qoida belgilasa telefon dushman emas, yordamchiga aylanadi.`,
  // hammon → hamon; organdi → o'rgandi; "Ikkinchi tomondan", "Menimcha" va "belgilasa" dan keyin vergul.
  planted: ['hammon', 'organdi', 'Ikkinchi tomondan', 'Menimcha', 'belgilasa'],
};

const file = process.argv.find((arg) => arg.startsWith('--file='))?.slice(7);
const list = file ? JSON.parse(readFileSync(file, 'utf8')) : [SAMPLE];
const gaps = [];
for (const [i, item] of list.entries()) {
  if (i) await new Promise((done) => setTimeout(done, 65000)); // bepul tarif: daqiqasiga 8000 token
  try {
    const check = await checkEssay(item);
    console.log(`\n#${i + 1} AI: ${check.points}/24${item.teacher === undefined ? '' : `, ustoz: ${item.teacher}/24`} (${check.status})`);
    for (const row of check.criteria || []) console.log(`  ${row.id}. ${row.name}: ${row.points}${row.comment ? ` — ${row.comment}` : ''}`);
    for (const error of check.errors || []) console.log(`  ✗ [${error.kind}] ${error.quote} → ${error.fix} (${error.why})`);
    if (item.teacher !== undefined) gaps.push(Math.abs(check.points - item.teacher));
    if (item.planted) {
      const found = item.planted.filter((word) => check.errors?.some((error) => error.quote.includes(word)));
      console.log(`  Ataylab qo'yilgan xatolar: ${found.length}/${item.planted.length} topildi; ortiqcha da'vo: ${(check.errors || []).filter((error) => !item.planted.some((word) => error.quote.includes(word))).length}`);
    }
  } catch (error) { console.log(`#${i + 1} xato: ${error.message}`); }
}
if (gaps.length) console.log(`\nUstoz balidan o'rtacha farq: ${(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(1)} ball`);

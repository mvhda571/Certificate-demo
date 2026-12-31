// Ilovadan tashqaridagi oddiy HTML sahifalar: /privacy, /terms, /oferta va qidiruv tizimlari uchun namuna savollar
// (/savollar, /savollar/<fan>, /savollar/<kurs>), imtihon haqida sahifalar (/milliy-sertifikat, /milliy-sertifikat/<fan>) va 404.html. Vite build'dan keyin dist/ ga yoziladi, sitemap.xml ham shu yerda tuziladi.
// Ochiq beriladigan savollar: fan bo'yicha landing demosidagi 5 ta savol va har kursning faqat 1-mavzusidan 3–5 ta savol.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import katex from 'katex';
import { LEGAL_LASTMOD, LEGAL_UPDATED, REFUND_HOURS, REFUND_REPLY_DAYS, SELLER } from '../src/config/legal.js';
import { PLAN_LIMITS } from '../src/config/planLimits.js';
import { konspektCourses, isPro } from '../src/data/konspekt/index.js';
import { MOCK_FORMATS } from '../server/content/examFormats.mjs';
import { demoQuestions, DEMO_SUBJECTS } from '../server/content/demo.mjs';
import { loadCourse } from '../server/content/lessons.mjs';
import { GRADE_THRESHOLDS } from '../src/utils/examResult.js';
import { formatNumber } from '../src/utils/format.js';
import { planOffers, premiumDays } from '../server/platform/payments.mjs';

const SITE = 'https://certificate-academy.uz';
// Sitemap lastmod: bosh sahifa va ochiq sahifalar matni o'zgarganda yangilanadi (build sanasi emas, Google yolg'on sanaga ishonmaydi).
const PAGES_LASTMOD = '2026-12-31';
const PER_TOPIC = 5;
const MIN_PER_TOPIC = 3;
const LETTERS = 'ABCDEF';
const NAMES = { matematika: 'Matematika', 'ona-tili': 'Ona tili va adabiyot', tarix: 'Tarix', fizika: 'Fizika', kimyo: 'Kimyo', biologiya: 'Biologiya', huquq: 'Huquq' };
const ADMIN = '<a href="https://t.me/Certificate_academy_admin">@Certificate_academy_admin</a>';
const EMAIL = '<a href="mailto:certificate.academy.uz@gmail.com">certificate.academy.uz@gmail.com</a>';

const esc = (value) => String(value ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// MathText.jsx dagi qoida bilan bir xil; MathML chiqariladi, shuning uchun qo'shimcha CSS va shrift kerak emas.
const MATH = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?=\S)[^$\n]*?\S\$|\$[^\s$]\$)/g;
export const richText = (value) => String(value ?? '').split(MATH).map((part, i) => {
  if (i % 2 === 0) return esc(part).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  const cut = part.startsWith('$') && !part.startsWith('$$') ? 1 : 2;
  return katex.renderToString(part.slice(cut, -cut), { output: 'mathml', throwOnError: false, strict: 'ignore' });
}).join('');
const plain = (value) => String(value ?? '').replace(/[$*\\]/g, '').replace(/\s+/g, ' ').trim();

const CSS = `:root{color-scheme:light dark;--bg:#f8fafc;--card:#fff;--text:#0f172a;--dim:#526077;--line:#e2e8f0;--accent:#047857}
@media(prefers-color-scheme:dark){:root{--bg:#020617;--card:#0f172a;--text:#f1f5f9;--dim:#a3b1c6;--line:#263449;--accent:#34d399}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:17px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-wrap:break-word}
header,main,footer{max-width:760px;margin:0 auto;padding:20px}header{display:flex;justify-content:space-between;align-items:center;gap:16px}
a{color:var(--accent)}header{font-size:.88rem}header nav{white-space:nowrap}header a{font-weight:700;text-decoration:none}h1{font-size:clamp(1.7rem,6vw,2.4rem);line-height:1.2;margin:.4em 0}h2{font-size:1.25rem;margin:2em 0 .5em}
.dim{color:var(--dim);font-size:.93rem}ol.q{list-style:none;padding:0}ol.q>li{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px;margin:14px 0}
ol.q ol{list-style:upper-alpha;padding-left:1.6em}summary{cursor:pointer;font-weight:700;color:var(--accent);padding:6px 0}math{max-width:100%;overflow-x:auto;overflow-y:hidden}
.btn{display:inline-block;background:#047857;color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:13px 22px;margin:10px 0}ul.links{padding:0;list-style:none}ul.links li{border-bottom:1px solid var(--line)}ul.links a{display:block;padding:12px 0}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--line)}
footer{color:var(--dim);font-size:.9rem;border-top:1px solid var(--line);margin-top:40px}footer a{margin-right:16px;display:inline-block;padding:4px 0}`;

// `crumbs` — [nom, manzil] ro'yxati (bosh sahifasiz). `path` yo'q bo'lsa sahifa qidiruvga berilmaydi (404).
function page({ path, title, description, body, crumbs }) {
  const url = `${SITE}${path}`;
  const breadcrumbs = crumbs ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Bosh sahifa', '/'], ...crumbs].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${item}` })) }).replace(/</g, '\\u003c')}</script>\n` : '';
  return `<!doctype html>
<html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">${path ? `<link rel="canonical" href="${url}">` : '<meta name="robots" content="noindex">'}
<link rel="icon" type="image/png" href="/certificate-favicon.png">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">${path ? `<meta property="og:url" content="${url}">` : ''}<meta property="og:image" content="${SITE}/og-image.png?v=2">
${breadcrumbs}<style>${CSS}</style></head><body>
<header><a href="/">Certificate Academy</a><nav><a href="/milliy-sertifikat">Milliy sertifikat</a> · <a href="/savollar">Savollar</a></nav></header>
<main>${body}</main>
<footer><a href="/oferta">Ommaviy oferta</a><a href="/terms">Foydalanish shartlari</a><a href="/privacy">Maxfiylik siyosati</a><a href="/">Bosh sahifa</a></footer>
</body></html>
`;
}

const p = (...items) => items.map((item) => `<p>${item}</p>`).join('');
const ul = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
const legal = (path, title, description, sections) => page({
  path, title: `${title} | Certificate Academy`, description,
  body: `<h1>${title}</h1><p class="dim">Oxirgi yangilanish: ${LEGAL_UPDATED}</p>${sections.map(([heading, html]) => `<h2>${heading}</h2>${html}`).join('')}`,
});
const requisites = SELLER.name
  ? p(`Sotuvchi: ${esc(SELLER.name)}${SELLER.inn ? `, STIR ${esc(SELLER.inn)}` : ''}${SELLER.address ? `, ${esc(SELLER.address)}` : ''}.`)
  : '';
const contact = `${requisites}${p(`Telegram: ${ADMIN}. Email: ${EMAIL}.`)}`;

export function legalPages() {
  const [standard, pro] = planOffers();
  const som = (offer) => `${formatNumber(offer.priceSom)} so‘m`;
  return {
    '/privacy': legal('/privacy', 'Maxfiylik siyosati', 'Certificate Academy qanday ma’lumot yig‘adi, nima uchun ishlatadi va uni qanday o‘chirish mumkin.', [
      ['Qanday ma’lumot yig‘amiz', ul([
        'Ro‘yxatdan o‘tishda: ism, familiya, email. Google bilan kirilsa, Google bergan ism, email va profil rasmi. Parol faqat shifrlangan (xesh) holda saqlanadi.',
        'O‘zingiz yozsangiz: sinf yoki bosqich, tanlangan fanlar, maqsad, imtihon sanasi, shahar, Telegram nomi, reyting niki, profil rasmi.',
        'O‘qish jarayonida: test javoblari va natijalari, xatolar, yakunlangan darslar, kartochkalar, XP va streak.',
        'To‘lovda: siz yuklagan chek rasmi va tanlangan tarif. Karta raqamingiz, muddati va CVV kodini so‘ramaymiz.',
        'AI Tutor’da: savolingiz, yuborgan rasm va ovoz yozuvi.',
        'Xatolarni topish uchun: ochilgan sahifa manzili va texnik xato matni.',
      ])],
      ['Nima uchun ishlatamiz', p('Darslar va testlarni ko‘rsatish, natijani saqlash, obunani yoqish, savolingizga javob berish va saytdagi xatolarni tuzatish uchun. Ma’lumotlaringizni sotmaymiz.')],
      ['Kimlarga uzatiladi', `${p('Sayt ishlashi uchun quyidagi xizmatlardan foydalanamiz, ularning serverlari O‘zbekistondan tashqarida bo‘lishi mumkin:')}${ul([
        'Netlify (sayt hostingi) va Neon (ma’lumotlar bazasi);',
        'Groq (AI Tutor savollari, rasmlari va ovozini qayta ishlash);',
        'Google (Google bilan kirish), Telegram (bot ulangan bo‘lsa), email yuborish xizmati (tasdiqlash kodi).',
      ])}${p('AI Tutor’ga shaxsiy ma’lumot (hujjat, telefon raqami, manzil) yozmang.')}`],
      ['Boshqalar nimani ko‘radi', p('Reytingda tizimga kirgan foydalanuvchilarga ism-familiya (kiritilmagan bo‘lsa nik), profil rasmi, XP va streak ko‘rinadi. Email va telefon ko‘rsatilmaydi.')],
      ['18 yoshga to‘lmaganlar', p('18 yoshga to‘lmagan o‘quvchi ota-onasi yoki qonuniy vakili roziligi bilan ro‘yxatdan o‘tadi. Ota-ona farzandining ma’lumotini ko‘rish, tuzatish yoki o‘chirishni so‘rashi mumkin.')],
      ['Ma’lumotni ko‘rish va o‘chirish', p(`Profil sahifasida ma’lumotlaringizni o‘zgartira olasiz. Akkauntni barcha natijalari bilan o‘chirish uchun ro‘yxatdan o‘tgan emailingizdan ${EMAIL} ga yozing.`)],
      ['Brauzerda saqlanadigan ma’lumot', p('Kirish holatini eslab qolish uchun cookie, tanlangan til, rang rejimi va offline darslar uchun brauzer xotirasi ishlatiladi. Reklama cookie’lari yo‘q.')],
      ['Aloqa', contact],
    ]),
    '/terms': legal('/terms', 'Foydalanish shartlari', 'Certificate Academy platformasidan foydalanish qoidalari.', [
      ['Platforma haqida', p('Certificate Academy milliy sertifikat imtihoniga tayyorlanish uchun konspekt, test, mock imtihon va AI Tutor beradi. Bu davlat sayti emas: rasmiy imtihonni Bilim va malakalarni baholash agentligi (<a href="https://uzbmb.uz">uzbmb.uz</a>) o‘tkazadi.')],
      ['Natija va prognoz', p('Mock imtihondagi daraja taxminiy. Rasmiy ball Rasch modeli bilan hisoblanadi, shuning uchun haqiqiy natija farq qilishi mumkin. Muayyan daraja yoki o‘qishga kirish kafolatlanmaydi.')],
      ['AI Tutor', p('AI Tutor xato qilishi mumkin. Muhim ma’lumotni darslik yoki rasmiy manbadan tekshiring. Xato javobni «Yomon javob» tugmasi bilan bildiring.')],
      ['Akkaunt', ul(['Bitta akkauntdan bitta o‘quvchi foydalanadi.', 'Parolni boshqalarga bermang.', '18 yoshga to‘lmagan o‘quvchi ota-onasi roziligi bilan ro‘yxatdan o‘tadi.'])],
      ['Mumkin emas', ul(['materiallarni ommaviy ko‘chirish, sotish yoki qayta nashr qilish;', 'test natijasi yoki XP’ni dastur yordamida soxtalashtirish;', 'saytning ishlashiga yoki boshqa foydalanuvchilarga zarar yetkazish.']) + p('Bu qoidalar buzilsa, akkaunt vaqtincha yoki butunlay yopilishi mumkin.')],
      ['Savoldagi xato', p('Savol yoki izohda xato topsangiz, savol ostidagi tugma orqali xabar bering, tekshirib tuzatamiz. Material sizning huquqingizni buzyapti deb hisoblasangiz, bizga yozing.')],
      ['Aloqa', contact],
    ]),
    '/oferta': legal('/oferta', 'Ommaviy oferta', `Certificate Academy tariflari, to‘lov tartibi va ${REFUND_HOURS} soatlik pul qaytarish qoidasi.`, [
      ['Nima taklif qilinadi', p('Ushbu oferta Certificate Academy saytidagi pullik obunaga tegishli. To‘lovni yuborgan foydalanuvchi oferta shartlarini qabul qilgan hisoblanadi.')],
      ['Tariflar', ul([`Bepul sinov: ro‘yxatdan o‘tgandan keyin 10 kun, karta kerak emas.`, `Standart: ${som(standard)}, ${premiumDays()} kun. Har laboratoriyaga ${PLAN_LIMITS.labOpens} marta, erkin laboratoriyaga ${PLAN_LIMITS.freeLabOpens} marta kirish va ${PLAN_LIMITS.openProCourses.length} ta Pro darslik.`, `Pro: ${som(pro)}, ${premiumDays()} kun. Standartdagi hamma narsa, cheklovsiz laboratoriya va barcha Pro darsliklar.`]) + p('Obuna avtomatik uzaymaydi va pul o‘z-o‘zidan yechilmaydi. Narx o‘zgarsa, to‘langan muddatga ta’sir qilmaydi.')],
      ['To‘lov va xizmatning yoqilishi', p('Foydalanuvchi Obuna sahifasida ko‘rsatilgan kartaga pul o‘tkazadi va chekni yuklaydi. Administrator chekni 24 soat ichida tekshiradi, tasdiqlangach obuna yoqiladi. Muddat tasdiqlangan vaqtdan boshlanadi; faol obuna uzaytirilsa, kunlar qo‘shiladi.')],
      ['Pulni qaytarish', ul([
        `To‘lovdan keyin ${REFUND_HOURS} soat (${REFUND_HOURS / 24} kun) ichida so‘ralsa, pul to‘liq qaytariladi. Sababini tushuntirish shart emas.`,
        `Chek tasdiqlanmasa, summa xato yoki ikki marta yuborilgan bo‘lsa, ortiqcha pul muddatdan qat’i nazar qaytariladi.`,
        `So‘rovga ${REFUND_REPLY_DAYS} ish kuni ichida javob beramiz va pulni to‘lov qilingan kartaga qaytaramiz. Qaytarilgach obuna yopiladi.`,
      ]) + p(`Qaytarish uchun ${ADMIN} ga ro‘yxatdan o‘tgan emailingiz va chekni yuboring.`)],
      ['18 yoshga to‘lmaganlar', p('18 yoshga to‘lmagan o‘quvchi uchun to‘lovni ota-onasi yoki qonuniy vakili qiladi yoki roziligini beradi.')],
      ['Nizolar', p('Kelishmovchiliklar avval yozishma orqali, kelishib bo‘lmasa, O‘zbekiston Respublikasi qonunchiligiga muvofiq hal qilinadi.')],
      ['Aloqa', contact],
    ]),
  };
}

const questionList = (questions) => `<ol class="q">${questions.map((q, i) => `<li><b>${i + 1}. ${richText(q.text)}</b><ol>${q.options.map((option) => `<li>${richText(option)}</li>`).join('')}</ol><details><summary>Javobni ko‘rish</summary><p><b>${LETTERS[q.answer]}.</b> ${richText(q.options[q.answer])}</p>${q.explanation ? `<p>${richText(q.explanation)}</p>` : ''}</details></li>`).join('')}</ol>`;
const CTA = '<p><a class="btn" href="/">10 kun bepul boshlash</a></p><p class="dim">Ro‘yxatdan o‘tgach to‘liq mock imtihon, mavzu testlari va xatolar tahlili ochiladi.</p>';

const subjectOfCourse = (entry) => ({ 'ona-tili': 'ona-tili', adabiyot: 'ona-tili' }[entry.subject] || entry.subject || 'tarix');

export function questionPages() {
  const pages = {};
  const topics = Object.fromEntries(DEMO_SUBJECTS.map((id) => [id, []]));
  for (const entry of Object.values(konspektCourses).filter((item) => !isPro(item))) {
    const subject = subjectOfCourse(entry);
    const topic = loadCourse(entry).topics[0];
    const questions = (topic?.quiz || []).slice(0, PER_TOPIC);
    if (!topics[subject] || questions.length < MIN_PER_TOPIC) continue;
    const path = `/savollar/${entry.key}`;
    const name = plain(topic.title);
    const course = `${entry.title}, ${entry.grade}-sinf`;
    topics[subject].push({ path, label: `${course}: ${name}`, grade: Number(entry.grade) });
    pages[path] = page({
      path, title: `${name}: test savollari, ${course}`, description: `${course} fanidan «${name}» mavzusi bo‘yicha ${questions.length} ta test savoli, javobi va izohi bilan.`,
      body: `<p class="dim"><a href="/savollar/${subject}">${NAMES[subject]}</a></p><h1>${esc(name)}: test savollari</h1><p>${esc(course)}. ${questions.length} ta savol, har birining javobi va izohi bor.</p>${questionList(questions)}${CTA}`,
    });
  }
  for (const subject of DEMO_SUBJECTS) {
    const { total, minutes } = MOCK_FORMATS[subject];
    const path = `/savollar/${subject}`;
    const list = topics[subject].sort((a, b) => a.grade - b.grade);
    pages[path] = page({
      path, title: `${NAMES[subject]} milliy sertifikat: namuna savollar va javoblar`, description: `${NAMES[subject]} fanidan milliy sertifikat formatidagi bepul namuna savollar, javobi va izohi bilan. Mock imtihon: ${total} topshiriq, ${minutes} daqiqa.`,
      body: `<h1>${NAMES[subject]}: milliy sertifikat namuna savollari</h1><p>Mock imtihonimizda ${total} topshiriq bor, vaqt ${minutes} daqiqa. Quyida 5 ta namuna savol.</p>${questionList(demoQuestions(subject))}<p><a href="/milliy-sertifikat/${subject}">${NAMES[subject]} imtihoni tuzilishi</a></p>${CTA}${list.length ? `<h2>Mavzular bo‘yicha savollar</h2><ul class="links">${list.map((item) => `<li><a href="${item.path}">${esc(item.label)}</a></li>`).join('')}</ul>` : ''}`,
    });
  }
  pages['/savollar'] = page({
    path: '/savollar', title: 'Milliy sertifikat namuna savollari: 7 fan, javoblari bilan', description: 'Matematika, ona tili va adabiyot, tarix, fizika, kimyo, biologiya va huquqdan milliy sertifikat formatidagi bepul namuna savollar.',
    body: `<h1>Milliy sertifikat namuna savollari</h1><p>Fanni tanlang. Savollar bepul, har birining javobi va izohi bor.</p><ul class="links">${DEMO_SUBJECTS.map((id) => `<li><a href="/savollar/${id}"><b>${NAMES[id]}</b></a></li>`).join('')}</ul>${CTA}`,
  });
  return pages;
}

// examFormats.mjs dagi inglizcha `split` matni o'zbekcha qatorlarga aylanadi: raqam faqat o'sha yerdan olinadi.
const TASK_KINDS = {
  'closed single-answer': (n) => `yopiq test, ${n} ta variantdan bitta to‘g‘ri javob`,
  'situational closed single-answer': (n) => `vaziyatli yopiq test, ${n} ta variantdan bitta to‘g‘ri javob`,
  matching: () => 'moslashtirish topshirig‘i',
  'open short-answer with parts a and b': () => 'ochiq topshiriq, a va b qismlariga qisqa javob yoziladi',
  'open short-answer': () => 'ochiq topshiriq, qisqa javob yoziladi',
  'open with one short answer': () => 'ochiq topshiriq, bitta qisqa javob yoziladi',
  'short written answer': () => 'qisqa javob yoziladigan topshiriq',
  'written work': () => 'yozma ish',
  essay: () => 'esse',
};
const TASK = new RegExp(`(\\d+)(?:-(\\d+))? (${Object.keys(TASK_KINDS).sort((a, b) => b.length - a.length).join('|')})(?: \\((\\d+) options)?`, 'g');
export const examStructure = ({ split }) => [...split.matchAll(TASK)].map(([, from, to, kind, options]) => ({ from: Number(from), to: Number(to || from), text: TASK_KINDS[kind](options) }));

const range = ({ from, to }) => (from === to ? `${from}-topshiriq` : `${from}–${to}-topshiriqlar`);
const OFFICIAL = '<a href="https://uzbmb.uz" rel="noopener">uzbmb.uz</a>';

export function examPages() {
  const HUB = '/milliy-sertifikat';
  const pages = {};
  for (const subject of DEMO_SUBJECTS) {
    const format = MOCK_FORMATS[subject];
    const name = NAMES[subject];
    const path = `${HUB}/${subject}`;
    const parts = format.parts?.map((part, i) => `${range({ from: (format.parts[i - 1]?.to || 0) + 1, to: part.to })} uchun ${part.minutes} daqiqa`);
    // Fizika bo'yicha rasmiy PDF o'qilmagan, tuzilma sharhlardan (docs/milliy-sertifikat-reja.md): o'quvchiga ochiq aytiladi.
    const source = subject === 'fizika' ? 'Fizika tuzilishi ochiq sharhlar asosida yozilgan, rasmiy hujjat bilan solishtirib oling' : 'Tuzilish o‘zgarishi mumkin, imtihondan oldin rasmiy hujjatni ko‘ring';
    pages[path] = page({
      path, crumbs: [['Milliy sertifikat', HUB], [name, path]],
      title: `${name} milliy sertifikat imtihoni: ${format.total} ta savol, ${format.minutes} daqiqa`,
      description: `${name} fanidan milliy sertifikat imtihoni qanday tuzilgan: ${format.total} ta topshiriq, ${format.minutes} daqiqa, savol turlari va namuna savollar javobi bilan.`,
      body: `<p class="dim"><a href="/">Bosh sahifa</a> › <a href="${HUB}">Milliy sertifikat</a> › ${name}</p><h1>${name}: milliy sertifikat imtihoni tuzilishi</h1>
<p>Imtihonda <b>${format.total} ta topshiriq</b> bor, vaqt <b>${format.minutes} daqiqa</b>.${parts ? ` Vaqt qismlarga bo‘lingan: ${parts.join(', ')}.` : ''}</p>
<h2>Savol turlari</h2>${ul(examStructure(format).map((row) => `<b>${range(row)}:</b> ${row.text}`))}<p class="dim">${source}: ${OFFICIAL}.</p>
<h2>Namuna savollar</h2>${questionList(demoQuestions(subject))}
<ul class="links"><li><a href="/savollar/${subject}">${name}: mavzular bo‘yicha savollar</a></li><li><a href="/savollar">Barcha fanlardan namuna savollar</a></li><li><a href="${HUB}">Boshqa fanlar imtihoni</a></li></ul>${CTA}`,
    });
  }
  const rows = DEMO_SUBJECTS.map((id) => `<tr><td><a href="${HUB}/${id}">${NAMES[id]}</a></td><td>${MOCK_FORMATS[id].total}</td><td>${MOCK_FORMATS[id].minutes} daqiqa</td></tr>`).join('');
  const levels = GRADE_THRESHOLDS.map(([level]) => level);
  pages[HUB] = page({
    path: HUB, crumbs: [['Milliy sertifikat', HUB]],
    title: 'Milliy sertifikat nima: imtihon tuzilishi, fanlar va darajalar', description: `Milliy sertifikat imtihoni haqida: ${DEMO_SUBJECTS.length} ta fan bo‘yicha savollar soni, vaqt, savol turlari va ${levels[0]} dan ${levels.at(-1)} gacha darajalar.`,
    body: `<p class="dim"><a href="/">Bosh sahifa</a> › Milliy sertifikat</p><h1>Milliy sertifikat: imtihon tuzilishi va darajalar</h1>
<h2>Milliy sertifikat nima</h2><p>Milliy sertifikat fanni qay darajada bilishingizni tasdiqlaydigan hujjat. Imtihonni Bilim va malakalarni baholash agentligi o‘tkazadi. Certificate Academy davlat sayti emas, imtihonga tayyorlanish platformasi. Ro‘yxatdan o‘tish tartibi va rasmiy e’lonlar: ${OFFICIAL}.</p>
<h2>Imtihon tuzilishi</h2><table><thead><tr><th>Fan</th><th>Topshiriq</th><th>Vaqt</th></tr></thead><tbody>${rows}</tbody></table><p>Yopiq testda tayyor variantdan javob tanlanadi, ochiq topshiriqda javobni o‘zingiz yozasiz. Har bir fanning savol turlari o‘z sahifasida.</p>
<h2>Darajalar</h2><p>Natijaga qarab ${levels.slice(0, -1).join(', ')} yoki ${levels.at(-1)} daraja beriladi: eng yuqorisi ${levels[0]}, eng pasti ${levels.at(-1)}. Natija undan past bo‘lsa, sertifikat berilmaydi. Yakuniy ball Rasch modeli bilan hisoblanadi: u to‘g‘ri javoblar soniga teng emas, savollarning qiyinligi ham hisobga olinadi.</p>
<h2>Namuna savollar</h2><ul class="links">${DEMO_SUBJECTS.map((id) => `<li><a href="/savollar/${id}">${NAMES[id]} savollari</a></li>`).join('')}</ul>${CTA}`,
  });
  return pages;
}

export const notFoundPage = () => page({
  title: 'Sahifa topilmadi | Certificate Academy', description: 'Bunday sahifa yo‘q.',
  body: '<h1>Sahifa topilmadi</h1><p>Manzil noto‘g‘ri yozilgan yoki sahifa ko‘chirilgan.</p><p><a class="btn" href="/">Bosh sahifa</a></p><ul class="links"><li><a href="/milliy-sertifikat">Milliy sertifikat imtihoni</a></li><li><a href="/savollar">Namuna savollar</a></li></ul>',
});

// `entries` — [manzil, lastmod] ro'yxati
export const sitemap = (entries) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.map(([path, lastmod]) => `  <url><loc>${SITE}${path}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const legalSet = legalPages();
  const pages = { ...legalSet, ...questionPages(), ...examPages() };
  for (const [path, html] of Object.entries(pages)) {
    const file = resolve(`dist${path}.html`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
  writeFileSync(resolve('dist/404.html'), notFoundPage());
  writeFileSync(resolve('dist/sitemap.xml'), sitemap(['/', ...Object.keys(pages)].map((path) => [path, path in legalSet ? LEGAL_LASTMOD : PAGES_LASTMOD])));
  console.log(`static: ${Object.keys(pages).length} sahifa va sitemap.xml dist/ ga yozildi`);
}

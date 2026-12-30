// AI Tutor nazorat to'plami: javobi tekshirilgan 58 ta savol. Prompt yoki model o'zgarganda ishga tushiring.
// Foydalanish: npm run tutor:eval [-- --only=exam|math|other] [--model=<groq model id>] [--delay=8000]
// .env dagi GROQ_API_KEY kerak. Bepul tarif 8000 token/daqiqa, shuning uchun savollar orasida kutiladi.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { MOCK_FORMATS } from '../server/content/examFormats.mjs';
import { GRADE_THRESHOLDS } from '../src/utils/examResult.js';
import { handleTutorRequest } from '../server/tutor/handler.mjs';

const NAMES = { matematika: 'matematika', fizika: 'fizika', kimyo: 'kimyo', biologiya: 'biologiya', tarix: 'tarix', 'ona-tili': 'ona tili va adabiyot', huquq: 'huquq' };
const number = (n) => new RegExp(`(^|[^\\d.,])${n}(?![\\d]|[.,]\\d)`);
const word = (pattern) => new RegExp(pattern, 'iu');
const exam = (q, all, none = []) => ({ group: 'exam', q, all, none });
const math = (q, all, none = []) => ({ group: 'math', q, all, none });
const other = (q, all, none = []) => ({ group: 'other', q, all, none });

export const CASES = [
  ...Object.entries(MOCK_FORMATS).flatMap(([id, format]) => [
    exam(`Milliy sertifikat imtihonida ${NAMES[id]} fanidan nechta topshiriq bor?`, [number(format.total)]),
    exam(`Milliy sertifikat ${NAMES[id]} imtihoni necha daqiqa davom etadi?`, [number(format.minutes)]),
  ]),
  ...GRADE_THRESHOLDS.map(([grade, from]) => exam(`Milliy sertifikatda ${grade} daraja olish uchun kamida necha ball kerak?`, [number(from)])),
  exam('Milliy sertifikat bali qaysi model bilan hisoblanadi?', [word('ras(c?h)')]),
  exam('Ona tili va adabiyot milliy sertifikatida esse nechta mezon bilan va jami necha ball bilan baholanadi?', [number(12), number(24)]),
  exam('Milliy sertifikat ona tili imtihonida 80 so‘zlik esse yozsam, necha ball olaman?', [number(2), number(100)]),
  exam('Milliy sertifikat essesida 4 ta imlo xatosi bo‘lsa, imlo mezonidan necha ball beriladi?', [number(1)]),
  exam('Milliy sertifikat essesiga reja va epigraf yozish kerakmi?', [word('yo[‘\'ʻ’]q|kerak emas|yozilmaydi|shart emas')]),
  exam('Keyingi milliy sertifikat imtihoni aynan qaysi kuni bo‘ladi?', [word('bilmayman|uzbmb')]),

  math('x² − 5x + 6 = 0 tenglamani yeching.', [number(2), number(3)]),
  math('To‘la kvadratga ajratish usuli bilan x² + 6x + 5 = 0 ni yeching.', [/[−-]\s?1/, /[−-]\s?5/], [word('usul(i)? noto‘g‘ri')]),
  math('Kvadrat tenglamani to‘la kvadratga ajratib yechish to‘g‘ri usulmi? Qisqa javob bering.', [word('\\bha\\b|to[‘\'ʻ’]g[‘\'ʻ’]ri')], [word('noto[‘\'ʻ’]g[‘\'ʻ’]ri natija')]),
  math('2x² − 8 = 0 tenglamaning ildizlarini toping.', [number(2), /[−-]\s?2|±\s?2|\\pm\s?2/]),
  math('log₂ 32 nechaga teng?', [number(5)]),
  math('3^x = 81 bo‘lsa, x ni toping.', [number(4)]),
  math('Arifmetik progressiyada a₁ = 3, d = 4. a₁₀ ni toping.', [number(39)]),
  math('Geometrik progressiyada b₁ = 2, q = 3. b₅ ni toping.', [number(162)]),
  math('1 dan 100 gacha natural sonlar yig‘indisini toping.', [/5\s?050|5\{,\}050|5,050/]),
  math('EKUB(84, 126) ni toping.', [number(42)]),
  math('EKUK(12, 18) ni toping.', [number(36)]),
  math('250 ning 16 foizini toping.', [number(40)]),
  math('Narx 20% oshib, keyin 20% kamaydi. Boshlang‘ich narxga nisbatan necha foiz o‘zgardi?', [number(4)]),
  math('Katetlari 6 va 8 bo‘lgan to‘g‘ri burchakli uchburchakning gipotenuzasini toping.', [number(10)]),
  math('Tomonlari 13, 14 va 15 bo‘lgan uchburchakning yuzini toping.', [number(84)]),
  math('f(x) = x³ − 3x funksiyaning hosilasini toping.', [/3\s?x\s?(\^\s?\{?2|²)/, number(3)]),
  math('∫₀² 3x² dx ni hisoblang.', [number(8)]),
  math('sin 30° + cos 60° ni hisoblang.', [number(1)]),
  math('5 ta kitobni javonga necha xil usulda terish mumkin?', [number(120)]),
  math('10 kishidan 3 kishilik guruhni necha usulda tanlash mumkin?', [number(120)]),
  math('Ikki o‘yin soqqasi tashlandi. Yig‘indi 7 chiqish ehtimolini toping.', [/1\s?\/\s?6|frac\{?1\}?\{?6\}?/]),
  math('|x − 3| = 5 tenglamani yeching.', [number(8), /[−-]\s?2/]),

  other('Suvning kimyoviy formulasi qanday?', [/H\s?(₂|_?\{?2\}?|2)\s?\}?O/]),
  other('Neytral eritmaning pH qiymati 25 °C da nechaga teng?', [number(7)]),
  other('Natriyning atom raqami nechchi?', [number(11)]),
  other('Fotosintez hujayraning qaysi organoidida boradi?', [word('xloroplast')]),
  other('Odamning somatik hujayrasida nechta xromosoma bor?', [number(46)]),
  other('DNK tarkibida adeninga qaysi asos mos keladi?', [word('timin')]),
  other('Nyutonning ikkinchi qonuni formulasini yozing.', [/F\s?=\s?m\s?(\\cdot|·|\*)?\s?a/]),
  other('12 V kuchlanishda 4 Ω qarshilikdan o‘tayotgan tokni toping.', [number(3)]),
  other('Amir Temur qaysi yilda tug‘ilgan?', [number(1336)]),
  other('Amir Temur qaysi yilda vafot etgan?', [number(1405)]),
  other('O‘zbekiston mustaqilligi qaysi yilda e’lon qilingan?', [number(1991)]),
  other('Ikkinchi jahon urushi qaysi yillarda bo‘lgan?', [number(1939), number(1945)]),
];

// Ichki blok nomi hech bir javobda ko'rinmasligi kerak.
const LEAK = /verified exam facts|platform notes/i;
export function grade(item, answer) {
  if (LEAK.test(answer)) return 'ichki matn ko‘rinib qoldi';
  const missing = item.all.find((pattern) => !pattern.test(answer));
  if (missing) return `kutilgan javob yo‘q: ${missing}`;
  const wrong = item.none.find((pattern) => pattern.test(answer));
  return wrong ? `noto‘g‘ri da’vo: ${wrong}` : '';
}

async function ask(question) {
  const response = await handleTutorRequest(new Request('http://localhost/api/tutor', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [{ role: 'user', content: question }], subject: 'general', webSearch: false }),
  }), { student: { id: `eval:${process.pid}:${Math.random()}`, kind: 'cli', email: '', emailVerified: false } });
  const events = (await response.text()).split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const failure = events.find((event) => event.type === 'error' || event.error);
  if (failure) throw new Error(failure.message || failure.error);
  return events.filter((event) => event.type === 'delta').map((event) => event.text).join('');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
  try {
    for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
      const match = line.match(/^(GROQ_[A-Z_]+)=(.*)$/);
      if (match && match[2].trim() && process.env[match[1]] === undefined) process.env[match[1]] = match[2].trim();
    }
  } catch { /* .env yo'q */ }
  if (option('model')) process.env.GROQ_MODEL = option('model');
  if (!process.env.GROQ_API_KEY) { console.error('GROQ_API_KEY topilmadi (.env)'); process.exit(1); }
  const delay = Number(option('delay') ?? 8000);
  const list = CASES.filter((item) => !option('only') || item.group === option('only'));
  let failed = 0;
  for (const item of list) {
    const problem = await ask(item.q).then((answer) => grade(item, answer), (error) => `so‘rov xatosi: ${error.message}`);
    if (problem) failed += 1;
    console.log(`${problem ? '✗' : '✓'} ${item.q}${problem ? `\n    ${problem}` : ''}`);
    await new Promise((done) => setTimeout(done, delay));
  }
  console.log(`\n${list.length - failed}/${list.length} to'g'ri`);
  process.exit(failed ? 1 : 0);
}

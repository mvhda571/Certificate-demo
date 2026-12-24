// Ikkinchi to'lqin (matematika 17–26, fizika va kimyo 15–24, biologiya 14–23-variantlar): eski qoliplar yetmagan o'rinlarga yangi savollar.
// O'rinlar va variantlar chegarasi: blueprint.mjs LATE. Biologiya faktlari src/data/konspekt/biologiya-* ga mos.
import { R, M, D, T, F, need, mc, nq, tq, on1, written, dec, rnd, fr, t, g6rows } from './kit.mjs';
import { Mr, bal, eqn } from './kimyo.mjs';

const d = (x) => D(x).slice(1, -1); const cm = (x) => String(rnd(x)).replace('.', ',');
const OK = [[1, 1]]; const same = (x) => x;
// Har qator — alohida qolip: [savol, to'g'ri, [uchta xato], izoh]
const each = (topic, rows, f = (x) => x) => rows.map(([q, ok, bad, e]) => T(topic, (r) => tq(r, q, f(ok), bad.map(f), e, OK)));

export const matematika = {
  20: [
    T('Kvadratik funksiya', (r) => { const m = r.int(-5, 5); const c = r.int(-9, 9); need(m !== 0); const b = -2 * m; const v = c - m * m; const low = Math.min(...Array.from({ length: 4001 }, (_, i) => -20 + i / 100).map((x) => x * x + b * x + c)); return mc(r, `${M(`y=x^2${t(b, 'x')}${t(c)}`)} funksiyaning eng kichik qiymatini toping.`, v, [c, m, c + m * m, v + 2, -v, v - 3], R`Uchi ${M(`x_0=${m}`)}, ${M(`y(${m})=${m * m}${t(b * m)}${t(c)}=${v}`)}.`, [[v, Math.round(low * 1e6) / 1e6]], { neg: true }); }),
    T('Teskari funksiya', (r) => { const k = r.int(2, 6); const b = r.int(-8, 8); const x = r.int(-6, 9); need(b !== 0 && x !== 0); const y = k * x + b; return mc(r, `${M(`f(x)=${k}x${t(b)}`)} funksiyaga teskari funksiya ${M('g(x)')} bo‘lsa, ${M(`g(${y})`)} ni toping.`, x, [y, k * y + b, x + 1, -x, x - 2, x + b], R`${M(`g(${y})=x`)} deganda ${M(`f(x)=${y}`)} tushuniladi: ${M(`${k}x${t(b)}=${y}`)}, ${M(`x=${x}`)}.`, [[(y - b) / k, x]], { neg: true }); }),
    T('Murakkab funksiya', (r) => { const a = r.int(2, 5); const b = r.int(-6, 6); const c = r.int(-7, 7); const x = r.int(-3, 4); need(b && c && x); const g = a * x + b; const v = g * g + c; const w = a * (x * x + c) + b; need(v !== w); return mc(r, `${M(`f(x)=x^2${t(c)}`)} va ${M(`g(x)=${a}x${t(b)}`)} bo‘lsa, ${M(`f(g(${x}))`)} ni toping.`, v, [w, g + c, g * g, v + a, v - 1, (x * x + c) * g], R`${M(`g(${x})=${g}`)}, ${M(`f(${g})=${g * g}${t(c)}=${v}`)}.`, [[(a * x + b) ** 2 + c, v]], { neg: true }); }),
  ],
  28: [T('Sektor yuzi', (r) => { const q = r.pick([30, 40, 45, 60, 72, 90, 120, 135, 150]); const R0 = r.int(2, 12); const v = [q * R0 * R0, 360]; const f = ([p, z]) => { const s = fr(p, z); return M(s === '1' ? '\\pi' : s.startsWith('\\dfrac') ? s.replace(/dfrac\{(\d+)\}/, (_, n) => `dfrac{${n === '1' ? '' : n}\\pi}`) : `${s}\\pi`); }; return mc(r, `Radiusi ${R0} cm bo‘lgan doirada markaziy burchagi ${M(`${q}^\\circ`)} bo‘lgan sektor yuzini (${M('cm^2')}) toping.`, v, [[q * R0 * 2, 360], [q * R0 * R0, 180], [q * R0, 360], [(360 - q) * R0 * R0, 360], [q * R0 * R0, 720]], R`${M(`S=\\dfrac{\\pi R^2\\alpha}{360^\\circ}=\\dfrac{${R0 * R0}\\cdot${q}}{360}\\pi`)}.`, [[v[0] / v[1], (R0 * ((q / 180) * R0)) / 2]], { f }); })],
  29: [T('Uch perpendikulyar teoremasi', (r) => { const [a, b, c, hc, list] = r.pick([[15, 20, 25, 12, [[5, 13], [9, 15], [16, 20], [35, 37]]], [30, 40, 50, 24, [[7, 25], [10, 26], [18, 30], [32, 40]]]]); const [p, v] = r.pick(list); return mc(r, `Katetlari ${a} cm va ${b} cm bo‘lgan to‘g‘ri burchakli ${M('ABC')} uchburchakning to‘g‘ri burchagi uchi ${M('C')} dan uchburchak tekisligiga uzunligi ${p} cm bo‘lgan ${M('CP')} perpendikulyar o‘tkazilgan. ${M('P')} nuqtadan ${M('AB')} gipotenuzagacha masofani (cm) toping.`, v, [hc, v + 1, c, p + hc, v - 2, v + 3], R`Gipotenuzaga tushirilgan balandlik ${M(`h=\\dfrac{${a}\\cdot${b}}{${c}}=${hc}`)}. Uch perpendikulyar teoremasiga ko‘ra ${M(`\\sqrt{${hc}^2+${p}^2}=${v}`)}.`, [[Math.hypot((a * b) / Math.hypot(a, b), p), v]]); })],
};

export const fizika = {
  6: [
    T('Ishqalanish mavjud bo‘lgandagi tezlanish', (r) => { const m = r.int(2, 10); const mu = r.pick([0.1, 0.2, 0.25, 0.3, 0.4]); const a = r.int(1, 6); const Fk = m * a + mu * m * 10; need(dec(Fk, 1)); return nq(r, `Gorizontal sirtda turgan ${m} kg massali jismga ${cm(Fk)} N gorizontal kuch ta’sir qilmoqda. Ishqalanish koeffitsiyenti ${M(d(mu))}. Jism tezlanishini (${M('m/s^2')}) toping. ($g=10\\ m/s^2$)`, a, [Fk / m, a + 1, mu * 10, a * 2], R`${M(`a=\\dfrac{F-\\mu mg}{m}=\\dfrac{${d(Fk)}-${d(mu * m * 10)}}{${m}}=${a}`)} ${M('m/s^2')}.`, [[m * a, Fk - mu * m * 10]]); }),
    T('Tekis harakatda ishqalanish', (r) => { const m = r.int(2, 20) * 5; const mu = r.pick([0.1, 0.2, 0.3, 0.4, 0.5]); const v = mu * m * 10; return nq(r, `Massasi ${m} kg bo‘lgan yuk gorizontal pol bo‘ylab ${cm(v)} N gorizontal kuch ta’sirida tekis harakatlanmoqda. Ishqalanish koeffitsiyentini toping. ($g=10\\ m/s^2$)`, mu, [mu * 10, mu / 10, mu + 0.1, mu + 0.2], R`Tekis harakatda ${M(`F=\\mu mg`)}, ${M(`\\mu=\\dfrac{${d(v)}}{${m * 10}}=${d(mu)}`)}.`, [[v / (m * 10), mu]]); }),
  ],
  32: each('Fizika va hayot', [
    ['Deraza oynalari qo‘sh qavat qilinadi. Oynalar orasidagi havo qatlami qanday vazifani bajaradi?', 'Issiqlikni yomon o‘tkazib, xonani sovishdan saqlaydi', ['Quyosh nurini kuchaytirib, xonani isitadi', 'Oynalarning og‘irligini kamaytiradi', 'Tashqi bosimni oshirib, oynani mustahkamlaydi'], 'Havo issiqlikni yomon o‘tkazadi.'],
    ['Pichoq charxlansa, yaxshiroq kesadi. Buning sababi nima?', 'Tig‘ yuzasi kichrayib, bosim ortadi', ['Pichoqning massasi sezilarli ortadi', 'Ishqalanish kuchi butunlay yo‘qoladi', 'Tig‘ning zichligi kamayadi'], 'p = F/S: yuza kichraysa, shu kuchda bosim ortadi.'],
    ['Choynak dastasi yog‘och yoki plastmassadan yasaladi. Sababi nimada?', 'Bu materiallar issiqlikni yomon o‘tkazadi', ['Bu materiallar metalldan zichroq', 'Bu materiallar issiqlikni tez tarqatadi', 'Bu materiallar qizdirilganda siqiladi'], 'Issiqlik o‘tkazuvchanligi kichik bo‘lgani uchun qo‘l kuymaydi.'],
    ['Isitish radiatori deraza ostiga, pastroqqa o‘rnatiladi. Xona qaysi hodisa hisobiga isiydi?', 'Konveksiya', ['Difraksiya', 'Bug‘lanish', 'Elektroliz'], 'Isigan havo ko‘tariladi, o‘rniga sovuq havo keladi.'],
    ['Suvdagi qoshiq singandek ko‘rinadi. Bunga qaysi hodisa sabab bo‘ladi?', 'Yorug‘likning sinishi', ['Yorug‘likning difraksiyasi', 'Yorug‘likning qutblanishi', 'Yorug‘likning interferensiyasi'], 'Yorug‘lik suvdan havoga o‘tishda yo‘nalishini o‘zgartiradi.'],
    ['Yong‘inga moyil suyuqlik tashiydigan mashinaga yerga tegib turadigan zanjir osiladi. U nima uchun kerak?', 'To‘plangan statik zaryad yerga o‘tishi uchun', ['Mashina tezligini kamaytirish uchun', 'Yer magnit maydonidan foydalanish uchun', 'Yo‘l bilan ishqalanishni oshirish uchun'], 'Ishqalanishdan to‘plangan zaryad uchqun hosil qilishi mumkin.'],
    ['Yangi soat mexanizmi moylanadi. Buning maqsadi nima?', 'Ishqalanishni va yeyilishni kamaytirish', ['Detallarning massasini oshirish', 'Mexanizm haroratini ko‘tarish', 'Tishli g‘ildiraklarni magnitlash'], 'Moy qatlami quruq ishqalanishni suyuq ishqalanishga almashtiradi.'],
    ['Elektr saqlagich (predoxranitel) zanjirga qanday ulanadi va nima uchun?', 'Ketma-ket: tok oshib ketsa, kuyib zanjirni uzadi', ['Parallel: tok oshib ketsa, uni o‘ziga oladi', 'Parallel: kuchlanishni doim oshirib turadi', 'Ketma-ket: zanjir quvvatini oshirib beradi'], 'Ketma-ket ulangan simi erisa, butun zanjir uziladi.'],
    ['Oy har doim Yerga bir tomoni bilan qarab turadi. Buning sababi nima?', 'O‘z o‘qi va Yer atrofida aylanish davrlari teng', ['Oy o‘z o‘qi atrofida umuman aylanmaydi', 'Yer va Oyning massalari bir-biriga teng', 'Oy Quyosh atrofida Yerdan tezroq aylanadi'], 'Ikkala davr ham taxminan 27,3 sutka.'],
    ['Avtomobilning orqa oynagi sifatida qavariq ko‘zgu ham ishlatiladi. Uning afzalligi nimada?', 'Ko‘rish maydoni kengroq bo‘ladi', ['Tasvir kattalashib ko‘rinadi', 'Tasvir haqiqiy va teskari bo‘ladi', 'Masofa aniqroq baholanadi'], 'Qavariq ko‘zgu kichraytirilgan, mavhum tasvir beradi, lekin kengroq maydonni ko‘rsatadi.'],
  ]),
};

const REDOX = [
  [['KMnO4', 'KI', 'H2SO4'], ['MnSO4', 'I2', 'K2SO4', 'H2O'], [2, 10, 8, 2, 5, 6, 8]], [['K2Cr2O7', 'FeSO4', 'H2SO4'], ['Cr2(SO4)3', 'Fe2(SO4)3', 'K2SO4', 'H2O'], [1, 6, 7, 1, 3, 1, 7]], [['MnO2', 'HCl'], ['MnCl2', 'Cl2', 'H2O'], [1, 4, 1, 1, 2]],
  [['Al', 'NaOH', 'H2O'], ['NaAlO2', 'H2'], [2, 2, 2, 2, 3]], [['S', 'HNO3'], ['H2SO4', 'NO2', 'H2O'], [1, 6, 1, 6, 2]], [['Zn', 'HNO3'], ['Zn(NO3)2', 'NH4NO3', 'H2O'], [4, 10, 4, 1, 3]],
  [['H2S', 'O2'], ['SO2', 'H2O'], [2, 3, 2, 2]], [['KClO3', 'HCl'], ['KCl', 'Cl2', 'H2O'], [1, 6, 1, 3, 3]], [['Fe2O3', 'CO'], ['Fe', 'CO2'], [1, 3, 2, 3]], [['PH3', 'O2'], ['P2O5', 'H2O'], [2, 4, 1, 3]],
];
const chain = (rows) => rows.map(([c, ok, e]) => T('Anorganik moddalarning genetik bog‘lanishi', (r) => { const [a, b, z] = ok; return tq(r, `${F(c.join(' -> '))} o‘zgarishlarini ketma-ket amalga oshirish uchun zarur reagent va sharoitlarni toping.`, ok.join(' → '), [[b, a, z], [a, z, b], [z, b, a], [b, z, a]].map((x) => x.join(' → ')), e, OK); }));
const nameq = (rows) => rows.map(([f, ok, bad, e]) => T('Organik moddalar nomenklaturasi', (r) => tq(r, `${M(`\\mathrm{${f.replace(/([A-Z)])(\d)/g, '$1_$2').replace(/≡/g, '\\equiv ')}}`)} moddasining sistematik nomini toping.`, ok, bad, e, OK)));
export const kimyo = {
  3: [T('Izotoplar', (r) => { const [n, a, b] = r.pick([['xlor', 35, 37], ['mis', 63, 65], ['bor', 10, 11], ['brom', 79, 81], ['galliy', 69, 71]]); const w = r.int(2, 18) * 5; const v = (a * w + b * (100 - w)) / 100; need(w !== 50 && dec(v, 2)); return nq(r, `Faraziy namunada ${n} elementining massa sonlari ${a} va ${b} bo‘lgan izotoplari bor. ${a} massa sonli izotopning mol ulushi ${w}%. Elementning o‘rtacha nisbiy atom massasini toping.`, v, [(a + b) / 2, (b * w + a * (100 - w)) / 100, a, b], R`${M(`${a}\\cdot${d(w / 100)}+${b}\\cdot${d(1 - w / 100)}=${d(v)}`)}.`, [[(b - v) * 100, w * (b - a)]]); })],
  5: each('Kimyoviy bog‘lanish', [
    ['Molekulasida qutbsiz kovalent bog‘ bo‘lgan moddani toping.', F('N2'), [F('HCl'), F('NH3'), F('H2O')], 'Bir xil atomlar orasidagi kovalent bog‘ qutbsiz.'],
    ['Ion bog‘lanishli moddani toping.', F('KF'), [F('HF'), F('CCl4'), F('SO2')], 'Faol metall va faol metallmas orasida ion bog‘ hosil bo‘ladi.'],
    ['Bog‘lari qutbli, molekulasi esa qutbsiz bo‘lgan moddani toping.', F('CO2'), [F('H2O'), F('NH3'), F('H2S')], 'Chiziqli CO₂ molekulasida bog‘ dipollari bir-birini yo‘qotadi.'],
    ['Donor-akseptor bog‘i mavjud bo‘lgan zarrachani toping.', F('NH4^+'), [F('NH3'), F('CH4'), F('H2O')], 'Azotning juft elektroni H⁺ ionining bo‘sh orbitaliga beriladi.'],
    ['Molekulalari orasida vodorod bog‘ hosil bo‘ladigan moddani toping.', F('C2H5OH'), [F('C2H6'), F('C2H4'), F('H2')], 'Spirtlarda O–H guruhi vodorod bog‘ hosil qiladi.'],
    ['Atom kristall panjarali moddani toping.', 'olmos', ['yod', 'osh tuzi', 'temir'], 'Yod — molekulyar, osh tuzi — ion, temir — metall kristall panjarali.'],
    ['Molekulyar kristall panjarali moddani toping.', 'quruq muz (qattiq CO₂)', ['olmos', 'kremniy(IV) oksid', 'natriy xlorid'], 'Molekulalar orasidagi kuchsiz tortishish tufayli u oson uchadi.'],
    ['Quyidagi bog‘lardan eng qutblisini toping.', 'H–F', ['H–Cl', 'H–Br', 'H–I'], 'Ftor — elektromanfiyligi eng katta element.'],
    ['Tarkibida ham ion, ham kovalent bog‘ bo‘lgan moddani toping.', F('NaOH'), [F('NaCl'), F('HCl'), F('Cl2')], 'Na⁺ va OH⁻ orasida ion, O–H orasida kovalent bog‘ bor.'],
    ['Uchbog‘li molekulani toping.', F('N2'), [F('O2'), F('F2'), F('CO2')], 'N≡N: bitta σ va ikkita π bog‘.'],
  ]),
  9: each('Kimyoviy muvozanat va reaksiya tezligi', [
    ['Katalizator qaytar reaksiya muvozanatiga qanday ta’sir qiladi?', 'muvozanatni siljitmaydi, unga tezroq yetkazadi', ['muvozanatni o‘ngga siljitadi', 'muvozanatni chapga siljitadi', 'teskari reaksiyani to‘xtatadi'], 'Katalizator to‘g‘ri va teskari reaksiyani bir xil tezlashtiradi.'],
    ['Reaksiya tezligi konstantasi qaysi omilga bog‘liq?', 'temperaturaga', ['konsentratsiyaga', 'idish hajmiga', 'reaksiya vaqtiga'], 'Konsentratsiya tezlikni o‘zgartiradi, konstantani emas.'],
    ['Qaysi o‘zgarish ekzotermik reaksiya muvozanatini o‘ngga siljitadi?', 'temperaturani pasaytirish', ['temperaturani oshirish', 'katalizator qo‘shish', 'mahsulot qo‘shish'], 'Sovitish issiqlik ajraladigan yo‘nalishni kuchaytiradi.'],
    ['Rux donachasi o‘rniga rux kukuni olinsa, uning kislota bilan reaksiyasi tezlashadi. Sababi nima?', 'to‘qnashish yuzasi kattalashadi', ['ruxning massasi ortadi', 'kislota konsentratsiyasi ortadi', 'aktivlanish energiyasi ortadi'], 'Geterogen reaksiya tezligi sirt yuzasiga bog‘liq.'],
    ['Kimyoviy muvozanat holatida nimalar tenglashadi?', 'to‘g‘ri va teskari reaksiya tezliklari', ['barcha moddalar massalari', 'barcha moddalar konsentratsiyalari', 'mahsulot va reagentlar hajmi'], 'Muvozanat dinamik: ikki yo‘nalish tezligi teng.'],
    [`${F('N2 + 3H2 <=> 2NH3')} sistemasiga azot qo‘shilsa, muvozanat qaysi tomonga siljiydi?`, 'o‘ngga', ['chapga', 'siljimaydi', 'avval o‘ngga, so‘ng butunlay chapga'], 'Reagent konsentratsiyasi oshsa, uning sarflanishi kuchayadi.'],
    [`${F('CO + H2O <=> CO2 + H2')} gaz sistemasidan karbonat angidrid chiqarib turilsa, nima kuzatiladi?`, 'muvozanat o‘ngga siljiydi', ['muvozanat chapga siljiydi', 'muvozanat o‘zgarmaydi', 'reaksiya butunlay to‘xtaydi'], 'Mahsulot kamaysa, u hosil bo‘ladigan yo‘nalish kuchayadi.'],
    ['Oziq-ovqat muzlatkichda uzoqroq saqlanadi. Bu tezlikka ta’sir etuvchi qaysi omil bilan bog‘liq?', 'temperatura', ['bosim', 'katalizator', 'sirt yuzasi'], 'Past temperaturada buzilish reaksiyalari sekinlashadi.'],
    ['Ingibitor qanday moddadir?', 'reaksiyani sekinlashtiradigan', ['reaksiyani tezlashtiradigan', 'muvozanatni o‘ngga siljitadigan', 'reaksiya issiqligini oshiradigan'], 'Ingibitorlar, masalan, metall korroziyasini sekinlashtiradi.'],
    [`Gaz fazadagi ${F('A + 2B -> C')} elementar reaksiyasida B moddaning konsentratsiyasi 2 marta oshirilsa, tezlik necha marta ortadi?`, '4', ['2', '8', '16'], 'v = k[A][B]²: 2² = 4.'],
  ]),
  12: REDOX.map((e) => T('Oksidlanish-qaytarilish reaksiyalari', (r) => { const v = e[2].reduce((a, b) => a + b, 0); return nq(r, `${F(`${e[0].join(' + ')} -> ${e[1].join(' + ')}`)} reaksiyasini tenglashtiring va barcha koeffitsiyentlar yig‘indisini toping.`, v, [v + 1, v - 1, v + 2, v - 2, v + 4], `${eqn(e)}. Yig‘indi ${v}.`, [[bal(e), 0]]); })),
  18: each('Metallmaslar', [
    ['Havoning eng ko‘p qismini tashkil etadigan gazni toping.', 'N2', ['O2', 'CO2', 'Ar'], 'Havo hajmining 78% i — azot.'],
    ['Zaharli, havoda o‘z-o‘zidan alangalanadigan fosfor shaklining formulasini toping.', 'P4', ['P2O5', 'PH3', 'PCl3'], 'Oq fosfor P₄ molekulalaridan iborat, suv ostida saqlanadi.'],
    ['Kvars va qumning asosini tashkil etuvchi oksidni toping.', 'SiO2', ['CO2', 'SO2', 'P2O5'], 'Kremniy(IV) oksid — kvars asosi.'],
    ['Oshqozon shirasi tarkibidagi kislotani toping.', 'HCl', ['H2SO4', 'HNO3', 'H3PO4'], 'Oshqozonda xlorid kislota pepsin uchun kislotali muhit yaratadi.'],
    ['Kislorod bilan aralashmasi portlovchi bo‘lgan eng yengil gazni toping.', 'H2', ['He', 'N2', 'CO2'], '2H₂ + O₂ — qaldiroq gaz.'],
    ['Kislotali yomg‘irning asosiy sababchilaridan bo‘lgan oksidni toping.', 'SO2', ['CO', 'N2O', 'SiO2'], 'SO₂ havoda oksidlanib, sulfat kislota hosil qiladi.'],
    ['Yuvish suvini zararsizlantirishda va oqartirishda ishlatiladigan sariq-yashil gazni toping.', 'Cl2', ['F2', 'N2', 'NH3'], 'Xlor suv bilan HClO hosil qiladi, u kuchli oksidlovchi.'],
    ['Yonishga ham, nafas olishga ham yordam bermaydigan, o‘t o‘chirgichlarda ishlatiladigan oksidni toping.', 'CO2', ['CO', 'NO', 'SO3'], 'CO₂ havodan og‘ir va yonmaydi.'],
    ['Suvda eriganda kuchli kislota hosil qiladigan galogenvodorodni toping.', 'HBr', ['HF', 'H2S', 'NH3'], 'HF — kuchsiz kislota, H₂S — kuchsiz, NH₃ — asos.'],
    ['Kuchsiz, beqaror kislota bo‘lib, karbonat angidrid va suvga oson parchalanadigan moddani toping.', 'H2CO3', ['H2SO4', 'HNO3', 'HClO4'], 'H₂CO₃ → CO₂ + H₂O.'],
  ], F),
  19: chain([
    [['Ca', 'CaO', 'Ca(OH)2', 'CaCO3'], ['kislorod', 'suv', 'karbonat angidrid'], 'Kalsiy yonadi, oksid suv bilan ishqor beradi, u CO₂ ni yutadi.'],
    [['P', 'P2O5', 'H3PO4', 'Ca3(PO4)2'], ['kislorod', 'suv', 'kalsiy gidroksid'], 'Fosfor angidridi suvda fosfat kislota hosil qiladi.'],
    [['Zn', 'ZnCl2', 'Zn(OH)2', 'ZnO'], ['xlorid kislota', 'natriy gidroksid (ekvivalent miqdorda)', 'qizdirish'], 'Mo‘l ishqorda rux gidroksid erib ketadi, shuning uchun ishqor ortiqcha olinmaydi.'],
    [['Cu', 'Cu(NO3)2', 'Cu(OH)2', 'CuO'], ['nitrat kislota', 'kaliy gidroksid', 'qizdirish'], 'Mis nitrat kislotada eriydi, gidroksidi qizdirilsa parchalanadi.'],
    [['Fe2O3', 'Fe', 'FeSO4', 'Fe(OH)2'], ['is gazi (qizdirish)', 'suyultirilgan sulfat kislota', 'natriy gidroksid'], 'Temir suyultirilgan kislotada Fe²⁺ tuzini beradi.'],
    [['CaCO3', 'CO2', 'NaHCO3', 'Na2CO3'], ['xlorid kislota', 'natriy gidroksid (mo‘l CO₂ bilan)', 'qizdirish'], 'Mo‘l CO₂ nordon tuz beradi, u qizdirilganda o‘rta tuzga aylanadi.'],
    [['N2', 'NH3', 'NH4Cl', 'AgCl'], ['vodorod (katalizator, bosim)', 'xlorid kislota', 'kumush nitrat'], 'Ammoniy xlorid tarkibidagi Cl⁻ kumush ioni bilan cho‘kadi.'],
    [['Na', 'NaOH', 'Na2SO4', 'BaSO4'], ['suv', 'sulfat kislota', 'bariy xlorid'], 'Bariy sulfat — oq cho‘kma.'],
    [['Al2O3', 'Al', 'Al2(SO4)3', 'Al(OH)3'], ['elektroliz (suyuqlanma)', 'suyultirilgan sulfat kislota', 'ammiakning suvli eritmasi'], 'Al(OH)₃ ammiak eritmasida erimaydi.'],
    [['Si', 'SiO2', 'Na2SiO3', 'H2SiO3'], ['kislorod', 'natriy gidroksid (suyuqlantirish)', 'xlorid kislota'], 'Silikat kislota kuchliroq kislota ta’sirida cho‘kadi.'],
  ]),
  20: each('Izomeriya', [
    ['Buten-1 va buten-2 izomeriyaning qaysi turiga misol?', 'qo‘shbog‘ holati izomeriyasi', ['uglerod zanjiri izomeriyasi', 'sinflararo izomeriya', 'optik izomeriya'], 'Zanjir bir xil, faqat qo‘shbog‘ o‘rni boshqa.'],
    ['Etanol va dimetil efir izomeriyaning qaysi turiga misol?', 'sinflararo izomeriya', ['uglerod zanjiri izomeriyasi', 'geometrik izomeriya', 'qo‘shbog‘ holati izomeriyasi'], 'Tarkibi C₂H₆O, sinflari boshqa: spirt va oddiy efir.'],
    ['n-Butan va 2-metilpropan izomeriyaning qaysi turiga misol?', 'uglerod zanjiri izomeriyasi', ['sinflararo izomeriya', 'geometrik izomeriya', 'funksional guruh holati izomeriyasi'], 'Zanjir to‘g‘ri va tarmoqlangan.'],
    ['Quyidagilardan qaysi birida sis-trans izomeriya mavjud?', 'buten-2', ['buten-1', 'propen', '2-metilpropen'], 'Qo‘shbog‘dagi har bir uglerodda ikki xil o‘rinbosar bo‘lishi kerak.'],
    ['Propanol-1 va propanol-2 izomeriyaning qaysi turiga misol?', 'funksional guruh holati izomeriyasi', ['uglerod zanjiri izomeriyasi', 'sinflararo izomeriya', 'geometrik izomeriya'], 'OH guruhining o‘rni boshqa.'],
    ['Propanalning sinflararo izomerini toping.', 'propanon', ['propanol-1', 'propan kislota', 'etanal'], 'Ikkalasi ham C₃H₆O.'],
    ['Sirka kislotaning sinflararo izomerini toping.', 'metilformiat', ['etanal', 'etanol', 'metilasetat'], 'Ikkalasi ham C₂H₄O₂.'],
    ['Alkenlarga sinflararo izomer bo‘ladigan uglevodorodlarni toping.', 'sikloalkanlar', ['alkanlar', 'alkinlar', 'arenlar'], 'Umumiy formulasi CₙH₂ₙ.'],
    ['Alkadiyenlarga sinflararo izomer bo‘ladigan uglevodorodlarni toping.', 'alkinlar', ['alkanlar', 'alkenlar', 'sikloalkanlar'], 'Umumiy formulasi CₙH₂ₙ₋₂.'],
    ['Optik izomeriyaga ega bo‘lgan moddani toping.', '2-aminopropan kislota', ['aminosirka kislota', 'propan kislota', 'propanol-2'], 'Alaninda to‘rt xil o‘rinbosarli (assimmetrik) uglerod bor.'],
  ]),
  21: nameq([
    ['CH3-CH2-CH=CH2', 'buten-1', ['buten-2', 'butin-1', '2-metilpropen'], 'Qo‘shbog‘ birinchi uglerodda: buten-1.'],
    ['CH3-C≡CH', 'propin', ['propen', 'propan', 'butin-1'], 'Uch uglerod va uchbog‘: propin.'],
    ['CH3-C(CH3)2-CH3', '2,2-dimetilpropan', ['2-metilbutan', '2,2-dimetilbutan', 'n-pentan'], 'Asosiy zanjir uch uglerodli, 2-uglerodda ikkita metil.'],
    ['CH3-CH2-CH(OH)-CH3', 'butanol-2', ['butanol-1', 'butanon', '2-metilpropanol-1'], 'To‘rt uglerodli zanjirda OH ikkinchi uglerodda.'],
    ['CH3-CH2-CH2-COOH', 'butan kislota', ['propan kislota', 'butanal', 'pentan kislota'], 'Karboksil uglerodi ham sanaladi: to‘rtta uglerod.'],
    ['CH3-CH(Cl)-CH3', '2-xlorpropan', ['1-xlorpropan', '2-xlorbutan', '1,2-dixlorpropan'], 'Xlor ikkinchi uglerodda.'],
    ['CH2=CH-CH=CH2', 'butadiyen-1,3', ['buten-1', 'butadiyen-1,2', 'butin-2'], 'Qo‘shbog‘lar 1- va 3-uglerodlardan boshlanadi.'],
    ['CH3-CH(CH3)-CHO', '2-metilpropanal', ['butanal', '2-metilpropanol-1', '2-metilbutanal'], 'Aldegid guruhidan sanaganda metil ikkinchi uglerodda.'],
    ['CH3-CH(NH2)-COOH', '2-aminopropan kislota', ['3-aminopropan kislota', 'aminosirka kislota', '2-aminobutan kislota'], 'Uch uglerodli kislota, aminoguruh ikkinchi uglerodda.'],
    ['CH3-CH(C2H5)-CH2-CH3', '3-metilpentan', ['2-etilbutan', '2-metilpentan', '3-etilbutan'], 'Eng uzun zanjir 5 ta uglerodli, metil uchinchi uglerodda.'],
  ]),
  29: each('Azotli organik birikmalar va polimerlar', [
    ['Polietilenning monomerini toping.', 'etilen', ['etan', 'asetilen', 'propilen'], 'nCH₂=CH₂ → (–CH₂–CH₂–)ₙ.'],
    ['Birlamchi amin bo‘lgan moddani toping.', 'etilamin', ['dimetilamin', 'trimetilamin', 'dietilamin'], 'Azotga bitta uglevodorod radikali bog‘langan.'],
    ['Anilin sanoatda qaysi moddani qaytarish yo‘li bilan olinadi?', 'nitrobenzolni', ['fenolni', 'toluolni', 'benzoy kislotani'], 'Zinin reaksiyasi: C₆H₅NO₂ → C₆H₅NH₂.'],
    ['Eng sodda aminokislotani toping.', 'glitsin', ['alanin', 'valin', 'lizin'], 'Glitsin — aminosirka kislota.'],
    ['Oqsillarning qizdirilganda yoki kislota ta’sirida tabiiy tuzilishini yo‘qotishi qanday ataladi?', 'denaturatsiya', ['gidratlanish', 'polimerlanish', 'renaturatsiya'], 'Denaturatsiyada peptid bog‘lar saqlanib, fazoviy tuzilish buziladi.'],
    ['Oqsil to‘liq gidrolizlanganda nimalar hosil bo‘ladi?', 'aminokislotalar', ['monosaxaridlar', 'yog‘ kislotalar', 'nukleotidlar'], 'Peptid bog‘lar uzilib, aminokislotalar ajraladi.'],
    ['DNK tarkibida uchramaydigan azotli asosni toping.', 'uratsil', ['timin', 'adenin', 'guanin'], 'Uratsil RNK tarkibida bo‘ladi.'],
    ['Termoreaktiv, ya’ni qayta suyuqlantirib bo‘lmaydigan polimerni toping.', 'fenolformaldegid smola', ['polietilen', 'polipropilen', 'polistirol'], 'Fazoviy to‘r hosil bo‘lgani uchun u qizdirilganda yumshamaydi.'],
    ['Tabiiy polimer bo‘lgan moddani toping.', 'sellyuloza', ['kapron', 'lavsan', 'polistirol'], 'Sellyuloza o‘simliklarda hosil bo‘ladi, qolganlari sintetik.'],
    ['Aminlarning asosli xossasiga nima sabab bo‘ladi?', 'azotdagi erkin elektron juft', ['ugleroddagi erkin elektron', 'vodorod atomlarining ko‘pligi', 'karboksil guruhning borligi'], 'Azot protonni o‘ziga biriktirib oladi.'],
  ]),
  30: each('Ionlarga sifat reaksiyalari', [
    ['Eritmaga sariq qon tuzi qo‘shilganda to‘q ko‘k cho‘kma tushsa, eritmada qaysi ion bor?', 'Fe^3+', ['Fe^2+', 'Al^3+', 'Zn^2+'], 'Berlin lazuri Fe³⁺ ioni bilan hosil bo‘ladi.'],
    ['Alangani g‘ishtsimon-qizil rangga bo‘yaydigan ionni toping.', 'Ca^2+', ['Na^+', 'K^+', 'Ba^2+'], 'Kalsiy tuzlari g‘ishtsimon-qizil rang beradi.'],
    ['Alangani sarg‘ish-yashil rangga bo‘yaydigan ionni toping.', 'Ba^2+', ['Ca^2+', 'Na^+', 'K^+'], 'Bariy tuzlari sarg‘ish-yashil rang beradi.'],
    ['Ishqor bilan oq cho‘kma beradigan, cho‘kmasi mo‘l ishqorda erimaydigan ionni toping.', 'Mg^2+', ['Al^3+', 'Zn^2+', 'NH4^+'], 'Mg(OH)₂ amfoter emas.'],
    ['Kislota ta’sirida o‘tkir hidli, permanganat eritmasini rangsizlantiradigan gaz ajratuvchi ionni toping.', 'SO3^2-', ['CO3^2-', 'SO4^2-', 'Cl^-'], 'Ajralgan gaz — SO₂.'],
    ['Mis qirindisi va konsentrlangan sulfat kislota bilan qizdirilganda qo‘ng‘ir gaz ajratadigan ionni toping.', 'NO3^-', ['Cl^-', 'SO4^2-', 'CO3^2-'], 'Qo‘ng‘ir gaz — NO₂.'],
    ['Mo‘l ammiak eritmasi bilan to‘q ko‘k rangli eritma hosil qiladigan ionni toping.', 'Cu^2+', ['Fe^3+', 'Al^3+', 'Mg^2+'], '[Cu(NH₃)₄]²⁺ kompleksi to‘q ko‘k rangli.'],
    ['Lakmusni ko‘k rangga kiritadigan ionni toping.', 'OH^-', ['H^+', 'Cl^-', 'NO3^-'], 'OH⁻ ishqoriy muhit yaratadi.'],
    ['Eritmada karbonat ioni bilan oq cho‘kma hosil qiladigan ionni toping.', 'Ca^2+', ['Na^+', 'K^+', 'NH4^+'], 'CaCO₃ suvda erimaydi, ishqoriy metall va ammoniy karbonatlari eriydi.'],
    ['Yodid ioni bilan sariq cho‘kma («oltin yomg‘ir») hosil qiladigan ionni toping.', 'Pb^2+', ['Ca^2+', 'Mg^2+', 'Na^+'], 'PbI₂ — sariq cho‘kma.'],
  ], F),
  31: each('Laboratoriya ishi va moddalarni aniqlash', [
    ['Havodan og‘ir gazni idishga yig‘ishda idish qanday qo‘yiladi?', 'og‘zi yuqoriga qaratib', ['og‘zi pastga qaratib', 'og‘zi zich berkitib', 'qizdirilgan holda, yonboshlatib'], 'Og‘ir gaz idish tubidan boshlab to‘ladi.'],
    ['Kislorod to‘ldirilgan idishni aniqlashning eng oddiy usulini toping.', 'cho‘g‘langan cho‘p tutish', ['ohakli suv quyish', 'nam lakmus tutish', 'sovuq shisha tutish'], 'Cho‘g‘langan cho‘p kislorodda alangalanadi.'],
    ['Teriga kislota tomganda birinchi navbatda nima qilinadi?', 'ko‘p miqdorda suv bilan yuviladi', ['konsentrlangan ishqor surtiladi', 'quruq latta bilan ishqalanadi', 'spirt bilan artiladi'], 'Suv bilan uzoq yuvilgach, soda eritmasi surtiladi.'],
    ['Moddaning hidini aniqlash qanday bajariladi?', 'havoni qo‘l bilan burun tomonga yelpib', ['idishga engashib, chuqur nafas olib', 'moddani qo‘lga tomizib', 'moddani qizdirib, yaqindan hidlab'], 'Zaharli bug‘dan saqlanish uchun yelpib hidlanadi.'],
    ['Natriy xlorid va bariy xlorid eritmalarini bir-biridan ajratish uchun qaysi modda eritmasi kerak?', 'natriy sulfat', ['natriy nitrat', 'kaliy xlorid', 'kumush nitrat'], 'Bariy sulfat cho‘kadi; kumush nitrat ikkalasi bilan ham cho‘kma beradi.'],
    ['Glyukoza va glitserin eritmalarini farqlash uchun qaysi reaktiv mos keladi?', 'kumush oksidning ammiakdagi eritmasi', ['fenolftalein eritmasi', 'natriy xlorid eritmasi', 'suyultirilgan sulfat kislota'], 'Kumush ko‘zgu reaksiyasini faqat aldegid guruhli glyukoza beradi.'],
    ['Ho‘l gazni quritish uchun odatda qaysi modda ishlatiladi?', 'konsentrlangan sulfat kislota', ['suyultirilgan xlorid kislota', 'osh tuzi eritmasi', 'distillangan suv'], 'U suvni kuchli yutadi (u bilan reaksiyaga kirishmaydigan gazlar uchun).'],
    ['Suyuqlikning aniq hajmini o‘lchash uchun qaysi idish mos keladi?', 'pipetka', ['kimyoviy stakan', 'chinni kosacha', 'probirka'], 'Pipetka aniq hajmga belgilangan.'],
    ['Titrlash uchun ishlatiladigan darajalangan shisha asbobni toping.', 'byuretka', ['voronka', 'eksikator', 'retorta'], 'Byuretkadan eritma tomchilab quyiladi.'],
    ['Geksan va geksen-1 ni farqlash uchun qaysi modda ishlatiladi?', 'bromli suv', ['ohakli suv', 'lakmus eritmasi', 'natriy xlorid eritmasi'], 'To‘yinmagan geksen bromli suvni rangsizlantiradi.'],
  ]),
  38: [
    T('Metallarning kislota bilan reaksiyasi', (r) => { const [m, A] = r.pick([['Zn', 65], ['Mg', 24], ['Fe', 56]]); const k = r.int(1, 12) / 10; const nm = { Zn: 'rux', Mg: 'magniy', Fe: 'temir' }[m]; const V = k * 22.4; return on1(`${cm(k * A)} g ${nm} mo‘l xlorid kislotada eritilganda necha litr (n.sh.) vodorod ajraladi?`, V, R`${F(`${m} + 2HCl -> ${m}Cl2 + H2`)}; ${M(`\\nu=\\dfrac{${d(k * A)}}{${A}}=${d(k)}`)} mol, ${M(`V=${d(k)}\\cdot22{,}4=${d(V)}`)} l.`, [[(V / 22.4) * Mr(m), k * A]]); }),
    T('Alyuminiyning ishqor bilan reaksiyasi', (r) => { const k = r.int(1, 10) / 5; const V = 1.5 * k * 22.4; return on1(`${cm(27 * k)} g alyuminiy mo‘l natriy gidroksid eritmasida eritildi. Ajralgan vodorod hajmini (l, n.sh.) toping.`, V, R`${F('2Al + 2NaOH + 6H2O -> 2Na[Al(OH)4] + 3H2')}; ${M(`${d(k)}\\cdot1{,}5\\cdot22{,}4=${d(V)}`)} l.`, [[(V / 22.4 / 3) * 2 * Mr('Al'), 27 * k]]); }),
  ],
  42: [
    T('Organik kimyo: yozma ish', (r) => { const k = r.int(2, 12) / 10; return written(`${cm(180 * k)} g glyukoza to‘liq spirtli bijg‘itildi. Olingan etanol keyin sulfat kislota ishtirokida ${M('170^\\circ C')} dan yuqori temperaturada degidratlandi. Reaksiyalar to‘liq boradi deb hisoblang.`, [['Bijg‘ishda hosil bo‘lgan etanol massasini (g) toping.', 92 * k, 6, R`${F('C6H12O6 -> 2C2H5OH + 2CO2')}; ${M(`${d(k)}\\cdot2\\cdot46=${d(92 * k)}`)} g.`], ['Bijg‘ishda ajralgan gaz hajmini (l, n.sh.) toping.', 44.8 * k, 6, R`${M(`${d(k)}\\cdot2\\cdot22{,}4=${d(44.8 * k)}`)} l.`], ['Degidratlanishda hosil bo‘lgan uglevodorod nomini yozing.', ['etilen', 'eten'], 6, `${F('C2H5OH -> C2H4 + H2O')}.`], ['Shu uglevodorod biriktira oladigan brom massasini (g) toping.', 320 * k, 7, R`${F('C2H4 + Br2 -> C2H4Br2')}; ${M(`${d(2 * k)}\\cdot160=${d(320 * k)}`)} g.`]], [[Mr('C6H12O6'), 180], [Mr('C2H5OH') * 2, 92], [Mr('Br2') * 2, 320]]); }),
    T('Organik kimyo: yozma ish', (r) => { const k = r.int(2, 15) / 10; return written(`${cm(60 * k)} g sirka kislota ikki teng qismga bo‘lindi. Birinchi qismi mo‘l natriy gidrokarbonat bilan, ikkinchi qismi mo‘l etanol bilan (sulfat kislota ishtirokida) reaksiyaga kirishtirildi. Reaksiyalar to‘liq boradi deb hisoblang.`, [['Birinchi qismdan ajralgan gaz hajmini (l, n.sh.) toping.', 11.2 * k, 6, R`${F('CH3COOH + NaHCO3 -> CH3COONa + CO2 + H2O')}; ${M(`${d(k / 2)}\\cdot22{,}4=${d(11.2 * k)}`)} l.`], ['Birinchi qismdan hosil bo‘lgan tuz massasini (g) toping.', 41 * k, 6, R`${M(`${d(k / 2)}\\cdot82=${d(41 * k)}`)} g.`], ['Ikkinchi qismdan hosil bo‘lgan organik moddaning nomini yozing.', ['etilasetat', 'sirka etil efir', 'sirka kislotaning etil efiri', 'etil asetat', 'etilatsetat'], 6, `${F('CH3COOH + C2H5OH -> CH3COOC2H5 + H2O')} — eterifikatsiya.`], ['Shu moddaning massasini (g) toping.', 44 * k, 7, R`${M(`${d(k / 2)}\\cdot88=${d(44 * k)}`)} g.`]], [[Mr('CH3COOH'), 60], [Mr('CH3COONa'), 82], [Mr('CH3COOC2H5'), 88]]); }),
  ],
  43: [
    T('Anorganik kimyo: yozma ish', (r) => { const x = r.int(1, 6) / 10; const y = r.int(1, 6) / 10; need(x !== y); const m = 27 * x + 64 * y; return written(`Alyuminiy va misdan iborat ${cm(m)} g aralashma mo‘l xlorid kislota bilan ishlanganda ${cm(33.6 * x)} l (n.sh.) vodorod ajraldi.`, [['Aralashmadagi alyuminiy massasini (g) toping.', 27 * x, 7, R`${F('2Al + 6HCl -> 2AlCl3 + 3H2')}; ${M(`\\nu(Al)=\\dfrac{${d(33.6 * x)}}{22{,}4}\\cdot\\dfrac23=${d(x)}`)} mol, ${M(`${d(x)}\\cdot27=${d(27 * x)}`)} g.`], ['Kislotada erimay qolgan metall massasini (g) toping.', 64 * y, 5, R`Mis erimaydi: ${M(`${d(m)}-${d(27 * x)}=${d(64 * y)}`)} g.`], [`Hosil bo‘lgan ${F('AlCl3')} massasini (g) toping.`, 133.5 * x, 6, R`${M(`${d(x)}\\cdot133{,}5=${d(133.5 * x)}`)} g.`], [`Qolgan metallni konsentrlangan nitrat kislotada eritganda ajraladigan ${F('NO2')} hajmini (l, n.sh.) toping.`, 44.8 * y, 7, R`${F('Cu + 4HNO3 -> Cu(NO3)2 + 2NO2 + 2H2O')}; ${M(`${d(y)}\\cdot2\\cdot22{,}4=${d(44.8 * y)}`)} l.`]], [[Mr('AlCl3'), 133.5], [(33.6 * x) / 22.4, 1.5 * x]]); }),
    T('Anorganik kimyo: yozma ish', (r) => { const k = r.int(2, 12) / 10; return written(`${cm(100 * k)} g ohaktosh (toza ${F('CaCO3')}) to‘liq parchalangunicha qizdirildi. Qattiq qoldiq suvda so‘ndirildi, ajralgan gaz esa mo‘l natriy gidroksid eritmasiga yuttirildi.`, [['Parchalanishda ajralgan gaz hajmini (l, n.sh.) toping.', 22.4 * k, 6, R`${F('CaCO3 -> CaO + CO2')}; ${M(`${d(k)}\\cdot22{,}4=${d(22.4 * k)}`)} l.`], ['Qattiq qoldiq massasini (g) toping.', 56 * k, 6, R`${M(`${d(k)}\\cdot56=${d(56 * k)}`)} g.`], ['Qoldiqdan olingan so‘ndirilgan ohak massasini (g) toping.', 74 * k, 6, R`${F('CaO + H2O -> Ca(OH)2')}; ${M(`${d(k)}\\cdot74=${d(74 * k)}`)} g.`], ['Gaz yuttirilganda hosil bo‘lgan o‘rta tuz massasini (g) toping.', 106 * k, 7, R`${F('CO2 + 2NaOH -> Na2CO3 + H2O')}; ${M(`${d(k)}\\cdot106=${d(106 * k)}`)} g.`]], [[Mr('CaCO3'), 100], [Mr('CaO') + 18, Mr('Ca(OH)2')], [Mr('Na2CO3'), 106]]); }),
  ],
};

const fam = (rows) => rows.map(([x, ok, bad, e]) => T('Gulli o‘simliklar oilalari', (r) => tq(r, x, ok, bad, e, OK)));
const O = ['burchoqdoshlar', 'karamdoshlar', 'ituzumdoshlar', 'ra’nodoshlar', 'bug‘doydoshlar', 'gulxayridoshlar', 'murakkabguldoshlar', 'loladoshlar', 'qovoqdoshlar']; const not = (ok) => O.filter((x) => x !== ok);
export const biologiya = {
  15: fam([
    ['Beda va yerong‘oq qaysi oilaga mansub?', O[0], not(O[0]), 'Ularning guli kapalaksimon, mevasi dukkak.'], ['Karam va sholg‘om qaysi oilaga mansub?', O[1], not(O[1]), 'To‘rt gultojbargli, mevasi qo‘zoq.'], ['Kartoshka va baqlajon qaysi oilaga mansub?', O[2], not(O[2]), 'Gultojbarglari qo‘shilgan, mevasi rezavor.'],
    ['Olma va o‘rik qaysi oilaga mansub?', O[3], not(O[3]), 'Gultojbargi 5 ta, changchisi ko‘p.'], ['Makkajo‘xori va arpa qaysi oilaga mansub?', O[4], not(O[4]), 'Bir urug‘pallali, mevasi don.'], ['Gulxayri va g‘o‘za qaysi oilaga mansub?', O[5], not(O[5]), 'Changchi iplari qo‘shilib naycha hosil qiladi.'],
    ['Bo‘tako‘z va qoqio‘t qaysi oilaga mansub?', O[6], not(O[6]), 'Mayda gullari savatcha to‘pgulda.'], ['Piyozboshli, oddiy gulqo‘rg‘onli lola turkumi qaysi oilaga mansub?', O[7], not(O[7]), 'Gulqo‘rg‘oni oddiy, 6 bargli.'], ['Tarvuz va qovun qaysi oilaga mansub?', O[8], not(O[8]), 'Palakli, jingalakli, ayrim jinsli gulli o‘simliklar.'],
    ['Ildizidagi tugunaklarda azot to‘plovchi bakteriyalar yashaydigan o‘simliklar oilasini toping.', O[0], not(O[0]), 'Shu sababli dukkakli ekinlar tuproqni azotga boyitadi.'],
  ]),
  25: each('Evolutsiya omillari', [
    ['Populyatsiyada allellar nisbatining tasodifan o‘zgarishi qanday ataladi?', 'genlar dreyfi', ['jinsiy tanlanish', 'mimikriya', 'modifikatsiya'], 'Genlar dreyfi kichik populyatsiyalarda kuchli bo‘ladi.'],
    ['Evolutsiyaning elementar birligini toping.', 'populyatsiya', ['individ', 'biotsenoz', 'hujayra'], 'Alohida individ emas, populyatsiya genofondi o‘zgaradi.'],
    ['Bir turga mansub organizmlarning ozuqa va joy uchun kurashi yashash uchun kurashning qaysi turi?', 'tur ichidagi kurash', ['turlararo kurash', 'noqulay sharoitga qarshi kurash', 'sun’iy tanlanish'], 'Ehtiyojlari bir xil bo‘lgani uchun u eng keskin kurashdir.'],
    ['Qurg‘oqchilikda suvni tejaydigan o‘simliklarning omon qolishi yashash uchun kurashning qaysi turiga misol?', 'noqulay sharoitga qarshi kurash', ['tur ichidagi kurash', 'turlararo kurash', 'jinsiy tanlanish'], 'Bu yerda jonsiz tabiat omili — suv tanqisligi ta’sir qiladi.'],
    ['Darvin fikricha, madaniy o‘simlik navlari va hayvon zotlarining xilma-xilligiga nima sabab?', 'sun’iy tanlash', ['tabiiy tanlanish', 'genlar dreyfi', 'geografik alohidalanish'], 'Inson o‘ziga foydali belgili organizmlarni tanlab ko‘paytiradi.'],
    ['Muhit o‘zgarmagan sharoitda belgining o‘rtacha qiymatini saqlaydigan tanlanish shaklini toping.', 'stabillashtiruvchi', ['harakatlantiruvchi', 'dizruptiv', 'sun’iy'], 'U chetlanishlarni bartaraf etib, o‘rtacha belgini saqlaydi.'],
    ['Qushlar tumshug‘ining ozuqa turiga qarab har xil shaklda bo‘lishi evolutsiyaning qaysi yo‘nalishiga misol?', 'idioadaptatsiya', ['aromorfoz', 'umumiy degeneratsiya', 'biologik regress'], 'Tuzilish darajasi o‘zgarmay, xususiy moslanish yuz bergan.'],
    ['Biologik progress belgisini toping.', 'tur sonining va arealining ortishi', ['tur sonining kamayishi', 'arealning torayishi', 'kenja turlarning yo‘qolishi'], 'Progressda guruh ko‘payadi, areali kengayadi, yangi turlar paydo bo‘ladi.'],
    ['Turli ajdodli organizmlarning o‘xshash muhitda o‘xshash belgilar hosil qilishi qanday ataladi?', 'konvergensiya', ['divergensiya', 'aromorfoz', 'degeneratsiya'], 'Masalan, akula va delfin tanasining shakli.'],
    ['Bir ajdoddan kelib chiqqan guruhlarda belgilarning tobora farqlanib borishi qanday ataladi?', 'divergensiya', ['konvergensiya', 'regress', 'mimikriya'], 'Divergensiya natijasida gomologik a’zolar hosil bo‘ladi.'],
  ]),
  27: each('Evolutsiya dalillari', [
    ['Odamdagi qaysi a’zo rudimentga misol bo‘ladi?', 'ko‘richak chuvalchangsimon o‘simtasi', ['qo‘l barmoqlari', 'ko‘z gavhari', 'jag‘ tishlari'], 'Rudiment — ajdodda rivojlangan, hozir ahamiyatini ancha yo‘qotgan a’zo.'],
    ['Atavizmga misolni toping.', 'odamda ko‘p juft sut bezlari rivojlanishi', ['odamda dumg‘aza suyagining borligi', 'odamda ko‘richakning borligi', 'odamda qosh va kiprikning borligi'], 'Atavizm — ayrim individlardagina ajdod belgisining qaytishi.'],
    ['Homilaning rivojlanish bosqichlarini solishtirish evolutsiyaning qaysi dalillarini beradi?', 'embriologik', ['paleontologik', 'biogeografik', 'biokimyoviy'], 'Turli umurtqalilar homilasi dastlabki bosqichda o‘xshash.'],
    ['Qazilma qoldiqlarni qaysi fan o‘rganadi?', 'paleontologiya', ['embriologiya', 'sistematika', 'sitologiya'], 'Paleontologiya qadimgi organizmlar qoldig‘ini o‘rganadi.'],
    ['Sudralib yuruvchilar va qushlar belgilarini birlashtirgan qazilma formani toping.', 'arxeopteriks', ['ixtiozavr', 'latimeriya', 'mamont'], 'Uning patlari ham, tishlari va uzun dumi ham bo‘lgan.'],
    ['Panjaqanotli baliqlardan hozirgacha saqlanib qolgan «tirik qazilma»ni toping.', 'latimeriya', ['akula', 'zog‘ora baliq', 'lansetnik'], 'Latimeriya 1938-yilda topilgan.'],
    ['Quyidagilardan gomologik a’zolar juftini toping.', 'it oyog‘i va odam qo‘li', ['kapalak qanoti va qush qanoti', 'baliq jabrasi va qisqichbaqa jabrasi', 'ninachi qanoti va ko‘rshapalak qanoti'], 'Ikkalasi umurtqalilarning besh barmoqli oyog‘idan kelib chiqqan.'],
    ['No‘xat jingalagi va kaktus tikani qaysi organning shakl o‘zgarishi?', 'bargning', ['poyaning', 'ildizning', 'gulning'], 'Kelib chiqishi bir — gomologik organlar.'],
    ['Barcha tirik organizmlarda genetik kodning umumiyligi nimani tasdiqlaydi?', 'ularning kelib chiqishi umumiyligini', ['ularning bir muhitda yashashini', 'ularning bir xil oziqlanishini', 'ularning bir vaqtda paydo bo‘lganini'], 'Kodning universalligi — molekulyar dalil.'],
    ['Otning qazilma ajdodlari qatorida barmoqlar soni qanday o‘zgargan?', 'kamaygan', ['ko‘paygan', 'o‘zgarmagan', 'avval kamayib, so‘ng ko‘paygan'], 'Ochiq dashtda tez yugurishga moslanish natijasida bitta barmoq qolgan.'],
  ]),
  33: [
    T('Hayvonlarning qon aylanishi', (r) => g6rows(r, 'Hayvonlar (33–35) va ularning qon aylanish xususiyatlari (A–F) berilgan.', (x) => `${x}ga xos xususiyatni toping.`, [['Zog‘ora baliq', 'yuragi ikki kamerali, bitta qon aylanish doirasi bor'], ['Ko‘lbaqa', 'yuragi uch kamerali, ikki doira bor'], ['Kaltakesak', 'uch kamerali yurak, qorinchasida chala to‘siq'], ['Kaptar', 'to‘rt kamerali yurak, o‘ng aorta yoyi'], ['Chigirtka', 'qon aylanishi ochiq, yuragi naysimon'], ['Yomg‘ir chuvalchangi', 'qon aylanishi yopiq, halqasimon tomirlari «yurak» vazifasida']])),
    T('Olimlar', (r) => g6rows(r, 'Kashfiyotlar (33–35) va olimlar (A–F) berilgan.', (x) => `${x} qaysi olim nomi bilan bog‘liq?`, [['Irsiyat qonunlarining ochilishi', 'G. Mendel'], ['DNK qo‘sh spirali modeli', 'J. Uotson va F. Krik'], ['Tabiiy tanlanish nazariyasi', 'Ch. Darvin'], ['Shartli reflekslar ta’limoti', 'I. P. Pavlov'], ['Penitsillinning ochilishi', 'A. Fleming'], ['Biosfera ta’limoti', 'V. I. Vernadskiy'], ['Irsiyatning xromosoma nazariyasi', 'T. Morgan']])),
    T('Hujayra organoidlari', (r) => g6rows(r, 'Vazifalar (33–35) va hujayra tuzilmalari (A–F) berilgan.', (x) => `${x} qaysi tuzilmada amalga oshadi?`, [['Oqsil sintezi', 'ribosoma'], ['Kislorodli nafas olish', 'mitoxondriya'], ['Fotosintez', 'xloroplast'], ['Hujayra ichida hazm qilish', 'lizosoma'], ['Moddalarni qadoqlash', 'Golji majmuasi'], ['Irsiy axborotni saqlash', 'yadro']])),
    T('Qon elementlari va plazma', (r) => g6rows(r, 'Vazifalar (33–35) va ularni bajaruvchi tarkibiy qismlar (A–F) berilgan.', (x) => `${x} vazifasini qaysi biri bajaradi?`, [['Kislorod tashish', 'eritrotsit'], ['Fagotsitoz', 'leykotsit'], ['Qon ivishini boshlash', 'trombotsit'], ['Antigenni zararsizlantirish', 'antitana'], ['Ivishda erimaydigan iplar hosil qilish', 'fibrin'], ['Eritrotsitda gazni biriktirish', 'gemoglobin']])),
    T('Ekologik munosabatlar', (r) => g6rows(r, 'Organizmlar juftlari (33–35) va munosabat turlari (A–F) berilgan.', same, [['Zarpechak va beda', 'parazitizm'], ['Bo‘ri va quyon', 'yirtqichlik'], ['Suvo‘t va zamburug‘ (lishaynikda)', 'mutualizm'], ['Akula va yopishqoq baliq', 'kommensalizm'], ['Bir ekindagi begona o‘t va bug‘doy', 'raqobat'], ['Penitsill zamburug‘i va bakteriya', 'antibioz']])),
    T('O‘simlik to‘qimalari', (r) => g6rows(r, 'To‘qimalar (33–35) va ularning vazifalari (A–F) berilgan.', (x) => `${x}ning vazifasini toping.`, [['Ksilema', 'suv va mineral tuzlarni yuqoriga tashish'], ['Floema', 'organik moddalarni tashish'], ['Kambiy', 'poyani yo‘g‘onlashtirish'], ['Epiderma', 'yosh organlarni himoya qilish'], ['Sklerenxima', 'mustahkamlik berish'], ['Ustunsimon to‘qima', 'fotosintez']])),
    T('Gormonal buzilishlar', (r) => g6rows(r, 'Holatlar (33–35) va ularning sabablari (A–F) berilgan.', (x) => `${x}ning sababini toping.`, [['Pakanalik', 'bolalikda o‘sish gormoni yetishmasligi'], ['Gigantizm', 'bolalikda o‘sish gormoni ortiqchaligi'], ['Akromegaliya', 'katta yoshda o‘sish gormoni ortiqchaligi'], ['Qandli diabet', 'insulin yetishmasligi'], ['Bazedov kasalligi', 'tiroksin ortiqchaligi'], ['Endemik buqoq', 'ovqatda yod yetishmasligi']])),
    T('Fermentlar', (r) => g6rows(r, 'Fermentlar (33–35) va ular parchalaydigan moddalar (A–F) berilgan.', (x) => `${x} qaysi moddani parchalaydi?`, [['Pepsin', 'oqsil'], ['Amilaza', 'kraxmal'], ['Lipaza', 'yog‘'], ['Laktaza', 'sut shakari'], ['Nukleaza', 'nuklein kislota'], ['Katalaza', 'vodorod peroksid']])),
    T('Biologiya fanlari', (r) => g6rows(r, 'Fanlar (33–35) va ularning o‘rganish obyektlari (A–F) berilgan.', (x) => `${x} nimani o‘rganadi?`, [['Sitologiya', 'hujayrani'], ['Gistologiya', 'to‘qimalarni'], ['Ornitologiya', 'qushlarni'], ['Ixtiologiya', 'baliqlarni'], ['Mikologiya', 'zamburug‘larni'], ['Entomologiya', 'hasharotlarni'], ['Embriologiya', 'homila rivojlanishini']])),
    T('Ko‘payish usullari', (r) => g6rows(r, 'Organizmlar (33–35) va ularga xos jinssiz (vegetativ) ko‘payish usullari (A–F) berilgan.', (x) => `${x}ga xos usulni toping.`, [['Gidra', 'kurtaklanish'], ['Amyoba', 'ikkiga bo‘linish'], ['Qirqquloq', 'spora hosil qilish'], ['Kartoshka', 'tugunak orqali'], ['Lola', 'piyozbosh orqali'], ['Qulupnay', 'gajaklar orqali']])),
    T('Mitoz bosqichlari', (r) => g6rows(r, 'Jarayonlar (33–35) va hujayra siklining bosqichlari (A–F) berilgan.', (x) => `${x} qaysi bosqichda kuzatiladi?`, [['DNKning ikki hissa ortishi', 'interfaza'], ['Yadro qobig‘ining yemirilib, xromosomalarning spirallashishi', 'profaza'], ['Xromosomalarning ekvatorda joylashishi', 'metafaza'], ['Xromatidalarning qutblarga tortilishi', 'anafaza'], ['Yangi yadrolarning shakllanishi', 'telofaza'], ['Sitoplazmaning ikkiga bo‘linishi', 'sitokinez']])),
  ],
  39: [
    ['AaBb × AABB chatishtirishdan olingan avlodda nechta xil genotip uchraydi?', 4, '2 · 2 = 4'], ['Aabb × aaBb chatishtirishdan olingan avlodda nechta xil fenotip uchraydi?', 4, '2 · 2 = 4'], ['AaBbccDd genotipli organizm nechta xil gameta hosil qiladi?', 8, 'C bo‘yicha gomozigota: 2³ = 8'], ['AaBb × aaBb chatishtirishdan 240 ta avlod olindi. Ulardan nechtasi aabb genotipli bo‘ladi?', 30, '240 · 1/2 · 1/4 = 30'], ['AaBbCc × aaBbcc chatishtirishdan olingan avlodda nechta xil genotip uchraydi?', 12, '2 · 3 · 2 = 12'],
    ['AaBb × AaBb chatishtirishdan 320 ta avlod olindi. Ulardan nechtasida faqat birinchi belgi dominant bo‘ladi?', 60, '320 · 3/16 = 60'], ['AaBbCc × AaBbCc chatishtirishdan 256 ta avlod olindi. Ulardan nechtasida uchala belgi dominant bo‘ladi?', 108, '256 · 27/64 = 108'], ['Aa × aa chatishtirishdan 180 ta avlod olindi. Ulardan nechtasi retsessiv belgili bo‘ladi?', 90, '180 · 1/2 = 90'], ['AaBb × AaBb chatishtirishdan 192 ta avlod olindi. Ulardan nechtasi ikkala gen bo‘yicha gomozigotali bo‘ladi?', 48, '192 · 4/16 = 48'], ['AABb × AaBb chatishtirishdan 280 ta avlod olindi. Ulardan nechtasi AABb genotipli bo‘ladi?', 70, '280 · 1/2 · 1/2 = 70'],
  ].map(([q, v, e]) => T('Duragaylash masalalari', () => on1(`${q} (Genlar mustaqil, dominantlik to‘liq.)`, v, `${e}.`, OK))),
};

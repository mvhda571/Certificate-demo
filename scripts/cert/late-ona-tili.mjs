// Ona tili va adabiyot: 14–23-variantlar uchun qoliplar (har o'rinda 10 tadan). Hammasi original; qoidalar va faktlar konspektlarga mos.
// Qator: [savol, to'g'ri javob, [uchta xato javob], izoh].
import { T, tq, open } from './kit.mjs';
import { s18, s23, s28 } from './late-ona-tili-matn.mjs';
const QS = (topic, rows) => rows.map(([q, ok, bad, e]) => T(topic, (r) => tq(r, q, ok, bad, e)));

const IMLO = 'Barcha so‘zlari imlo jihatdan to‘g‘ri yozilgan qatorni toping.';
const BELGI = 'Tinish belgilari to‘g‘ri qo‘llangan gapni toping.';
const XATO = (gap) => `Gapning qaysi raqamli qismida imlo xatosi bor?\n${gap}`;
const s1 = QS('Imlo qoidalari', [
  [IMLO, 'bahor, baxt, mehr', ['baxor, baxt, mehr', 'bahor, baht, mehr', 'bahor, baxt, mexr'], 'Bahor va mehr — h bilan, baxt — x bilan yoziladi.'],
  [XATO('(1) Ertalab muzeyga borib, (2) qadimiy buyumlarni ko‘rdik, (3) ekskursiya boshlovchisi ularning (4) tarihini so‘zlab berdi.'), '4', ['1', '2', '3'], 'Tarix so‘zi h bilan emas, x bilan yoziladi: tarixini.'],
  [IMLO, 'xohish, hashamat, xizmat', ['hohish, hashamat, xizmat', 'xohish, xashamat, xizmat', 'xohish, hashamat, hizmat'], 'To‘g‘risi: xohish (x, h), hashamat (h), xizmat (x).'],
  [IMLO, 'metall, kilogramm, million', ['metal, kilogramm, million', 'metall, kilogram, million', 'metall, kilogramm, milion'], 'O‘zlashma so‘zlarda qo‘sh undosh saqlanadi: metall, kilogramm, million.'],
  [XATO('(1) Bog‘bon ko‘chatlarni (2) tartip bilan ekdi, (3) so‘ng ularga suv quydi (4) va atrofini tozaladi.'), '2', ['1', '3', '4'], 'Talaffuzda «tartip» eshitilsa ham, tartib yoziladi.'],
  [IMLO, 'a’lo, da’vat, ma’no', ['alo, da’vat, ma’no', 'a’lo, davat, ma’no', 'a’lo, da’vat, mano'], 'Uchala so‘z ham tutuq belgisi bilan yoziladi.'],
  [IMLO, 'shamol, shaftoli, shaxmat', ['shomol, shaftoli, shaxmat', 'shamol, shaptoli, shaxmat', 'shamol, shaftoli, shahmat'], 'To‘g‘risi: shamol, shaftoli (f), shaxmat (x).'],
  [XATO('(1) Do‘stimning maslaxati bilan (2) sport to‘garagiga yozildim (3) va har kuni ertalab (4) yugurishni odat qildim.'), '1', ['2', '3', '4'], 'Maslahat so‘zi h bilan yoziladi: maslahati.'],
  [IMLO, 'muvozanat, mukammal, muhabbat', ['muvozanat, mukamal, muhabbat', 'muvozanat, mukammal, muhabat', 'muozanat, mukammal, muhabbat'], 'Muvozanat — v bilan, mukammal — ikki «m», muhabbat — ikki «b» bilan.'],
  [IMLO, 'kitobxon, xonadon, dasturxon', ['kitobhon, xonadon, dasturxon', 'kitobxon, honadon, dasturxon', 'kitobxon, xonadon, dasturhon'], '-xon, xona va xon qismlari x bilan yoziladi.']]);

const s2 = QS('Qo‘shimchalar va qo‘shma so‘zlar imlosi', [
  ['Barcha qo‘shma so‘zlari to‘g‘ri yozilgan qatorni toping.', 'gultojixo‘roz, belbog‘, asalari', ['gultoji xo‘roz, belbog‘, asalari', 'gultojixo‘roz, bel bog‘, asalari', 'gultojixo‘roz, belbog‘, asal ari'], 'Bir narsaning nomini bildirgan bu qo‘shma otlar qo‘shib yoziladi.'],
  ['Juft so‘zlarning hammasi to‘g‘ri yozilgan qatorni toping.', 'baxt-saodat, asta-sekin, ota-ona', ['baxt saodat, asta-sekin, ota-ona', 'baxt-saodat, asta sekin, ota-ona', 'baxt-saodat, asta-sekin, otaona'], 'Juft so‘zlar chiziqcha bilan yoziladi.'],
  ['«-u, -yu» yuklamalari barcha birikmalarda to‘g‘ri yozilgan qatorni toping.', 'yosh-u qari, kecha-yu kunduz, do‘st-u dushman', ['yoshu qari, kecha-yu kunduz, do‘st-u dushman', 'yosh-u qari, kechayu kunduz, do‘st-u dushman', 'yosh-u qari, kecha-yu kunduz, do‘st u dushman'], '-u (-yu) yuklamasi o‘zidan oldingi so‘zdan chiziqcha bilan ajratiladi.'],
  ['Tartib sonlar raqam bilan to‘g‘ri yozilgan qatorni toping.', '7-sinf, XXI asr, 2026-yil', ['7-sinf, XXI-asr, 2026-yil', '7 sinf, XXI asr, 2026-yil', '7-sinf, XXI asr, 2026 yil'], 'Arab raqamidan keyin chiziqcha qo‘yiladi, rim raqamidan keyin qo‘yilmaydi.'],
  ['Egalik qo‘shimchasi qo‘shilganda barcha so‘zlarining oxirgi undoshi o‘zgaradigan qatorni toping.', 'yurak, tilak, bilak', ['yurak, idrok, tilak', 'ishtirok, tilak, bilak', 'yurak, bilak, huquq'], 'Yuragi, tilagi, bilagi; lekin idroki, ishtiroki, huquqi.'],
  ['Egalik qo‘shimchasi qo‘shilganda barcha so‘zlarida unli tushadigan qatorni toping.', 'burun, singil, o‘g‘il', ['burun, qalam, singil', 'o‘g‘il, maktab, burun', 'singil, daftar, o‘g‘il'], 'Burni, singlisi, o‘g‘li: ikkinchi bo‘g‘indagi unli tushadi.'],
  ['Jo‘nalish kelishigi qo‘shimchasi barcha so‘zlarda to‘g‘ri yozilgan qatorni toping.', 'tog‘ga, bargga, eshikka', ['tog‘qa, bargga, eshikka', 'tog‘ga, bargka, eshikka', 'tog‘ga, bargga, eshikga'], 'g‘ va g dan keyin -ga, k dan keyin -ka yoziladi.'],
  ['Bosh harflar to‘g‘ri qo‘llangan qatorni toping.', 'O‘zbekiston Respublikasi, Oliy Majlis, Toshkent shahri', ['O‘zbekiston respublikasi, Oliy Majlis, Toshkent shahri', 'O‘zbekiston Respublikasi, Oliy majlis, Toshkent shahri', 'O‘zbekiston Respublikasi, Oliy Majlis, Toshkent Shahri'], 'Davlat va oliy organ nomida har so‘z bosh harf bilan; «shahri» — turdosh ot.'],
  ['Qisqartma otlarga qo‘shimcha to‘g‘ri qo‘shilgan qatorni toping.', 'BMTga, AQShdan, MDHning', ['BMT-ga, AQShdan, MDHning', 'BMTga, AQSh-dan, MDHning', 'BMTga, AQShdan, MDH ning'], 'Qisqartma otlarga qo‘shimchalar qo‘shib yoziladi.'],
  ['Barcha so‘zlari bo‘g‘inga to‘g‘ri ajratilib ko‘chirilgan qatorni toping.', 'mak-tab, si-ngil, ma’-no', ['mak-tab, sin-gil, ma’-no', 'ma-ktab, si-ngil, ma’-no', 'mak-tab, si-ngil, ma-’no'], '«ng» bitta tovush bo‘lgani uchun birga ko‘chiriladi, tutuq belgisi oldingi bo‘g‘inda qoladi.']]);

const s3 = QS('Lug‘at boyligi: so‘zlarning ma’no munosabati', [
  ['Zid ma’noli so‘zlar juftini toping.', 'kamtar – takabbur', ['kamtar – kamsuqum', 'saxiy – himmatli', 'jasur – botir'], 'Kamtar va takabbur — antonim, qolganlari ma’nodosh.'],
  ['Nuqtalar o‘rniga mos so‘zlar juftini toping.\n1) Chavandoz otining …ini tuzatdi.\n2) Sog‘liq boylikdan … .', 'abzal; afzal', ['afzal; abzal', 'abzal; abzal', 'afzal; afzal'], 'Abzal — ot anjomi, afzal — yaxshiroq: paronimlar.'],
  ['Barcha so‘zlari ma’nodosh bo‘lgan qatorni toping.', 'jasur, botir, dovyurak', ['jasur, qo‘rqoq, botir', 'botir, saxiy, dovyurak', 'dovyurak, jasur, loqayd'], 'Jasur, botir, dovyurak — qo‘rqmas kishini bildiradi.'],
  ['Barcha so‘zlari shakldosh (omonim) bo‘la oladigan qatorni toping.', 'uch, soch, yosh', ['uch, maktab, yosh', 'soch, daftar, uch', 'yosh, daryo, soch'], 'Uch (son, fe’l), soch (ot, fe’l), yosh (ko‘z yoshi, navqiron) — omonimlar.'],
  ['«Shirin» so‘zi ko‘chma ma’noda qo‘llangan gapni toping.', 'Qizaloq shirin kulib qo‘ydi.', ['Qovun juda shirin ekan.', 'Shirin nok tez sotildi.', 'Choyga shirin qiyom qo‘shdi.'], 'Kulgining mazasi bo‘lmaydi — yoqimli ma’nosida qo‘llangan.'],
  ['«Oltin» so‘zi o‘z ma’nosida qo‘llangan gapni toping.', 'Zargar oltin uzuk yasadi.', ['Onamning qo‘li oltin.', 'Yoshlik — oltin davr.', 'Kuz bog‘ni oltin rangga bo‘yadi.'], 'Uzuk oltin metallidan yasalgan — o‘z ma’no.'],
  ['Ijobiy bo‘yoqqa ega bo‘lgan so‘zni toping.', 'chehra', ['bashara', 'turq', 'aft'], 'Chehra — ijobiy, qolganlari salbiy bo‘yoqli ma’nodoshlar.'],
  ['Ma’no darajasi asta-sekin kuchayib boradigan qatorni toping.', 'shabada, shamol, bo‘ron', ['bo‘ron, shamol, shabada', 'shamol, shabada, bo‘ron', 'shabada, bo‘ron, shamol'], 'Shabada — yengil, shamol — kuchliroq, bo‘ron — eng kuchlisi.'],
  ['Barcha so‘zlari yangi paydo bo‘lgan so‘z (neologizm) bo‘lgan qatorni toping.', 'chat, sayt, smartfon', ['chat, omoch, sayt', 'smartfon, qozi, chat', 'sayt, dubulg‘a, smartfon'], 'Omoch, qozi, dubulg‘a — tarixiy so‘zlar.'],
  ['Nuqtalar o‘rniga mos so‘zlar juftini toping.\n1) U qiyinchilikka qaramay, o‘qishga … qildi.\n2) Hovlida … chinor o‘sardi.', 'azm; azim', ['azim; azm', 'azm; azm', 'azim; azim'], 'Azm — qat’iy qaror, azim — ulkan: paronimlar.']]);

const s4 = QS('Iboralar', [
  ['«Yuragi dov bermaslik» iborasining ma’nosini toping.', 'botina olmaslik', ['shoshilib qolish', 'xafa bo‘lish', 'charchab qolish'], 'Yuragi dov bermaslik — jur’at qila olmaslik.'],
  ['«Qovog‘idan qor yog‘adi» iborasi qanday odamga nisbatan qo‘llanadi?', 'juda xo‘mraygan', ['sovqotib qolgan', 'uyqusi kelgan', 'soch-soqoli oqargan'], 'Bu ibora qovog‘i soliq, xo‘mraygan odam haqida aytiladi.'],
  ['«Og‘ziga talqon solgandek» iborasining ma’nosini toping.', 'gapirmay, jim turib', ['ochiqib, shoshib', 'to‘yib, huzur qilib', 'maqtanib, ko‘p gapirib'], 'Talqon solgan og‘iz ochilmaydi — jim turgan odam haqida.'],
  ['«Bir yoqadan bosh chiqarmoq» iborasining ma’nosini toping.', 'ahil bo‘lib harakat qilmoq', ['bir xil kiyim kiymoq', 'birdan paydo bo‘lmoq', 'o‘zaro bahslashib qolmoq'], 'Bu ibora hamjihatlikni bildiradi.'],
  ['«Tepa sochi tikka bo‘ldi» iborasining ma’nosini toping.', 'qattiq g‘azablandi', ['uyqudan turdi', 'sovuqdan titradi', 'sochini turmakladi'], 'Bu ibora jahl chiqqan holatni bildiradi.'],
  ['Tarkibida ibora bo‘lgan gapni toping.', 'U qulog‘ini ding qilib tingladi.', ['U qulog‘ini shifokorga ko‘rsatdi.', 'U qulog‘iga zirak taqib oldi.', 'U qulog‘ini ro‘mol bilan yopdi.'], '«Qulog‘ini ding qilmoq» — diqqat bilan eshitmoq.'],
  ['«Yo‘liga ko‘z tikmoq» iborasiga ma’nodosh iborani toping.', 'ko‘zi to‘rt bo‘lmoq', ['ko‘zi moshdek ochilmoq', 'ko‘z yummoq', 'ko‘zdan qolmoq'], 'Ikkala ibora ham «intiq kutmoq» ma’nosida.'],
  ['O‘zaro zid ma’noli iboralar berilgan qatorni toping.', 'qo‘li ochiq – qo‘li qattiq', ['boshi osmonga yetmoq – og‘zi qulog‘ida', 'ko‘zi to‘rt bo‘lmoq – yo‘liga ko‘z tikmoq', 'tepa sochi tikka bo‘lmoq – jahli chiqmoq'], 'Qo‘li ochiq — saxiy, qo‘li qattiq — xasis.'],
  ['«Ko‘zi moshdek ochildi» iborasining ma’nosini toping.', 'haqiqatni anglab, hushyor tortdi', ['uyqusi kelib, esnay boshladi', 'uzoqdagi narsani aniq ko‘rdi', 'sevinib, ko‘ziga yosh oldi'], 'Ibora aldangan yoki xato qilgan odam haqiqatni tushunganda aytiladi.'],
  ['Ibora noo‘rin qo‘llangan gapni toping.', 'U yeng shimarib, ishni chala tashladi.', ['Hamma yeng shimarib, hasharga kirishdi.', 'U ishni yeng uchida qilib, tanbeh eshitdi.', 'Ular bir yoqadan bosh chiqarib, uyni bitirdi.'], 'Yeng shimarmoq — g‘ayrat bilan kirishmoq; ishni chala tashlash bunga zid.']]);

const USLUB = ['ilmiy uslub', 'badiiy uslub', 'rasmiy uslub', 'publitsistik uslub', 'so‘zlashuv uslubi'];
const uslub = (gap, ok, skip, e) => [`«${gap}» gapi qaysi uslubga xos?`, ok, USLUB.filter((x) => x !== ok && x !== skip), e];
const s5 = QS('Til birliklari uslubiyati', [
  uslub('Mazkur shartnoma ikki nusxada tuzildi va imzolangan kundan kuchga kiradi', 'rasmiy uslub', 'ilmiy uslub', 'Hujjatga xos qolip: «mazkur», «kuchga kiradi».'),
  ['Uslubiy jihatdan noto‘g‘ri tuzilgan gapni toping.', 'Ot uzoqdan ma’radi.', ['Qo‘y uzoqdan ma’radi.', 'Ot uzoqdan kishnadi.', 'Xo‘roz tongda qichqirdi.'], 'Ot ma’ramaydi, kishnaydi.'],
  uslub('Fotosintez jarayonida o‘simlik karbonat angidrid va suvdan organik modda hosil qiladi', 'ilmiy uslub', 'so‘zlashuv uslubi', 'Atamalar va aniq ma’lumot — ilmiy uslub belgisi.'),
  ['Ortiqcha so‘z qo‘llangan gapni toping.', 'Biz avvaldan oldindan tayyorlandik.', ['Biz imtihonga oldindan tayyorlandik.', 'Biz avval o‘qib, keyin yozdik.', 'Biz tayyorgarlikni erta boshladik.'], '«Avvaldan» va «oldindan» bir ma’noda, bittasi ortiqcha.'],
  uslub('Tong bo‘zardi, yulduzlar birin-ketin charchagan ko‘zini yumdi', 'badiiy uslub', 'rasmiy uslub', 'Yulduzlar jonlantirilgan — obrazli tasvir.'),
  ['Kelishik qo‘shimchasi noto‘g‘ri tanlangan gapni toping.', 'Men bu kitobga yoqtirdim.', ['Men bu kitobga qiziqdim.', 'Men bu kitobdan foydalandim.', 'Men bu kitobni tugatdim.'], 'Yoqtirmoq fe’li tushum kelishigini talab qiladi: kitobni yoqtirdim.'],
  uslub('Shahrimizda o‘tgan xayriya marafonida minglab yurtdoshlarimiz faol ishtirok etdi', 'publitsistik uslub', 'badiiy uslub', 'Jamoatchilikni voqeadan xabardor qiluvchi gazeta uslubi.'),
  ['Kesimi egasiga shaxs-sonda mos kelmagan gapni toping.', 'Siz ertaga kelasan.', ['Siz ertaga kelasiz.', 'Sen ertaga kelasan.', 'Biz ertaga kelamiz.'], '«Siz» — II shaxs ko‘plik: kelasiz.'],
  uslub('Voy, buncha kech qolding, oshing sovib qoldi-ku', 'so‘zlashuv uslubi', 'badiiy uslub', 'Undov, yuklama va erkin ohang — kundalik suhbat belgisi.'),
  ['Tasviriy ifoda to‘g‘ri izohlangan qatorni toping.', 'o‘rmon shohi – sher', ['oq oltin – kumush', 'zangori ekran – oyna', 'qora oltin – ko‘mir'], 'Oq oltin — paxta, zangori ekran — televizor, qora oltin — neft.']]);

const s6 = QS('Tinish belgilari', [
  [BELGI, 'Ona yurting – oltin beshiging.', ['Ona – yurting oltin beshiging.', 'Ona yurting oltin – beshiging.', 'Ona yurting, oltin beshiging.'], 'Ega ham, kesim ham ot: ular orasiga tire qo‘yiladi.'],
  [BELGI, 'Eh, qanday go‘zal tong!', ['Eh qanday, go‘zal tong!', 'Eh qanday go‘zal, tong!', 'Eh, qanday, go‘zal tong?'], 'Undov so‘zdan keyin vergul, his-hayajon gap oxiriga undov belgisi qo‘yiladi.'],
  [BELGI, 'Ustoz: «Kitob o‘qing», – dedi.', ['Ustoz «Kitob: o‘qing», – dedi.', 'Ustoz, «Kitob o‘qing» dedi.', 'Ustoz «Kitob o‘qing» – dedi:'], 'Muallif gapi ko‘chirma gapni o‘rab kelsa, oldidan ikki nuqta, keyin vergul va tire qo‘yiladi.'],
  [BELGI, 'Ertalab turdim, yuvindim, choy ichdim.', ['Ertalab, turdim yuvindim, choy ichdim.', 'Ertalab turdim yuvindim choy, ichdim.', 'Ertalab turdim, yuvindim choy ichdim.'], 'Uyushiq kesimlar orasiga vergul qo‘yiladi.'],
  ['Qaysi gapda tushib qolgan ikki nuqtani qo‘yish kerak?', 'Savatda uch xil meva bor edi olma, nok, uzum.', ['Savatda olma, nok va uzum bor edi.', 'Savatdagi olmani ukamga berdim.', 'Savatga nok solib, bozorga jo‘nadi.'], 'Umumlashtiruvchi birikma «uch xil meva»dan keyin ikki nuqta qo‘yiladi.'],
  [BELGI, 'Yo‘lda, maktab yonida, do‘stimni ko‘rdim.', ['Yo‘lda maktab, yonida do‘stimni ko‘rdim.', 'Yo‘lda, maktab yonida do‘stimni, ko‘rdim.', 'Yo‘lda maktab yonida, do‘stimni, ko‘rdim.'], 'Ajratilgan hol ikki tomondan vergul bilan ajratiladi.'],
  [BELGI, 'Agar havo ochilsa, toqqa chiqamiz.', ['Agar, havo ochilsa toqqa chiqamiz.', 'Agar havo, ochilsa toqqa chiqamiz.', 'Agar havo ochilsa toqqa, chiqamiz.'], 'Ergash gap bosh gapdan vergul bilan ajratiladi.'],
  ['Qaysi gapda vergul tushib qolgan?', 'U keldi biroq hech narsa demadi.', ['U jimgina kelib o‘tirdi.', 'U keldi va indamay o‘tirdi.', 'U bugun ham kechikib keldi.'], 'Zidlov bog‘lovchisi «biroq»dan oldin vergul qo‘yiladi.'],
  ['Qaysi gapning oxiriga undov belgisi qo‘yiladi?', 'Yashasin ozod Vatanimiz', ['Vatanimiz qachon ozod bo‘lgan', 'Vatanimiz haqida she’r yozdim', 'Vatanimiz tarixini o‘rganyapmiz'], 'Birinchisi — his-hayajon gap; qolganlari so‘roq va darak gaplar.'],
  [BELGI, 'Nazarimda, bu yo‘l qisqaroq.', ['Nazarimda bu yo‘l, qisqaroq.', 'Nazarimda bu, yo‘l qisqaroq.', 'Nazarimda: bu yo‘l qisqaroq.'], '«Nazarimda» — kirish so‘z, vergul bilan ajratiladi.']]);

const s7 = QS('So‘z tarkibi va yasalishi. Fe’lning vazifa shakllari', [
  ['Barcha so‘zlari yasama bo‘lgan qatorni toping.', 'gulzor, bilimli, tuzsiz', ['gulzor, daraxt, tuzsiz', 'bilimli, osmon, gulzor', 'tuzsiz, bilimli, daryo'], 'Daraxt, osmon, daryo — tub so‘zlar.'],
  ['Faqat shakl yasovchi qo‘shimchalar olgan so‘zni toping.', 'kitoblarim', ['sportchilar', 'tilchidan', 'mehnatkashga'], 'Kitob + -lar + -im; qolganlarida -chi, -kash so‘z yasagan.'],
  ['Barcha so‘zlari sifat bo‘lgan qatorni toping.', 'aqlli, kuzgi, beg‘ubor', ['aqlli, kuzda, beg‘ubor', 'aqllilik, kuzgi, beg‘ubor', 'aqlli, kuzgi, bag‘ridan'], 'Aqlli, kuzgi, beg‘ubor — qanday? so‘rog‘iga javob beradi.'],
  ['Barcha so‘zlari fe’ldan yasalgan ot bo‘lgan qatorni toping.', 'qatlama, terim, tutqich', ['terim, tuzdon, tutqich', 'bog‘bon, qatlama, terim', 'tutqich, temirchi, qatlama'], 'Qatla + -ma, ter + -im, tut + -qich; tuzdon, bog‘bon, temirchi — otdan yasalgan.'],
  ['Sifatdosh aniqlovchi vazifasida kelgan gapni toping.', 'Ochilgan gullar hovlini bezadi.', ['Gullar kechagina ochilgan.', 'Gullar ochilib, hovlini bezadi.', 'Gullarning ochilishi quvontirdi.'], 'Qanday gullar? — ochilgan. Ikkinchi gapda «ochilgan» — kesim.'],
  ['Harakat nomi to‘ldiruvchi vazifasida kelgan gapni toping.', 'U rasm chizishni yaxshi ko‘radi.', ['Rasm chizish qiziqarli mashg‘ulot.', 'U rasm chizib, charchab qoldi.', 'Rasm chizgan bola sovrin oldi.'], 'Nimani yaxshi ko‘radi? — chizishni. Birinchi xato variantda «chizish» — ega.'],
  ['Ko‘makchi fe’l imkoniyat ma’nosini bildirgan gapni toping.', 'Ukam daryoda suza oladi.', ['Ukam daryoda suza boshladi.', 'Ukam narigi qirg‘oqqa suzib ketdi.', 'Ukam belgilangan joygacha suzib bo‘ldi.'], 'Suza oladi — imkoniyat; boshladi — boshlanish, ketdi — yo‘nalish, bo‘ldi — tugallanish.'],
  ['Kesimi shart maylida bo‘lgan ergash gap qatnashgan gapni toping.', 'Vaqtida kelsang, ulgurasan.', ['Vaqtida kel va ulgur.', 'Vaqtida kelgan yigit ulgurdi.', 'Vaqtida kelish hammaga foydali.'], '-sa qo‘shimchasi shart maylini hosil qiladi.'],
  ['Ravishdosh harakatning qanday bajarilganini (holatni) bildirgan gapni toping.', 'Qizcha kulib javob berdi.', ['Qor yog‘gach, hamma yoq oqardi.', 'U kitob olgani kutubxonaga kirdi.', 'U kelguncha biz ishni tugatdik.'], 'Qanday javob berdi? — kulib. -gach, -guncha — payt, -gani — maqsad.'],
  ['«Gulchilarimizdan» so‘zida nechta shakl yasovchi qo‘shimcha bor?', '3', ['1', '2', '4'], 'Gul + -chi (so‘z yasovchi) + -lar + -imiz + -dan: uchta shakl yasovchi.']]);

const s8 = QS('Fe’l nisbatlari', [
  ['Aniq (bosh) nisbatdagi fe’l qatnashgan gapni toping.', 'Onam tandirda non yopdi.', ['Nonlar tandirda yopildi.', 'Onam qo‘shnimizga non yoptirdi.', 'Qo‘shnilar birga non yopishdi.'], 'Harakatni ega o‘zi bajargan, nisbat qo‘shimchasi yo‘q.'],
  ['Barcha fe’llari birgalik nisbatida bo‘lgan qatorni toping.', 'yozishdi, kulishdi, ko‘rishdi', ['yozildi, kulishdi, ko‘rishdi', 'yozishdi, kuldirdi, ko‘rishdi', 'yozishdi, kulishdi, ko‘rindi'], '-ish (-sh) qo‘shimchasi birgalik nisbatini hosil qiladi.'],
  ['Barcha fe’llari orttirma nisbatda bo‘lgan qatorni toping.', 'qurdirdi, ishlatdi, uchirdi', ['qurildi, ishlatdi, uchirdi', 'qurdirdi, ishlashdi, uchirdi', 'qurdirdi, ishlatdi, uchdi'], '-dir, -t, -ir — orttirma nisbat qo‘shimchalari.'],
  ['Bo‘lishsiz shakldagi fe’l qatnashgan gapni toping.', 'U bu haqda gapirmadi.', ['Onam qatlama pishirdi.', 'U menga bosma harflarni ko‘rsatdi.', 'Ustoz eritma tayyorladi.'], 'Gapirmadi — bo‘lishsiz fe’l; qatlama, bosma, eritma so‘zlarida -ma so‘z yasagan.'],
  ['Kelasi zamon ma’nosidagi fe’l qatnashgan gapni toping.', 'Ertaga imtihon topshiramiz.', ['Kecha imtihon topshirdik.', 'Hozir imtihon topshiryapmiz.', 'O‘shanda imtihon topshirgan edik.'], 'Ertaga … topshiramiz — harakat nutq paytidan keyin bajariladi.'],
  ['«-ish» («-sh») qo‘shimchasi harakat nomini hosil qilgan gapni toping.', 'O‘qish har kimga zarur.', ['Bolalar baravar o‘qishdi.', 'Do‘stlar birga kulishdi.', 'Ular ko‘chada ko‘rishdi.'], 'O‘qish — harakat nomi, ega vazifasida; qolganlarida birgalik nisbati.'],
  ['Barcha fe’llari o‘zlik nisbatida bo‘lgan qatorni toping.', 'taqindi, tarandi, yuvindi', ['taqdirdi, tarandi, yuvindi', 'taqindi, taradi, yuvindi', 'taqindi, tarandi, yuvildi'], 'O‘zlik nisbatida harakat bajaruvchining o‘ziga qaratiladi.'],
  ['O‘timsiz «uxlamoq» fe’lini o‘timli fe’lga aylantiradigan qo‘shimchani toping.', '-t', ['-sh', '-ma', '-gan'], 'Uxla + -t: onasi bolani uxlatdi. Orttirma nisbat fe’lni o‘timli qiladi.'],
  ['II shaxs ko‘plik shaklidagi fe’lni toping.', 'keldingiz', ['keldik', 'kelding', 'keldilar'], '-ngiz — II shaxs ko‘plik; keldik — I shaxs, kelding — II shaxs birlik, keldilar — III shaxs.'],
  ['Qo‘shma fe’l qatnashgan gapni toping.', 'Biz unga yordam berdik.', ['Biz unga qalam berdik.', 'Biz unga guldasta berdik.', 'Biz unga kitob berdik.'], 'Yordam bermoq — bir tushunchani bildirgan qo‘shma fe’l; qolganlarida «berdik» — sodda fe’l.']]);

const s9 = QS('Kelishik va egalik shakllari', [
  ['Qaratqich kelishigi belgisiz qo‘llangan gapni toping.', 'Shahar ko‘chalari gavjum.', ['Shaharning ko‘chalari gavjum.', 'Shahar juda gavjum edi.', 'Shaharda ko‘chalar gavjum.'], 'Shahar(ning) ko‘chalari — -ning tushirilgan.'],
  ['Tushum kelishigi belgisiz qo‘llangan gapni toping.', 'Singlim gul terdi.', ['Singlim gulni uzib oldi.', 'Singlim gulga suv quydi.', 'Singlim guldek ochildi.'], 'Nima(ni) terdi? — gul: -ni tushirilgan.'],
  ['Jo‘nalish kelishigidagi so‘z o‘rin ma’nosini ifodalagan gapni toping.', 'Bolalar bog‘ga kirishdi.', ['Bolalar bobosiga yordam berishdi.', 'Bolalar ertalabga tayyor bo‘lishdi.', 'Bolalar qo‘shiqqa qiziqishdi.'], 'Qayerga kirishdi? — bog‘ga. Bobosiga, qo‘shiqqa — to‘ldiruvchi, ertalabga — payt.'],
  ['O‘rin-payt kelishigidagi so‘z payt ma’nosini ifodalagan gapni toping.', 'Akam bahorda keladi.', ['Akam shaharda yashaydi.', 'Kitobim akamda qoldi.', 'Akam zavodda ishlaydi.'], 'Qachon keladi? — bahorda.'],
  ['Barcha so‘zlari birinchi shaxs ko‘plikdagi egalik qo‘shimchasini olgan qatorni toping.', 'maktabimiz, ustozimiz, yurtimiz', ['maktabim, ustozimiz, yurtimiz', 'maktabimiz, ustozingiz, yurtimiz', 'maktabimiz, ustozimiz, yurti'], '-imiz — I shaxs ko‘plik qo‘shimchasi.'],
  ['«Bobom bog‘dan uzumni uzib, bozorga jo‘natdi» gapida nechta kelishik qo‘shimchasi qo‘llangan?', '3', ['2', '4', '5'], '-dan, -ni, -ga: uchta. «Bobom» — bosh kelishikda, qo‘shimchasiz.'],
  ['Kelishik qo‘shimchasi noto‘g‘ri qo‘llangan gapni toping.', 'Men do‘stimni ishonaman.', ['Men do‘stimga ishonaman.', 'Men do‘stimni hurmat qilaman.', 'Men do‘stimdan faxrlanaman.'], 'Ishonmoq fe’li jo‘nalish kelishigini talab qiladi: do‘stimga.'],
  ['Chiqish kelishigidagi so‘z qiyoslash ma’nosini ifodalagan gapni toping.', 'Olma nokdan shirin ekan.', ['Olma shoxdan uzilib tushdi.', 'Olmadan sharbat tayyorlandi.', 'Olmalar bog‘dan keltirildi.'], 'Olma nok bilan qiyoslangan.'],
  ['«Vaqtning qadriga yet» gapida qaysi kelishik qo‘shimchalari qo‘llangan?', 'qaratqich va jo‘nalish', ['qaratqich va tushum', 'tushum va jo‘nalish', 'qaratqich va chiqish'], '-ning — qaratqich, -ga — jo‘nalish kelishigi.'],
  ['III shaxs egalik qo‘shimchasini «-si» shaklida oladigan so‘zlar qatorini toping.', 'ona, bobo, lola', ['ona, maktab, bobo', 'qalam, lola, ona', 'bobo, daftar, lola'], 'Unli bilan tugagan so‘zlarga -si, undosh bilan tugaganlariga -i qo‘shiladi.']]);

const s10 = QS('Gap bo‘laklari va so‘z birikmasi', [
  ['Moslashuv yo‘li bilan bog‘langan so‘z birikmasini toping.', 'bog‘ning havosi', ['toza havo', 'havoga qaramoq', 'tez yugurmoq'], 'Qaratqich kelishigi va egalik qo‘shimchasi bir-biriga moslashgan.'],
  ['Payt holi qatnashgan gapni toping.', 'Ular tunda yo‘lga chiqdi.', ['Ular piyoda yo‘lga chiqdi.', 'Ular baland tog‘ga chiqdi.', 'Ular qo‘rqmasdan yo‘lga chiqdi.'], 'Qachon chiqdi? — tunda.'],
  ['«Keksa bog‘bon yosh nihollarni mehr bilan parvarish qildi» gapining kesimini toping.', 'parvarish qildi', ['mehr bilan', 'yosh nihollarni', 'keksa bog‘bon'], 'Parvarish qilmoq — qo‘shma fe’l, bitta kesim.'],
  ['«Ustoz bizga qiziqarli hikoya aytib berdi» gapidagi vositasiz to‘ldiruvchini toping.', 'hikoya', ['bizga', 'ustoz', 'qiziqarli'], 'Nima(ni) aytib berdi? — hikoya. Bizga — vositali to‘ldiruvchi.'],
  ['Uyushiq kesimli gapni toping.', 'Bola kuldi va yugurib ketdi.', ['Bola va opasi baravar kuldi.', 'Bola otasi va onasini quchdi.', 'Bola bugun va ertaga dam oladi.'], 'Nima qildi? — kuldi va yugurib ketdi. Qolganlarida ega, to‘ldiruvchi va hol uyushgan.'],
  ['Qaratqich aniqlovchi qatnashgan gapni toping.', 'Shaharning ko‘chalari yorug‘.', ['Yorug‘ ko‘chalar gavjum edi.', 'Beshta ko‘cha ta’mirlandi.', 'Rassom Karimov ko‘chani chizdi.'], 'Nimaning ko‘chalari? — shaharning. Yorug‘, beshta — sifatlovchi, rassom — izohlovchi.'],
  ['Otli birikmani toping.', 'kitobning muqovasi', ['kitobni o‘qimoq', 'kitobga qaramoq', 'sekin varaqlamoq'], 'Hokim so‘zi ot (muqova) — otli birikma.'],
  ['Atov gapni toping.', 'Sokin tun.', ['Tun sokin edi.', 'Tun cho‘kdi.', 'Tun bo‘yi qor yog‘di.'], 'Atov gapda narsa yoki hodisaning borligi nomini aytish bilan bildiriladi.'],
  ['Yig‘iq sodda gapni toping.', 'Bahor keldi.', ['Erta bahor keldi.', 'Bahor yurtimizga keldi.', 'Bahor asta keldi.'], 'Faqat ega va kesimdan iborat gap — yig‘iq gap.'],
  ['«Mening ukam bu yil kollejga kirdi» gapida nechta gap bo‘lagi bor?', '5', ['3', '4', '6'], 'Mening (aniqlovchi), ukam (ega), bu yil (payt holi), kollejga (o‘rin holi), kirdi (kesim): beshta.']]);

const s11 = QS('Qo‘shma gaplar', [
  ['Shart ma’nosidagi ergash gap qatnashgan gapni toping.', 'Vaqting bo‘lsa, kinoga boramiz.', ['Vaqti yo‘q edi, shuning uchun bormadi.', 'Vaqt yetdi va film boshlandi.', 'Vaqti bor edi, lekin bormadi.'], '-sa shakli shart ma’nosini bildiradi.'],
  ['Payt ma’nosidagi ergash gap qatnashgan gapni toping.', 'Qachon bahor kelsa, o‘shanda turnalar qaytadi.', ['Qayerda suv bo‘lsa, o‘sha yerda hayot bor.', 'Qancha izlansang, shuncha topasan.', 'Kim mehnat qilsa, o‘sha yutadi.'], 'Qachon – o‘shanda: payt; qayerda – o‘sha yerda: o‘rin.'],
  ['Bog‘lovchisiz qo‘shma gapni toping.', 'Osmon ochildi, qushlar sayradi.', ['Osmon ochildi va qushlar sayradi.', 'Osmon ochilsa, qushlar sayraydi.', 'Osmon ochildi, lekin qushlar jim edi.'], 'Qismlar faqat ohang bilan bog‘langan.'],
  ['Zidlov bog‘lovchili bog‘langan qo‘shma gapni toping.', 'U chaqirdi, biroq hech kim chiqmadi.', ['U chaqirdi va hamma chiqdi.', 'U chaqirsa, hamma chiqadi.', 'U chaqirdi, hamma chiqdi.'], 'Biroq — zidlov bog‘lovchisi.'],
  ['Aniqlovchi ergash gapli qo‘shma gapni toping.', 'Shunday odamlar borki, ularni unutib bo‘lmaydi.', ['Shuni bilingki, vaqt orqaga qaytmaydi.', 'Niyatim shuki, hamma sog‘ bo‘lsin.', 'Kim ko‘p o‘qisa, o‘sha ko‘p biladi.'], 'Qanday odamlar? — ergash gap «shunday» aniqlovchisini izohlagan.'],
  ['«Qo‘ng‘iroq chalindi, eshiklar ochildi va bolalar hovliga chiqdi» gapi nechta sodda gapdan tuzilgan?', '3', ['1', '2', '4'], 'Uchta kesimlik belgisi: chalindi, ochildi, chiqdi; har birining o‘z egasi bor.'],
  ['O‘rin ma’nosidagi ergash gap qatnashgan gapni toping.', 'Qayerda do‘st bo‘lsa, o‘sha yer obod.', ['Qachon do‘st kelsa, o‘shanda uy to‘ladi.', 'Kim do‘st bo‘lsa, o‘sha yordam beradi.', 'Do‘st kelsa, uyimiz fayzga to‘ladi.'], 'Qayerda – o‘sha yer: o‘rin ma’nosi.'],
  ['«Kitobni asrang, chunki u — xazina» gapining turini toping.', 'sabab ergash gapli qo‘shma gap', ['maqsad ergash gapli qo‘shma gap', 'shart ergash gapli qo‘shma gap', 'bog‘lovchisiz qo‘shma gap'], 'Chunki — sabab ergash gapni bog‘laydi.'],
  ['Sodda gapni toping.', 'Bobom har kuni tongda turib, bog‘ni aylanadi.', ['Bobom turdi, buvim choy qo‘ydi.', 'Bobom tursa, biz ham turamiz.', 'Bobom turdi va hamma uyg‘ondi.'], 'Bitta ega va bitta kesim bor: bobom … aylanadi; «turib» — hol.'],
  ['Ko‘chirma gapli qo‘shma gapni toping.', 'Ustam: «Shoshma», – dedi.', ['Ustam shoshmaslikni aytdi.', 'Ustam shoshmasdan gapirdi.', 'Ustam, shoshmang, dam oling.'], 'O‘zganing gapi aynan keltirilgan va muallif gapi bor.']]);

const s12 = QS('O‘zlashtirma gap va lug‘aviy qatlamlar', [
  ['Karim: «Men ertaga kelaman», – dedi. Ushbu ko‘chirma gapning o‘zlashtirma gapga to‘g‘ri aylantirilgan shaklini toping.', 'Karim ertaga kelishini aytdi.', ['Karim ertaga kelishimni aytdi.', 'Karim ertaga kelganini aytdi.', 'Karim ertaga kelaman aytdi.'], 'Kelasi zamon — harakat nomi (kelish), I shaxs III shaxsga o‘tadi: kelishini.'],
  ['Eskirgan so‘z va uning hozirgi muqobili to‘g‘ri berilgan qatorni toping.', 'lashkar – qo‘shin', ['dudoq – qosh', 'mushovara – safar', 'bitik – bozor'], 'Dudoq — lab, mushovara — kengash, bitik — yozuv.'],
  ['Barcha so‘zlari tilshunoslik atamasi bo‘lgan qatorni toping.', 'fonema, morfema, leksema', ['fonema, molekula, leksema', 'morfema, hosila, fonema', 'leksema, hujayra, morfema'], 'Molekula — kimyo va fizika, hosila — matematika, hujayra — biologiya atamasi.'],
  ['Barcha so‘zlari kulolchilikka oid bo‘lgan qatorni toping.', 'xumdon, charx, sir', ['xumdon, sandon, charx', 'charx, moki, sir', 'sir, randa, xumdon'], 'Sandon — temirchilik, moki — to‘quvchilik, randa — duradgorlik anjomi.'],
  ['Onam menga: «Eshikni yop», – dedi. Ushbu ko‘chirma gapning o‘zlashtirma gapga to‘g‘ri aylantirilgan shaklini toping.', 'Onam menga eshikni yopishimni aytdi.', ['Onam menga eshikni yopishini aytdi.', 'Onam menga eshikni yopganimni aytdi.', 'Onam menga eshikni yop aytdi.'], 'Buyruq — harakat nomi, bajaruvchi so‘zlovchi: yopishimni.'],
  ['Barcha so‘zlari rus tili orqali o‘zlashgan bo‘lgan qatorni toping.', 'traktor, telefon, konsert', ['traktor, bahor, telefon', 'kitob, konsert, traktor', 'telefon, maktab, konsert'], 'Bahor — fors-tojikcha, kitob va maktab — arabcha o‘zlashmalar.'],
  ['Barcha so‘zlari turkiy (o‘z) qatlamga mansub bo‘lgan qatorni toping.', 'tosh, suv, yulduz', ['tosh, kitob, suv', 'maktab, yulduz, tosh', 'suv, daraxt, yulduz'], 'Kitob, maktab — arabcha, daraxt — fors-tojikcha o‘zlashma.'],
  ['Muallif gapi ko‘chirma gap o‘rtasida kelgan gapni toping.', '«Ertaga, – dedi otam, – toqqa chiqamiz».', ['«Ertaga toqqa chiqamiz», – dedi otam.', 'Otam: «Ertaga toqqa chiqamiz», – dedi.', 'Otam ertaga toqqa chiqishimizni aytdi.'], 'Ko‘chirma gap «dedi otam» bilan ikkiga bo‘lingan.'],
  ['Ustoz mendan: «Kitobni o‘qidingmi?» – deb so‘radi. Ushbu ko‘chirma gapning o‘zlashtirma gapga to‘g‘ri aylantirilgan shaklini toping.', 'Ustoz mendan kitobni o‘qigan-o‘qimaganimni so‘radi.', ['Ustoz mendan kitobni o‘qigan-o‘qimaganini so‘radi.', 'Ustoz mendan kitobni o‘qidingmi deb aytdi.', 'Ustoz mendan kitobni o‘qiyotganimni so‘radi.'], '-mi yuklamali so‘roq juft sifatdosh bilan beriladi: o‘qigan-o‘qimaganimni.'],
  ['So‘zlarning ma’nolari misollar bilan tushuntirib beriladigan lug‘at turini toping.', 'izohli lug‘at', ['imlo lug‘ati', 'tarjima lug‘ati', 'talaffuz lug‘ati'], 'Izohli lug‘at so‘z ma’nosini, imlo lug‘ati yozilishini, talaffuz lug‘ati aytilishini ko‘rsatadi.']]);

// ---- Adabiyot ----
const s13 = QS('Adabiyot nazariyasi', [
  ['Qofiyasida shakldosh so‘zlar qo‘llanishi shart bo‘lgan to‘rtlik janrini toping.', 'tuyuq', ['ruboiy', 'fard', 'qit’a'], 'Tuyuqning sharti — tajnis.'],
  ['Fikrni isbotlash uchun she’rda xalq maqolini keltirish san’atini toping.', 'irsoli masal', ['talmeh', 'tajnis', 'nido'], 'Irsoli masal — maqol, hikmatli so‘z keltirish.'],
  ['Shoirning bilgan narsasini bilmaslikka olib, savol berish san’atini toping.', 'tajohil ul-orif', ['husni ta’lil', 'tardi aks', 'irsoli masal'], 'Masalan: «Bu yuzmi yoki gulmi?» mazmunidagi savollar.'],
  ['Birinchi misra oxiridagi so‘zning keyingi misra boshida takrorlanishi qaysi san’at?', 'tasbe', ['tasdir', 'tajnis', 'ta’did'], 'Tasbe — oxiri boshda; tasdir — bayt boshidagi so‘z oxirida takrorlanadi.'],
  ['«Yuzing go‘zallikda gul kabidir» gapida tashbihning asosini (o‘xshash belgini) toping.', 'go‘zallikda', ['yuzing', 'gul', 'kabidir'], 'Yuz — o‘xshamish, gul — o‘xshatilmish, kabi — vosita, go‘zallikda — asos.'],
  ['Safar xotiralari va ular bilan bog‘liq tafsilotlarni aks ettirgan asar janrini toping.', 'sayohatnoma', ['marsiya', 'munozara', 'chiston'], 'O‘zbek adabiyotida bu janr asoschisi — Muqimiy.'],
  ['Insonning ichki kechinmalari va his-tuyg‘ularini tasvirlovchi adabiy turni toping.', 'lirika', ['epos', 'drama', 'publitsistika'], 'Lirika — yunoncha «lira» so‘zidan.'],
  ['Narsa-hodisalarni birin-ketin sanab ketishga asoslangan san’atni toping.', 'ta’did', ['tazod', 'tardi aks', 'tasbe'], 'Masalan: «Dardga to‘lding, g‘amga to‘lding, telba bo‘lding» (Yassaviy).'],
  ['Ramziy qahramonlarning bahsi asosiga qurilgan janrni toping.', 'munozara', ['marsiya', 'masal', 'qasida'], 'Eng qadimgi namunasi — «Qish va Bahor» munozarasi.'],
  ['Qofiyadan keyin aynan takrorlanib keladigan so‘z qanday nomlanadi?', 'radif', ['raviy', 'vazn', 'band'], 'Raviy — qofiyaning tirgak tovushi, radif — qofiyadan keyingi takror.']]);
const s17 = QS('Mumtoz adabiyot va folklor', [
  ['«Devoni hikmat» muallifini toping.', 'Ahmad Yassaviy', ['Ahmad Yugnakiy', 'Yusuf Xos Hojib', 'Mahmud Koshg‘ariy'], 'Hikmatlarda ilohiy ishq va nafsga qarshi kurash targ‘ib etilgan.'],
  ['«Qisasi Rabg‘uziy» nechta qissadan iborat?', '72', ['33', '86', '99'], 'Asarda payg‘ambarlar haqidagi 72 qissa jamlangan.'],
  ['Atoyi qaysi hukmdor saroyida xizmat qilgan?', 'Mirzo Ulug‘bek', ['Husayn Boyqaro', 'Umarxon', 'Muhammad Rahimxon'], 'Atoyi — XV asr shoiri, Ulug‘bek saroyida xizmat qilgan.'],
  ['«Otashnafas shoir» deb ta’riflangan, Namanganda tug‘ilgan ijodkorni toping.', 'Boborahim Mashrab', ['Zokirjon Furqat', 'Muhammad Rizo Ogahiy', 'Turdi Farog‘iy'], 'Mashrab — o‘zbek tasavvuf adabiyotini yangi bosqichga ko‘targan shoir.'],
  ['Uvaysiyning chistonlari berilgan qatorni toping.', '«Anor», «Yong‘oq»', ['«Sog‘indim», «Anor»', '«Yong‘oq», «Firoqnoma»', '«Kashmirda», «Yong‘oq»'], '«Sog‘indim» — Uvaysiy g‘azali, «Firoqnoma» — Nodira, «Kashmirda» — Furqat asari.'],
  ['Furqatning «Sayding qo‘yaber, sayyod...» asaridagi sayd va sayyod obrazlari nimani bildiradi?', 'tutqun inson va zolim kuchni', ['oshiq va uning do‘stini', 'ustoz va shogirdni', 'bahor va qish faslini'], 'Sayd — ov (ohu), sayyod — ovchi: ozodlikdan mahrum inson va zolim timsoli.'],
  ['O‘zbek adabiyotida sayohatnoma janriga asos solgan shoirni toping.', 'Muqimiy', ['Zavqiy', 'Mashrab', 'Ogahiy'], 'Muqimiy Qo‘qondan Shohimardon, Farg‘ona va Isfaraga sayohatlarini yozgan.'],
  ['«Ajab ermas» muxammasi muallifini toping.', 'Zavqiy', ['Avaz O‘tar', 'Furqat', 'Hamza'], 'Zavqiy — Qo‘qonlik yirik hajvchi shoir.'],
  ['Alisher Navoiyning turkiy tildagi to‘rt devoni qanday umumiy nom bilan ataladi?', '«Xazoyin ul-ma’oniy»', ['«Nazm ul-javohir»', '«Majolis un-nafois»', '«Lison ut-tayr»'], 'G‘aroyib, Navodir, Badoye’, Favoyid — «Chor devon».'],
  ['«Qutadg‘u bilig»dagi qaysi qahramon qanoat ramzi hisoblanadi?', 'O‘zg‘urmish', ['Kuntug‘di', 'Oyto‘ldi', 'O‘gdulmish'], 'Kuntug‘di — adolat, Oyto‘ldi — davlat, O‘gdulmish — aql.']]);

// ---- Tahlil (36–44): [umumiy matn, a savol, a javoblar, b savol, b javoblar, izoh] ----
export const LATE_AB2 = {
  36: [
    ['«Gulzorlar» so‘zi berilgan.', 'So‘zning o‘zagini yozing.', ['gul'], 'So‘z yasovchi qo‘shimchani yozing.', ['-zor', 'zor'], 'Gul + -zor (so‘z yasovchi) + -lar (shakl yasovchi).'],
    ['«Singlim» so‘zi berilgan.', 'So‘zning qo‘shimchasiz to‘liq shaklini yozing.', ['singil'], 'Qo‘shimcha qo‘shilganda yuz bergan fonetik hodisani yozing.', ['tovush tushishi', 'tushish', 'unli tushishi', 'tovush tushish'], 'Singil + -im: ikkinchi «i» tushadi.'],
    ['«Yuragim» so‘zi berilgan.', 'So‘zning qo‘shimchasiz to‘liq shaklini yozing.', ['yurak'], 'Qaysi undosh jaranglisiga almashgan?', ['k', 'k undoshi'], 'Yurak + -im → yuragim: k → g.'],
    ['«Suvsiz» so‘zi berilgan.', 'So‘zning o‘zagini yozing.', ['suv'], 'Yasalgan so‘z qaysi so‘z turkumiga mansub?', ['sifat', 'sifat so‘z turkumi'], 'Suv (ot) + -siz → suvsiz (sifat): suvsiz cho‘l.'],
    ['«Kitobimdan» so‘zi berilgan.', 'Egalik qo‘shimchasini yozing.', ['-im', 'im'], 'Kelishik qo‘shimchasini yozing.', ['-dan', 'dan'], 'Kitob + -im (I shaxs birlik) + -dan (chiqish kelishigi).'],
    ['«Shunga» so‘zi berilgan.', 'So‘zning qo‘shimchasiz shaklini yozing.', ['shu'], 'Qaysi tovush orttirilgan?', ['n', 'n tovushi', 'n undoshi'], 'Shu + -ga → shunga: «n» ortadi.'],
    ['«Tinglovchi» so‘zi berilgan.', 'So‘z qaysi fe’ldan yasalgan? (asosini yozing)', ['tingla', 'tingla-', 'tinglamoq'], 'So‘z yasovchi qo‘shimchani yozing.', ['-vchi', 'vchi', '-ovchi', 'ovchi'], 'Tingla + -(o)vchi — shaxs oti.'],
    ['«So‘roq» so‘zi berilgan.', 'So‘z qaysi fe’ldan yasalgan? (asosini yozing)', ['so‘ra', 'so‘ra-', 'so‘ramoq'], 'So‘z yasalganda «a» unlisi qaysi unliga almashgan?', ['o', 'o unlisi'], 'So‘ra + -q → so‘roq: a → o.'],
    ['«Yettov» so‘zi berilgan.', 'So‘z qaysi sondan hosil qilingan?', ['yetti'], 'Bunda qaysi unli tushib qolgan?', ['i', 'i unlisi'], 'Yetti + -ov → yettov: «i» tushadi.'],
    ['«Bilimsiz» so‘zi berilgan.', 'So‘zning o‘zagini yozing.', ['bil', 'bil-', 'bilmoq'], 'So‘zda nechta so‘z yasovchi qo‘shimcha bor? (raqam bilan)', ['2', 'ikki', 'ikkita'], 'Bil + -im (bilim) + -siz (bilimsiz): ikkalasi ham yangi so‘z yasagan.']],
  37: [
    ['«Abzal – afzal» juftligi berilgan.', '«Ot anjomi» ma’nosidagi so‘zni yozing.', ['abzal'], '«Yaxshiroq» ma’nosidagi so‘zni yozing.', ['afzal'], 'Abzal — egar-jabduq, afzal — yaxshiroq: paronimlar.'],
    ['1) Hovlida ot kishnadi. 2) Koptokni menga ot.', 'Ikkala gapda qo‘llangan shakldosh so‘zni yozing.', ['ot'], 'Bu so‘z ikkinchi gapda qaysi so‘z turkumiga mansub?', ['fe’l', 'fe’l so‘z turkumi'], 'Ot — omonim: 1-gapda ot (hayvon), 2-gapda fe’l (otmoq).'],
    ['Eskirgan so‘zlar: lashkar, dudoq.', '«Lashkar» so‘zining hozirgi muqobilini yozing.', ['qo‘shin', 'armiya'], '«Dudoq» so‘zining hozirgi muqobilini yozing.', ['lab'], 'Lashkar — qo‘shin, dudoq — lab: arxaizmlar.'],
    ['«O‘rmon shohi» va «zangori ekran» tasviriy ifodalari berilgan.', '«O‘rmon shohi» qaysi hayvonni anglatadi?', ['sher', 'arslon', 'sherni'], '«Zangori ekran» nimani anglatadi?', ['televizor', 'televizorni'], 'O‘rmon shohi — sher, zangori ekran — televizor.'],
    ['Yaxshi topib gapirar, yomon qopib gapirar.', '«Yaxshi» so‘ziga zid ma’noda qo‘llangan so‘zni yozing.', ['yomon'], '«Topib» so‘zi bilan ohangdosh so‘zni yozing.', ['qopib'], 'Yaxshi – yomon: antonim; topib – qopib: ohangdosh so‘zlar.'],
    ['Zinapoyadagi sharpani eshitib, bolaning kapalagi uchib ketdi.', 'Gapdagi iborani yozing.', ['kapalagi uchib ketdi', 'kapalagi uchmoq', 'kapalagi uchib ketmoq', 'bolaning kapalagi uchib ketdi'], 'Ibora qanday tuyg‘uni bildiradi? (bir so‘z)', ['qo‘rquv', 'qo‘rqish', 'qo‘rquvni', 'qo‘rqmoq', 'qo‘rqdi', 'cho‘chish'], 'Kapalagi uchmoq — qattiq qo‘rqmoq.'],
    ['Chat, sayt, fleshka.', 'Fan-texnika taraqqiyoti bilan kirib kelgan bunday so‘zlar qanday nomlanadi?', ['neologizm', 'neologizmlar', 'yangi so‘z', 'yangi so‘zlar', 'yangi paydo bo‘lgan so‘zlar'], 'Ma’lumot saqlaydigan qurilmani bildirgan so‘zni yozing.', ['fleshka'], 'Neologizmlar; fleshka — ma’lumot saqlovchi kichik qurilma.'],
    ['«Azm – azim» juftligi berilgan.', '«Ulkan» ma’nosidagi so‘zni yozing.', ['azim'], '«Qat’iy qaror» ma’nosidagi so‘zni yozing.', ['azm'], 'Azim — ulkan (azim chinor), azm — qat’iy qaror (yo‘lga azm qilmoq).'],
    ['1) Yuzing oppoq. 2) Suvda uzoq yuzdi.', 'Birinchi gapdagi «yuzing» so‘ziga ma’nodosh so‘zni (qo‘shimchasiz) yozing.', ['bet', 'chehra', 'aft', 'jamol', 'oraz'], 'Ikkinchi gapdagi «yuzdi» so‘zi qaysi so‘z turkumiga mansub?', ['fe’l', 'fe’l so‘z turkumi'], 'Yuz (bet, chehra) — ot; yuzdi (suzdi) — fe’l.'],
    ['Do‘st achitib gapirar, dushman kuldirib.', '«Do‘st» so‘ziga zid ma’noda qo‘llangan so‘zni yozing.', ['dushman'], '«Achitib» so‘ziga qarshi qo‘yilgan so‘zni yozing.', ['kuldirib'], 'Do‘st – dushman, achitib – kuldirib: zid tushunchalar.']],
  38: [
    ['Sakkizta bola tez yugurdi.', 'Gapdagi sonni yozing.', ['sakkizta'], 'Gapdagi ravishni yozing.', ['tez'], 'Sakkizta — dona son; qanday yugurdi? — tez (ravish).'],
    ['Voy, chelak ag‘darildi!', 'Gapdagi undov so‘zni yozing.', ['voy'], 'Gapdagi fe’lni yozing.', ['ag‘darildi', 'ag‘darilmoq'], 'Voy — his-hayajon undovi, ag‘darildi — fe’l.'],
    ['Siz uchun gul keltirdik.', 'Gapdagi kishilik olmoshini yozing.', ['siz'], 'Gapdagi ko‘makchini yozing.', ['uchun'], 'Siz — kishilik olmoshi, uchun — ko‘makchi.'],
    ['Har kim o‘z ishiga javobgar.', 'Gapdagi belgilash olmoshini yozing.', ['har kim'], 'Gapdagi o‘zlik olmoshini yozing.', ['o‘z'], 'Har kim — belgilash, o‘z — o‘zlik olmoshi.'],
    ['Gullar suvsizlikdan so‘lib qoldi.', 'Gapdagi yetakchi fe’lni yozing.', ['so‘lib', 'so‘lmoq'], 'Gapdagi ko‘makchi fe’lni yozing.', ['qoldi', 'qolmoq'], 'So‘lib — yetakchi, qoldi — ko‘makchi fe’l.'],
    ['Hatto kichkina Nodir qo‘rqmadi.', 'Gapdagi yuklamani yozing.', ['hatto'], 'Gapdagi sifatni yozing.', ['kichkina'], 'Hatto — yuklama, kichkina — sifat.'],
    ['Yuzga kirgan chol hamon tetik.', 'Gapdagi sifatdoshni yozing.', ['kirgan'], 'Gapdagi sifatni yozing.', ['tetik'], 'Kirgan — sifatdosh (-gan), tetik — sifat.'],
    ['Dars tugagach, uyga qaytdik.', 'Gapdagi ravishdoshni yozing.', ['tugagach'], 'Gapning kesimi bo‘lgan fe’lni yozing.', ['qaytdik'], 'Tugagach — ravishdosh (-gach), qaytdik — kesim.'],
    ['Bu savolga kim javob beradi?', 'Gapdagi so‘roq olmoshini yozing.', ['kim'], 'Gapdagi ko‘rsatish olmoshini yozing.', ['bu'], 'Kim — so‘roq, bu — ko‘rsatish olmoshi.'],
    ['Ehtimol, ertaga qor yog‘adi.', 'Gapdagi modal so‘zni yozing.', ['ehtimol'], 'Gapdagi otni yozing.', ['qor'], 'Ehtimol — modal so‘z, qor — ot, ertaga — payt ravishi.']],
  39: [
    ['Tongda qushlar baland sayradi.', 'Gapning egasini yozing.', ['qushlar'], 'Payt holini yozing.', ['tongda'], 'Nimalar sayradi? — qushlar; qachon? — tongda.'],
    ['Bilim – tuganmas xazina.', 'Gapning egasini yozing.', ['bilim'], 'Gapning kesimini yozing.', ['tuganmas xazina', 'xazina'], 'Ega ham, ot kesim ham bosh kelishikda, orasiga tire qo‘yilgan.'],
    ['Ustoz, savolim bor.', 'Undalmani yozing.', ['ustoz'], 'Gapning egasini yozing.', ['savolim'], 'Ustoz — undalma; nimam bor? — savolim.'],
    ['Nazarimda, yomg‘ir tindi.', 'Kirish so‘zni yozing.', ['nazarimda'], 'Gapning egasini yozing.', ['yomg‘ir'], 'Nazarimda — kirish so‘z; nima tindi? — yomg‘ir.'],
    ['Akam, singlim va men bog‘ga bordik.', 'Gapda nechta uyushiq bo‘lak bor? (raqam bilan)', ['3', 'uch', 'uchta'], 'Ular qaysi gap bo‘lagi vazifasida kelgan?', ['ega'], 'Kimlar bordi? — akam, singlim va men: uyushiq egalar.'],
    ['Daryoning suvi muzladi.', 'Qaratqich aniqlovchini yozing.', ['daryoning'], 'Gapning egasini yozing.', ['suvi'], 'Nimaning suvi? — daryoning; nimasi muzladi? — suvi.'],
    ['Muhandis Aliyev loyihani tugatdi.', 'Izohlovchi aniqlovchini yozing.', ['muhandis'], 'Vositasiz to‘ldiruvchini yozing.', ['loyihani'], 'Muhandis — kasbni bildiradi; nimani? — loyihani.'],
    ['Otam menga yangi velosiped oldi.', 'Vositali to‘ldiruvchini yozing.', ['menga'], 'Sifatlovchi aniqlovchini yozing.', ['yangi'], 'Kimga? — menga; qanday velosiped? — yangi.'],
    ['Kasalligidan maktabga bormadi.', 'Sabab holini yozing.', ['kasalligidan'], 'O‘rin holini yozing.', ['maktabga'], 'Nima sababdan? — kasalligidan; qayerga? — maktabga.'],
    ['Biz, yoshlar, kelajakka javobgarmiz.', 'Ajratilgan bo‘lakni yozing.', ['yoshlar'], 'U qaysi so‘zning ma’nosini izohlagan?', ['biz', 'biz so‘zini'], '«Yoshlar» — «biz» egasini izohlagan ajratilgan bo‘lak.']],
  40: [
    ['Kim erta tursa, o‘sha ko‘p ish qiladi.', 'Ergash gapdagi nisbiy so‘zni yozing.', ['kim'], 'Bosh gapda unga mos kelgan so‘zni yozing.', ['o‘sha'], 'Kim – o‘sha: ega ergash gapli qo‘shma gap.'],
    ['Chaqmoq chaqdi, lekin yomg‘ir yog‘madi.', 'Qismlarni bog‘lagan bog‘lovchini yozing.', ['lekin'], 'Bu bog‘lovchi ma’nosiga ko‘ra qaysi turga kiradi?', ['zidlov', 'zidlov bog‘lovchisi', 'zidlovchi'], 'Lekin — zidlov bog‘lovchisi.'],
    ['Bahor keldi, daraxtlar gulladi.', 'Birinchi sodda gapning egasini yozing.', ['bahor'], 'Ikkinchi sodda gapning egasini yozing.', ['daraxtlar'], 'Bog‘lovchisiz qo‘shma gap; egalari — bahor va daraxtlar.'],
    ['Agar u kelsa, ishni boshlaymiz.', 'Ergashtiruvchi bog‘lovchini yozing.', ['agar'], 'Ergash gapning ma’no turini yozing.', ['shart', 'shart ergash gap'], 'Agar … -sa — shart ergash gap.'],
    ['Shunday voqea bo‘ldiki, uni hech kim unutmaydi.', 'Bosh gapdagi ko‘rsatish olmoshini yozing.', ['shunday'], 'Ergash gapning turini yozing.', ['aniqlovchi', 'aniqlovchi ergash gap'], 'Qanday voqea? — shunday: ergash gap aniqlovchini izohlagan.'],
    ['Yo men boraman, yo ukam boradi.', 'Qismlarni bog‘lagan takror bog‘lovchini yozing.', ['yo', 'yo yo', 'yo... yo', 'yo…yo', 'yo, yo', 'yo-yo', 'yo… yo'], 'Bu bog‘lovchi ma’nosiga ko‘ra qaysi turga kiradi?', ['ayiruv', 'ayiruv bog‘lovchisi', 'ayiruvchi'], 'Yo… yo — ayiruv bog‘lovchisi.'],
    ['Buvim: «Non aziz», – dedi.', 'Ko‘chirma gapni yozing.', ['non aziz'], 'Muallif gapining egasini yozing.', ['buvim'], 'Ko‘chirma gap — «Non aziz»; kim dedi? — buvim.'],
    ['Qor ko‘p yog‘di, shu sababli yo‘l yopildi.', 'Qismlarni bog‘lagan qurilmani yozing.', ['shu sababli'], 'Ikkinchi qismning egasini yozing.', ['yo‘l'], '«Shu sababli» sabab-natija munosabatini bildiradi; nima yopildi? — yo‘l.'],
    ['Qachon xat kelsa, o‘shanda onam quvonadi.', 'Ergash gapdagi nisbiy so‘zni yozing.', ['qachon'], 'Ergash gapning ma’no turini yozing.', ['payt', 'payt ergash gap'], 'Qachon – o‘shanda: payt ma’nosi.'],
    ['Shunisi quvonarliki, hamma sog‘-omon.', 'Bosh gapning egasini yozing.', ['shunisi'], 'Ergash gapning turini yozing.', ['ega', 'ega ergash gap'], 'Nimasi quvonarli? — shunisi: uni izohlagan qism — ega ergash gap.']],
  42: [
    ['«O‘tkan kunlar» — o‘zbek romanchiligining ilk namunasi.', 'Asar muallifini yozing.', ['Abdulla Qodiriy', 'Qodiriy', 'A. Qodiriy', 'Julqunboy'], 'Otabekning marg‘ilonlik suyukli yori ismini yozing.', ['Kumush', 'Kumushbibi'], 'Abdulla Qodiriy; Otabek va Kumush.'],
    ['«Sariq devni minib» asarining qahramoni tengdoshlaringizga yaxshi tanish.', 'Asar muallifini yozing.', ['Xudoyberdi To‘xtaboyev', 'To‘xtaboyev', 'X. To‘xtaboyev'], 'Sehrli qalpoqcha topib olgan bolaning ismini yozing.', ['Hoshimjon'], 'Xudoyberdi To‘xtaboyev; Hoshimjon.'],
    ['«Yulduzli tunlar» — tarixiy roman.', 'Asar muallifini yozing.', ['Pirimqul Qodirov', 'Qodirov', 'P. Qodirov'], 'Roman qaysi shoh va shoir taqdiriga bag‘ishlangan?', ['Bobur', 'Zahiriddin Muhammad Bobur', 'Boburga'], 'Pirimqul Qodirov; Bobur haqida.'],
    ['«Dahshat» hikoyasida yosh kelinchak go‘ristonga boradi.', 'Asar muallifini yozing.', ['Abdulla Qahhor', 'Qahhor', 'A. Qahhor'], 'Kelinchakning ismini yozing.', ['Unsin'], 'Abdulla Qahhor; Unsin ozodlik evaziga go‘ristonga boradi.'],
    ['«Chinor» romani rivoyat va hikoyatlardan tashkil topgan.', 'Asar muallifini yozing.', ['Asqad Muxtor', 'Muxtor', 'A. Muxtor'], 'Qarindoshlarini yo‘qlab safarga chiqqan keksa qahramonni yozing.', ['Ochil bobo', 'Ochil buva', 'Ochil'], 'Asqad Muxtor; 93 yoshli Ochil bobo.'],
    ['«Qiyomat qarz»da omonatga sadoqat ulug‘lanadi.', 'Asar muallifini yozing.', ['O‘lmas Umarbekov', 'Umarbekov', 'O‘. Umarbekov'], 'Urushda bedarak ketgan odamning qo‘ylarini boqqan qahramonni yozing.', ['Sarsonboy ota', 'Sarsonboy'], 'O‘lmas Umarbekov; Sarsonboy ota.'],
    ['«Ufq» romanida ota o‘g‘lining armiyadan qochganini biladi.', 'Asar muallifini yozing.', ['Said Ahmad'], 'Qochoq o‘g‘ilning ismini yozing.', ['Tursunboy'], 'Said Ahmad; Ikromjonning o‘g‘li Tursunboy.'],
    ['«Ikki eshik orasi» — urushni qoralovchi roman.', 'Asar muallifini yozing.', ['O‘tkir Hoshimov', 'Hoshimov', 'O‘. Hoshimov'], 'O‘g‘li Kimsanni urushdan kutgan ayol asarda qanday ataladi?', ['Qora amma'], 'O‘tkir Hoshimov; Qora amma.'],
    ['«Oygul bilan Baxtiyor» xalq ertagi asosida yozilgan.', 'Asar muallifini yozing.', ['Hamid Olimjon', 'Olimjon', 'H. Olimjon'], 'Oygulning qo‘zg‘olonga boshchilik qilgan otasi kim?', ['Darxon'], 'Hamid Olimjon; keksa qul Darxon — Oygulning otasi.'],
    ['«Tanho qayiq» asarida qurib borayotgan dengiz fojiasi aks etgan.', 'Asar muallifini yozing.', ['Erkin A’zam', 'A’zam', 'E. A’zam'], 'Asarda qaysi dengiz haqida so‘z boradi?', ['Orol', 'Orol dengizi'], 'Erkin A’zam; Orol fojiasi.']],
  43: [
    ['Shamol daraxtlar bilan shivirlashdi.', 'Gapda qo‘llangan badiiy san’atni yozing.', ['tashxis', 'jonlantirish'], 'Insonga xos harakat nimaga ko‘chirilgan?', ['shamol', 'shamolga'], 'Shivirlashish odamga xos — shamolga ko‘chirilgan.'],
    ['Ko‘zlari yulduzday charaqladi.', 'Gapda qo‘llangan badiiy san’atni yozing.', ['tashbih', 'tashbeh', 'o‘xshatish'], 'Ko‘zlar nimaga o‘xshatilgan?', ['yulduz', 'yulduzga'], '-day qo‘shimchasi yordamida ko‘z yulduzga o‘xshatilgan.'],
    ['Dengiz, kema, yelkan, darg‘a — bari safarga shay.', 'Aloqador so‘zlarni birga qo‘llash san’atini yozing.', ['tanosub', 'tanosib'], 'Kema boshqaruvchisini bildirgan so‘zni gapdan topib yozing.', ['darg‘a'], 'Dengiz, kema, yelkan, darg‘a — ma’noviy bog‘liq so‘zlar: tanosub.'],
    ['Uning faryodidan tog‘lar quladi, daryolar to‘xtab qoldi.', 'Gapda qo‘llangan badiiy san’atni yozing.', ['mubolag‘a', 'bo‘rttirish'], 'Nimaning kuchi haddan tashqari bo‘rttirilgan?', ['faryod', 'faryodi', 'faryodining', 'faryodning', 'faryodini'], 'Faryoddan tog‘ qulashi mumkin emas — mubolag‘a.'],
    ['Ona Yoqubdek yig‘lab, o‘g‘lini kutdi.', 'Mashhur qissa qahramoniga ishora qilish san’atini yozing.', ['talmeh'], 'Yoqub qaysi o‘g‘lini yig‘lab kutgan edi?', ['Yusuf', 'Yusufni'], 'Yoqub va Yusuf qissasiga ishora — talmeh.'],
    ['Yoz keldi, endi bir xat yoz.', 'Gapda ikki xil ma’noda qo‘llangan so‘zni yozing.', ['yoz'], 'Shakldosh so‘zlar qo‘llashga asoslangan san’atni yozing.', ['tajnis', 'jinos'], 'Yoz (fasl) va yoz (fe’l) — shakldosh: tajnis.'],
    ['Kecha yig‘lagan qizcha bugun kuldi.', 'Zid ma’noli so‘zlarni qarshi qo‘yish san’atini yozing.', ['tazod', 'qarshilantirish'], '«Kecha» so‘ziga qarshi qo‘yilgan so‘zni yozing.', ['bugun'], 'Kecha – bugun, yig‘lagan – kuldi: tazod.'],
    ['Gul yor yuzini ko‘rib, uyalganidan qizardi.', 'Hodisaga shoirona sabab ko‘rsatish san’atini yozing.', ['husni ta’lil'], 'Gulning qaysi rangi shu tarzda izohlangan?', ['qizil', 'qizilligi', 'qizil rangi'], 'Gulning qizilligi uyat bilan izohlangan: husni ta’lil.'],
    ['Vatan, Vatan, jonim Vatan!', 'So‘zni takrorlashga asoslangan san’atni yozing.', ['takrir', 'takror'], 'So‘z necha marta qo‘llangan? (raqam bilan)', ['3', 'uch', 'uch marta'], '«Vatan» uch marta takrorlanib, tuyg‘uni kuchaytirgan: takrir.'],
    ['Ey oy, qorong‘i yo‘limni yorit!', 'His-hayajon bilan murojaat qilish san’atini yozing.', ['nido'], 'Lirik qahramon nimaga murojaat qilmoqda?', ['oyga', 'oy'], 'Osmon jismiga hayajonli murojaat — nido.']],
  44: [
    ['«Garov» hikoyasida yosh huquqshunos pul evaziga ixtiyoriy qamoqqa rozi bo‘ladi.', 'Asar muallifini yozing.', ['Anton Chexov', 'Chexov', 'A. Chexov'], 'U necha yil qamoqda o‘tirishi kerak edi? (raqam bilan)', ['15', 'o‘n besh'], 'Anton Chexov; 2 million evaziga 15 yil.'],
    ['«Hellados» hikoyasida Vatan tuyg‘usi yurakda ekani aytiladi.', 'Asar muallifini yozing.', ['Nodar Dumbadze', 'Dumbadze', 'N. Dumbadze'], 'Hikoyadagi grek bolaning ismini yozing.', ['Yanguli', 'Yanguli Aleksandridi'], 'Nodar Dumbadze; Yanguli Aleksandridi.'],
    ['«Yovvoyi yo‘rg‘a» hikoyasida erk hayotdan ham qimmat ekani ko‘rsatilgan.', 'Asar muallifini yozing.', ['Ernest Seton-Tompson', 'Seton-Tompson', 'E. Seton-Tompson', 'Seton Tompson'], 'Yo‘rg‘a qanday jonivor?', ['ot', 'ayg‘ir', 'yovvoyi ot'], 'Ernest Seton-Tompson; yovvoyi ayg‘ir qoyadan sakraydi.'],
    ['Hayvonlar orqali inson fe’liga ishora qiluvchi qisqa hikoyachalar qadimda yaratilgan.', 'Bu janrni yozing.', ['masal'], 'Janr «otasi» hisoblangan yunon donishmandini yozing.', ['Ezop'], 'Masalchilik otasi — Ezop.'],
    ['«Botir tikuvchi» ertagini aka-uka olimlar yozib olgan.', 'Aka-ukalarning familiyasini yozing.', ['Grimm', 'Grimmlar', 'aka-uka Grimmlar'], 'Ular qaysi xalq olimlari edi?', ['nemis', 'nemislar', 'nemis xalqi'], 'Yakob va Vilgelm Grimmlar — nemis olimlari.'],
    ['«Ishonma» she’ri fashistlar asirligida yozilgan.', 'She’r muallifini yozing.', ['Musa Jalil', 'Jalil', 'M. Jalil'], 'Shoirning asirlikdagi she’rlari saqlangan daftar qaysi turma nomi bilan ataladi?', ['Moabit', 'Moabit daftari'], 'Musa Jalil; «Moabit daftari».'],
    ['«Nasihatlar» («Naqliya so‘zlar») pandnomasi 44 so‘zdan iborat.', 'Uning muallifini yozing.', ['Abay', 'Abay Qo‘nonboyev', 'Abay Qunanboyev'], 'U qaysi xalq adabiyoti vakili?', ['qozoq', 'qozoq xalqi', 'qozoq adabiyoti'], 'Abay — qozoq mumtoz adabiyoti asoschilaridan.'],
    ['«Ona tilim» she’rida til yo‘qolsa, shoir o‘limga ham rozi ekanini aytadi.', 'She’r muallifini yozing.', ['Rasul Hamzatov', 'Hamzatov', 'R. Hamzatov'], 'U qaysi o‘lkaning xalq shoiri?', ['Dog‘iston', 'Dog‘istonning'], 'Rasul Hamzatov — Dog‘iston (avar) xalq shoiri.'],
    ['«Adolat yaxshi» she’rida saxovat va adolat madh etilgan.', 'She’r muallifini yozing.', ['Maxtumquli', 'Maxtumquli Firog‘iy', 'Firog‘iy'], 'U qaysi xalqning buyuk shoiri?', ['turkman', 'turkman xalqi', 'turkmanlar'], 'Maxtumquli (Firog‘iy) — turkman shoiri.'],
    ['«Qutbdagi gunafsha» ertagi bolalarga atalgan.', 'Ertak muallifini yozing.', ['Janni Rodari', 'Rodari', 'J. Rodari'], 'Adib qaysi mamlakatdan?', ['Italiya', 'Italiyadan', 'italiyalik'], 'Janni Rodari — italiyalik ertakchi.']],
};
// 41: mumtoz satrlar (konspektdan). Tartib 28–32 bilan bitta variantda ustma-ust tushmaydigan qilib berilgan.
export const LATE_VERSE41 = [
  [['Har kimki atog‘a ko‘p rioyat qilg‘ay,', 'O‘g‘lidin anga bu ish siroyat qilg‘ay.'], 'Baytdagi radifni yozing.', ['qilg‘ay'], '«Rioyat» so‘zi bilan qofiyadosh so‘zni yozing.', ['siroyat'], 'Rioyat – siroyat qofiyadosh, «qilg‘ay» — radif (Navoiy).'],
  [['Ko‘zung ne balo qaro bo‘lubtur,', 'Kim, jong‘a qaro balo bo‘lubtur.'], 'Baytdagi radifni yozing.', ['bo‘lubtur'], '«Balo qaro – qaro balo»: so‘zlar o‘rnini almashtirishga asoslangan san’atni yozing.', ['tardi aks'], '«Bo‘lubtur» — radif; so‘zlar o‘rni almashgan: tardi aks (Navoiy).'],
  [['Boqiy topar ulki, bo‘ldi foniy,', 'Rahravg‘a baqo fano bo‘lubtur.'], '«Boqiy» so‘ziga zid ma’noda qo‘llangan so‘zni yozing.', ['foniy'], 'Zid ma’noli so‘zlarni birga qo‘llash san’atini yozing.', ['tazod'], 'Boqiy – foniy, baqo – fano: tazod (Navoiy).'],
  [['Gadomiz, boshlar uzra soyalar solsun, Humo yetkur'], 'Misradagi afsonaviy baxt qushini yozing.', ['Humo'], 'Misra Qo‘qonlik qaysi shoirning «Ajab ermas» muxammasidan olingan?', ['Zavqiy'], 'Humo — baxt qushi; «Ajab ermas» — Zavqiy muxammasi.'],
  [['Ul sanamkim suv yaqosinda paritek o‘lturur,', 'G‘oyati nozikligindin suv bila yutsa bo‘lur.'], 'Yor nimaga o‘xshatilgan? (bir so‘z)', ['pari', 'pariga', 'paritek'], 'Yorni suv bilan yutsa bo‘ladi, deb bo‘rttirish san’atini yozing.', ['mubolag‘a'], '«Paritek» — tashbih; nozikligini bo‘rttirish — mubolag‘a (Atoyi).'],
  [['Bo‘rini dag‘i galadin dur qil,', 'Suv beribon bog‘ni ma’mur qil.'], 'Baytdagi radifni yozing.', ['qil'], '«Dur» so‘zi bilan qofiyadosh so‘zni yozing.', ['ma’mur'], 'Dur – ma’mur qofiyadosh, «qil» — radif; bo‘ri — zolimlar timsoli (Navoiy).'],
  [['Anda bir shoh hokim-u voliy,', 'Mulki ma’mur-u himmati oliy.'], '«Voliy» so‘zi bilan qofiyadosh so‘zni yozing.', ['oliy'], 'Shoh, hokim, voliy, mulk: aloqador so‘zlarni birga qo‘llash san’atini yozing.', ['tanosub', 'tanosib'], 'Voliy – oliy qofiyadosh; hokimiyatga oid so‘zlar — tanosub (Navoiy).'],
  [['Ming seningdekni suvda o‘lturdim,', 'Birida sencha ko‘rmadim jur’at.'], 'Bu so‘zlarni «Sab’ai sayyor»dagi qaysi qaroqchi aytadi?', ['Jobir'], 'U kimning jur’atiga tan beradi?', ['Suhayl', 'Suhaylning', 'Suhaylga'], 'Dengiz qaroqchisi Jobir asir Suhaylga qarata aytadi (Navoiy).'],
  [['Qattiq yerdan qatalab chiqqan boychechak,', 'Yumshoq yerdan yumalab chiqqan boychechak.'], '«Qattiq» so‘ziga zid ma’noda qo‘llangan so‘zni yozing.', ['yumshoq'], 'Boychechak qaysi fasl darakchisi?', ['bahor', 'bahorning', 'bahor fasli'], 'Qattiq – yumshoq: tazod; boychechak — bahor darakchisi (xalq qo‘shig‘i).'],
  [['O‘lmish edi Navoiy suxandon', 'Manzuri shahanshohi Xuroson'], 'Baytda qaysi shoir ulug‘langan?', ['Navoiy', 'Alisher Navoiy'], 'Bayt muallifi — «Layli va Majnun» dostonini yozgan ozarbayjon shoirini yozing.', ['Fuzuliy', 'Muhammad Fuzuliy'], 'Fuzuliy Navoiyni so‘z ustasi (suxandon) deb ulug‘lagan.'],
];
const TOPIC = { 36: 'So‘z tarkibi', 37: 'Leksikologiya', 38: 'Morfologiya', 39: 'Sintaksis: gap bo‘laklari', 40: 'Sintaksis: qo‘shma gap', 41: 'Mumtoz she’r tahlili', 42: 'Badiiy asar tahlili', 43: 'Badiiy san’atlar', 44: 'Jahon adabiyoti' };
const ab = (n, rows) => rows.map(([text, a, av, b, bv, e]) => T(TOPIC[n], () => ({ ...open(text, [a, ''], [b, ''], e, [[1, 1]]), parts: [{ label: 'a', text: a, answer: av }, { label: 'b', text: b, answer: bv }], hint: 'text' })));
const tahlil = Object.fromEntries(Object.entries({ ...LATE_AB2, 41: LATE_VERSE41.map(([v, ...rest]) => [v.join('\n'), ...rest]) }).map(([n, rows]) => [n, ab(n, rows)]));

// ---- Esse (45) ----
const ESSE = 'Haqiqiy imtihonda esse uslub, tuzilish, dalillash, izchillik, imlo va tinish belgilari kabi mezonlar bo‘yicha baholanadi. 100 so‘zdan kam, mavzuga mos bo‘lmagan yoki ko‘chirilgan esse past ball oladi. Esseni ustozingizga ko‘rsating yoki AI Tutor’dan fikr so‘rang.';
const TALAB = 'Talablar: publitsistik uslubda yozing. Kirish (2–3 gap): vaziyat matnini aynan ko‘chirmang. Asosiy qism (kamida 3 xatboshi): ikkala tomonning qarashi va o‘z fikringizni hayotiy misollar bilan dalillang. Xulosa (2–3 gap): fikrlaringizni umumlashtiring. Reja va epigraf yozilmaydi.';
const s45 = [
  'Ba’zilar maktabda telefon ishlatishni butunlay taqiqlash kerak, deydi. Boshqalar telefon ham darslik kabi foydali vosita, undan to‘g‘ri foydalanishni o‘rgatish lozim, deb hisoblaydi.',
  'Ayrimlar qog‘oz kitobning o‘rnini hech narsa bosmaydi, deydi. Boshqalar esa elektron kitob arzon va qulay, kelajak shuniki, deb o‘ylaydi.',
  'Ba’zilar o‘quvchiga baho qo‘yish uni o‘qishga undaydi, deydi. Boshqalar baho bolani bilim uchun emas, raqam uchun o‘qishga o‘rgatadi, deb hisoblaydi.',
  'Bir guruh kishilar sun’iy intellekt o‘qituvchining yaqin yordamchisi bo‘ladi, deydi. Boshqalar esa u o‘quvchini mustaqil fikrlashdan to‘xtatib qo‘yadi, deb xavotirlanadi.',
  'Ayrimlar har bir o‘quvchi sport bilan shug‘ullanishi majburiy bo‘lishi kerak, deydi. Boshqalar esa bola o‘zi yoqtirgan mashg‘ulotni tanlashi kerak, majburlash foyda bermaydi, deb biladi.',
  'Ba’zilar milliy hunarmandchilikni davlat puli bilan asrash kerak, deydi. Boshqalar bozorda o‘z xaridorini topgan hunargina yashab qolishi kerak, deb hisoblaydi.',
  'Ayrim yoshlar chet elda o‘qib, o‘sha yerda qolishni orzu qiladi. Boshqalar bilim qayerda olinsa ham, Vatanga xizmat qilishi kerak, deb hisoblaydi.',
  'Ba’zilar ijtimoiy tarmoqlar odamlarni bir-biriga yaqinlashtiradi, deydi. Boshqalar esa ular tufayli yonma-yon o‘tirganlar ham bir-biridan uzoqlashyapti, deb o‘ylaydi.',
  'Ayrimlar bolaga cho‘ntak puli berish uni tejamkorlikka o‘rgatadi, deydi. Boshqalar erta pul ko‘rgan bola isrofgar bo‘lib qoladi, deb hisoblaydi.',
  'Ba’zilar mashhur kishilar yoshlarga namuna bo‘lishi shart, deydi. Boshqalar har kimning eng yaqin namunasi — o‘z ota-onasi va ustozi, deb hisoblaydi.',
].map((q) => T('Esse', () => ({ type: 'essay', text: `Berilgan vaziyatni o‘qing va esse yozing (kamida 100 so‘z).\n\n${q} Siz qanday fikrdasiz?\n\n${TALAB}`, explanation: ESSE, chk: [[1, 1]] })));

export const onaTili = { 1: s1, 2: s2, 3: s3, 4: s4, 5: s5, 6: s6, 7: s7, 8: s8, 9: s9, 10: s10, 11: s11, 12: s12, 13: s13, 17: s17, 18: s18, 23: s23, 28: s28, ...tahlil, 45: s45 };

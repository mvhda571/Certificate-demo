// Ona tili va adabiyot, 1-variant: rasmiy namuna (2026-yil noyabr) tuzilmasida qo'lda yozilgan original savollar (45 topshiriq, 180 daqiqa).
// Nasriy matnlar original; g'azal va baytlar — Navoiy va Boburdan (matni 10–11-sinf darsligi bo'yicha).
import { choice, fact, g6, line2, short } from './text-kit.mjs';

const TUYA = `Matnni o‘qing va 18–22-topshiriqlarni bajaring.

(1) Ko‘pchilik tuyaning o‘rkachida suv saqlanadi, deb o‘ylaydi. Aslida o‘rkach yog‘dan iborat: ozuqa topilmaganda tuya shu zaxira hisobiga quvvat oladi. Shuning uchun uzoq och qolgan tuyaning o‘rkachi kichrayib, bir tomonga og‘ib qoladi.
(2) Tuya suvsizlikka boshqa yo‘l bilan chidaydi. Uning tana harorati kun davomida bir necha darajaga ko‘tarilib-tushishi mumkin, shu bois u kech terlaydi va suvni kam yo‘qotadi. Suvga yetganda esa chanqagan tuya o‘n-o‘n besh daqiqada yuz litrdan ortiq suv ichib yuboradi.
(3) Boshqa ko‘p sutemizuvchi uchun birdaniga bunchalik ko‘p suv ichish xavfli. Tuyaning qizil qon tanachalari esa oval shaklda bo‘lib, suv ko‘payganda yorilmasdan kengaya oladi.
(4) Cho‘l bo‘ronida tuya burun teshiklarini yumib oladi, ikki qator uzun kipriklari ko‘zini qumdan asraydi. Keng tovoni qumga botib ketishiga yo‘l qo‘ymaydi. Baliqlar suvda erigan kisloroddan nafas oladi.
(5) Bir o‘rkachli tuyalar asosan Arabiston va Afrikada, ikki o‘rkachlilari Markaziy Osiyoda boqiladi. Asrlar davomida karvonlar ularsiz yo‘lga chiqmagan. «Cho‘l kemasi» degan nom shundan qolgan.`;

const KUTUB = `Matnni o‘qing va 23–27-topshiriqlarni bajaring.

Mudir xonaga kirib, devorga boshdan oyoq razm soldi. Kechagina bo‘m-bo‘sh turgan javonlar endi ming xil muqovadan yashnab turardi.
— Qoyil! — dedi u kaftlarini ishqab. — Bir kechada-ya! Komissiya og‘zini ochib qoladi.
Komissiya chindan ham og‘zini ochib qoldi. Rais ko‘zoynagini artib, daftariga «Kitoblar soni — 5000 ta» deb yozdi. Mudir kamtarona yerga qaradi. Kotiba raisga gul tutdi. Suratchi hammani javon oldiga tizdi.
Shu payt eshikdan to‘qqiz yoshlar chamasi bola mo‘raladi:
— Amaki, «Zumrad va Qimmat» bormi?
Mudir jilmaydi: «Bor-da, bolam, bor!» Bola yugurib borib, sariq muqovaga qo‘l cho‘zdi. Tirnog‘i tekis devorga tegib, qirs etdi. U yonidagisiga urindi, keyin yana biriga. Kaftida ko‘k bo‘yoq yuqi qoldi.
Xona suv quygandek jim bo‘ldi. Rais yo‘talib, ko‘zoynagini cho‘ntagiga soldi.
— Bo‘yoq hali qurimabdi, — dedi u mudirga sekingina. — Ertaga qurisa, kelib imzolaymiz.`;

const GAZAL = `G‘azaldan olingan baytlarni o‘qing va 28–32-topshiriqlarni bajaring.

(1) Ko‘zung ne balo qaro bo‘lubtur,
Kim, jong‘a qaro balo bo‘lubtur.

(2) Majmu’i davoni dard qildi,
Dardingki, manga davo bo‘lubtur.

(3) Begona bo‘lubtur oshnodin,
Begonag‘a oshno bo‘lubtur.

(4) Boqiy topar ulki, bo‘ldi foniy,
Rahravg‘a baqo fano bo‘lubtur.
(Alisher Navoiy)

Lug‘at: majmu’i — barcha, jami; oshno — yaqin kishi, do‘st; boqiy — abadiy; foniy — o‘tkinchi, o‘zligidan kechgan; rahrav — yo‘lchi, tariqat yo‘lovchisi.`;

const at = (stem) => ({ stem });
export const items = [
  // ---- Ona tili (1–12) ----
  choice('Imlo qoidalari', 'Barcha so‘zlari imlo jihatdan to‘g‘ri yozilgan qatorni toping.', ['taassurot, mutolaa, jur’at', 'taassurot, mutola, mas’ul', 'mutolaa, jur’at, ma’sul', 'taasurot, mas’ul, jur’at'], 'To‘g‘ri shakllar: taassurot, mutolaa, jur’at, mas’ul. Qolgan qatorlarda «mutola», «ma’sul», «taasurot» xato yozilgan.'),
  choice('Imlo qoidalari', 'Gapning qaysi raqamli qismida imlo xatosi bor?\n(1) Ertalab bobom bog‘ga chiqib, (2) qurib qolgan shoxlarni kesdi, (3) gullarning tagini yumshatdi (4) va choshgohda bozorga ketti.', ['4', '1', '2', '3'], 'Talaffuzda «ketti» eshitilsa ham, «ketdi» yoziladi (ket + -di).'),
  choice('Sinonimlar', 'O‘zaro ma’nodosh so‘zlar juftini toping.', ['viqor – ulug‘vorlik', 'azim – azm', 'asr – asir', 'tub – tup'], 'Viqor va ulug‘vorlik — ma’nodosh. Qolganlari shaklan o‘xshash, ma’nosi har xil so‘zlar (paronimlar).'),
  choice('Antonimlar', 'So‘zlarning zid ma’noli jufti noto‘g‘ri berilgan qatorni toping.', ['sergak – hushyor', 'saxiy – baxil', 'mag‘rur – kamtar', 'tanqis – mo‘l'], 'Sergak va hushyor — ma’nodosh so‘zlar, qolgan juftliklar zid ma’noli.'),
  choice('So‘z yasalishi uslubiyati', 'So‘z yasovchi qo‘shimcha noto‘g‘ri qo‘llangan gapni toping.', ['Buvim mahallaning mohir tikuvgari edi.', 'Qo‘shnimiz yoshligidan savdogar bo‘lgan.', 'Taqinchoqni mashhur zargar yasagan.', 'Bog‘da yodgorlikni haykaltarosh ko‘zdan kechirdi.'], 'Tik- fe’lidan kasb oti -uvchi bilan yasaladi: tikuvchi. Savdogar, zargar, haykaltarosh — to‘g‘ri.'),
  choice('So‘z qo‘llash', 'So‘z noo‘rin qo‘llangan gapni toping.', ['Chavandoz otga yangi afzal urdi.', 'Sog‘liq boylikdan afzal.', 'Ustaxonada egar-abzal ta’mirlanadi.', 'Bu taklif avvalgisidan afzalroq.'], 'Ot anjomi — abzal; «afzal» esa «yaxshi, ustun» ma’nosini bildiradi. Bu so‘zlar paronim.'),
  choice('So‘z tarkibi', '«Do‘stlarimdan» so‘zi haqidagi noto‘g‘ri hukmni toping.', ['Tarkibida so‘z yasovchi qo‘shimcha bor.', 'Tarkibida ko‘plik qo‘shimchasi bor.', 'Egalik qo‘shimchasi birinchi shaxs birlikni bildiradi.', 'So‘z chiqish kelishigida qo‘llangan.'], 'Do‘st + -lar (ko‘plik) + -im (egalik) + -dan (chiqish kelishigi): hammasi shakl yasovchi qo‘shimcha.'),
  choice('Fe’l', '«O‘qituvchi o‘quvchilarga she’r yodlatdi» gapidagi fe’l haqidagi noto‘g‘ri hukmni toping.', ['Hozirgi zamon shaklida qo‘llangan.', 'Orttirma nisbatda qo‘llangan.', 'O‘timli fe’l hisoblanadi.', 'Bo‘lishli shaklda qo‘llangan.'], 'Yodla + -t (orttirma nisbat) + -di (o‘tgan zamon). Nimani yodlatdi? — she’r(ni): o‘timli.'),
  choice('Ot', '«O‘zbekistonning go‘zal shaharlari sayyohlarni o‘ziga tortadi» gapi haqidagi noto‘g‘ri hukmni toping.', ['Gapdagi barcha otlar turdosh ot.', '«Sayyohlarni» so‘zi tushum kelishigida.', '«Shaharlari» so‘zi egalik qo‘shimchasini olgan.', 'Gapda qaratqich kelishigidagi ot bor.'], 'O‘zbekiston — atoqli ot. O‘zbekistonning (qaratqich) shaharlari (qaralmish, egalik qo‘shimchasi bilan).'),
  choice('So‘z birikmasi', 'Ikkala birikma ham boshqaruv yo‘li bilan bog‘langan qatorni toping.', ['ishdan qaytmoq, do‘st uchun qilmoq', 'onaning mehri, uyga kirmoq', 'oqil odam, xatni yozmoq', 'tez yurmoq, bog‘ning guli'], 'Boshqaruvda tobe so‘z kelishik yoki ko‘makchi bilan keladi. Onaning mehri, bog‘ning guli — moslashuv; oqil odam, tez yurmoq — bitishuv.'),
  choice('Gap qurilishi', '«Daraxtlar kurtak chiqardi, lekin tog‘larda hali qor erimagan edi» gapi haqidagi noto‘g‘ri hukmni toping.', ['Ergashgan qo‘shma gap hisoblanadi.', 'Qismlari zidlov bog‘lovchisi bilan bog‘langan.', 'Ikki sodda gapdan tashkil topgan.', 'Har bir qismining o‘z egasi bor.'], '«Lekin» — zidlov bog‘lovchisi, gap — bog‘langan qo‘shma gap. Egalari: daraxtlar, qor.'),
  choice('Tinish belgilari', 'Vergul bir xil qoida asosida qo‘yilgan gaplarni aniqlang.\n1) Azizlar, vaqtni qadrlang.\n2) Shubhasiz, mehnat insonni ulug‘laydi.\n3) Bog‘da olma, nok, shaftoli pishdi.\n4) Dildora, kitobingni olib kel.\n5) Quyosh chiqdi, qushlar sayradi.', ['1, 4', '1, 2', '3, 5', '2, 4'], '1 va 4 — undalma. 2 — kirish so‘z, 3 — uyushiq bo‘laklar, 5 — bog‘lovchisiz qo‘shma gap qismlari.'),
  // ---- Adabiyot (13–17) ----
  choice('Abdulla Qodiriy. «O‘tkan kunlar»', '«O‘tkan kunlar» romanidagi nikoh kechasi tasviriga oid to‘g‘ri hukmni toping.', ['Kumush kuyovning kimligini oldindan bilmagani uchun uni ko‘rib hayratlanadi.', 'Kumush kuyov Otabek ekanini Hasanalidan eshitib, to‘yga xursandlik bilan rozi bo‘ladi.', 'Otabek nikohdan so‘ng Kumushning kimligini Homiddan so‘raydi.', 'Kumush to‘y oldidan sevinchini Oftob oyimdan yashirolmaydi.'], 'Kumush kimga uzatilayotganini bilmay yig‘laydi, kuyovni ko‘rgach esa «Siz o‘shami?» deydi.', [['Kumush', 'Siz o‘shami']]),
  choice('Mahmudxo‘ja Behbudiy. «Padarkush»', '«Padarkush» dramasiga oid to‘g‘ri hukmni toping.', ['Boyni o‘g‘li uyga boshlab kelgan o‘g‘rilar o‘ldiradi.', 'Boyni o‘g‘li Toshmurod o‘z qo‘li bilan o‘ldiradi.', 'Ziyoli boyga o‘g‘lini savdogarlikka o‘rgatishni maslahat beradi.', 'Asar komediya janrida yozilgan.'], 'Toshmurod Tangriqul va sheriklarini uyiga boshlab keladi, Boyni ular o‘ldiradi. Asar — fojia; Ziyoli o‘qitishga undaydi.', [['Toshmurod', 'Tangriqul', 'o‘ldiradi'], ['Ziyoli', 'ilm']]),
  choice('Abdurauf Fitrat. «Abulfayzxon»', '«Abulfayzxon» fojiasida Qozi Nizom va Mir Vafoning shaxmat o‘yini nimaga ishora qiladi?', ['saroydagi siyosiy o‘yinlarga', 'xonning ilm-fanga qiziqishiga', 'saroy ahlining bekorchiligiga', 'Nodirshohning harbiy mahoratiga'], 'Shaxmat o‘yini — saroydagi siyosiy o‘yinlar va fitnalar ramzi.', [['Qozi Nizom', 'Mir Vafo', 'shaxmat', 'siyosiy o‘yinlar']]),
  choice('Chingiz Aytmatov. «Asrga tatigulik kun»', '«Asrga tatigulik kun» romaniga oid noto‘g‘ri hukmni toping.', ['Sobitjon ajdodlar udumini e’zozlovchi obraz sifatida tasvirlangan.', 'Nayman ona o‘g‘lining xotirasini qaytarishga urinadi.', 'Edigey do‘stini Ona Bayit qabristoniga dafn etish uchun yo‘lga chiqadi.', 'Manqurt faqat egasiga itoat qiladigan kishiga aylantiriladi.'], 'Sobitjon — ma’lumotli, ammo udumlarni mensimaydigan «zamonaviy manqurt».', [['Sobitjon', 'mensimaydigan'], ['Nayman ona', 'Jo‘lomon'], ['Edigey', 'Kazangap', 'Ona Bayit']]),
  choice('Anton Chexov. «Garov»', '«Garov» hikoyasining yechimiga oid to‘g‘ri hukmni toping.', ['Huquqshunos muddat tugashidan bir necha soat oldin chiqib ketib, puldan voz kechadi.', 'Huquqshunos muddatni to‘liq o‘tab, ikki millionni oladi.', 'Bankir va’dasida turib, qarzga botsa ham, pulni huquqshunosga topshiradi.', 'Bankir huquqshunosni o‘ldirib, garovdan qutuladi.'], 'Mahbus maktubida pulni rad etadi va muddatdan 5 soat oldin chiqib ketadi.', [['5 soat oldin'], ['pulni nafrat bilan rad etadi']]),
  // ---- O'qish: ilmiy-ommabop matn (18–22) ----
  choice('Ilmiy-ommabop matn', 'Matn mazmuniga mos hukmni toping.', ['O‘rkachning kichrayishi tuya uzoq och qolganini bildiradi.', 'Tuya suvni o‘rkachida zaxira qilib saqlaydi.', 'Tuyaning tana harorati kun davomida o‘zgarmaydi.', 'Ikki o‘rkachli tuyalar asosan Afrikada boqiladi.'], '1-xatboshida o‘rkach yog‘dan iboratligi va och qolganda kichrayishi aytilgan.', [], at(TUYA)),
  choice('Ilmiy-ommabop matn', 'Matnda keltirilmagan ma’lumotni toping.', ['tuyaning o‘rtacha necha yil yashashi', 'tuya bir marta icha oladigan suv miqdori', 'bir o‘rkachli tuyalar tarqalgan hududlar', 'tuya qon tanachalarining shakli'], 'Tuyaning umri haqida ma’lumot yo‘q; qolganlari 2-, 5- va 3-xatboshida berilgan.', [], at(TUYA)),
  choice('Ilmiy-ommabop matn', '2- va 3-xatboshidan qanday xulosa chiqarish mumkin?', ['Tuya suvni kam yo‘qotadi, topganda esa ko‘p ichishga tanasi moslashgan.', 'Tuya umuman terlamaydi, shuning uchun unga suv deyarli kerak bo‘lmaydi.', 'Istalgan sutemizuvchi birdaniga yuz litr suv icha oladi.', 'Tuya faqat salqin paytda suv ichgani uchun uzoq yashaydi.'], 'Kech terlash suvni tejaydi, oval qon tanachalari esa ko‘p suv ichishga imkon beradi.', [], at(TUYA)),
  choice('Ilmiy-ommabop matn', 'Muallif 1-xatboshini nima maqsadda keng tarqalgan fikr bilan boshlagan?', ['noto‘g‘ri tasavvurni ko‘rsatib, uni dalil bilan rad etish uchun', 'xalq orasidagi fikrning to‘g‘riligini isbotlash uchun', 'tuya haqidagi rivoyatni hikoya qilib berish uchun', 'o‘quvchini tuya boqishga qiziqtirish va uning foydasini tushuntirish uchun'], '«Aslida» so‘zidan keyin noto‘g‘ri tasavvur rad etilib, to‘g‘ri izoh beriladi.', [], at(TUYA)),
  choice('Matn tuzilishi', 'Qaysi xatboshida mavzuga aloqasi bo‘lmagan gap qo‘llangan?', ['4', '2', '3', '5'], '4-xatboshidagi baliqlar haqidagi gap tuyaning cho‘lga moslashuvi mavzusiga aloqador emas.', [], at(TUYA)),
  // ---- O'qish: badiiy matn (23–27) ----
  choice('Badiiy matn tahlili', 'Bolaning «tirnog‘i tekis devorga tegib, qirs etgani» nimani oshkor qiladi?', ['kitoblar devorga chizilgan rasm ekanini', 'javonlar juda baland o‘rnatilganini', 'kitoblar bir-biriga yopishib qolganini', 'bola izlagan kitob olib ketilganini'], 'Kitob o‘rnida tekis devor bor, kaftda esa bo‘yoq yuqi qolgan: kitoblar chizilgan.', [], at(KUTUB)),
  choice('Badiiy matn tahlili', '«Xona suv quygandek jim bo‘ldi» gapidagi o‘xshatish qanday holatni ifodalaydi?', ['sir ochilgach, hammaning noqulay ahvolda qolganini', 'xonaga tomdan birdan suv quyilib, hamma ho‘l bo‘lganini', 'bolaning baqirganidan hamma cho‘chiganini', 'komissiya ishini tugatib, tarqala boshlaganini'], 'Yolg‘on fosh bo‘lgach, yig‘ilganlar nima deyishni bilmay qoladi.', [], at(KUTUB)),
  choice('Badiiy matn tahlili', 'Raisning oxirgi gapi uning qanday kishi ekanini ko‘rsatadi?', ['aldovni bilib turib, unga sherik bo‘ladigan', 'xatoni tuzatishni qat’iy talab qiladigan', 'aldanganini hali ham sezmagan', 'bolaning gapiga ishonmay, uni koyigan'], 'Rais kitob yo‘qligini emas, bo‘yoq qurimaganini kamchilik deydi: demak, yolg‘onni tasdiqlashga tayyor.', [], at(KUTUB)),
  choice('Badiiy matn tahlili', 'Matnga oid to‘g‘ri hukmni toping.', ['Haqiqatni bilmagan holda bola ochib beradi.', 'Kitoblar sonini mudir sanab chiqqan.', 'Mudir bolani xonaga kiritmaslikka urinadi.', 'Komissiya ertasi kuni hujjatga imzo chekadi.'], 'Bola shunchaki kitob so‘raydi va beixtiyor aldovni fosh qiladi. Imzo chekilgani aytilmagan, faqat va’da qilingan.', [], at(KUTUB)),
  choice('Badiiy matn tahlili', 'Matnda asosan nima tanqid qilingan?', ['ko‘zbo‘yamachilik va unga ko‘z yumish', 'bolalarning kitobga beparvoligi', 'bo‘yoqchilarning sifatsiz ishi', 'kutubxonalarga mablag‘ ajratilmasligi'], 'Hajviy matnda mudirning ko‘zbo‘yamachiligi va raisning unga sherikligi kulgi ostiga olingan.', [], at(KUTUB)),
  // ---- O'qish: g'azal (28–32) ----
  choice('G‘azal tahlili', '1-baytda «qaro» va «balo» so‘zlarining o‘rin almashib takrorlanishiga asoslangan she’riy san’atni toping.', ['tardi aks', 'talmeh', 'irsoli masal', 'tajohil ul-orif'], '«Ne balo qaro — qaro balo»: takrorlangan so‘zlar o‘rni almashgan — tardi aks.', [['Tardi aks', 'Ko‘zung ne balo qaro']], at(GAZAL)),
  choice('G‘azal tahlili', '2-baytning mazmunini toping.', ['Barcha davo oshiqqa dard, yorning dardi esa davo bo‘lgan.', 'Oshiq dardiga hech kimdan davo topa olmagan.', 'Tabib bergan davo oshiqning dardini yengillatgan.', 'Yorning o‘zi ham og‘ir dardga chalinib, oshiqdan davo so‘ragan.'], 'Dard barcha davoni dardga aylantirgan; oshiq uchun yorning dardi — davo.', [], at(GAZAL)),
  choice('G‘azal tahlili', '3-baytda «begona» va «oshno» so‘zlari yordamida qaysi san’at yuzaga kelgan?', ['tazod', 'tashbeh', 'husni ta’lil', 'talmeh'], 'Begona – oshno: zid ma’noli so‘zlar — tazod.', [], at(GAZAL)),
  choice('G‘azal tahlili', 'Berilgan baytlarda uchramaydigan unsurni toping.', ['«kabi», «yanglig‘» vositalari bilan hosil qilingan o‘xshatish', 'har baytda takrorlanuvchi radif', 'zid ma’noli so‘zlar', 'yorga murojaat'], 'Baytlarda o‘xshatish vositasi yo‘q. Radif — «bo‘lubtur»; «ko‘zung», «darding» — yorga murojaat; begona – oshno, boqiy – foniy — zid so‘zlar.', [], at(GAZAL)),
  choice('G‘azal tahlili', '4-baytda qanday g‘oya ilgari surilgan?', ['O‘zligidan kechgan kishigina abadiylikka erishadi.', 'Yo‘lga chiqqan kishi hamrohini tanlashi kerak.', 'Dunyo boyligi insonni abadiy qiladi.', 'Umr o‘tkinchi, shuning uchun uni faqat shodlikda o‘tkazish kerak.'], 'Foniy bo‘lgan boqiylikni topadi; yo‘lchi uchun fano — baqodir. Bu — tasavvufiy g‘oya.', [['Boqiy topar', 'fano va baqo']], at(GAZAL)),
  // ---- Moslashtirish (33–35) ----
  ...g6('Qo‘shma gap turlari', 'Gaplar (33–35) va ularning sintaktik tavsifi (A–F) berilgan.', [
    ['Qayerda ahillik bo‘lsa, o‘sha yerda baraka bo‘ladi.', 'hol ergash gapli qo‘shma gap'],
    ['Shunga ishonamanki, mehnating zoye ketmaydi.', 'to‘ldiruvchi ergash gapli qo‘shma gap'],
    ['Shunday insonlar borki, ularning so‘zi dilga malham bo‘ladi.', 'aniqlovchi ergash gapli qo‘shma gap']],
  ['ega ergash gapli qo‘shma gap', 'kesim ergash gapli qo‘shma gap', 'bog‘lovchisiz qo‘shma gap']),
  // ---- Lingvistik va badiiy tahlil (36–44) ----
  short('Ibora va so‘z', '«Bosh qotirmoq», «o‘y surmoq», «xayolga cho‘mmoq» iboralari uchun umumiy ma’nodosh bo‘ladigan bitta fe’lni yozing (-moq shaklida).', ['o‘ylamoq', 'o‘ylanmoq', 'fikrlamoq'], 'Uchala ibora ham «o‘ylamoq» ma’nosiga ega.'),
  short('Tinish belgilari', 'Qavs o‘rniga qo‘yilishi kerak bo‘lgan tinish belgisining nomini yozing.\nBayramga hamma yig‘ildi ( ) bobom, buvim, amakim va jiyanlarim.', ['ikki nuqta', ':'], 'Umumlashtiruvchi so‘z (hamma) uyushiq bo‘laklardan oldin kelgan — ikki nuqta qo‘yiladi.'),
  short('Qo‘shimchalar uslubiyati', '«Tanlovda o‘nta o‘quvchilar qatnashdi» gapida noo‘rin qo‘llangan qo‘shimchani yozing.', ['-lar', 'lar'], 'Sondan keyin ko‘plik qo‘shimchasi ortiqcha: o‘nta o‘quvchi.'),
  short('Gap bo‘laklari', 'Yashil ko‘ylak kiydi quvnab dalalar,\nYo‘llarga nur sochdi tong — oltin mash’al.\nBirinchi misradagi «dalalar» so‘zi gapda qaysi bo‘lak vazifasida kelgan?', ['ega', 'ega vazifasida'], 'Nima kiydi? — dalalar. So‘z tartibi o‘zgargan (inversiya), lekin «dalalar» — ega.'),
  fact('Gap bo‘laklari', 'Onamning mehrli qo‘llari va duolari menga kuch beradi.', ['«Mehrli» so‘zi qaysi so‘zni aniqlab kelgan?', ['qo‘llari', 'qo‘llarni', 'qo‘l']], ['«Qo‘llari» so‘zi bilan uyushib kelgan so‘zni yozing.', ['duolari', 'duo']], 'Qanday qo‘llari? — mehrli; qo‘llari va duolari — uyushiq ega.'),
  fact('Qo‘shma gap yasash', '1) Uning nutqi juda ravon.\n2) U ko‘p kitob o‘qiydi.', ['Ikkinchi gapni birinchisiga ergashtirib bog‘laydigan bitta bog‘lovchini yozing.', ['chunki', 'negaki', 'zero', 'zeroki']], ['Hosil bo‘lgan gapda bu bog‘lovchi qanday ma’no munosabatini bildiradi?', ['sabab', 'sabab munosabati', 'sabab ma’nosi']], 'Uning nutqi juda ravon, chunki u ko‘p kitob o‘qiydi: sabab munosabati.'),
  fact('Badiiy san’at', 'Xazon yaprog‘i yanglig‘ gul yuzung hajrida sarg‘ardim. (Bobur)', ['Misrada o‘xshatishni yuzaga keltirgan ko‘makchi (vosita) so‘zni yozing.', ['yanglig‘']], ['Lirik qahramon o‘zini nimaga o‘xshatgan? (ikki so‘z)', ['xazon yaprog‘i', 'xazon yaprog‘iga', 'xazon yaproq', 'xazon bargi']], 'Oshiq hijronda xazon yaprog‘idek sarg‘ayganini aytadi: tashbeh.', ),
  fact('Qofiya va radif', 'Har kimki atog‘a ko‘p rioyat qilg‘ay,\nO‘g‘lidin anga bu ish siroyat qilg‘ay. (Alisher Navoiy)', ['Baytdagi radifni yozing.', ['qilg‘ay']], ['«Rioyat» va «siroyat» qofiyasidagi raviy (tirgak) harfni yozing.', ['t', 't harfi']], 'Qilg‘ay — radif; rioyat – siroyat qofiyasida raviy — «t».'),
  fact('Mumtoz she’r janrlari', 'Faqat turkiy she’riyatga xos bo‘lgan bu to‘rtlik ramali musaddasi mahzuf (maqsur) vaznida yoziladi va a-a-b-a tarzida qofiyalanadi.', ['Janr nomini yozing.', ['tuyuq']], ['Uning qofiyasida qo‘llanishi shart bo‘lgan, shakldosh so‘zlarga asoslangan san’atni yozing.', ['tajnis', 'jinos']], 'Tuyuq qofiyasida tajnis — shakldosh so‘zlar qo‘llanadi.', [['Faqat turkiy'], ['ramali musaddasi mahzuf', 'tajnis']]),
  // ---- Esse (45) ----
  { topic: 'Esse', type: 'essay', chk: [[1, 1]], src: [], text: `Berilgan vaziyatni o‘qing va esse yozing (kamida 100 so‘z).

Ayrim ota-onalar maktabda telefondan foydalanishni butunlay taqiqlash kerak, chunki u darsga xalaqit beradi, deb hisoblaydi. Boshqalar esa telefon — zamonaviy o‘quv vositasi, uni taqiqlash emas, to‘g‘ri foydalanishga o‘rgatish kerak, deydi. Siz qanday fikrdasiz?

Talablar: publitsistik uslubda yozing. Kirish (2–3 gap): vaziyat matnini aynan ko‘chirmang. Asosiy qism (kamida 3 xatboshi): ikkala tomonning qarashi va o‘z fikringizni hayotiy misollar bilan dalillang. Xulosa (2–3 gap): fikrlaringizni umumlashtiring. Reja va epigraf yozilmaydi.`,
    explanation: 'Haqiqiy imtihonda esse 12 mezon bo‘yicha, har biri 0–2 balldan, jami 24 ball bilan baholanadi: uslub, tuzilish, dalillash, izchillik, imlo, tinish belgilari va boshqalar. 100 so‘zdan kam, mavzuga mos bo‘lmagan yoki ko‘chirilgan esse tekshirilmaydi va atigi 2 ball oladi. Esseni ustozingizga ko‘rsating yoki AI Tutor’dan fikr so‘rang.' },
];
export const paper = { idPrefix: 'MS-ONA-A1', items: line2(items, 11) };

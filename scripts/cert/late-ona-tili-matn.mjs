// Ona tili va adabiyot, 14–23-variantlar: o'qish matnlari (18–22 axborot, 23–27 nasr, 28–32 mumtoz she'r).
// Axborot va nasr matnlari original. She'r satrlari adabiyot konspektlaridagi iqtiboslardan (testda tekshiriladi).
import { T, tq } from './kit.mjs';
const passage = (topic, stem, rows) => T(topic, (r) => rows.map(([q, ok, bad, e]) => ({ ...tq(r, q, ok, bad, e), stem })));
const info = (text, rows) => passage('Ilmiy-ommabop matn', `Matnni o‘qing va 18–22-topshiriqlarni bajaring.\n\n${text}`, rows);
const prose = (text, rows) => passage('Badiiy matn tahlili', `Matnni o‘qing va 23–27-topshiriqlarni bajaring.\n\n${text}`, rows);

export const s18 = [
  info(`(1) Ipak qurti tuxumdan chiqqanda igna uchidek keladi. Bir oycha vaqt ichida u tinimsiz tut bargi yeydi va vazni minglab marta ortadi. Shu davrda bir necha marta po‘st tashlaydi, chunki eski «kiyimi» torlik qiladi.
(2) Voyaga yetgan qurt ovqatdan to‘xtab, o‘ziga joy qidiradi. So‘ng labidan suyuqlik chiqarib, boshini sakkiz raqami shaklida qimirlatadi. Suyuqlik havoda qotib, ingichka tolaga aylanadi. Ikki-uch kunda qurt o‘zini pilla ichiga berkitadi.
(3) Bitta pilladan bir kilometrgacha uzluksiz tola chiqishi mumkin. Pilla issiq suvga solinganda tolani yopishtirib turgan modda yumshaydi va ipning uchi topiladi. Bitta tola juda nozik, shuning uchun bir nechta pilladan olingan tolalar birga eshiladi.
(4) Dehqonlar uyining eng yaxshi xonasini qurtga bo‘shatib berishi bejiz emas. Bu mehmon shovqinni ham, sovuqni ham ko‘tarmaydi. Evaziga esa o‘zi kiymaydigan libosni to‘qib beradi.`, [
    ['Qurt nima uchun po‘st tashlaydi?', 'tanasi o‘sib, eski po‘sti torlik qilgani uchun', ['tut bargidan kasallanib qolgani uchun', 'pilla o‘rashdan oldin tanasini tozalab olishi uchun', 'xonadagi issiqdan qiynalgani uchun'], '1-xatboshi: «eski «kiyimi» torlik qiladi».'],
    ['Pilla nima maqsadda issiq suvga solinadi?', 'tolani yopishtirgan moddani yumshatish uchun', ['tolaning rangini oqartirib, yaltiroq qilish uchun', 'qurtni isitib, uyg‘otish uchun', 'tolani uzunroq qilish uchun'], '3-xatboshida issiq suv yopishqoq moddani yumshatishi aytilgan.'],
    ['Nega bir nechta pilladan olingan tolalar birga eshiladi?', 'bitta tola juda nozik bo‘lgani uchun', ['bitta tola juda kalta bo‘lgani uchun', 'tolalarning rangi har xil bo‘lgani uchun', 'pillalar turli kattalikda bo‘lgani uchun'], '3-xatboshi: «Bitta tola juda nozik».'],
    ['4-xatboshidagi «bu mehmon» birikmasi kimni yoki nimani bildiradi?', 'ipak qurtini', ['uyga kelgan qarindoshni', 'ipak sotuvchi savdogarni', 'ipak libos kiygan odamni'], 'Xonani egallagan qurt ko‘chma ma’noda mehmon deb atalgan.'],
    ['Matn mazmuniga zid hukmni toping.', 'Qurt pilla o‘rayotganda ham tinmay barg yeydi.', ['Qurt o‘sish davrida to‘xtovsiz tut bargi bilan oziqlanadi.', 'Pilla ikki-uch kunda o‘rab bo‘linadi.', 'Qurt shovqin va sovuqqa chidamsiz.'], '2-xatboshi: voyaga yetgan qurt ovqatdan to‘xtaydi.']]),
  info(`(1) Orol dengizi chekingach, uning o‘rnida millionlab gektar qumloq cho‘l qoldi. Shamol bu yerdan tuz va chang ko‘tarib, yuzlab kilometrga olib ketadi.
(2) Bu balo bilan kurashishda eng yaxshi yordamchi — saksovul. U baland ham emas, chiroyli ham emas, soyasi ham siyrak. Lekin ildizi yerga bir necha metr kirib boradi va boshqa o‘simlik yetolmaydigan namni topadi.
(3) Saksovulning bargi deyarli yo‘q: mayda tangachalarga aylanib ketgan. Barg qancha kichik bo‘lsa, suv shuncha kam bug‘lanadi. Vazifani yashil novdalar bajaradi.
(4) Bitta voyaga yetgan tup atrofidagi bir necha tonna qumni ushlab qolishi mumkin. Shuning uchun qurigan dengiz tubiga har yili ko‘plab saksovul ekiladi. Dengizni qaytarish qiyin, ammo uning qumini to‘xtatish qo‘limizdan keladi.`, [
    ['Saksovul suvni qanday topadi?', 'chuqurga ketgan ildizi bilan', ['yirik barglari bilan', 'tundagi shudringni yig‘ib', 'yomg‘ir suvini tanasida saqlab'], '2-xatboshi: ildizi bir necha metr chuqurga boradi.'],
    ['Saksovul bargining mayda bo‘lishi qanday foyda beradi?', 'suv kam bug‘lanadi', ['soya ko‘p tushadi', 'shamol kuchayadi', 'ildiz tez o‘sadi'], '3-xatboshi: «Barg qancha kichik bo‘lsa, suv shuncha kam bug‘lanadi».'],
    ['2-xatboshida muallif saksovulning kamchiliklarini nega sanaydi?', 'ko‘rimsiz bo‘lsa ham, foydasi katta ekanini ta’kidlash uchun', ['uni ekish befoyda ekanini isbotlash uchun', 'uning o‘rniga boshqa, chiroyliroq daraxt ekishni taklif qilish uchun', 'cho‘lda daraxt o‘smasligini ko‘rsatish uchun'], '«Lekin ildizi…» gapi qarama-qarshi qo‘yish orqali afzalligini ochadi.'],
    ['Dengiz tubiga saksovul ekishdan asosiy maqsad nima?', 'qum va tuz ko‘chishini to‘xtatish', ['qurigan dengizni suvga to‘ldirish', 'o‘tin va yog‘och tayyorlash', 'sayyohlar uchun bog‘ yaratish'], '4-xatboshi: bitta tup bir necha tonna qumni ushlaydi.'],
    ['Matnning oxirgi gapida qanday fikr ilgari surilgan?', 'Hamma narsani tuzatib bo‘lmasa ham, qo‘ldan kelganini qilish kerak.', ['Dengizni qaytarish uchun saksovulzorlarni butunlay yo‘q qilish kerak bo‘ladi.', 'Dengiz tez orada o‘z-o‘zidan to‘lib qoladi.', 'Qum ko‘chishiga qarshi hech narsa qilib bo‘lmaydi.'], 'Qiyin va mumkin bo‘lgan ish qarama-qarshi qo‘yilgan.']]),
  info(`(1) Yerning kattaligini bilish uchun uni aylanib chiqish shartmi? Abu Rayhon Beruniy ming yil oldin bu savolga «yo‘q» deb javob bergan.
(2) U tekislik yonidagi baland tog‘ni tanladi. Avval tog‘ning balandligini hisobladi. Keyin cho‘qqiga chiqib, ufq chizig‘i ko‘z darajasidan qancha pastda ko‘rinishini o‘lchadi.
(3) Yer yassi bo‘lganida, ufqning bunday «cho‘kishi» deyarli sezilmas edi. Yer shar shaklida bo‘lgani uchun cho‘qqidan qaraganda ufq biroz pastga tushadi. Shu kichik burchak va tog‘ning balandligi Yer radiusini hisoblash uchun yetarli bo‘lgan.
(4) Olim topgan son hozirgi o‘lchovlarga hayratlanarli darajada yaqin. Unda na sun’iy yo‘ldosh, na kompyuter bor edi. Uning asboblari burchak o‘lchagich, sabr va geometriya edi.`, [
    ['Beruniy cho‘qqiga nima maqsadda chiqqan?', 'ufqning ko‘rinish burchagini o‘lchash uchun', ['tog‘ning balandligini arqon bilan o‘lchash uchun', 'yulduzlarning sonini aniqlash uchun', 'tekislikning xaritasini chizish uchun'], '2-xatboshi: ufq ko‘z darajasidan qancha pastda ko‘rinishini o‘lchagan.'],
    ['Ufqning «cho‘kishi» nimani bildiradi?', 'Yer shar shaklida ekanini', ['tog‘ juda past ekanini', 'havo tumanli ekanini', 'Yer aylanishdan to‘xtaganini'], '3-xatboshi: Yer yassi bo‘lsa, bu hodisa deyarli sezilmas edi.'],
    ['Hisob uchun Beruniyga qaysi ikki kattalik kerak bo‘lgan?', 'tog‘ balandligi va ufq burchagi', ['tog‘ balandligi va havo harorati', 'ufq burchagi va tekislik kengligi', 'kun uzunligi va soya uzunligi'], '3-xatboshida aynan shu ikki kattalik ko‘rsatilgan.'],
    ['Matnning savol bilan boshlanishi qanday vazifa bajaradi?', 'o‘quvchini mavzuga qiziqtiradi', ['o‘quvchidan yozma javob talab qiladi', 'muallifning ikkilanganini bildiradi', 'matnga xulosa yasaydi'], 'Ritorik savol o‘quvchini o‘ylashga undaydi, javobi keyin beriladi.'],
    ['«Uning asboblari burchak o‘lchagich, sabr va geometriya edi» gapining ma’nosini toping.', 'Olim oddiy asbob, chidam va bilim bilan natijaga erishgan.', ['Olim zamonaviy asboblardan foydalanishni istamay, ishni cho‘zgan.', 'Olimning asboblari buzilib qolgan edi.', 'Olim geometriyani bilmagani uchun ko‘p kutgan.'], 'Sabr va bilim ham asboblar qatorida sanalgan.']]),
  info(`(1) Chumoli o‘zidan bir necha barobar og‘ir yukni ko‘tara oladi. Lekin uning asosiy kuchi mushagida emas, hamkorligida.
(2) Ovqat topgan chumoli uyasiga qaytar ekan, yerda hid izi qoldiradi. Boshqalari shu izdan borib, ular ham iz qo‘shadi. Yo‘l qancha qisqa bo‘lsa, chumolilar undan shuncha tez qatnaydi va hid shuncha kuchli bo‘ladi. Natijada hamma eng qisqa yo‘lga o‘tib oladi.
(3) Ovqat tugasa, iz yangilanmaydi va hid uchib ketadi. Hech kim buyruq bermaydi, hech kim xarita chizmaydi, tartib esa o‘z-o‘zidan yuzaga keladi.
(4) Dasturchilar bu usulni kompyuterga o‘rgatishdi. Bugun yuk mashinalarining eng qulay yo‘lini topishda «chumoli algoritmi» ham qo‘llanadi. Ba’zan yechim oyog‘imiz ostida yurgan bo‘ladi.`, [
    ['Chumolilar eng qisqa yo‘lni qanday topadi?', 'hid izi kuchliroq bo‘lgan yo‘lni tanlab', ['yo‘lboshchi chumolining buyrug‘i bilan', 'quyoshning joylashuviga qarab', 'barcha yo‘lni bittalab eslab qolib'], '2-xatboshi: qisqa yo‘lda qatnov tez, hid kuchli.'],
    ['Ovqat tugaganda nima yuz beradi?', 'hid izi asta-sekin yo‘qoladi', ['chumolilar yangi uya quradi', 'yo‘lga yana ko‘proq iz qo‘yiladi', 'yo‘lboshchi almashtiriladi'], '3-xatboshi: iz yangilanmaydi va hid uchib ketadi.'],
    ['«Asosiy kuchi mushagida emas, hamkorligida» gapining ma’nosini toping.', 'Chumolilar birgalikda harakat qilgani uchun kuchli.', ['Chumolining mushagi bo‘lmagani uchun u yuk ko‘tarmaydi.', 'Chumoli og‘ir yuk ko‘tara olmaydi.', 'Yolg‘iz chumoli to‘dadan kuchliroq.'], 'Matnning davomi ham birgalikdagi harakat haqida.'],
    ['Matnga ko‘ra chumolilar tajribasidan kimlar foydalangan?', 'dasturchilar', ['quruvchilar', 'shifokorlar', 'dehqonlar'], '4-xatboshi: usul kompyuterga o‘rgatilgan.'],
    ['«Ba’zan yechim oyog‘imiz ostida yurgan bo‘ladi» gapida nima nazarda tutilgan?', 'tabiatni kuzatib, foydali g‘oya topish mumkinligi', ['yurganda oyoq ostidagi chumolini bosib olmaslik kerakligi', 'yo‘llarni tez-tez ta’mirlash zarurligi', 'har qanday masala oson yechilishi'], 'Oddiy hasharot murakkab masalaga yechim bergan.']]),
  info(`(1) Bugun bir hovuch tuzning narxi arzimagan pul. Qadimda esa u oltin kabi qadrlangan, tuz yo‘llari uchun urushlar bo‘lgan.
(2) Buning sababi oddiy: muzlatkich yo‘q edi. Go‘sht va baliqni uzoq saqlashning ishonchli yo‘li tuzlash edi. Tuz mahsulotdagi suvni tortib oladi, suvsiz muhitda esa buzuvchi mikroblar ko‘paya olmaydi.
(3) Tanamizga ham tuz kerak: u bo‘lmasa, asab va mushaklar yaxshi ishlamaydi. Biroq me’yor muhim. Jahon sog‘liqni saqlash tashkiloti kattalarga kuniga besh grammdan kam, ya’ni bir choy qoshiqqa yetmaydigan miqdorda tuz iste’mol qilishni tavsiya etadi.
(4) Gap shundaki, tuzning ko‘p qismini biz ko‘rmaymiz: u non, kolbasa, pishloq va chipsda yashiringan. Dasturxondagi tuzdonni yig‘ishtirib qo‘yish — ishning faqat yarmi.`, [
    ['Qadimda tuzning qimmat bo‘lishiga matnda qanday sabab ko‘rsatilgan?', 'oziq-ovqatni saqlashda zarur bo‘lgani', ['faqat dengiz ostidan olingani', 'oltin bilan birga qazib olingani', 'tuzdan qimmatbaho taqinchoqlar yasalgani'], '2-xatboshi: muzlatkich yo‘q, tuzlash ishonchli yo‘l edi.'],
    ['Tuz mahsulotni buzilishdan qanday saqlaydi?', 'suvni tortib, mikroblarga sharoit qoldirmaydi', ['mahsulotni sovitib, muzlatib qo‘yadi', 'mahsulotga havo kirishini kuchaytirib, saqlaydi', 'mikroblarni o‘ziga oziq qiladi'], '2-xatboshida shu jarayon tushuntirilgan.'],
    ['Matnga ko‘ra kattalar kuniga qancha tuz iste’mol qilgani ma’qul?', 'besh grammdan kam', ['besh-o‘n gramm', 'o‘n grammdan ko‘p', 'umuman iste’mol qilmaslik'], '3-xatboshida tashkilot tavsiyasi keltirilgan.'],
    ['«Tuzdonni yig‘ishtirib qo‘yish — ishning faqat yarmi» deyilishiga sabab nima?', 'tayyor mahsulotlarda ham tuz ko‘pligi', ['tuzdonda tuz juda kam qolishi', 'tuzsiz ovqat mazasiz bo‘lishi', 'tuzning arzonligi va hamma joyda sotilishi'], '4-xatboshi: tuz non, kolbasa, pishloqda «yashiringan».'],
    ['Matnning asosiy fikrini toping.', 'Tuz zarur, lekin me’yorida bo‘lishi kerak.', ['Tuz faqat zarar keltiradi, undan voz kechish kerak.', 'Tuz tufayli urushlar qayta boshlanishi mumkin.', 'Mahsulotni faqat tuzlab saqlash kerak.'], 'Foydasi ham, me’yordan oshgandagi xatari ham aytilgan.']]),
  info(`(1) Atlas matosining gullari chetlari biroz yoyilgandek, xuddi suvdagi aksday ko‘rinadi. Bu xato emas, usulning belgisi.
(2) Odatda mato avval to‘qiladi, keyin unga gul bosiladi. Atlasda buning teskarisi: gul hali to‘qilmagan iplarga tushiriladi. Abrband iplarni dastgohga tortib, naqsh chizadi, bo‘yalmasligi kerak bo‘lgan joylarni bog‘laydi va iplarni bo‘yoqqa botiradi. Har rang uchun bu ish qaytadan takrorlanadi.
(3) To‘qish paytida iplar bir-biridan ozgina siljiydi, shu bois naqsh chegarasi keskin chiqmaydi. «Abr» so‘zi forschada «bulut» degani — gullar bulutdek yumshoq yoyiladi.
(4) Marg‘ilon ustalari anor po‘sti, yong‘oq po‘chog‘i, ro‘yan ildizi kabi tabiiy bo‘yoqlarni hozir ham biladi. Stanokda bosilgan arzon nusxada gulning cheti pichoqda kesilgandek tekis bo‘ladi. Haqiqiy atlasni «kamchiligi»dan taniysiz.`, [
    ['Atlas to‘qishning boshqa matolardan asosiy farqi nimada?', 'naqsh iplarga to‘qishdan oldin tushiriladi', ['naqsh tayyor matoga ingichka mo‘yqalamda chiziladi', 'iplar umuman bo‘yalmaydi', 'mato faqat bitta rangda to‘qiladi'], '2-xatboshi: gul hali to‘qilmagan iplarga tushiriladi.'],
    ['Iplarning ayrim joylari nega bog‘lab qo‘yiladi?', 'o‘sha joylarga bo‘yoq o‘tmasligi uchun', ['iplar qaynoq bo‘yoqda uzilib ketmasligi uchun', 'iplar tezroq qurishi uchun', 'mato qalinroq chiqishi uchun'], '2-xatboshi: bo‘yalmasligi kerak bo‘lgan joylar bog‘lanadi.'],
    ['Naqsh chegarasining yumshoq chiqishiga sabab nima?', 'to‘qishda iplarning ozgina siljishi', ['bo‘yoqning sifatsiz bo‘lishi', 'matoning ko‘p yuvilishi', 'abrbandning shoshilib, xato chizib qo‘yishi'], '3-xatboshida iplarning siljishi aytilgan.'],
    ['4-xatboshida «kamchiligi» so‘zi nega qo‘shtirnoqqa olingan?', 'aslida kamchilik emas, fazilat bo‘lgani uchun', ['boshqa kitobdan olingan so‘z bo‘lgani uchun', 'matoning haqiqiy nomi bo‘lgani uchun', 'eskirgan so‘z bo‘lgani uchun'], 'Yoyilgan chet — qo‘l mehnati va haqiqiylik belgisi.'],
    ['«Abrband» so‘zining ma’nosini matndan aniqlang.', 'iplarga naqsh solib bo‘yovchi usta', ['pilla yetishtirib, ip yigiruvchi dehqon', 'mato sotuvchi savdogar', 'libos tikuvchi chevar'], '2-xatboshida uning ishi ta’riflangan.']]),
  info(`(1) Kosmik stansiyada fazogirlar havoda suzib yuradi. Ko‘pchilik buni «u yerda tortishish kuchi yo‘q» deb tushuntiradi. Bu — xato.
(2) Stansiya Yerdan to‘rt yuz kilometrcha balandda uchadi. U yerda tortishish kuchi yerdagidan atigi o‘ndan bir qismcha kam. Shunday ekan, nega fazogir polga «tushmaydi»?
(3) Chunki pol ham u bilan birga tushayapti. Stansiya Yer atrofida katta tezlikda aylanar ekan, aslida to‘xtovsiz Yerga qarab yiqiladi, ammo Yer dumaloq bo‘lgani uchun unga yetib bormaydi. Tez pastga tushayotgan liftda ham odam bir lahza o‘zini yengil his qiladi.
(4) Vaznsizlikda mushak va suyaklar bo‘shashadi. Shuning uchun fazogirlar har kuni ikki soatcha mashq qiladi. Kosmosda ham yengil hayot — eng og‘ir sinov.`, [
    ['Muallif qaysi keng tarqalgan fikrni xato deb hisoblaydi?', 'Stansiyada tortishish kuchi yo‘q.', ['Stansiya Yer atrofida aylanadi.', 'Fazogirlar har kuni mashq qiladi.', 'Yer dumaloq shaklga ega.'], '1-xatboshi oxirida bu fikr xato deyilgan.'],
    ['Fazogirning suzib yurishiga haqiqiy sabab nima?', 'stansiya bilan birga to‘xtovsiz tushayotgani', ['stansiya ichida havo bosimining juda kuchliligi', 'maxsus yengil kiyim kiygani', 'Yerdan juda uzoqda bo‘lgani'], '3-xatboshi: pol ham u bilan birga tushadi.'],
    ['Lift misoli nima uchun keltirilgan?', 'murakkab hodisani tanish holat orqali tushuntirish uchun', ['liftda yurish xavfli ekanini aytish uchun', 'kosmik stansiyada ham xuddi shunday lift borligini aytish uchun', 'lift tezligini hisoblashni o‘rgatish uchun'], 'O‘quvchi liftdagi yengillikni his qilib ko‘rgan bo‘lishi mumkin.'],
    ['Fazogirlar nega har kuni mashq qiladi?', 'mushak va suyaklari bo‘shashmasligi uchun', ['bo‘sh vaqtini o‘tkazish uchun', 'tezroq Yerga tushish uchun', 'stansiyani kerakli tomonga harakatlantirish uchun'], '4-xatboshida vaznsizlikning ta’siri aytilgan.'],
    ['«Kosmosda ham yengil hayot — eng og‘ir sinov» gapida qaysi usul qo‘llangan?', 'zid tushunchalarni qarshi qo‘yish', ['tovushga taqlid qilish', 'maqolni aynan keltirish', 'savol berib, unga javob kutish usuli'], 'Yengil – og‘ir zid so‘zlari yonma-yon qo‘yilgan.']]),
  info(`(1) Yomg‘irdan keyin osmonda kamalak paydo bo‘lsa, bolalar uning uchini qidirib yuguradi. Lekin unga hech qachon yetib bo‘lmaydi.
(2) Kamalak biror joyda turgan narsa emas. Quyosh nuri havodagi tomchiga kirib sinadi, tomchining orqa devoridan qaytadi va chiqayotib yana sinadi. Shunda oq nur ranglarga ajraladi. Har bir rang ko‘zimizga ma’lum burchak ostida yetib keladi.
(3) Demak, kamalakni ko‘rish uchun quyosh orqamizda, yomg‘ir esa oldimizda bo‘lishi kerak. Biz yursak, burchak saqlanishi uchun kamalak ham «yuradi». Yoningizdagi do‘stingiz ham aslida boshqa tomchilardan hosil bo‘lgan kamalakni ko‘radi.
(4) Yerda turib biz uning yoyini ko‘ramiz, qolgan qismini ufq to‘sadi. Samolyotdan qaralganda esa ba’zan butun aylana ko‘rinadi. Har kimning o‘z kamalagi bor degan gap she’r emas, fizika ekan.`, [
    ['Kamalakning uchiga nega yetib bo‘lmaydi?', 'u kuzatuvchi bilan birga siljiydi', ['u juda baland tog‘lar ortida joylashgan', 'u bir necha soniyada yo‘qoladi', 'uni bulutlar to‘sib qo‘yadi'], '3-xatboshi: biz yursak, kamalak ham «yuradi».'],
    ['Kamalakni ko‘rish uchun quyosh qayerda bo‘lishi kerak?', 'kuzatuvchining orqasida', ['kuzatuvchining to‘g‘ri oldida', 'yomg‘irning ortida', 'aynan tik tepada'], '3-xatboshida quyosh orqada, yomg‘ir oldinda deyilgan.'],
    ['Oq nur ranglarga qayerda ajraladi?', 'yomg‘ir tomchisida', ['quyosh sirtida', 'bulutning ustida', 'ko‘z qorachig‘ida'], '2-xatboshida nurning tomchidagi yo‘li tasvirlangan.'],
    ['Matnga ko‘ra yerda turgan odam nega butun aylanani ko‘rmaydi?', 'qolgan qismini ufq to‘sadi', ['kamalak aslida yarim aylana', 'quyosh nuri yetishmaydi', 'tomchilar tez qurib qoladi'], '4-xatboshi: samolyotdan butun aylana ko‘rinishi mumkin.'],
    ['«Har kimning o‘z kamalagi bor» fikri nimaga asoslangan?', 'har kim boshqa tomchilardan kelgan nurni ko‘rishiga', ['har kim kamalakni suratda o‘ziga yoqqan rangda chizishiga', 'har kimning kayfiyati turlicha bo‘lishiga', 'har kuni yangi kamalak paydo bo‘lishiga'], '3-xatboshi: do‘stingiz boshqa tomchilardan hosil bo‘lgan kamalakni ko‘radi.']]),
  info(`(1) Mexanik soat paydo bo‘lgunicha odamlar vaqtni soyadan bilgan. Yerga tik qoqilgan tayoqning soyasi ertalab uzun, tush paytida eng qisqa bo‘ladi.
(2) Quyosh soatining ikki kamchiligi bor: u bulutli kunda va kechasi ishlamaydi. Shuning uchun suv soati o‘ylab topilgan. Idishdan bir me’yorda tomgan suv ikkinchi idishga yig‘iladi, suv sathiga qarab necha soat o‘tgani bilinadi.
(3) Suv soati ham mukammal emas edi: sovuqda suv muzlab qolardi. Qum soatiga esa sovuq ta’sir qilmaydi, lekin uni kimdir vaqtida ag‘darib turishi kerak.
(4) Har bir yangi soat oldingisining xatosini tuzatgan, ammo o‘z xatosini ham olib kelgan. Bugungi atom soati millionlab yilda bir soniya adashadi. Shunga qaramay, uchrashuvga kechikadiganlar kamaygani yo‘q.`, [
    ['Tayoqning soyasi qachon eng qisqa bo‘ladi?', 'tush paytida', ['ertalab', 'kechqurun', 'yarim tunda'], '1-xatboshida aytilgan.'],
    ['Suv soatining o‘ylab topilishiga sabab nima?', 'quyosh soati tunda va bulutda ishlamagani', ['quyosh soati juda qimmat bo‘lgani', 'qum soati tez-tez sinib turgani', 'suvning hamma joyda mo‘l va bepul bo‘lgani'], '2-xatboshida quyosh soatining ikki kamchiligi ko‘rsatilgan.'],
    ['Matnga ko‘ra qum soatining noqulay tomoni nima?', 'uni ag‘darib turish kerakligi', ['sovuqda muzlab qolishi', 'faqat kunduzi ishlashi', 'suv sathini o‘lchab turish kerakligi'], '3-xatboshi: kimdir vaqtida ag‘darib turishi kerak.'],
    ['Matn qanday tartibda qurilgan?', 'har bir soat oldingisining kamchiligidan kelib chiqib', ['eng zamonaviy soatdan eng qadimgisiga qarab', 'soatlarning narxi ortib borishiga qarab', 'soat ixtiro qilgan olimlarning tarjimayi holi asosida'], 'Quyosh → suv → qum → atom soati: har biri oldingisining xatosini tuzatadi.'],
    ['Matnning oxirgi gapi qanday ohangda aytilgan?', 'hazil-kinoya', ['g‘azab va nafrat', 'chuqur qayg‘u', 'qo‘rquv'], 'Soat aniq bo‘lsa ham, kechikish odamning o‘ziga bog‘liqligi kinoya bilan aytilgan.']]),
  info(`(1) Rivoyatga ko‘ra, Xitoy hukmdori bog‘da o‘tirganda qaynoq suviga choy bargi tushib qolgan va u yangi ichimlikni yoqtirib qolgan. Rivoyat rostmi, yo‘qmi — bilmaymiz, lekin choyning vatani chindan ham Xitoy atrofidagi yerlardir.
(2) Ko‘k va qora choy bir xil o‘simlik bargidan olinadi. Farq ishlov berishda: ko‘k choy bargi terilgach tez qizdiriladi, shunda rangi saqlanadi. Qora choy bargi esa ezilib, havoda qoraytiriladi.
(3) Choydagi kofein odamni tetik qiladi. Shuning uchun uxlashdan oldin achchiq choy ichish tavsiya etilmaydi. Ovqat ustidan darhol ichilgan quyuq choy taomdagi temirning so‘rilishini ham kamaytiradi.
(4) O‘zbek xonadonida choyni piyolaga to‘ldirib quyish odobdan emas. Oz quyilgan choy tez-tez uzatiladi, ya’ni mezbon mehmonga: «Siz bilan o‘tirish yoqimli», — deydi. Bu yerda choy ichimlikdan ko‘ra ko‘proq suhbatga o‘xshaydi.`, [
    ['Muallif 1-xatboshidagi rivoyatga qanday munosabatda?', 'rostligiga kafolat bermaydi', ['uni to‘liq tasdiqlaydi', 'uni kulgili deb masxara qiladi', 'uni ilmiy dalil deb biladi'], '«Rivoyat rostmi, yo‘qmi — bilmaymiz».'],
    ['Ko‘k va qora choyning farqi nimada?', 'bargga qanday ishlov berilishida', ['bargning qaysi o‘simlikdan olinishida', 'suvning qancha qaynatilishida', 'piyolaning shakli va hajmida'], '2-xatboshi: o‘simlik bir xil, ishlov har xil.'],
    ['Uxlashdan oldin achchiq choy nega tavsiya etilmaydi?', 'kofein odamni tetik qilgani uchun', ['u taomni hazm qilmagani uchun', 'uning rangi o‘zgarib qolgani uchun', 'u temirga boy bo‘lgani uchun'], '3-xatboshida aytilgan.'],
    ['Mezbonning choyni oz quyishi nimani bildiradi?', 'mehmonning uzoqroq o‘tirishini istashini', ['choyning kam qolganini', 'mehmonning tezroq ketishini kutayotganini', 'choy juda issiq ekanini'], '4-xatboshi: «Siz bilan o‘tirish yoqimli».'],
    ['Qaysi xatboshida milliy odat haqida so‘z boradi?', '4', ['1', '2', '3'], 'O‘zbek xonadonidagi choy quyish odobi 4-xatboshida tasvirlangan.']]),
];

export const s23 = [
  prose(`Bobom har bahorda bitta ko‘chat ekardi. Bu yil saksonga kirdi, baribir ekdi.
— Bobo, bu yong‘oq qachon meva beradi? — so‘radim men.
— O‘n yillarda.
Men ichimda hisobladim va jim qoldim. Bobom jimligimni eshitdi shekilli, kulib yubordi:
— Hisobing to‘g‘ri, bolam. Lekin sen anavi katta yong‘oqning mevasini yeysanmi?
— Yeyman.
— Uni kim ekkan?
Men bilmasdim. Bobom ham bilmas ekan.
U belkurakni menga uzatdi. Tuproq salqin edi. Men birinchi marta o‘zim yemaydigan mevani o‘yladim.`, [
    ['Bola nima haqida «ichida hisoblaydi»?', 'bobosining yoshi va daraxt meva beradigan vaqt haqida', ['yong‘oqning bozordagi narxi haqida', 'bog‘dagi daraxtlarning soni haqida', 'ko‘chat ekishga ketadigan vaqt va kerakli asboblar haqida'], 'Sakson yoshli bobo mevani ko‘rmasligi mumkin — bola shuni o‘ylab jim qoladi.'],
    ['«Bobom jimligimni eshitdi» ifodasining ma’nosini toping.', 'Bobo bolaning nimani o‘ylaganini tushundi.', ['Bobo yaxshi eshitmaydigan bo‘lib qolgan.', 'Bobo boladan qattiqroq gapirishni so‘radi.', 'Bobo bolaning kelganini sezmay qoldi.'], 'Jimlikni «eshitish» — holatni ko‘ngildan sezish.'],
    ['Bobo katta yong‘oq haqida nega so‘raydi?', 'odam boshqalar uchun ham ekishini anglatish uchun', ['daraxtning yoshini aniqlab olish uchun', 'bola yong‘oq mevasini yoqtirish-yoqtirmasligini bilish uchun', 'daraxt egasini topib, rahmat aytish uchun'], 'Uni ekkan odam noma’lum, mevasini esa hamma yeydi.'],
    ['Belkurakning bolaga uzatilishi nimani anglatadi?', 'ezgu ishning keyingi avlodga o‘tishini', ['boboning og‘ir ishdan qutulib, dam olishini', 'bolaning jazolanganini', 'belkurakning og‘ir ekanini'], 'Ko‘chat ekish odati boladan davom etadi.'],
    ['Matnning asosiy g‘oyasini toping.', 'Yaxshi ish kelajak avlod uchun ham qilinadi.', ['Keksaygan odam bog‘da ishlamay, uyda dam olishi kerak.', 'Mevasini o‘zing yemasang, daraxt ekma.', 'Yong‘oq boshqa daraxtlardan foydaliroq.'], 'Matnda avlodlar bir-biri uchun daraxt ekishi haqida so‘z boradi.']]),
  prose(`Nargiza opa kutubxonada yigirma yil ishladi. Oxirgi yillarda kitobxon kamayib, u ko‘proq changni artadigan bo‘lib qolgandi.
Bir kuni eshikdan ko‘zoynakli bir yigit kirdi.
— Menga «Oltin baliqcha»ni bering.
— Bu bolalar kitobi-ku.
— Bilaman. Yetti yoshimda shu yerdan olgan edim. O‘shanda siz menga «Ikki kundan keyin kelib, menga aytib berasan» degansiz.
Nargiza opa eslolmadi.
— Kelganmiding?
— Yo‘q. Ko‘chib ketdik. — Yigit sumkasidan kitobni chiqardi. Muqovasi yelimlangan, burchaklari yeyilgan. — O‘n to‘qqiz yil kechikdim. Endi aytib bersam bo‘ladimi?
Nargiza opa latta bilan artilgan stol yonidan ikkinchi stulni surdi.`, [
    ['Yigit kutubxonaga nima maqsadda kelgan?', 'kitobni qaytarib, bolalikdagi va’dasini bajarish uchun', ['ishga joylashish haqida gaplashish uchun', 'yangi chiqqan kitobni sotib olish uchun', 'kutubxona hali ham ishlayotganini o‘z ko‘zi bilan ko‘rish uchun'], 'U kitobni olib kelgan va uni aytib bermoqchi.'],
    ['«Ko‘proq changni artadigan bo‘lib qolgandi» gapidan nima anglashiladi?', 'kutubxonaga kam odam kelishi', ['Nargiza opa farrosh bo‘lib ishlashi', 'kutubxona yangi bino ekani', 'kitoblar butunlay olib ketilgani'], 'Kitobxon kamaygani uchun ishi chang artishdan iborat bo‘lib qolgan.'],
    ['Kitobning yelimlangan, burchagi yeyilgan muqovasi nimadan darak beradi?', 'uning ko‘p o‘qilgani va asralganidan', ['uning yaroqsiz bo‘lib, tashlab yuborilganidan', 'uning yaqinda nashr etilganidan', 'uning kutubxonada unutilganidan'], 'Eskirgan bo‘lsa ham, ta’mirlab saqlangan.'],
    ['Nargiza opaning ikkinchi stulni surishi qanday ma’noni bildiradi?', 'Yigitni tinglashga tayyorligini.', ['Yigitdan xafa bo‘lganini.', 'Ishini tugatib, ketmoqchiligini.', 'Stolni artishda davom etishini.'], 'So‘z bilan aytilmagan javob — «o‘tir, aytib ber».'],
    ['Matnning asosiy g‘oyasini toping.', 'Aytilgan bir og‘iz iliq so‘z yillar o‘tib ham unutilmaydi.', ['Kitobni o‘z vaqtida qaytarmagan kitobxon albatta jazolanishi kerak.', 'Bolalar kitobini kattalar o‘qimasligi kerak.', 'Kutubxonalar endi hech kimga kerak emas.'], 'Kutubxonachining qiziqishi bolaning xotirasida qolgan.']]),
  prose(`Avtobusda joy yo‘q edi. Bekatda qo‘lida katta tugun bilan bir kampir chiqdi.
Oldingi o‘rindiqda telefoniga tikilib o‘tirgan yigit ko‘zini yumib oldi. Yonidagi qiz derazaga o‘girildi. Orqada o‘tirgan amaki gazetasini balandroq ko‘tardi.
— Mana, o‘tiring, buvijon!
Hamma qaradi. Olti yoshlar chamasidagi bola o‘rnidan turgan edi. Oyoqlari yerga zo‘rg‘a yetardi.
Kampir o‘tirdi-yu, bolani tizzasiga oldi.
— Ikkalamizga ham yetadi, — dedi u.
Amakining gazetasi pastga tushdi. Yigit ko‘zini ochdi. Uchta joy birdan bo‘shadi, ammo endi hech kimga kerak emas edi.`, [
    ['Yigitning ko‘zini yumib olishi nimani bildiradi?', 'kampirni ko‘rmaslikka olganini', ['qattiq charchab, uxlab qolganini', 'kampirdan qo‘rqqanini', 'musiqa tinglayotganini'], 'Yonidagi qiz va amakining harakati ham xuddi shunday — bahona.'],
    ['Uch yo‘lovchining harakatini birlashtiradigan xususiyatni toping.', 'mas’uliyatdan qochish', ['kampirga achinish', 'o‘zaro kelishib olish', 'safardan quvonish'], 'Har biri joy bermaslik uchun o‘zini chalg‘itgan ko‘rsatadi.'],
    ['«Oyoqlari yerga zo‘rg‘a yetardi» tafsiloti nima uchun keltirilgan?', 'eng kichik yo‘lovchi kattalardan ibratli chiqqanini ko‘rsatish uchun', ['bolaning kasalligini bildirish uchun', 'avtobusdagi o‘rindiqlarning bolalar uchun noqulayligini tanqid qilish uchun', 'bolaning yiqilib tushishini aytish uchun'], 'Bolaning kichikligi kattalarning xatosini yanada bo‘rttiradi.'],
    ['Oxirida uchta joyning bo‘shashiga sabab nima?', 'kattalarning uyalishi', ['ularning bekatga yetib kelgani', 'haydovchining buyrug‘i', 'kampirning urishib bergani'], 'Bolaning harakatidan keyin ular o‘rnidan turadi.'],
    ['«Endi hech kimga kerak emas edi» gapining ma’nosini toping.', 'Yaxshilik o‘z vaqtida qilinmasa, qadri bo‘lmaydi.', ['Avtobus bo‘shab, yo‘l tugab qolgan edi.', 'Kampir tik turishni yaxshi ko‘rar edi.', 'Yo‘lovchilar o‘rindiqlarning qattiqligidan norozi edi.'], 'Kechikkan odob foydasiz bo‘lib qolgan.']]),
  prose(`Ustaxona burchagida singan dutor yotardi. Usta Yoqub uni bir yildan beri tuzatmas, so‘raganlarga «Vaqti kelmadi», derdi.
Shogirdi Sanjar bir oqshom chidolmadi: dutorni o‘zi yelimlab, sozlab, ertalab ustaning oldiga qo‘ydi.
Usta torni chertdi. Ovoz chiqdi, lekin quruq, yog‘ochning ovozi edi.
— Yomon emas, — dedi usta. — Qo‘ling to‘g‘ri, qulog‘ing shoshibdi. Yog‘och ho‘l ekan-ku.
— Bir yil quritdingizmi? — Sanjar hayron bo‘ldi.
— Men emas. U o‘zi quridi. Men faqat xalaqit bermadim.
Usta yelimni ehtiyotlik bilan ko‘chirib, bo‘laklarni yana burchakka qo‘ydi. Sanjar bu safar «qachon?» deb so‘ramadi.`, [
    ['Usta dutorni nega bir yil tuzatmagan?', 'yog‘ochning qurishini kutgani uchun', ['uni qanday tuzatishni bilmagani uchun', 'egasi pul to‘lamagani uchun', 'dutorni unutib qo‘ygani uchun'], 'Usta «Yog‘och ho‘l ekan-ku» deydi.'],
    ['«Qo‘ling to‘g‘ri, qulog‘ing shoshibdi» gapining ma’nosini toping.', 'Mahorating bor, lekin sabring yetmabdi.', ['Eshitishing yomon, shifokorga borishing kerak.', 'Ishni yaxshi bilmaysan, qayta o‘rgan.', 'Qo‘ling og‘rib, ish chala qolibdi.'], 'Usta ishning sifatini tan oladi, lekin shoshganini aytadi.'],
    ['Usta gapidagi «Men faqat xalaqit bermadim» jumlasi uning qaysi xislatini ko‘rsatadi?', 'kamtar va sabrliligini', ['dangasa va loqaydligini', 'jahldor va qo‘polligini', 'maqtanchoq va xudbinligini'], 'U natijani o‘ziga emas, vaqtga bog‘laydi.'],
    ['Sanjar matn oxirida nega «qachon?» deb so‘ramaydi?', 'shoshmaslik kerakligini tushungani uchun', ['ustadan qattiq xafa bo‘lgani uchun', 'dutorga qiziqishi so‘ngani uchun', 'ertasigayoq ustaxonadan ketmoqchi bo‘lgani uchun'], 'U usta bergan saboqni anglab yetgan.'],
    ['Matn mazmuniga mos maqolni toping.', 'Sabr tagi — sariq oltin.', ['Do‘st boshga qaraydi, dushman oyoqqa.', 'Arpa ekkan arpa oladi, bug‘doy ekkan bug‘doy.', 'Bir kun janjal chiqqan uydan qirq kun baraka ketadi.'], 'Yaxshi natija uchun kutish kerakligi haqida.']]),
  prose(`Maktab hovlisiga yangi favvora qurildi. Ochilish kuni direktor nutq so‘zladi, tasma kesildi, suratga tushildi. So‘ng suv yarim soatcha otilib, to‘xtadi.
— Nasos kuchsiz ekan, — dedi zavxo‘z. — Komissiya kelganda yana yoqamiz.
Favvora yozi bilan quruq turdi. Bir kuni beshinchi sinf bolalari unga tuproq to‘ldirib, rayhon va gultojixo‘roz ekishdi. Suvni chelakda tashishdi.
Sentabrda komissiya keldi.
— Favvora qani? — so‘radi rais.
Zavxo‘z yerga qaradi. Rais esa hidga qarab yurdi, gulzor yonida uzoq turdi.
— Buni kimning loyihasi bo‘yicha qildingizlar?
— Suvni kim tashisa, o‘shaniki, — dedi qovog‘ida loy yuqi bor bir qizcha.`, [
    ['Favvora nega qurilgan ekan, deb xulosa chiqarish mumkin?', 'ko‘proq ko‘z-ko‘z qilish uchun', ['bolalarni yozda cho‘miltirish uchun', 'bog‘ni sug‘orish uchun', 'suvni tejash uchun'], '«Komissiya kelganda yana yoqamiz» gapi shuni bildiradi.'],
    ['Bolalar quruq favvorani nimaga aylantirishdi?', 'gulzorga', ['axlatxonaga', 'o‘yin maydoniga', 'suv havzasiga'], 'Ular tuproq to‘ldirib, gul ekishdi.'],
    ['Zavxo‘zning yerga qarashi qanday holatni bildiradi?', 'xijolatni', ['g‘ururni', 'quvonchni', 'charchoqni'], 'Favvora ishlamaganini tan olishga uyaladi.'],
    ['«Suvni kim tashisa, o‘shaniki» javobining ma’nosini toping.', 'Ish mehnat qilganniki, qog‘ozdagi loyihaniki emas.', ['Gulzorga suv tashish faqat qizlarning vazifasi bo‘lishi kerak.', 'Loyihani zavxo‘z yo‘qotib qo‘ygan.', 'Gulzorni endi komissiya sug‘orishi kerak.'], 'Qizcha rasmiy savolga mehnatni ko‘rsatib javob beradi.'],
    ['Matnda nimalar qarama-qarshi qo‘yilgan?', 'quruq rasmiyatchilik va chin mehnat', ['shahar hayoti va qishloqdagi turmush', 'yoz va qish fasllari', 'boylik va kambag‘allik'], 'Tasma kesish, surat — bir tomonda, chelakda suv tashish — ikkinchi tomonda.']]),
  prose(`Akmal dengizni birinchi marta ko‘rdi va hafsalasi pir bo‘ldi.
— Rasmda ko‘kroq edi, — dedi u.
Otasi indamadi. Ular sohil bo‘ylab yurishdi. Akmal telefonini chiqardi: to‘lqinni oldi, qayiqni oldi, o‘zini oldi. Qirq uchta surat.
Keyin telefonning quvvati tugadi.
Akmal nima qilishini bilmay, qumga o‘tirdi. Avval zerikdi. So‘ng to‘lqin har safar bir xil kelmasligini payqadi. Yettinchisi balandroq ekan. Suv chekinganda mayda toshlar shivirlar ekan. Havoning ta’mi sho‘r ekan.
Qosh qorayganda otasi chaqirdi.
— Yana ozgina, — dedi Akmal. — Endi ko‘ryapman.`, [
    ['Akmalning dastlab hafsalasi pir bo‘lishiga sabab nima?', 'dengiz rasmdagidek ko‘k bo‘lmagani', ['suvning juda sovuq bo‘lgani', 'otasining shoshiltirgani', 'telefonining suvga tushib, buzilib qolgani'], '«Rasmda ko‘kroq edi».'],
    ['Telefon quvvatining tugashi voqealar rivojida qanday o‘rin tutadi?', 'bolani dengizni chindan kuzatishga undaydi', ['bolani otasi bilan urishtirib, kayfiyatini buzadi', 'bolani uyga qaytishga majbur qiladi', 'bolani adashib qolishga olib keladi'], 'Shundan keyin u tovush, ta’m va harakatni sezadi.'],
    ['Akmal telefonsiz qolganda nimalarni payqadi?', 'to‘lqinlar farqini, toshlar ovozini, havo ta’mini', ['qayiqlar sonini, baliqlar rangini, kemalar nomini', 'suvning chuqurligini, sohilning uzunligini', 'otasining charchaganini va shoshganini'], 'Ko‘rish, eshitish va ta’m sezish birin-ketin tasvirlangan.'],
    ['«Mayda toshlar shivirlar ekan» birikmasida qaysi tasvir vositasi qo‘llangan?', 'jonlantirish', ['mubolag‘a', 'maqol keltirish', 'tazod'], 'Shivirlash odamga xos — toshlarga ko‘chirilgan.'],
    ['«Endi ko‘ryapman» gapining ma’nosini toping.', 'Diqqat bilan qaraganda dengiz go‘zalligini his qildi.', ['Qorong‘ida ko‘zi yaxshi ko‘ra boshladi.', 'Uzoqdan kelayotgan kemani ko‘rib qoldi.', 'Telefoni qayta yonib, olgan suratlarini ko‘ra boshladi.'], 'Avval suratga olgan, lekin ko‘rmagan edi.']]),
  prose(`Shifoxona yo‘lagida ikki kishi yonma-yon o‘tirardi. Biri qimmat kostyumda, biri ish kiyimida, tirnoqlari qora moy.
Eshik ustidagi chiroq qizil yonib turardi.
— Kimingiz? — so‘radi kostyumli odam.
— O‘g‘lim. Siznikichi?
— Qizim.
Ular jim qolishdi. Bir ozdan so‘ng ish kiyimidagi odam cho‘ntagidan qog‘ozga o‘rog‘liq non chiqarib, ikkiga bo‘ldi. Kostyumli odam ertalabdan beri tuz totmaganini shunda esladi.
— Rahmat, — dedi u nonni ikki qo‘llab olib.
Chiroq o‘chdi. Ikkalasi birdan o‘rnidan turdi. Shu lahzada ularning qaysi biri boy, qaysi biri kambag‘al ekanini hech kim ajrata olmasdi.`, [
    ['Ikki odamni nima yaqinlashtiradi?', 'farzandi uchun umumiy tashvish', ['bir korxonada yillab birga ishlashi', 'bolalikdan tanish ekani', 'pul haqidagi suhbat'], 'Ikkalasi ham operatsiyadagi farzandini kutmoqda.'],
    ['«Tirnoqlari qora moy» tafsiloti nimani bildiradi?', 'odamning og‘ir qo‘l mehnati bilan shug‘ullanishini', ['odamning shu shifoxonada farrosh bo‘lib ishlashini, charchaganini', 'odamning juda boy ekanini', 'odamning xasta ekanini'], 'Ish kiyimi va moy — ishchi ekanining belgisi.'],
    ['Kostyumli odamning nonni «ikki qo‘llab» olishi nimadan darak beradi?', 'hurmat va minnatdorlikdan', ['nonning og‘irligidan', 'ishonchsizlik va hadikdan', 'mensimaslikdan'], 'Ikki qo‘llab olish — hurmat belgisi.'],
    ['«Tuz totmagan» iborasining ma’nosini toping.', 'hech narsa yemagan', ['tuzli ovqatni yoqtirmagan', 'suv ichishni unutgan', 'mehmonga bormagan'], 'Ibora ochlikni bildiradi.'],
    ['Matnning oxirgi gapida ilgari surilgan g‘oyani toping.', 'Farzand tashvishi oldida hamma teng.', ['Boy odam doim kambag‘alga yordam berishi kerak.', 'Kiyimga qarab odamni bilib bo‘ladi.', 'Shifoxonada kutish hammaga zerikarli.'], 'Ijtimoiy farq shu lahzada yo‘qoladi.']]),
  prose(`Mahallada hamma Hoji otaning devorini gapirardi: qiyshaygan, yiqilay deb turibdi.
— Yangisini qurib bering, bolalaringiz bor-ku, — deyishdi qo‘shnilar.
— Tuzataman, — derdi ota.
Juma kuni ota devorni buzdi. G‘ishtlarni terib, bir chekkaga taxladi. Shanba o‘tdi, yakshanba o‘tdi. Devor o‘rnida ikki xum gul paydo bo‘ldi, xolos.
Qo‘shnisi Ergash aka xavotirlanib chiqdi:
— Ota, endi hovlingiz ochiq qoldi-ku!
— Shuncha yil devorga gapirdim, javob bermadi, — kuldi Hoji ota. — Mana, siz bir kunda uch marta chiqdingiz.
Kechqurun Ergash aka stol ko‘tarib keldi. Stol roppa-rosa devor turgan joyga joylashdi.`, [
    ['Hoji ota devorni qanday «tuzatdi»?', 'butunlay buzib tashlab', ['g‘ishtini almashtirib', 'yanada balandroq qilib qurib', 'yangi bo‘yoqqa bo‘yab'], 'Devor o‘rnida gul xumlari qoldi.'],
    ['Otaning aslida qanday dardi bor edi?', 'yolg‘izlik', ['kambag‘allik', 'kasallik', 'qarzdorlik'], '«Shuncha yil devorga gapirdim, javob bermadi».'],
    ['«Devorga gapirdim» ifodasi qanday ma’noda qo‘llangan?', 'suhbatdoshi yo‘qligini bildirib', ['devor quruvchilarga ko‘rsatma berib', 'devorga yozuv yozganini aytib', 'qo‘shnilardan shikoyat qilib'], 'Ko‘chma ma’no: gaplashadigan odam bo‘lmagan.'],
    ['Stolning «devor turgan joyga» qo‘yilishi nimaning ramzi?', 'qo‘shnilarning yaqinlashganining', ['hovlining torayib, noqulay bo‘lganining', 'yangi devor qurilishining', 'otaning ko‘chib ketishining'], 'Ajratib turgan narsa o‘rnida birlashtiradigan narsa paydo bo‘ldi.'],
    ['Matn mazmuniga mos maqolni toping.', 'Uzoqdagi qarindoshdan yaqindagi qo‘shni yaxshi.', ['Ish ustasidan qo‘rqadi.', 'Bug‘doy noning bo‘lmasin, bug‘doy so‘zing bo‘lsin.', 'Hunar — hunardan rizqing unar.'], 'Matnda qo‘shnichilik qadri haqida so‘z boradi.']]),
  prose(`Opam rassomchilik ko‘rgazmasiga uchta rasm topshirdi. Ikkitasi qabul qilindi, uchinchisi — buvimning qo‘llari chizilgani — qaytdi. «Mavzu mayda», deb yozib qo‘yishibdi.
Opam uni oshxonaga ilib qo‘ydi.
Ko‘rgazma kuni mehmonlar tog‘lar va gullar oldidan o‘tishdi, bosh irg‘ashdi, ketishdi.
Kechqurun uyga amakimlar keldi. Choy ustida birov oshxonaga kirib, hadeganda qaytib chiqmadi. Keyin yana bittasi kirdi. Oxiri hammamiz o‘sha yerda turardik.
Rasmdagi qo‘llar xamir qorardi. Barmoq bo‘g‘imlari shishgan, uzugi botib qolgan edi.
— Non hidi kelyapti, — dedi amakim, ko‘zini olib qochib.
Buvimning vafotiga uch yil bo‘lgandi.`, [
    ['Uchinchi rasm nega ko‘rgazmaga qabul qilinmagan?', 'mavzusi «mayda» deb topilgani uchun', ['bo‘yog‘i hali qurimagani uchun', 'muddatidan kech topshirilgani uchun', 'boshqa rassomdan ko‘chirilgani uchun'], '«Mavzu mayda», deb yozib qo‘yishgan.'],
    ['«Bosh irg‘ashdi, ketishdi» gapidan mehmonlarning qanday munosabati anglashiladi?', 'yuzaki va befarq', ['hayajonli va ta’sirlangan', 'g‘azabli va norozi', 'qiziquvchan va sinchkov'], 'Ular rasm oldida to‘xtab qolishmagan.'],
    ['Barmoq bo‘g‘imlarining shishgani nimadan darak beradi?', 'umr bo‘yi qilingan mehnatdan', ['rassomning xatosidan', 'qimmat uzukning og‘irligidan', 'xamirning qattiqligidan'], 'Qo‘llar mashaqqatli hayot izini saqlagan.'],
    ['Amakining «Non hidi kelyapti» deyishiga sabab nima?', 'rasm onasining xotirasini uyg‘otgani', ['oshxonada non yopilayotgani', 'juda och qolgani', 'rasmdan hali qurimagan bo‘yoq hidi kelgani'], 'Rasmda buvi xamir qormoqda, u esa uch yil oldin vafot etgan.'],
    ['Matnning asosiy g‘oyasini toping.', 'Chin san’at yurakka yetib borgani bilan qadrli.', ['Ko‘rgazmaga faqat tabiat rasmlari qo‘yilishi kerak.', 'Rassom hakamlar aytganini chizishi kerak.', 'Oshxonaga rasm ilib bo‘lmaydi.'], 'Qaytarilgan rasm hammani to‘xtatib, ta’sirlantirgan.']]),
  prose(`Botir yugurishda hamisha ikkinchi kelardi. Birinchi — Doniyor.
Final kuni oxirgi burilishda Doniyorning oyog‘i qayrilib, yiqildi. Botir yonidan o‘tib ketdi. Marra ellik qadam. Umrida birinchi marta oldida hech kim yo‘q edi.
Shunda u oyoq tovushini eshitmadi. Uch yil shu tovushni quvib yugurgan ekan.
Botir to‘xtadi. Tomoshabinlar baqirdi. U orqaga qaytib, Doniyorning qo‘lini yelkasiga oldi.
Ular marraga oxirgi bo‘lib kelishdi.
— Jinnimisan? — dedi Doniyor og‘riqdan yuzini burishtirib. — Oltin medal edi-ku.
— Sensiz yutsam, kimni yutgan bo‘laman? — dedi Botir.`, [
    ['Botir nima uchun to‘xtadi?', 'raqibisiz g‘alabaning ma’nosi yo‘qligini his qilgani uchun', ['juda charchab, nafasi qolmagani uchun', 'marraning qayerdaligini bilmagani uchun', 'tomoshabinlar uni to‘xtatish uchun baqirib, yo‘lini to‘sgani uchun'], 'Oxirgi gapi ham shuni bildiradi.'],
    ['«Oyoq tovushini eshitmadi» tafsiloti nimani anglatadi?', 'Botirni oldinga undagan raqobat yo‘qolganini', ['Botirning qulog‘i og‘ir ekanini', 'tomoshabinlarning juda qattiq shovqin qilganini', 'yo‘lakning yumshoq ekanini'], 'U uch yil shu tovushni quvib yugurgan.'],
    ['Yugurish natijasi qanday bo‘ldi?', 'ikkalasi oxirgi bo‘lib keldi', ['Botir oltin medal oldi', 'Doniyor baribir birinchi keldi', 'musobaqa to‘xtatildi'], '«Ular marraga oxirgi bo‘lib kelishdi».'],
    ['Doniyorning «Jinnimisan?» degan gapida qanday tuyg‘u yashiringan?', 'hayrat va minnatdorlik', ['nafrat va qasos', 'qo‘rquv va yolg‘on', 'zerikish va loqayd befarqlik'], 'U do‘stining medaldan voz kechganiga hayron.'],
    ['Matnning asosiy g‘oyasini toping.', 'Insoniylik g‘alabadan ustun turadi.', ['Sportda faqat birinchi o‘rin muhim.', 'Raqibning xatosidan foydalanish kerak.', 'Yiqilgan odamga yordam berish befoyda.'], 'Botir medal o‘rniga do‘stini tanlaydi.']]),
];

// Har satr konspektda aynan bor (test tekshiradi); «…» — tushirib qoldirilgan satrlar o'rni.
export const LATE_VERSES = {
  bobur: ['Har kimki vafo qilsa, vafo topqusidur,', 'Har kimki jafo qilsa, jafo topqusidur.', '…', 'Kobulda iqomat etti Bobur, dersiz,', 'Andoq demangizlarkim, muqim ermasmen.'],
  nodira: ['Kel, dahrni imtihon etib ket...', '…', 'Maqsad na edi, jahona kelding?', 'Kayfiyatini bayon etib ket.'],
  soginch: ['Bu kun, ey do‘stlar, farzandi jononimni sog‘indim,', 'Gado bo‘lsam ne ayb, ul shohi davronimni sog‘indim.', '…', 'O‘z diyoridin adashgan, Furqatiy devonaman...'],
  muqimiy: ['Vodil maqomi dilfizo,', 'Ko‘chalaridur dilkusho,', 'Anhorida obi safo...', '…', 'Sallalari boshlarida oq savat', 'Og‘izlari maqtanib o‘n besh qarish'],
  gurbat: ['G‘urbatda g‘arib shodmon bo‘lmas emish...', '…', 'Oltun qafas ichra gar qizil gul bitsa,', 'Bulbulg‘a tikandek oshiyon bo‘lmas emish.'],
  yassaviy: ['O‘zim faqir, qildim muqir, bo‘ldim haqir,', 'Qanot qoqar uchar qushdek ko‘nglim mening.', '', 'Rabbim yodi ulug‘ yoddur aytur bo‘lsam,', 'Asal yanglig‘ suchuk bo‘lur tilim mening.'],
  xorazmiy: ['Bo‘yung sarv-u sanubartek, beling qil,', 'Vafo qilg‘on kishilarga vafo qil.', '', 'Kuchum yetguncha ko‘p qildim vafolar,', 'Vafoli qulni asrar podsholar.', '', 'Sulaymon saltanatlik podshosen,', 'Masih anfoslik, Yusufliqosen.'],
  xalqim: ['Fidoyi xalqim bo‘lsun tanda jonim...', '…', 'Avaz, xalqim uchun to‘kulsa qonim.', '…', 'Millatim nasli bashardur,', 'Vatanim kurrai arz...'],
  navroz: ['Kun hamalga kirdi ersa keldi olam navro‘zi', '…', 'Ilohi, har kuning navro‘z bo‘lsun,', 'Hamisha tole’ying feruz bo‘lsun.'],
  mashrab: ['Umr emasdur — oshiqing bir lahza bo‘lsa yorsiz', '…', 'Hech ilme siynaga jo bo‘lmadi takrorsiz', '…', 'Gul agar bo‘lsa qo‘lumda, ul tikanni na qilay?!'],
};
const poem = (key, what, author, note, rows) => passage('Mumtoz she’r tahlili', `${what} o‘qing va 28–32-topshiriqlarni bajaring.\n\n${LATE_VERSES[key].join('\n')}\n(${author})${note ? `\n\nLug‘at: ${note}.` : ''}`, rows);
export const s28 = [
  poem('bobur', 'Ruboiylardan olingan parchalarni', 'Zahiriddin Muhammad Bobur', 'jafo — azob, zulm; iqomat etmoq — yashab qolmoq; muqim — doimiy yashovchi', [
    ['Birinchi parchada ilgari surilgan fikrni toping.', 'Inson nima qilsa, o‘ziga shu qaytadi.', ['Vafo qilgan odam doim aldanadi.', 'Jafo chekkan odam yurtini tashlaydi.', 'Vafoni faqat shohlardan kutish kerak.'], 'Vafo qilgan vafo, jafo qilgan jafo topadi.'],
    ['Birinchi parchada tazod hosil qilgan so‘zlarni toping.', 'vafo – jafo', ['qilsa – topqusidur', 'har – kim', 'vafo – vafo'], 'Vafo va jafo — zid ma’noli so‘zlar.'],
    ['Birinchi parchada qofiyadan keyin aynan takrorlangan so‘zni (radifni) toping.', 'topqusidur', ['vafo', 'jafo', 'har kimki'], 'Vafo – jafo qofiyadosh, «topqusidur» — radif.'],
    ['Ikkinchi parchada shoir nimani ta’kidlaydi?', 'Kobulda butunlay qolib ketmasligini', ['Kobul shahrini hech qachon ko‘rmaganini', 'Kobulni umrbod vatan qilganini', 'Kobulda she’r yozmaganini'], '«Muqim ermasmen» — doimiy yashovchi emasman; shoir Vatanga qaytishni o‘ylaydi.'],
    ['«Ermasmen» so‘zining hozirgi shaklini toping.', 'emasman', ['edim', 'ekanman', 'erkinman'], 'Muqim ermasmen — muqim emasman.']]),
  poem('nodira', 'G‘azaldan olingan parchani', 'Nodira', 'dahr — dunyo; bayon etmoq — so‘zlab bermoq', [
    ['«Dahr» so‘zining ma’nosini toping.', 'dunyo', ['yor', 'bog‘', 'taqdir'], 'Dahrni imtihon etmoq — dunyoni sinab ko‘rmoq.'],
    ['Parchadagi radifni toping.', 'etib ket', ['bayon', 'kelding', 'imtihon'], 'Imtihon – bayon qofiyadosh, «etib ket» — radif.'],
    ['Shoira insonga qanday savol beradi?', 'Dunyoga qanday maqsadda kelding?', ['Dunyodan qachon ketasan?', 'Yoring qayerda yashaydi?', 'Bog‘ingda qanday gullar ochilgan?'], '«Maqsad na edi, jahona kelding?»'],
    ['Parchada tazod hosil qilgan fe’llarni toping.', 'kelmoq – ketmoq', ['imtihon – bayon', 'maqsad – jahon', 'etmoq – bo‘lmoq'], '«Jahona kelding» va «etib ket» — kelish va ketish.'],
    ['Parchaning asosiy g‘oyasini toping.', 'Umrni ma’noli o‘tkazib, o‘zidan iz qoldirish kerak.', ['Dunyodan yuz o‘girib, umrni yolg‘izlikda o‘tkazish kerak.', 'Boylik to‘plab, uni yashirish kerak.', 'Hech kimga ko‘nglini ochmaslik kerak.'], 'Dunyoni sinab ko‘r va ko‘rganingni bayon etib ket — hayotsevarlik.']]),
  poem('soginch', 'She’riy parchalarni', 'Uvaysiy, «Sog‘indim»; Zokirjon Furqat', 'jonon — jondan aziz; gado — qashshoq; diyor — yurt', [
    ['Birinchi parchada kimning sog‘inchi ifodalangan?', 'onaning farzandiga sog‘inchi', ['shogirdning ustoziga sog‘inchi', 'oshiqning bahorga sog‘inchi', 'shohning taxtiga sog‘inchi'], '«Farzandi jononimni sog‘indim».'],
    ['Birinchi parchada tazod hosil qilgan so‘zlarni toping.', 'gado – shoh', ['do‘st – farzand', 'kun – davron', 'jonon – davron'], 'Gado — qashshoq, shoh — hukmdor.'],
    ['Birinchi parchada qofiyadosh so‘zlarni toping.', 'jononimni – davronimni', ['sog‘indim – sog‘indim', 'do‘stlar – bo‘lsam', 'gado – shoh'], '«Sog‘indim» — radif, undan oldingi so‘zlar — qofiya.'],
    ['Ikkinchi parchada shoirni nima qiynaydi?', 'o‘z yurtidan uzoqda ekani', ['she’rlari chop etilmagani', 'do‘sti xiyonat qilgani', 'boyligidan ayrilgani'], '«O‘z diyoridin adashgan».'],
    ['Ikkala parchani birlashtirgan tuyg‘uni toping.', 'ayriliq iztirobi', ['g‘alaba quvonchi', 'raqibga nafrat', 'tabiatdan zavq'], 'Biri farzandidan, biri Vatanidan ayrilgan.']]),
  poem('muqimiy', 'She’riy parchalarni', 'Muqimiy, «Sayohatnoma» va «Tanobchilar»dan', 'dilfizo — ko‘ngilni quvontiruvchi; dilkusho — ko‘ngil ochuvchi; obi safo — toza suv; qarish — uzunlik o‘lchovi', [
    ['Birinchi parchada shoir Vodilga qanday baho bergan?', 'maqtagan', ['hajv qilgan', 'achingan', 'befarq qaragan'], 'Dilfizo, dilkusho, obi safo — go‘zallik ta’rifi.'],
    ['Birinchi parchada qofiyadosh so‘zlar berilgan qatorni toping.', 'dilfizo – dilkusho – safo', ['Vodil – ko‘cha – anhor', 'maqomi – obi – ko‘cha', 'dilfizo – Vodil – obi'], 'Uchala misra «-o» ohangi bilan tugaydi.'],
    ['Ikkinchi parchada amaldorlar sallasi nimaga o‘xshatilgan?', 'oq savatga', ['oq bulutga', 'chiroqqa', 'qarishga'], '«Sallalari boshlarida oq savat».'],
    ['«Og‘izlari maqtanib o‘n besh qarish» misrasida qaysi san’at qo‘llangan?', 'mubolag‘a', ['irsoli masal', 'tajnis', 'nido'], 'Og‘izning kattaligi haddan tashqari bo‘rttirilgan.'],
    ['Ikki parchadagi ohangni taqqoslab, to‘g‘ri hukmni toping.', 'Birinchisi — maqtov, ikkinchisi — hajv.', ['Birinchisi — hajv, ikkinchisi — maqtov.', 'Ikkalasi ham marsiya ohangida.', 'Ikkalasi ham maqtov ohangida.'], 'Vodil go‘zalligi maqtalgan, tanobchilar kulgi qilingan.']]),
  poem('gurbat', 'Ruboiydan olingan parchani', 'Alisher Navoiy', 'g‘urbat — begona yurt; oshiyon — in, uya; gar — agar', [
    ['Birinchi misraning ma’nosini toping.', 'Begona yurtda g‘arib odam shod bo‘lmaydi.', ['Begona yurtda har kim tez boyib, shod yashaydi.', 'G‘arib odam yurtini oson unutadi.', 'Shod odam begona yurtga ketmaydi.'], '«G‘urbatda g‘arib shodmon bo‘lmas emish».'],
    ['«Oltun qafas» nimaning timsoli?', 'boy, lekin begona joyning', ['ona yurtdagi eski uyning', 'yorning go‘zal chehrasining', 'bulbulning yangi inining'], 'Qafas oltin bo‘lsa ham, erk va Vatan o‘rnini bosmaydi.'],
    ['Bulbul uchun nima qafasdagi guldan ham afzal?', 'tikandek bo‘lsa ham o‘z ini', ['kumush va oltin sim', 'boshqa bog‘da ochilgan oq gul', 'xonning saroyi'], '«Bulbulg‘a tikandek oshiyon bo‘lmas emish».'],
    ['Parchadagi radifni toping.', 'bo‘lmas emish', ['shodmon', 'oshiyon', 'qizil gul'], 'Shodmon – oshiyon qofiyadosh, «bo‘lmas emish» — radif.'],
    ['Parcha mazmuniga mos maqolni toping.', 'O‘zga yurtda shoh bo‘lguncha, o‘z yurtingda gado bo‘l.', ['Ko‘p bilan maslahat qilgan adashmas.', 'Do‘st achitib gapirar, dushman esa kuldirib gapirar.', 'Suv ichgan qudug‘ingga tupurma.'], 'Vatan har qanday boylikdan ustun.']]),
  poem('yassaviy', 'Hikmatlardan olingan parchalarni', 'Ahmad Yassaviy', 'faqir, haqir — kamtar, tuban; yod — zikr, eslash; suchuk — shirin; yanglig‘ — kabi', [
    ['Birinchi baytda shoir o‘zini qanday tutadi?', 'kamtar', ['mag‘rur', 'g‘azabli', 'loqayd'], '«O‘zim faqir… bo‘ldim haqir» — kamtarlik ifodasi.'],
    ['Birinchi baytda ko‘ngil nimaga o‘xshatilgan?', 'qushga', ['asalga', 'tilga', 'gulga'], '«Uchar qushdek ko‘nglim mening».'],
    ['Birinchi misradagi «faqir – muqir – haqir» so‘zlari qanday hodisani hosil qilgan?', 'misra ichidagi qofiyani', ['maqol keltirishni', 'tarixiy shaxsga ishorani', 'savol berib, unga javob kutish usulini'], 'Bir misra ichida ohangdosh so‘zlar — ichki qofiya.'],
    ['Ikkinchi baytdagi «yanglig‘» so‘zi qanday vazifa bajargan?', 'o‘xshatish vositasi', ['takrorlanuvchi radif', 'undalma', 'sifatlash'], 'Asal yanglig‘ — asal kabi: tashbih vositasi.'],
    ['Baytlardagi radifni toping.', 'mening', ['ko‘nglim', 'tilim', 'bo‘lsam'], 'Ko‘nglim, tilim so‘zlaridan keyin «mening» takrorlangan.']]),
  poem('xorazmiy', 'Baytlarni', 'Xorazmiy', 'sarv, sanubar — tik o‘sadigan daraxtlar; -tek — kabi; Masih anfoslik — nafasi jon bag‘ishlovchi', [
    ['1-baytda yorning qomati nimaga o‘xshatilgan?', 'sarv va sanubarga', ['qil va ipga', 'Sulaymonning taxtiga', 'oy va quyoshga'], '«Bo‘yung sarv-u sanubartek».'],
    ['1-baytdagi «qil» so‘zi ikki xil ma’noda qo‘llangan. Bu qaysi san’at?', 'tajnis', ['tazod', 'talmeh', 'irsoli masal'], 'Beling qil (soch tolasi) va vafo qil (fe’l) — shakldosh so‘zlar.'],
    ['2-baytda birinchi misra oxiridagi so‘z ikkinchi misra boshida takrorlangan. Bu san’at nomini toping.', 'tasbe', ['tanosub', 'nido', 'husni ta’lil'], 'Vafolar — vafoli: tasbe san’ati.'],
    ['3-baytda Sulaymon, Masih, Yusuf nomlari qaysi san’atni hosil qilgan?', 'talmeh', ['tardi aks', 'mubolag‘a', 'tashxis'], 'Mashhur shaxslarga ishora — talmeh.'],
    ['2-baytda oshiq yordan nimani kutadi?', 'vafosining qadrlanishini', ['katta boylik berishini', 'uzoq yurtga jo‘natishini', 'she’r yozib berishini'], '«Vafoli qulni asrar podsholar» — podshoh sodiq qulini asraydi.']]),
  poem('xalqim', 'She’riy parchalarni', 'Avaz O‘tar, «Fidoyi xalqim»; Hamza Hakimzoda Niyoziy', 'nasli bashar — inson avlodi; kurrai arz — Yer shari', [
    ['Birinchi parchada shoir nimaga tayyorligini aytadi?', 'xalqi uchun jonini berishga', ['xalqdan uzoqlashib yashashga', 'saroyda xizmat qilishga', 'uzoq safarga chiqishga'], '«Xalqim uchun to‘kulsa qonim».'],
    ['Birinchi parchada qofiyadosh so‘zlarni toping.', 'jonim – qonim', ['xalqim – tanda', 'bo‘lsun – uchun', 'fidoyi – Avaz'], 'Jonim va qonim — ohangdosh so‘zlar.'],
    ['Birinchi parchadagi «Avaz» so‘zi qanday vazifa bajaradi?', 'shoirning taxallusi', ['she’rning radifi', 'tarixiy qahramon nomi', 'o‘xshatish vositasi'], 'Avaz O‘tar o‘z nomini she’rda keltirgan.'],
    ['Ikkinchi parchada shoir Vatan deb nimani ataydi?', 'butun Yer sharini', ['faqat o‘z qishlog‘ini', 'xon saroyini', 'madrasa hovlisini'], '«Vatanim kurrai arz» — Yer shari.'],
    ['Ikkinchi parchadagi g‘oyani toping.', 'Butun insoniyat — bir millat.', ['Har kim faqat o‘zini o‘ylashi kerak.', 'Boshqa xalqlardan ajralib yashash kerak.', 'Vatanni tashlab ketish kerak.'], '«Millatim nasli bashardur» — millatim inson avlodidir.']]),
  poem('navroz', 'She’riy parchalarni', 'Nosiruddin Rabg‘uziy; Muhammad Rizo Ogahiy', 'hamal — quyosh yilining birinchi oyi (21-martdan); tole’ — baxt; feruz — baxtli, g‘olib', [
    ['Ikkala parchani birlashtirgan mavzuni toping.', 'bahor va navro‘z', ['jang va g‘alaba', 'ilm va kitob', 'ayriliq va hijron'], 'Ikkalasida ham «navro‘z» so‘zi bor.'],
    ['«Kun hamalga kirdi» ifodasi qaysi paytni bildiradi?', 'bahorgi kun-tun tengligini', ['yozning eng issiq kunini', 'kuzgi hosil paytini', 'qishning birinchi qorli kunini'], 'Quyosh hamal burjiga 21-mart atrofida kiradi — Navro‘z.'],
    ['Ikkinchi parcha qanday mazmunda?', 'ezgu tilak', ['achchiq hajv', 'vafot marsiyasi', 'topishmoq'], '«Har kuning navro‘z bo‘lsun» — tilak, duo.'],
    ['Ikkinchi parchadagi radifni toping.', 'bo‘lsun', ['navro‘z', 'feruz', 'hamisha'], 'Navro‘z – feruz qofiyadosh, «bo‘lsun» — radif.'],
    ['Birinchi misra olingan g‘azal o‘zbek adabiyotida nimasi bilan mashhur?', 'ilk g‘azal hisoblanishi bilan', ['eng uzun g‘azal ekani bilan', 'eng so‘nggi g‘azal ekani bilan', 'muallifi noma’lumligi bilan'], 'Rabg‘uziyning «Kun hamalga kirdi…» g‘azali — ilk o‘zbek g‘azali.']]),
  poem('mashrab', 'G‘azallardan olingan misralarni', 'Boborahim Mashrab', 'siyna — ko‘krak, dil; jo bo‘lmoq — joylashmoq', [
    ['Birinchi misraning ma’nosini toping.', 'Yorsiz o‘tgan lahza umr hisoblanmaydi.', ['Umr juda uzoq, hech qayoqqa shoshilish kerak emas.', 'Yorni kutish umrni uzaytiradi.', 'Oshiq bir lahza ham uxlamaydi.'], '«Umr emasdur — oshiqing bir lahza bo‘lsa yorsiz».'],
    ['Ikkinchi misra kimlar uchun hikmat bo‘la oladi?', 'ilm o‘rganuvchilar uchun', ['uzoqqa boruvchi savdogarlar uchun', 'ovchilar uchun', 'bog‘bonlar uchun'], 'Hech bir ilm takrorsiz dilga joylashmaydi.'],
    ['Ikkinchi misraga mazmunan yaqin maqolni toping.', 'Takror — bilimning onasi.', ['Bilagi zo‘r birni yiqar.', 'Yaxshi so‘z — jon ozig‘i.', 'Vaqting ketdi — naqding ketdi.'], 'Ikkalasi ham takrorlash ilmni mustahkamlashini aytadi.'],
    ['Uchinchi misrada qarshi qo‘yilgan so‘zlarni toping.', 'gul – tikan', ['qo‘l – gul', 'agar – na', 'ul – gul'], 'Gul — ezgu maqsad, tikan — undan boshqa keraksiz narsa.'],
    ['Uchinchi misradagi «na qilay?!» qanday gap turiga xos?', 'javob kutilmaydigan so‘roqqa', ['buyruq berishga', 'narsalarni birma-bir sanashga', 'ko‘chirma gapga'], 'Ritorik so‘roq: tikan kerak emas, degan fikr kuchaytirilgan.']]),
];

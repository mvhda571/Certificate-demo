// Ona tili va adabiyot, 4–13-variantlar: o'qish matnlari (18–22 axborot, 23–27 nasr, 28–32 mumtoz she'r).
// Axborot va nasr matnlari original. She'r satrlari adabiyot konspektlaridagi iqtiboslardan (testda tekshiriladi).
import { T, tq } from './kit.mjs';
const passage = (topic, stem, rows) => T(topic, (r) => rows.map(([q, ok, bad, e]) => ({ ...tq(r, q, ok, bad, e), stem })));
const info = (text, rows) => passage('Ilmiy-ommabop matn', `Matnni o‘qing va 18–22-topshiriqlarni bajaring.\n\n${text}`, rows);

export const s18 = [
  info(`(1) Suyuqliklarning ko‘pi sovigan sari zichlashadi va qotganda cho‘kadi. Suv esa bu qoidaga to‘liq bo‘ysunmaydi. U 4 darajagacha zichlashib boradi, undan keyin sovisa, aksincha, kengaya boshlaydi.
(2) Muzga aylanganda suvning hajmi taxminan o‘ndan bir qismga ortadi. Shuning uchun muz suvdan yengil bo‘ladi va yuzada suzadi. Qishda suv to‘la shisha idishni sovuqda qoldirsangiz, u yorilib ketishi ham shu bilan izohlanadi.
(3) Bu «injiqlik» ko‘l va daryolardagi hayotni saqlab qoladi. Muz yuzada ko‘rpa kabi yotadi va pastdagi suvning tez sovishiga yo‘l qo‘ymaydi. Chuqur ko‘l tubida suv 4 daraja atrofida qoladi, baliqlar qishni shu yerda o‘tkazadi.
(4) Agar muz cho‘kkanida edi, suv havzalari tubidan boshlab muzlab, ko‘pchiligi bahorgacha yaxlit muzga aylanar edi. Bir qarashda arzimas tuyulgan xossa butun bir olamni asrab turibdi.`, [
    ['Matn mazmuniga mos hukmni toping.', 'Suv 4 darajadan pastga sovisa, kengaya boshlaydi.', ['Suv sovigan sari to‘xtovsiz zichlashib boradi.', 'Muzga aylanganda suvning hajmi kamayadi.', 'Chuqur ko‘l tubidagi suv qishda birinchi bo‘lib muzlaydi.'], '1-xatboshida suv 4 darajagacha zichlashishi, undan keyin kengayishi aytilgan.'],
    ['Muzning suv yuzasida suzishiga sabab nima?', 'muzning suvdan yengil bo‘lishi', ['suvning doim harakatda bo‘lishi', 'muz ichida havo pufakchalari ko‘pligi', 'ko‘l tubidagi suvning issiqligi'], '2-xatboshi: hajm ortadi, shuning uchun muz suvdan yengil bo‘ladi.'],
    ['Matnda muz nimaga o‘xshatilgan?', 'ko‘rpaga', ['shisha idishga', 'ko‘prikka', 'devorga'], '3-xatboshi: «Muz yuzada ko‘rpa kabi yotadi».'],
    ['4-xatboshidagi «Agar muz cho‘kkanida edi» faraz qilishdan muallifning maqsadi nima?', 'suv xossasining tabiat uchun ahamiyatini ko‘rsatish', ['kelajakda ko‘llar yo‘q bo‘lib ketishidan ogohlantirish', 'muz aslida cho‘kishini isbotlash', 'baliqlarni ko‘paytirish usulini tushuntirish'], 'Teskari holatni tasavvur qildirib, xossaning qanchalik muhimligi ta’kidlangan.'],
    ['«Injiqlik» so‘zi nima uchun qo‘shtirnoqqa olingan?', 'suvga nisbatan ko‘chma ma’noda qo‘llangani uchun', ['boshqa kishining gapi bo‘lgani uchun', 'eskirgan, bugun ishlatilmaydigan so‘z bo‘lgani uchun', 'asar nomi bo‘lgani uchun'], 'Injiqlik — odamga xos xususiyat, bu yerda suvning odatdan tashqari xossasi nazarda tutilgan.']]),
  info(`(1) Daraxt kesilsa, to‘nkasida ketma-ket halqalar ko‘rinadi. Mo‘tadil iqlimda har yili bitta halqa qo‘shiladi: bahorda och rangli keng qatlam, yoz oxirida to‘q rangli tor qatlam o‘sadi. Halqalarni sanab, daraxtning yoshini bilish mumkin.
(2) Lekin halqa faqat yoshni aytmaydi. Yog‘in mo‘l kelgan yili daraxt tez o‘sadi va halqa keng bo‘ladi, qurg‘oqchil yili esa ingichka chiqadi. Yong‘in yoki kasallik ham iz qoldiradi. Shu tariqa daraxt o‘ziga xos kundalik yuritadi.
(3) Bir hududdagi daraxtlarda keng va tor halqalar bir xil tartibda takrorlanadi. Olimlar tirik daraxt halqalarini eski binolardagi yog‘och to‘sinlar bilan solishtirib, o‘sha to‘sin qaysi yili kesilganini aniqlaydilar. Temir yo‘llar shaharlarni bir-biriga bog‘laydi.
(4) Buning uchun daraxtni kesish shart emas. Ingichka naycha bilan po‘stloqdan o‘zakkacha qalamdek namuna olinadi, daraxt esa yaralangan joyini o‘zi bitiradi.`, [
    ['Matnga ko‘ra ingichka halqa nimadan darak beradi?', 'yil qurg‘oqchil kelganidan', ['daraxt keksayganidan', 'yog‘in mo‘l bo‘lganidan', 'bahor erta kelganidan'], '2-xatboshi: qurg‘oqchil yili halqa ingichka chiqadi.'],
    ['Eski binodagi to‘sinning kesilgan yili qanday aniqlanadi?', 'halqalari tirik daraxtnikiga solishtiriladi', ['yog‘ochning og‘irligi o‘lchanadi', 'binoni qurgan ustaning yozuvi qidiriladi', 'to‘sinning rangi yangi yog‘ochga qiyoslanadi'], '3-xatboshida halqalar tartibini solishtirish usuli bayon qilingan.'],
    ['Qaysi xatboshida mavzuga aloqasi bo‘lmagan gap qo‘llangan?', '3', ['1', '2', '4'], 'Temir yo‘llar haqidagi gap daraxt halqalari mavzusiga aloqador emas.'],
    ['«Daraxt o‘ziga xos kundalik yuritadi» gapining ma’nosini toping.', 'Daraxt halqalarida o‘tgan yillar sharoiti iz qoldiradi.', ['Olimlar har bir daraxt haqida har kuni kuzatuv yozib boradilar.', 'Daraxt har kuni bir xil miqdorda o‘sadi.', 'Daraxt po‘stlog‘iga odamlar yozuv qoldiradi.'], 'Yog‘in, qurg‘oqchilik, yong‘in izlari halqalarda saqlanadi — kundalikdagi yozuvdek.'],
    ['4-xatboshida qanday fikr bildirilgan?', 'Namuna olish daraxtni nobud qilmaydi.', ['Namuna olingan daraxt tez quriydi.', 'Yoshni bilish uchun daraxtni kesish shart.', 'Namuna faqat po‘stloqdan olinadi.'], 'Ingichka namuna olinadi, daraxt yarasini o‘zi bitiradi.']]),
  info(`(1) Ko‘rshapalak ko‘r emas, uning ko‘zi bor. Ammo zim-ziyo g‘orda ko‘zdan foyda kam, shu bois ko‘p turlari yo‘lni quloq yordamida topadi.
(2) Uchayotgan ko‘rshapalak og‘zi yoki burnidan juda ingichka tovush chiqaradi. Tovush to‘siqqa urilib qaytadi, jonivor aks sadoga qarab narsaning uzoqligini, kattaligini, hatto qaysi tomonga harakatlanayotganini biladi. Bu tovushlarning ko‘pini odam qulog‘i eshitmaydi.
(3) O‘ljaga yaqinlashganda signallar tezlashadi: sekundiga o‘ntacha tovush o‘rniga ikki yuztagacha tovush chiqariladi. Shunda «tasvir» aniqlashadi va mitti chivin ham qochib qutula olmaydi.
(4) Kemalar suv ostini tekshiradigan asbob ham shu tamoyilda ishlaydi: tovush yuboriladi va qaytishi kutiladi. Inson bu yo‘lni o‘zi kashf qildim, deb o‘ylagan, holbuki tabiat undan millionlab yil oldin foydalangan.`, [
    ['Muallif 1-xatboshida qaysi keng tarqalgan tasavvurni rad etadi?', 'ko‘rshapalak ko‘r bo‘ladi', ['ko‘rshapalak g‘orda yashaydi', 'ko‘rshapalak tunda uchadi', 'ko‘rshapalak yaxshi eshitadi'], 'Matn «Ko‘rshapalak ko‘r emas» gapi bilan boshlangan.'],
    ['Ko‘rshapalak narsaning uzoqligini qanday biladi?', 'qaytgan tovushga qarab', ['o‘ljasining hidiga qarab', 'ko‘zini qorong‘iga o‘rgatib', 'havo haroratining o‘zgarishiga qarab'], '2-xatboshi: aks sado orqali.'],
    ['O‘ljaga yaqinlashganda signallarning tezlashishi nima beradi?', 'o‘ljaning o‘rnini aniqroq bilish imkonini', ['o‘ljani qo‘rqitib, qochirish imkonini', 'boshqa ko‘rshapalaklarni chaqirish imkonini', 'kuchni tejab, uzoqroq uchish imkonini'], '3-xatboshi: «Shunda «tasvir» aniqlashadi».'],
    ['4-xatboshida kemadagi asbob nima uchun eslatilgan?', 'inson texnikasi va tabiat usuli o‘xshashligini ko‘rsatish uchun', ['kemalar ko‘rshapalaklarga xalaqit berishini aytish uchun', 'suv ostida ham ko‘rshapalak yashashini isbotlash uchun', 'asbobning kamchiligini tanqid qilish uchun'], 'Ikkalasi ham tovush yuborib, qaytishini kutish tamoyiliga asoslangan.'],
    ['Matnda javobi berilmagan savolni toping.', 'Ko‘rshapalak necha yil yashaydi?', ['Ko‘rshapalak tovushni qayeridan chiqaradi?', 'Odam bu tovushlarni eshita oladimi?', 'O‘ljaga yaqinlashganda signal qanday o‘zgaradi?'], 'Umri haqida ma’lumot yo‘q; qolganlariga 2- va 3-xatboshida javob bor.']]),
  info(`(1) Mirzo Ulug‘bek XV asrning birinchi yarmida Samarqandda ulkan rasadxona qurdirdi. Uning asosiy asbobi — qisman yer ostiga o‘rnatilgan, radiusi qirq metrga yaqin yoy edi. O‘sha davrda durbin yo‘q edi, shuning uchun aniqlikka asbobni kattalashtirish yo‘li bilan erishilgan.
(2) Asbob qancha katta bo‘lsa, yoydagi har bir daraja shuncha keng joy egallaydi va mayda farqlarni ham ajratish osonlashadi. Bu oddiy fikr katta mehnat talab qilgan: yoy juda tekis yo‘nilishi, yo‘nalishi esa aniq bo‘lishi shart edi.
(3) Kuzatishlar natijasida mingdan ortiq yulduzning o‘rni ko‘rsatilgan jadval tuzildi. Yilning uzunligi ham hozirgi hisobdan bir daqiqaga yaqin farq bilan topilgan.
(4) Ulug‘bek vafotidan keyin rasadxona qarovsiz qolib, vayron bo‘ldi. Uning qoldiqlarini arxeologlar XX asr boshida topdilar. Bino yo‘qoldi, lekin jadvallar qo‘lma-qo‘l ko‘chirilib, uzoq o‘lkalarga yetib bordi. Ilm g‘ishtdan mustahkamroq ekan.`, [
    ['Matnga ko‘ra rasadxona asbobi nega juda katta qurilgan?', 'o‘lchash aniqligini oshirish uchun', ['shaharning ko‘rkini oshirish uchun', 'yulduzlarni kattalashtirib ko‘rish uchun', 'yer ostini tekshirish uchun'], 'Durbin bo‘lmagani uchun aniqlikka asbobni kattalashtirib erishilgan.'],
    ['Matn mazmuniga mos hukmni toping.', 'Jadvalda mingdan ortiq yulduz qayd etilgan.', ['Rasadxona hozirgacha butun saqlangan.', 'Kuzatishlar durbin yordamida olib borilgan.', 'Yil uzunligi bir kunga yaqin xato bilan topilgan.'], '3-xatboshida mingdan ortiq yulduz va bir daqiqaga yaqin farq haqida aytilgan.'],
    ['«Ilm g‘ishtdan mustahkamroq ekan» gapining ma’nosini toping.', 'Bino yo‘qolsa ham, ilmiy meros yashab qoldi.', ['Rasadxona sifatsiz g‘ishtdan qurilgan edi.', 'Olimlar binokorlikni ham yaxshi bilishgan.', 'Jadvallar g‘ishtga o‘yib yozilgani uchun saqlangan.'], 'Bino vayron bo‘ldi, jadvallar esa ko‘chirilib tarqaldi.'],
    ['2-xatboshining vazifasini toping.', '1-xatboshida aytilgan fikrni izohlash', ['matnga yangi tarixiy shaxsni olib kirish', '1-xatboshidagi fikrni inkor etish', 'matnni xulosalash'], 'Unda katta asbob nega aniqroq ekani tushuntirilgan.'],
    ['Matnda keltirilmagan ma’lumotni toping.', 'rasadxonada ishlagan olimlarning ismlari', ['rasadxona qurilgan shahar', 'asbob radiusining taxminiy o‘lchami', 'rasadxona qoldiqlari topilgan davr'], 'Ulug‘bekdan boshqa olimlar tilga olinmagan.']]),
  info(`(1) Yozda shahar markazidan qishloqqa chiqqan odam havo salqinlashganini darrov sezadi. Farq ba’zan besh-olti darajaga yetadi. Olimlar bu hodisani «shahar issiqlik oroli» deb ataydi.
(2) Sabablardan biri — asfalt va beton. Ular kunduzi quyosh issiqligini yutib, kechasi asta-sekin qaytaradi, shu sababli shaharda tun ham dim o‘tadi. Avtomobillar va konditsionerlarning tashqariga chiqargan issig‘i vaziyatni yanada og‘irlashtiradi.
(3) Qishloqda esa tuproq va o‘simlik namni bug‘latadi, bug‘lanish havoni sovitadi. Bitta katta daraxt issiq kunda yuzlab litr suv bug‘latishi mumkin. Uning soyasi ham asfaltni qizib ketishdan asraydi.
(4) Demak, ko‘chani daraxtzor qilish — bezak emas, zarurat. Ayrim shaharlarda tomlar oq rangga bo‘yalmoqda yoki ularda o‘t-o‘lan o‘stirilmoqda. Kesilgan har bir chinor o‘rniga qo‘yilgan konditsioner xonani sovitadi, ko‘chani esa isitadi.`, [
    ['Shaharda tunning dim o‘tishiga sabab nima?', 'asfalt va betonning kunduzgi issiqni qaytarishi', ['tunda shamolning butunlay to‘xtashi', 'daraxtlarning tunda issiqlik chiqarishi', 'qishloqdan issiq havoning kelishi'], '2-xatboshida asfalt va beton issiqni kechasi qaytarishi aytilgan.'],
    ['Matnga ko‘ra daraxt havoni qanday sovitadi?', 'namni bug‘latib va soya tashlab', ['issiq havoni yutib va changni ushlab', 'shamolni kuchaytirib va yomg‘ir chaqirib', 'tuproqni quritib va barg to‘kib'], '3-xatboshida bug‘lanish va soya tilga olingan.'],
    ['Muallif konditsionerga qanday munosabatda?', 'Uni muammoning to‘liq yechimi deb bilmaydi.', ['Uni har bir ko‘chaga o‘rnatishni taklif qiladi.', 'Uni daraxtdan foydaliroq deb hisoblaydi.', 'Uning issiqlikka ta’siri yo‘q deb o‘ylaydi.'], 'Konditsioner xonani sovitib, ko‘chani isitadi — 4-xatboshi.'],
    ['«Shahar issiqlik oroli» birikmasida «orol» so‘zi nimani anglatadi?', 'atrofidan issiqroq bo‘lgan hududni', ['suv bilan o‘ralgan quruqlikni', 'shahar markazidagi bog‘ni', 'aholisi kam bo‘lgan joyni'], 'Ko‘chma ma’no: shahar salqinroq atrof ichida ajralib turadi.'],
    ['Matnning asosiy fikrini toping.', 'Shaharni salqin saqlashda daraxtlar juda muhim.', ['Odamlar shahardan qishloqqa ko‘chib ketishi kerak.', 'Asfalt yo‘llarning hammasini olib tashlash zarur.', 'Tomni oq rangga bo‘yash daraxt ekishdan muhimroq.'], '4-xatboshi: ko‘chani daraxtzor qilish — zarurat.']]),
  info(`(1) Biz umrimizning qariyb uchdan bir qismini uyquda o‘tkazamiz. Bir qarashda bu bekor ketgan vaqtdek tuyuladi. Tadqiqotlar esa aksini ko‘rsatmoqda: tana dam olayotganda miya ishlashda davom etadi.
(2) Kunduzi o‘rganilgan ma’lumot uyqu paytida saralanadi va mustahkamlanadi. Tajribalarda yangi so‘zlarni yodlab, so‘ng yaxshi uxlagan talabalar tuni bilan bedor o‘tirganlarga qaraganda ko‘proq so‘zni eslagan.
(3) O‘smirlarga sutkada sakkiz-o‘n soat uyqu tavsiya etiladi. Biroq telefon ekranining yorug‘ligi miyaga «hali kunduz» degan xabar yuboradi, natijada uyqu keltiruvchi modda kechroq ajraladi.
(4) Imtihondan oldingi tunni kitob ustida o‘tkazish shu sababli foyda bermaydi. Kechasi yana yigirma bet o‘qigandan ko‘ra, o‘qiganini miyaga «joylashtirib olish» uchun uxlagan ma’qul. Yostiq ham o‘ziga yarasha darslik ekan.`, [
    ['Muallif 1-xatboshidagi qaysi fikrni keyin rad etadi?', 'Uyqu — bekor ketgan vaqt.', ['Uyquda tana dam oladi.', 'Uyqu umrning uchdan biriga yaqinini oladi.', 'Uyquda miya ishlaydi.'], '«Tadqiqotlar esa aksini ko‘rsatmoqda» gapi shu fikrni rad etadi.'],
    ['2-xatboshidagi tajriba nimani isbotlash uchun keltirilgan?', 'uyqu xotirani mustahkamlashini', ['so‘z yodlash uyquni qochirishini', 'talabalar kam uxlashini', 'tunda o‘qish samaraliroq ekanini'], 'Yaxshi uxlagan talabalar ko‘proq so‘zni eslagan.'],
    ['Telefon ekrani uyquga qanday ta’sir qiladi?', 'uyqu keltiruvchi moddaning ajralishini kechiktiradi', ['tushlarni ko‘paytirib, uyquni chuqurlashtiradi', 'miyani charchatib, tezroq uxlatadi', 'ko‘zni og‘ritib, uyg‘otib yuboradi'], '3-xatboshida ekran yorug‘ligi miyani «kunduz» deb aldashi aytilgan.'],
    ['«Yostiq ham o‘ziga yarasha darslik ekan» gapining ma’nosini toping.', 'Uyqu ham bilim olishga yordam beradi.', ['Darslikni yostiq ostiga qo‘yish kerak.', 'Dars paytida uxlash mumkin.', 'Yotib kitob o‘qish foydaliroq.'], 'Uyqu o‘rganilganni mustahkamlagani uchun darslikka tenglashtirilgan.'],
    ['Matndan imtihonga tayyorlanayotgan o‘quvchi uchun qanday xulosa chiqadi?', 'Oxirgi tunda yaxshi uxlash kerak.', ['Oxirgi tunda barcha mavzuni takrorlash kerak.', 'Uyqudan oldin telefonda test yechish kerak.', 'Imtihondan bir hafta oldin o‘qishni to‘xtatish kerak.'], '4-xatboshi bedor o‘qishdan ko‘ra uxlashni ma’qul ko‘radi.']]),
  info(`(1) Uyda turib qolgan non mog‘orlaydi, sut achiydi, asal esa yillab buzilmaydi. Arxeologlar qadimgi maqbaralardan ming yillar oldin qo‘yilgan asal topishgan.
(2) Gap uning tarkibida. Asalda suv juda kam, shakar esa ko‘p. Bunday muhitga tushgan mikrob o‘zidagi suvni yo‘qotadi va ko‘paya olmaydi. Buning ustiga, asal biroz nordon bo‘lib, bu ham mikroblarga yoqmaydi.
(3) Gul sharbatida suv ko‘p bo‘ladi. Asalarilar uni uyaga keltirgach, qanotlari bilan yelpib, ortiqcha suvini bug‘latadi. Tayyor bo‘lgan katakcha mum qopqoq bilan yopiladi — bu tabiiy konserva.
(4) Biroq asal idishi ochiq qolsa, u havodagi namni tortib oladi, suyuladi va achiy boshlaydi. Sovuq joyda quyuqlashib, donador bo‘lib qolishi esa buzilgani emas, tabiiy hol. Demak, asal o‘zini o‘zi asraydi, lekin qopqog‘ini yopish bizning vazifamiz.`, [
    ['Asalda mikroblarning ko‘paymasligiga sabab nima?', 'suvning kamligi va shakarning ko‘pligi', ['havoning umuman yo‘qligi', 'rangining to‘qligi va hidining o‘tkirligi', 'haroratining doim pastligi'], '2-xatboshida suv kam, shakar ko‘p muhit haqida aytilgan.'],
    ['Asalarilar nega sharbatni qanotlari bilan yelpiydi?', 'ortiqcha suvini bug‘latish uchun', ['uyaga havo kiritish uchun', 'boshqa hasharotlarni haydash uchun', 'sharbat hidini tarqatish uchun'], '3-xatboshi: yelpib, ortiqcha suvini bug‘latadi.'],
    ['Muallif asalning donador bo‘lib qolishi haqida qanday fikrda?', 'Bu — tabiiy hol.', ['Bu — sifatsizlik belgisi.', 'Bu — achish boshlanishi.', 'Bu — shakar qo‘shilganining dalili.'], '4-xatboshi: buzilgani emas, tabiiy hol.'],
    ['«Bu tabiiy konserva» deyilganda nima nazarda tutilgan?', 'mum bilan yopilgan katakcha', ['maqbaradan topilgan idish', 'gul ichidagi sharbat', 'ochiq qolgan asal idishi'], 'Katakcha mum qopqoq bilan yopilib, asal saqlanadi.'],
    ['Matnda qaysi savolga javob berilmagan?', 'Bitta asalari umri davomida qancha asal yig‘adi?', ['Qopqog‘i ochiq qolgan asal nega suyulib, achiy boshlaydi?', 'Asal nega yillab buzilmaydi?', 'Tayyor asal uyada qanday saqlanadi?'], 'Yig‘iladigan asal miqdori haqida ma’lumot yo‘q.']]),
  info(`(1) Qog‘oz Xitoyda kashf etilgan. VIII asrda bu hunar Samarqandga yetib keldi va shahar tez orada qog‘ozi bilan nom qozondi.
(2) Samarqandlik ustalar tut daraxti novdalarining ichki po‘stlog‘idan foydalanishgan. Po‘stloq qaynatilgan, suv tegirmoni harakatga keltirgan to‘qmoqlar bilan uzoq tuyilgan, so‘ng to‘rli qolipda yupqa yoyib quritilgan. Oxirida varaq silliq tosh yoki chig‘anoq bilan ishqalab sayqallangan.
(3) Sayqallangan qog‘ozda qamish qalam ravon yurgan, siyoh yoyilib ketmagan. Shu bois xattotlar uni juda qadrlagan. Bugungi bosma qog‘oz arzon, ammo tarkibidagi moddalar tufayli bir necha o‘n yilda sarg‘ayib, mo‘rtlashishi mumkin. Tut qog‘ozi esa asrlarga chidagan.
(4) Bugun Samarqand yaqinidagi ustaxonada bu hunar qayta tiklangan. Sayyohlar charxpalak ovozini tinglab, varaq qanday tug‘ilishini ko‘radilar. Qadimiy kitoblarni ta’mirlashda ham shunday qog‘oz asqotadi.`, [
    ['Samarqand qog‘ozi nimadan tayyorlangan?', 'tut novdasining po‘stlog‘idan', ['qamish poyasidan', 'paxta tolasidan', 'paxta va tut bargi aralashmasidan'], '2-xatboshida tut novdalarining ichki po‘stlog‘i ko‘rsatilgan.'],
    ['Qog‘oz tayyorlash bosqichlari to‘g‘ri tartibda berilgan qatorni toping.', 'qaynatish, tuyish, yoyib quritish, sayqallash', ['tuyish, qaynatish, sayqallash, yoyib quritish', 'yoyib quritish, qaynatish, tuyish, sayqallash', 'qaynatish, sayqallash, tuyish, yoyib quritish'], 'Tartib 2-xatboshida berilgan.'],
    ['Xattotlar Samarqand qog‘ozini nega qadrlagan?', 'Qalam ravon yurgan va siyoh yoyilmagan.', ['U boshqa qog‘ozlardan arzon bo‘lgan.', 'U turli ranglarda ishlab chiqarilgan.', 'Uni yuvib, qayta ishlatish mumkin bo‘lgan.'], '3-xatboshining birinchi va ikkinchi gaplari.'],
    ['3-xatboshida bosma qog‘oz nima maqsadda tilga olingan?', 'tut qog‘ozining chidamliligini ta’kidlash uchun', ['bosma qog‘ozning tarixini yoritish uchun', 'tut qog‘ozining qimmatligini tanqid qilish uchun', 'bosma kitoblardan voz kechishga chaqirish uchun'], 'Ikki qog‘oz umri qiyoslangan.'],
    ['4-xatboshidagi «varaq qanday tug‘ilishi» birikmasida «tug‘ilishi» so‘zi qanday qo‘llangan?', 'ko‘chma ma’noda: yaratilishi', ['o‘z ma’nosida: dunyoga kelishi', 'atama sifatida: qayta ishlanishi', 'kinoya bilan: yo‘qolishi'], 'Tug‘ilish jonli mavjudotga xos, bu yerda tayyorlanish ma’nosida.']]),
  info(`(1) Kuzda osmonda turnalar qator tortib o‘tsa, odam beixtiyor to‘xtab qaraydi. Ular nega tartibsiz emas, burchak shaklida uchadi?
(2) Qanot qoqqan qushning ortida, uning ikki yonida havo biroz yuqoriga ko‘tariladi. Orqadagi qush o‘zini aynan shu oqimga tutsa, kamroq kuch sarflaydi. Eng og‘ir ish boshlovchiga tushadi, chunki uning oldida hech kim yo‘q.
(3) Shuning uchun boshlovchi almashib turadi: charchagani orqaga o‘tadi, o‘rnini boshqasi egallaydi. Yosh qushlar yo‘lni kattalarga ergashib o‘rganadi. Turnalar qichqirib uchishi ham bejiz emas — tovush galani tarqalib ketishdan saqlaydi.
(4) Qushlar yo‘l topishda quyosh, yulduzlar va yerning magnit maydonidan foydalanadi, degan dalillar ko‘p. Shunga qaramay, bu «xarita» qanday ishlashi oxirigacha o‘rganilmagan. Osmondagi oddiy burchak ortida fizika ham, hamjihatlik ham bor.`, [
    ['Orqadagi qush nima hisobiga kamroq kuch sarflaydi?', 'oldingi qush ko‘targan havo oqimi hisobiga', ['boshlovchidan sekinroq uchishi hisobiga', 'quyosh issig‘idan foydalanishi hisobiga', 'qanotining kattaroq bo‘lishi hisobiga'], '2-xatboshida havoning yuqoriga ko‘tarilishi tushuntirilgan.'],
    ['Boshlovchining almashib turishiga sabab nima?', 'uning boshqalardan ko‘proq charchashi', ['uning yo‘lni bilmasligi', 'yosh qushlarning unga ergashmasligi', 'galaning yo‘lda ikkiga bo‘linib ketishi'], 'Eng og‘ir ish boshlovchiga tushadi, charchagani orqaga o‘tadi.'],
    ['Matnda «oxirigacha o‘rganilmagan» deb nima haqida aytilgan?', 'qushlarning yo‘l topish usuli', ['burchak shaklida uchish foydasi', 'qichqiriqning vazifasi', 'yosh qushlarning ergashishi'], '4-xatboshi: «xarita» qanday ishlashi haqida.'],
    ['1-xatboshidagi so‘roq gapning vazifasini toping.', 'matnda yoritiladigan masalani qo‘yish', ['o‘quvchining bilimini baholash', 'muallifning shubhasini rad etish', 'matnni yakunlash'], 'Keyingi xatboshilar shu savolga javob beradi.'],
    ['Oxirgi gapdagi «hamjihatlik» so‘zi qaysi ma’lumot bilan bog‘liq?', 'og‘ir vazifani navbat bilan bajarish', ['yulduzlarga qarab uchish', 'kuzda issiq o‘lkaga ketish', 'havoning yuqoriga ko‘tarilishi'], 'Boshlovchi almashib, qushlar bir-biriga yordam beradi.']]),
  info(`(1) Bitta plastik xalta do‘kondan uygacha o‘n-o‘n besh daqiqa xizmat qiladi. Keyin u axlatga tushadi va u yerda yuz yillab yotishi mumkin.
(2) Plastik chirib tuproqqa aylanmaydi. Quyosh va shamol ta’sirida u tobora mayda bo‘laklarga parchalanadi. Mayda zarralar suvga, undan baliqqa, baliqdan esa dasturxonimizga yetib keladi.
(3) Qayta ishlash muammoni qisman yengillashtiradi, lekin hamma plastik ham qayta ishlanavermaydi: ayrim turlarini saralash qiyin, iflos idishni esa avval yuvish kerak. Shuning uchun mutaxassislar uchta qadamni aynan shu tartibda tavsiya qiladi: kamroq ishlat, takror ishlat, qayta ishla.
(4) Buvilarimiz bozorga to‘qima to‘rva bilan borishgan. Biz buni eskilik deb kulganmiz. Endi esa dunyoning katta do‘konlari «ekologik yangilik» deb aynan o‘sha to‘rvani sotmoqda.`, [
    ['Muallif 1-xatboshida nimani qarshi qo‘ygan?', 'xaltaning xizmat vaqti va axlatda yotish muddatini', ['do‘kon bilan uy orasidagi masofani', 'arzon va qimmat xaltalarni', 'qog‘oz xaltaning narxi va plastik xaltaning sifatini'], 'O‘n-o‘n besh daqiqa va yuz yillar qiyoslangan.'],
    ['Matnga ko‘ra plastik vaqt o‘tishi bilan nimaga aylanadi?', 'mayda zarralarga', ['unumdor tuproqqa', 'zararsiz gazga', 'suvda eriydigan tuzga'], '2-xatboshi: tobora mayda bo‘laklarga parchalanadi.'],
    ['Mutaxassislar tavsiyasida birinchi o‘rinda nima turadi?', 'plastikni kamroq ishlatish', ['plastikni qayta ishlash', 'plastikni takror ishlatish', 'plastikni saralash'], 'Tartib: kamroq ishlat, takror ishlat, qayta ishla.'],
    ['4-xatboshida qanday ohang sezilib turadi?', 'yengil kinoya', ['tantanavor maqtov', 'qayg‘uli marsiya', 'befarq hisobot'], 'Eskilik deb kulingan to‘rva «yangilik» bo‘lib qaytgani kinoya bilan aytilgan.'],
    ['Matndan qanday xulosa chiqadi?', 'Muammoni kamaytirish kundalik odatdan boshlanadi.', ['Qayta ishlash bu muammoni o‘zi to‘liq hal qiladi.', 'Plastik faqat dengizlar uchun xavfli.', 'Plastikni quyoshda qoldirsa, u zararsizlanadi.'], 'Kamroq ishlatish va to‘rva misoli kundalik tanlov muhimligini ko‘rsatadi.']]),
];

const prose = (text, rows) => passage('Badiiy matn tahlili', `Matnni o‘qing va 23–27-topshiriqlarni bajaring.\n\n${text}`, rows);
export const s23 = [
  prose(`Zilola kelganida buvisi eski sandiqni ochib o‘tirgan ekan. Sandiqdan naftalin va qurigan rayhon hidi taraldi.
— Mana bu ro‘molni bobong Buxorodan keltirgan, — dedi buvisi. — Bir marta o‘radim, xolos.
— Nega? Shunday chiroyli-ku!
— Asradim-da, bolam. To‘yga o‘rayman dedim, to‘yda yomg‘ir yog‘di. Hayitga dedim, bobong kasal bo‘lib qoldi. Keyin… — Buvisi ro‘molning chetini silab, jim qoldi.
Zilola ro‘molni yoydi. Yuzi yap-yangi, buklangan joylari esa o‘zidan so‘kilib ketgan edi.
Buvisi uzoq qarab turdi. So‘ng sandiqning tagidan atlas ko‘ylaklik oldi-da, nabirasiga tutqazdi:
— Ertagayoq tikuvchiga olib bor. Bayramni kutma.`, [
    ['Ro‘mol nima sababdan yaroqsiz bo‘lib qolgan?', 'yillab taxlangan holda yotgani uchun', ['ko‘p o‘ralgani uchun', 'to‘yda yomg‘irda ho‘l bo‘lgani uchun', 'yuvganda yirtilgani uchun'], 'Yuzi yangi, faqat buklangan joylari so‘kilgan: u asrab yotqizilgan.'],
    ['Buvining «Keyin…» deb jim qolishi nimani anglatadi?', 'bobo vafot etganini va xotira og‘irligini', ['voqeaning davomini unutib qo‘yganini', 'nabirasining o‘rinsiz savolidan xafa bo‘lganini', 'ro‘molni kimdir so‘rab olganini'], 'Bobo kasal bo‘lgani aytilib, gap uzilgan: davomi aytilmasa ham tushunarli.'],
    ['Buvining oxirgi gapi qaysi fikrni ifodalaydi?', 'Yaxshi narsani keyinga qoldirmaslik kerak.', ['Bayramga oldindan tayyorlanish kerak.', 'Eski narsalarni tashlab yuborish kerak.', 'Qimmatbaho matoni sandiqda ehtiyot qilib saqlash kerak.'], '«Bayramni kutma» — buvi o‘z tajribasidan chiqargan xulosa.'],
    ['Matnda buvi xarakteridagi o‘zgarish qaysi lahzada ko‘rinadi?', 'so‘kilgan ro‘molga uzoq qarab turganidan keyin', ['sandiqni ochib o‘tirganida', 'bobo haqida so‘z boshlaganida', 'nabirasi uyga kirib, sandiq yoniga o‘tirgan paytda'], 'Shundan so‘ng u asrab yurgan atlasni berib yuboradi.'],
    ['Ro‘mol obrazi nimaning ramzi bo‘lib kelgan?', 'kechiktirilgan quvonchning', ['boylikka o‘chlikning', 'uzoq safar sog‘inchining', 'unutilgan hunarning'], 'Buvi quvonchni «to‘yga», «hayitga» deb qoldiravergan.']]),
  prose(`Sinfga yangi bola keldi. Ismi Temur ekan. Birinchi kuniyoq hamma uning tuflisiga qaradi: bir poyi qora ip bilan, ikkinchisi jigarrang ip bilan tikilgan edi.
— Moda shunaqami? — dedi Bahrom orqadan. Kimdir qiqirlab kuldi. Temur eshitmaganga oldi.
Payshanba kuni jismoniy tarbiya darsida Bahromning krossovkasi og‘zini ochib qoldi. Ertaga musobaqa edi. Bahrom krossovkani tortib-tortib ko‘rdi-yu, devorga suyanib o‘tirib qoldi.
Temur indamay yoniga cho‘kkaladi. Cho‘ntagidan kichkina g‘altak bilan bigiz chiqardi.
— Dadam etikdo‘z, — dedi u ip o‘tkaza turib. — Qora ip qolmabdi. Jigarrangiga rozimisan?
Bahrom qulog‘igacha qizardi. Ertasi kuni u marraga birinchi bo‘lib yetib keldi. Oyog‘idagi krossovkaning bir poyi jigarrang ip bilan tikilgan, u esa ipni hech kimdan yashirmasdi.`, [
    ['Bahrom nima uchun «qulog‘igacha qizardi»?', 'Temurni masxara qilganidan uyaldi', ['ipning rangi yoqmadi', 'musobaqada yutqazishdan qo‘rqdi', 'yugurib, charchagan edi'], 'U kulgan narsa — har xil ip — endi o‘ziga yordam sifatida taklif qilindi.'],
    ['Temurning «Jigarrangiga rozimisan?» degan savoli uning qaysi xislatini ko‘rsatadi?', 'kek saqlamasligini', ['maqtanchoqligini', 'qo‘rqoqligini', 'xasisligini'], 'U ta’na qilmaydi, faqat yordam taklif qiladi.'],
    ['Bahromning ipni yashirmagani nimani bildiradi?', 'uning munosabati o‘zgarganini', ['ip rangini payqamaganini', 'yangi krossovka so‘ramoqchi ekanini', 'modaga ergashganini'], 'Avval kulgan bola endi ipdan uyalmaydi.'],
    ['Matnda qaysi tafsilot ikki marta qo‘llanib, asar g‘oyasini ochishga xizmat qilgan?', 'rangi har xil ip', ['musobaqa marrasi', 'devorga suyanish', 'orqadan aytilgan gap'], 'Boshida masxara, oxirida minnatdorlik belgisi bo‘lib kelgan.'],
    ['Matn mazmuniga mos maqolni toping.', 'Yomonlikka yaxshilik — er kishining ishi.', ['Shoshgan qiz erga yolchimas.', 'Ko‘rpangga qarab oyoq uzat.', 'Yer haydasang kuz hayda, kuz haydamasang yuz hayda.'], 'Temur masxaraga yaxshilik bilan javob qaytaradi.']]),
  prose(`Qishloqqa yo‘l tushadigan bo‘ldi. Muhandis xaritani kapotga yoyib, chizg‘ich bilan to‘g‘ri chiziq tortdi. Chiziq Ernazar otaning yong‘og‘i ustidan o‘tdi.
— Yangi ko‘chat ekib beramiz, ota. O‘nta, — dedi muhandis.
Ota xaritaga emas, yong‘oqqa qaradi.
— O‘nta bo‘lsa, yaxshi. Faqat bittasini bugun ek, o‘g‘lim. Men soyasida bir choy ichay, keyin mana bunisini kesarsan.
Muhandis kuldi. Keyin kulgisi yuzida qotib qoldi. U yong‘oqqa qaradi: tanasiga uch kishining qulochi yetmas, shoxida bolalar argimchoq solgan, tagidagi so‘rida choynak bug‘lanib turardi.
U xaritani qayta yoydi. O‘chirg‘ich oldi. Chiziq yong‘oqqa yetganda biroz egildi-yu, aylanib o‘tib, yana to‘g‘rilandi.`, [
    ['Ernazar ota taklifining asl ma’nosini toping.', 'Ko‘chat katta daraxt o‘rnini darrov bosa olmaydi.', ['O‘nta ko‘chat juda kam, ko‘proq kerak.', 'Choy ichib bo‘lgach, daraxtni kesish mumkin.', 'Ko‘chatlarni muhandis o‘z qo‘li bilan ekib berishi shart.'], 'Bugun ekilgan ko‘chat soyasida choy ichib bo‘lmaydi — ota shuni kinoya bilan anglatadi.'],
    ['Muhandisning «kulgisi yuzida qotib qolgani» nimani bildiradi?', 'gapning tagidagi haqiqatni tushunganini', ['otaning gapidan ranjiganini', 'qurilish ishlari kechikishidan xavotirga tushganini', 'yong‘oqdan qo‘rqqanini'], 'Shundan keyin u yong‘oqqa razm solib, chizig‘ini o‘zgartiradi.'],
    ['Matn oxirida nima sodir bo‘ladi?', 'Yo‘l yong‘oqni aylanib o‘tadigan bo‘ladi.', ['Yo‘l qurilishi butunlay to‘xtatiladi.', 'Yong‘oq o‘rniga o‘nta ko‘chat ekiladi.', 'Ota o‘ylab ko‘rib, yong‘oqni kesishga rozi bo‘ladi.'], 'Chiziq daraxt yonida egilib, uni aylanib o‘tgan.'],
    ['Ota o‘z fikrini qanday yo‘l bilan yetkazadi?', 'hazil aralash qochirim bilan', ['baland ovozda talab qilib', 'boshidan o‘tganini uzoq hikoya qilib', 'idoraga shikoyat yozib'], 'U rozidek ko‘rinib, bajarib bo‘lmaydigan shart qo‘yadi.'],
    ['Yong‘oq tasviri (qulochga sig‘mas tana, argimchoq, so‘ridagi choynak) nima maqsadda berilgan?', 'daraxt qishloq hayotining bir qismi ekanini ko‘rsatish', ['daraxt qarib, xavfli bo‘lib qolganini bildirish', 'muhandisning xatosini oqlash', 'qishloqda ish yo‘qligini tanqid qilish'], 'Tafsilotlar daraxt atrofida avlodlar hayoti kechayotganini sezdiradi.']]),
  prose(`Oyim har kuni soat to‘qqizda derazaning chirog‘ini yoqib qo‘yardi. Akam harbiyda edi, qaytishiga hali yarim yil bor.
— Tok bekorga ketyapti, — derdim men.
— Ketsa ketar, — derdi oyim.
Bir kuni kechqurun kuchli shamol turdi, butun mahallada chiroq o‘chdi. Oyim qorong‘ida timirskilanib, eski kerosin chiroqni topdi, shishasini artib, derazaga qo‘ydi.
Oradan bir soat o‘tib, eshik taqilladi. Ostonada notanish kishi turardi, egni shalabbo.
— Kechirasizlar, yo‘ldan adashdim. Butun ko‘chada faqat sizlarda chiroq bor ekan.
Oyim unga choy quydi, akamning choponini berdi. Mehmon ketgach, men derazaga qaradim. Shu kundan boshlab soat to‘qqizda chiroqni o‘zim yoqadigan bo‘ldim.`, [
    ['Oyim chiroqni nima uchun yoqib qo‘yadi?', 'askar o‘g‘lini kutgani ramzi sifatida', ['ko‘chadan o‘tganlarga yo‘l ko‘rsatish uchun', 'qorong‘idan qo‘rqib, uxlay olmagani uchun', 'kenja farzandi dars qilishi uchun'], 'Akaning harbiydaligi chiroq haqidagi gapdan keyin darrov aytilgan.'],
    ['«Ketsa ketar» javobidan onaning qanday kayfiyati anglashiladi?', 'uning uchun umid tokdan qimmatroq ekani', ['pulni tejashni bilmasligi', 'farzandining bu gapidan qattiq ranjigani', 'chiroqni o‘chirishni unutgani'], 'Ona izoh bermaydi, lekin odatidan voz kechmaydi.'],
    ['Notanish kishi voqeasi matnda qanday vazifani bajaradi?', 'chiroq birovga ham najot bo‘lishini ko‘rsatadi', ['akaning qaytib kelganini bildiradi', 'mahallada tunda yurish xavfli ekanini isbotlaydi', 'onaning ehtiyotsizligini fosh etadi'], 'Adashgan odam faqat shu chiroqni ko‘rib, yo‘l topgan.'],
    ['Hikoya qiluvchi oxirida nega chiroqni o‘zi yoqadigan bo‘ladi?', 'onasining odati ma’nosini tushunadi', ['onasi unga shuni buyuradi', 'adashgan mehmonning qaytib kelishini kutadi', 'tok narxi arzonlashadi'], 'Avval «tok bekorga ketyapti» degan bola endi chiroq qadrini anglagan.'],
    ['Matnda voqea kimning tilidan hikoya qilingan?', 'oilaning kenja farzandi', ['harbiydagi aka', 'adashgan yo‘lovchi', 'voqeada qatnashmagan muallif'], '«Oyim», «akam», «derdim men» so‘zlari hikoyachi oila farzandi ekanini ko‘rsatadi.']]),
  prose(`Majlis roppa-rosa uch soat davom etdi. Kun tartibida bitta masala bor edi: «Ish vaqtidan unumli foydalanish».
Direktor bir soat gapirdi. O‘rinbosari direktorning gapiga qo‘shilishini yana bir soat tushuntirdi. Uchinchi soatda so‘zga chiqqanlar ikkalasiga ham qo‘shildi.
Qorovul Sotvoldi aka eshikdan bosh suqdi:
— Kechirasizlar, tashqarida yuk mashinasi turibdi. Uch soatdan beri. Haydovchi: «Imzo qo‘yadigan odam bormi?» deyapti.
— Ko‘rmayapsizmi, band-ku! — dedi o‘rinbosar.
— Ko‘ryapman, — dedi Sotvoldi aka. — Unga ham shunday dedim: «Vaqtdan unumli foydalanishyapti», dedim.
Hech kim kulmadi. Kotiba qalamini to‘xtatib so‘radi:
— Buni bayonnomaga yozaymi?`, [
    ['Matndagi kulgi nimaga asoslangan?', 'majlis mavzusi bilan amaldagi ish o‘rtasidagi ziddiyatga', ['haydovchining savodsizligiga', 'kotibaning sekin yozishiga', 'qorovulning ruxsatsiz kirib, majlisni bo‘lib qo‘yganiga'], 'Vaqtni tejash haqida uch soatlab majlis qilinib, ish to‘xtab qolgan.'],
    ['Sotvoldi akaning oxirgi gapida qaysi ohang bor?', 'kinoya', ['qo‘rquv', 'xushomad', 'afsus'], 'U vaqt bekor ketayotganini teskari ma’noda aytadi.'],
    ['«Uchinchi soatda so‘zga chiqqanlar ikkalasiga ham qo‘shildi» gapi nimani ko‘rsatadi?', 'chiqishlarda yangi fikr aytilmaganini', ['masala tortishuvsiz, tezda hal etilganini', 'xodimlar qizg‘in bahslashganini', 'direktor fikri rad etilganini'], 'Hamma oldingi gapni takrorlagan.'],
    ['Kotibaning savoli qanday taassurot uyg‘otadi?', 'rasmiyatchilik haqiqatni payqashga ham xalaqit berishini', ['kotiba qorovulni gapi uchun jazolamoqchi ekanini, unga qarshi chiqishini', 'majlis juda foydali o‘tganini', 'bayonnoma umuman yuritilmaganini'], 'U tanqidning mazmunini emas, yozish-yozmaslikni o‘ylaydi.'],
    ['Matnda qanday illat tanqid qilingan?', 'ish o‘rniga quruq gapbozlik', ['ichki intizomning qattiqligi', 'haydovchilarning mas’uliyatsizligi', 'qariyalarga hurmatsizlik'], 'Hajviya majlisbozlikni kulgi ostiga oladi.']]),
  prose(`Shahlo pianino oldida o‘tirib, notaga qarardi. Bir hafta oldin tanlovda ikkinchi o‘rin olgan, shundan beri klavishga qo‘l tekkizmagan edi.
Pastki qavatdan ovoz keldi. Kimdir xirgoyi qilyapti — o‘sha tanlovda chalgan kuyi. Bir joyida adashdi, qaytadan boshladi. Yana adashdi.
Shahlo tushib, eshikni qiya ochdi. Oshxonada yangi ko‘chib kelgan qo‘shni ayol pol yuvardi.
— Voy, xalaqit berdimmi? — dedi ayol xijolat bo‘lib. — Bir hafta oldin devordan eshitilgandi. Har kuni kutaman, chalinmayapti. O‘zimcha eslashga urinyapman-u, o‘rtasi esimdan chiqib qolibdi.
Shahlo indamay yuqoriga chiqdi. Pianinoning qopqog‘ini ko‘tardi. Derazani ham ochib qo‘ydi.
Kuy o‘rtasiga yetganda pastda chelakning taqillashi tindi.`, [
    ['Shahlo nima sababdan bir hafta pianino chalmagan?', 'birinchi o‘rin ololmaganidan ko‘ngli cho‘kkan', ['qo‘lini jarohatlab qo‘ygan', 'yangi tanlov uchun kuy notasini topolmagan', 'qo‘shnilar shovqindan shikoyat qilgan'], 'Tanlovda ikkinchi o‘rin olganidan beri klavishga qo‘l tekkizmagan.'],
    ['Qo‘shni ayolning gapi Shahloga nimani anglatadi?', 'uning san’ati kimgadir kerakligini', ['tanlov natijasini qayta ko‘rish kerakligini', 'devorlar juda yupqa ekanini', 'kuyni qisqartirish kerakligini'], 'Ayol har kuni kuyni kutgan va o‘zi eslashga uringan.'],
    ['Shahloning derazani ham ochib qo‘yishidan maqsad nima?', 'kuy pastdagi ayolga yaxshi eshitilishi', ['xonani tezroq shamollatish', 'ko‘chadagi odamlarni uyga taklif qilish', 'ayolning ishiga xalaqit berish'], 'U endi tinglovchisi uchun chaladi.'],
    ['«Chelakning taqillashi tindi» tafsiloti nimani bildiradi?', 'ayol ishini to‘xtatib, kuyni tinglayotganini', ['ayol xafa bo‘lib, ishini tashlab ketganini', 'polni yuvib tugatganini', 'suv tugab qolganini'], 'Aynan esdan chiqqan joy — kuy o‘rtasida ayol jim bo‘lib quloq soladi.'],
    ['Matnning asosiy g‘oyasini toping.', 'San’atning qadri o‘rin bilan emas, tinglovchi qalbi bilan o‘lchanadi.', ['Tanlovda birinchi o‘rin olmagan odam musiqani tashlab, boshqa kasb tanlashi kerak.', 'Musiqa bilan shug‘ullanish uchun alohida xona kerak.', 'Qo‘shnilar bilan kelishib yashash har kimning burchi.'], 'Sovrin ko‘nglini to‘ldirmagan qizni oddiy tinglovchining mehri qaytaradi.']]),
  prose(`Dadam menga soat sovg‘a qildi. «Kech qolmaydigan bo‘lasan endi», dedi. Haqiqatan ham kech qolmay qo‘ydim: soat besh daqiqa oldin yurardi.
Bir kuni soatni to‘g‘rilab qo‘ydim. Ertasiga darsga kech qoldim, indiniga ham.
— Soating buzildimi? — so‘radi dadam.
— Yo‘q, to‘g‘riladim.
Dadam kulib yubordi.
— Men uni ataylab oldin yurgizib qo‘ygandim. Bobong menga ham shunday qilgan.
— Demak, bobom sizni aldagan-da?
— Aldagan, — dedi dadam. — Yigirma yil. Men ham bilardim aldayotganini. — U soatimni olib, yana besh daqiqa oldinga surdi. — Gap soatda emas, bolam. Kimdir seni kutib qolmasin degan odam shu besh daqiqani o‘zi topadi.`, [
    ['Bola soatni to‘g‘rilagach, nega darsga kech qola boshladi?', 'Avval uni soatning oldin yurishi qutqarib turgan edi.', ['Soat to‘g‘rilangach, butunlay buzilib qoldi.', 'Dadasi uni ertalab barvaqt uyg‘otmaydigan bo‘lib qoldi.', 'Dars vaqti besh daqiqa oldinga surildi.'], 'Besh daqiqalik zaxira yo‘qolgach, bolaning odati oshkor bo‘ldi.'],
    ['Dadaning «Men ham bilardim aldayotganini» degan gapi nimani anglatadi?', 'u vaqtida kelishni ongli odatga aylantirgan', ['u otasidan bir umr xafa bo‘lib yurgan', 'u soatni otasidan yashirib to‘g‘rilab qo‘ygan', 'u otasining gapiga ishonmagan'], 'Bilsa ham soatni o‘zgartirmagan, chunki maqsadini tushungan.'],
    ['«Shu besh daqiqani o‘zi topadi» gapidagi asosiy fikrni toping.', 'Aniqlik boshqalarni hurmat qilishdan boshlanadi.', ['Soatni har kuni tekshirib turish kerak.', 'Har bir ishni besh daqiqada bajarib bo‘lsa bo‘ladi.', 'Shoshilgan odam ko‘proq ish qiladi.'], '«Kimdir seni kutib qolmasin» — boshqaning vaqtini qadrlash.'],
    ['Matnda qaysi munosabat avloddan avlodga o‘tgani ko‘rsatilgan?', 'farzandga hiyla bilan bo‘lsa ham mas’uliyat o‘rgatish', ['kattalarning gapini tekshirmasdan ishonmaslik', 'qimmatbaho buyumlarni yig‘ish', 'darsga kech qolish odati'], 'Bobo dadaga, dada bolaga bir xil usulni qo‘llagan.'],
    ['Bola bilan dadaning suhbati qanday ruhda kechadi?', 'samimiy va hazilomuz', ['keskin va tahdidli', 'rasmiy va sovuq', 'g‘amgin va umidsiz'], 'Dada kulib yuboradi, koyimasdan tushuntiradi.']]),
  prose(`Suv toshqini tungi soat ikkida keldi. Soy bo‘yidagi uylardan odamlar qo‘liga ilingan narsasini olib, tepalikka chopishdi. Kimdir televizor ko‘targan, kimdir gilam.
O‘qituvchi Hakima opa tepalikka eng oxirida chiqdi. Qo‘ltig‘ida ikki bog‘lam daftar bor edi.
— Shu paytda-ya, opa! — dedi qo‘shnisi. — Tilla-pilla qoldimi?
— Qoldi, — dedi Hakima opa hansirab. — Bolalar insho yozgan edi. Hali tekshirmagandim.
Tongga borib suv qaytdi. Loyqa bosgan sinfxonada dars bo‘lmadi. Hakima opa bolalarni maktab zinasiga o‘tqazib, daftarlarni bittalab tarqatdi. Insho mavzusi doskada emas, muqovaning ustida turardi: «Mening eng qimmat narsam».
Qo‘shnining o‘g‘li o‘zinikini ochib, qizil siyoh bilan yozilgan bitta so‘zni o‘qidi: «Ishonaman».`, [
    ['Hakima opa toshqin paytida nimani olib chiqadi?', 'o‘quvchilarining daftarlarini', ['oilaviy taqinchoqlarini', 'maktabning muhim hujjatlarini', 'o‘zi yozgan kitobini'], 'Tilla taqinchoqlari qolgan, qo‘ltig‘ida ikki bog‘lam daftar bor edi.'],
    ['Odamlarning televizor va gilam ko‘targani nima maqsadda tilga olingan?', 'opaning tanlovini boshqalarnikiga qiyoslash uchun', ['qishloq aholisining boy yashashini ko‘rsatish uchun', 'toshqin kuchsiz bo‘lganini bildirish uchun', 'odamlarni ochko‘zlikda ayblash uchun'], 'Hamma buyum olganda, opa bolalar mehnatini olgan.'],
    ['Insho mavzusi matn g‘oyasiga qanday bog‘lanadi?', 'Opaning o‘zi eng qimmat narsasi nimaligini amalda ko‘rsatgan.', ['O‘quvchilar uyidagi eng qimmat buyumlar narxini hisoblab yozishgan.', 'Opa mavzuni toshqindan keyin o‘zgartirgan.', 'Mavzu bolalarga juda qiyin bo‘lgan.'], 'Opa uchun eng qimmati — o‘quvchilari va ularning mehnati.'],
    ['Matn voqealaridan qaysi biri birinchi sodir bo‘lgan?', 'bolalarning insho yozishi', ['odamlarning tepalikka chopishi', 'daftarlarning tarqatilishi', 'suvning qaytishi'], 'Toshqin kelganda insholar allaqachon yozilgan edi.'],
    ['«Ishonaman» so‘zi qizil siyohda yozilgani nimani bildiradi?', 'opa ishni tekshirib, bolaga ishonch bildirganini', ['bola o‘z inshosiga yashirincha o‘zi baho qo‘yganini', 'insho xatolarga to‘la ekanini', 'daftar boshqa bolaniki ekanini'], 'Qizil siyoh — o‘qituvchi belgisi; baho o‘rniga ishonch so‘zi yozilgan.']]),
  prose(`Otabek bozorda anor sotardi. O‘n uch yoshda, tarozidan endigina bo‘yi oshgan.
Qora ko‘zoynakli xaridor to‘xtadi:
— Shirinmi?
— Bu yog‘i shirin, — dedi Otabek, — anavi qutidagisi nordonroq.
Qo‘shni sotuvchi uning yengidan tortdi: «Esing joyidami, hammasi shirin de!»
Xaridor nordonidan ikki kilo oldi. «Onam nordonini yaxshi ko‘radi», dedi-da, ketdi.
Bir soatdan so‘ng u yana uch kishini boshlab keldi.
— Mana shu bola, — dedi u. — Shirinini so‘rasangiz, shirinini beradi.
Kechga borib Otabekning qutilari bo‘shadi. Qo‘shni sotuvchi anorlarini latta bilan artib, o‘zicha g‘udrandi: «Meniki ham shirin edi-ku…»`, [
    ['Qo‘shni sotuvchi Otabekka qanday maslahat beradi?', 'mol sifatini yashirishni', ['narxni arzonlashtirishni', 'nordon anorni tashlab yuborishni', 'xaridorga qo‘shimcha anor berishni'], '«Hammasi shirin de!» — yolg‘on gapirishga undash.'],
    ['Xaridorning uch kishini boshlab kelishiga nima sabab bo‘ldi?', 'bolaning rostgo‘yligi', ['anorning juda arzonligi', 'bolaga rahmi kelgani', 'boshqa sotuvchi yo‘qligi'], 'U «Shirinini so‘rasangiz, shirinini beradi» deydi.'],
    ['Qo‘shni sotuvchining oxirgi gapidan nima anglashiladi?', 'u mag‘lubiyati sababini tushunib yetmagan', ['u Otabekka yordam bermoqchi', 'uning anorlari chindan ham nordon va chirigan', 'u bozordan butunlay ketmoqchi'], 'U hamon gap anorning shirinligida deb o‘ylaydi, ishonchda ekanini payqamaydi.'],
    ['«Tarozidan endigina bo‘yi oshgan» tasviri nimaga ishora qiladi?', 'Otabekning hali bola ekaniga', ['tarozining juda balandligiga', 'savdoning yaxshi ketayotganiga', 'Otabekning kasalmandligiga'], 'Yosh bolaning kattadan ko‘ra halolroq chiqqani ta’kidlanadi.'],
    ['Matn mazmuniga mos maqolni toping.', 'To‘g‘ri o‘zar, egri to‘zar.', ['Tomchi tosh teshar.', 'Suv kelsa simirar, tosh kelsa kemirar.', 'Bugungi ishni ertaga qo‘yma.'], 'Rost gapirgan bolaning savdosi yurishadi.']]),
  prose(`Tog‘ yo‘lida tuman tushdi. Guruh boshlig‘i Anvar qo‘lini ko‘tardi:
— To‘xtaymiz. Shu yerda tunaymiz.
— Cho‘qqi yuz qadam qoldi-ku! — dedi Rustam. — Xarita aytib turibdi. Men boraman.
— Xarita tumanni bilmaydi, — dedi Anvar.
Rustam qo‘l siltab, oldinga yurdi. O‘n qadam, yigirma qadam… Oyog‘i ostidan bir tosh ko‘chib, dumalab ketdi. Rustam uning yerga urilganini eshitmoqchi bo‘lib, quloq soldi. Ovoz ancha keyin, juda pastdan keldi.
Rustam orqaga, o‘z izini paypaslab qaytdi. Chodir oldida Anvar ikkita piyolaga choy quyib o‘tirardi. Ikkinchisini indamay uzatdi.
Ertalab havo ochildi. Kechagi so‘qmoqning uchi jarlikda tugagan, cho‘qqiga yo‘l esa butunlay boshqa tomondan ketgan ekan.`, [
    ['Toshning ovozi «juda pastdan» kelishi Rustamga nimani anglatadi?', 'oldinda jarlik borligini', ['cho‘qqiga oz qolganini', 'pastdan yordam kelayotganini', 'yomg‘ir boshlanganini'], 'Ovozning kech va pastdan kelishi chuqurlikni bildiradi.'],
    ['«Xarita tumanni bilmaydi» gapining ma’nosini toping.', 'Qog‘ozdagi bilim vaziyatni hisobga olmaydi.', ['Xarita noto‘g‘ri chizilgan, uni tashlash kerak.', 'Tumanda xaritani o‘qib bo‘lmaydi.', 'Tog‘da xaritadan foydalanish qat’iyan man etilgan.'], 'Anvar sharoitni xaritadan ustun qo‘yadi.'],
    ['Anvarning ikkita piyolaga choy quyib o‘tirgani nimadan darak beradi?', 'Rustamning qaytishiga ishonganidan', ['juda chanqaganidan', 'boshqa guruhdan mehmon kutayotganidan', 'Rustamdan xafa ekanidan'], 'U ikkinchi piyolani oldindan tayyorlab qo‘ygan.'],
    ['Anvar Rustam qaytganda uni koyimaydi. Bu uning qaysi xislatini ko‘rsatadi?', 'vazminligini', ['loqaydligini', 'jur’atsizligini', 'takabburligini'], 'U Rustam xatosini o‘zi anglaganini tushunadi.'],
    ['Matnning asosiy g‘oyasini toping.', 'Vaqtida to‘xtay bilish ham jasorat.', ['Cho‘qqiga yolg‘iz chiqqan kishi yutadi.', 'Tog‘da faqat xaritaga ishonish kerak.', 'Do‘stning xatosini darrov yuziga solish kerak.'], 'Oldinga intilgan Rustam emas, to‘xtagan Anvar haq bo‘lib chiqadi.']]),
];

// Har satr konspektda aynan bor (test tekshiradi); «…» — tushirib qoldirilgan satrlar o'rni.
export const VERSES = {
  turdi: ['Tor ko‘ngulluk beklar, man-man demang, kenglik qiling,', 'To‘qson ikki bovli o‘zbak yurtidur, tenglik qiling.', '', 'Birni Qipchoq-u Xitoy-u, birni Yuz, Nayman demang,', 'Qirq-u Yuz, Ming son bo‘lub, bir xon oyinlik qiling.', '', 'Bir yaqodin bosh chiqorib, barcha bir to‘ng‘a kirib,', 'Bir o‘ngurluk, bir tirizlik, bir yaqo, yenglik qiling.'],
  atoyi: ['Jamoling vasfini qildim chamanda,', 'Qizardi gul uyottin anjumanda.', '', 'Tamanno qilg‘ali la’lingni ko‘nglum,', 'Kishi bilmas oni kim, qoldi qanda.', '', 'Uzun sochingdin uzmasmen ko‘ngulni,', 'Ayog‘ing qanda bo‘lsa boshim anda.'],
  saddi: ['Agar qilmadi el himoyat sanga,', 'O‘zungdin keraktur shikoyat sanga.', '', 'Ayol-u vatan uzra to joni bor,', 'Kishi harb etar toki imkoni bor.', '', 'Ani angla mufliski, yo‘q himmati,', 'Chu yo‘q himmati, yo‘q aning hurmati.', '', 'Birovkim erur rostliqdin yiroq,', 'Aningdek kishi bo‘lmag‘on yaxshiroq.'],
  avaz: ['Har tilni biluv emdi bani odama jondur,', 'Til vositai robitai olamiyondur.', '…', 'Ochinglar, millati vayronni obod etgusi maktab…', 'Baloyi jahl-u nodonlikni barbod etgusi maktab.'],
  muqimiy: ['Unda bo‘lus G‘ozi dedi,', 'Ham mufti, ham qozi dedi.', 'Yurt barcha norozi dedi,', 'Qilg‘on ishi ozor ekan.', '…', 'Zulm bilan ellig‘-u yuzni olur,', 'Boz tanobini duchandon solur.'],
  alp: ['Alp Er To‘nga o‘ldimu?', 'Esiz, ajun qaldumu?', 'O‘zlak o‘chin aldumu?', 'Emdi yurak yirtulur.'],
  saba: ['Har kishikim birovga qozg‘oy choh,', 'Tushgay ul choh aro o‘zi nogoh.', '', 'Yuqori dilbar-u, quyi bedil,', 'Bir-biridin vale ikov g‘ofil.', '', 'Shohni derlar sipoh birlan shoh,', 'Shoh emasdur yo‘q ersa anda sipoh.', '', 'Sen agar zohir etting itlikni,', 'Men senga ko‘rguzay yigitlikni.'],
  hayrat: ['Har kishikim rostni bexost der,', 'Aytsa yolg‘on dog‘i el rost der.', '', 'Kimki jahon ahlida inson erur,', 'Bilki, nishoni anga iymon erur.', '', 'Odamiy ersang, demagil odami,', 'Oniki yo‘q xalq g‘amidin g‘ami.'],
  hamza: ['Bizni Turkiston eli dardiga darmon istamas,', 'Zulmat ichra kechsa umri, mohi tobon istamas.', '…', 'Uxlama ko‘p, o‘zbek eli, asri taraqqiy vaqtida.'],
  bobur: ['Ko‘pdin berikim, yor-u diyorim yo‘qdur…', 'Keldim bu sori o‘z ixtiyorim birla,', 'Lekin borurimda ixtiyorim yo‘qdur.', '', 'Tole yo‘qi jonimg‘a balolig‘ bo‘ldi…', 'O‘z yerni qo‘yub Hind sori yuzlandim,', 'Yo rab, netayin, ne yuz qarolig‘ bo‘ldi.'],
};
const poem = (key, what, author, note, rows) => passage('Mumtoz she’r tahlili', `${what} o‘qing va 28–32-topshiriqlarni bajaring.\n\n${VERSES[key].join('\n')}\n(${author})${note ? `\n\nLug‘at: ${note}.` : ''}`, rows);
export const s28 = [
  poem('turdi', 'G‘azaldan olingan baytlarni', 'Turdi Farog‘iy', 'bov — urug‘; o‘ngur, tiriz — to‘nning qismlari', [
    ['G‘azal kimlarga murojaat tarzida yozilgan?', 'beklarga', ['shoirlarga', 'dehqonlarga', 'savdogarlarga'], 'Birinchi misradayoq «Tor ko‘ngulluk beklar» deb murojaat qilingan.'],
    ['Baytlarda ilgari surilgan asosiy g‘oyani toping.', 'Manmanlikni tashlab, ahil bo‘lish kerak.', ['Har bir urug‘ alohida xonlik qurishi kerak.', 'Beklar boylik to‘plashda bellashishi kerak.', 'Yurtni tashlab, tinch joy izlash kerak.'], 'Shoir urug‘larga bo‘linishni qoralab, tenglik va birlikka chaqiradi.'],
    ['3-baytda to‘n qismlari (yaqo, o‘ngur, tiriz, yeng) nima maqsadda sanalgan?', 'birlikni ramziy ifodalash uchun', ['boylarning kiyimini hajv qilish uchun', 'tikuvchilik hunarini maqtash uchun', 'qashshoqlikni tasvirlash uchun'], 'Turli qismlar bir to‘nni hosil qilganidek, urug‘lar bir xalq bo‘lib birlashishi kerak.'],
    ['Baytlardagi radifni toping.', 'qiling', ['demang', 'kenglik', 'bir'], 'Kenglik, tenglik, oyinlik, yenglik — qofiya; «qiling» — aynan takrorlangan radif.'],
    ['1-baytda o‘zaro zid qo‘yilgan tushunchalarni toping.', 'torlik va kenglik', ['beklik va xonlik', 'yurt va urug‘', 'to‘qson va ikki'], '«Tor ko‘ngulluk» — «kenglik qiling»: tazod.']]),
  poem('atoyi', 'G‘azaldan olingan baytlarni', 'Atoyi', 'vasf — ta’rif; anjuman — yig‘in; tamanno qilmoq — istamoq', [
    ['1-baytda gulning qizarishiga qanday sabab ko‘rsatilgan?', 'yor jamoli ta’rifini eshitib uyalgani', ['quyosh nuri uni kuydirgani', 'bahor fasli yetib kelgani', 'bulbul uning yoniga qo‘ngani'], '«Qizardi gul uyottin»: gul yor oldida o‘z husnidan uyalgan.'],
    ['1-baytda hodisaga shoirona sabab topishga asoslangan qaysi san’at qo‘llangan?', 'husni ta’lil', ['irsoli masal', 'tardi aks', 'tajnis'], 'Gul tabiatan qizil, shoir esa buni uyat bilan izohlaydi — husni ta’lil.'],
    ['2-baytda «la’l» so‘zi nimani anglatadi?', 'yorning labini', ['yorning uzugini', 'yorning ko‘zini', 'oshiqning yuragini'], 'La’l — qizil qimmatbaho tosh; mumtoz she’riyatda lab uchun istiora.'],
    ['3-baytda zid ma’noli so‘zlar yordamida tazod hosil qilgan juftlikni toping.', 'ayoq – bosh', ['uzun – soch', 'qanda – anda', 'ko‘ngul – soch'], '«Ayog‘ing qanda bo‘lsa, boshim anda».'],
    ['3-baytning mazmunini toping.', 'Oshiq yorga umrbod sodiq qoladi.', ['Oshiq yordan ko‘ngil uzib, ketadi.', 'Yor oshiqni o‘z yoniga chaqiradi.', 'Oshiq yorning sochini kesmoqchi bo‘ladi.'], 'Ko‘ngil uzmaslik va boshini yor oyog‘i yetgan joyga qo‘yish — sadoqat ifodasi.']]),
  poem('saddi', 'Dostondan olingan baytlarni', 'Alisher Navoiy, «Saddi Iskandariy»', 'harb — jang; muflis — qashshoq; himmat — oliyjanoblik, saxovat', [
    ['1-baytda qanday fikr ilgari surilgan?', 'El qo‘llamasa, inson aybni o‘zidan izlashi kerak.', ['El himoya qilmasa, undan yuz o‘girish kerak.', 'Inson doim eldan yordam so‘rashi kerak.', 'Shikoyatni faqat hukmdorga aytish kerak.'], '«O‘zungdin keraktur shikoyat sanga» — o‘zingdan shikoyat qil.'],
    ['2-baytga ko‘ra inson nima uchun so‘nggi imkonigacha kurashadi?', 'oilasi va yurti uchun', ['mol-dunyosi uchun', 'shon-shuhrati uchun', 'taxt va toji uchun'], '«Ayol-u vatan uzra» — oila va vatan himoyasi.'],
    ['3-baytga ko‘ra kim haqiqiy qashshoq hisoblanadi?', 'himmati yo‘q odam', ['uyi yo‘q odam', 'ilmi yo‘q odam', 'do‘sti yo‘q odam'], '«Ani angla mufliski, yo‘q himmati».'],
    ['4-baytda qaysi illat qoralangan?', 'yolg‘onchilik', ['xasislik', 'dangasalik', 'maqtanchoqlik'], 'Rostlikdan yiroq odam haqida aytilgan.'],
    ['Har bir bayt misralarining o‘zaro qofiyalanishi (a-a, b-b, d-d) qaysi she’riy shaklga xos?', 'masnaviy', ['ruboiy', 'g‘azal', 'tuyuq'], 'Himoyat–shikoyat, joni–imkoni, himmati–hurmati, yiroq–yaxshiroq: dostonlar masnaviyda yoziladi.']]),
  poem('avaz', 'She’riy parchalarni', 'Avaz O‘tar, «Til» va «Maktab» she’rlaridan', 'robita — aloqa; olamiyon — olam ahli; jahl — johillik', [
    ['Birinchi parchada til bilish nimaga tenglashtirilgan?', 'inson uchun jonga', ['bitmas xazinaga', 'yorug‘ quyoshga', 'mevali daraxtga'], '«Har tilni biluv emdi bani odama jondur».'],
    ['«Til vositai robitai olamiyondur» misrasining ma’nosini toping.', 'Til odamlarni bir-biriga bog‘laydi.', ['Til faqat olimlarga kerak.', 'Til insonni xatardan saqlaydi.', 'Til vaqt o‘tishi bilan o‘zgaradi.'], 'Robita — aloqa, olamiyon — olam ahli.'],
    ['Shoir fikricha, maktab nimani barbod qiladi?', 'johillik va nodonlikni', ['qashshoqlik va ochlikni', 'yolg‘izlik va g‘amni', 'eski shahar va qal’alarni'], '«Baloyi jahl-u nodonlikni barbod etgusi maktab».'],
    ['«Vayron – obod» so‘zlari orqali qaysi san’at hosil qilingan?', 'tazod', ['tajnis', 'talmeh', 'tashbih'], 'Vayron va obod — zid ma’noli so‘zlar.'],
    ['Ikkala parchani birlashtiradigan mavzuni toping.', 'ma’rifatga chaqiriq', ['tabiat go‘zalligi', 'yor sog‘inchi', 'saroy hayoti'], 'Til o‘rganish va maktab — ma’rifatparvarlik g‘oyalari.']]),
  poem('muqimiy', 'She’riy parchalarni', 'Muqimiy, «Sayohatnoma» va «Tanobchilar»dan', 'bo‘lus — volost boshlig‘i; tanob — yer o‘lchovi; boz — yana', [
    ['Birinchi parchada bo‘lusga qanday baho berilgan?', 'xalqqa ozor beruvchi amaldor', ['adolatli va saxiy qozi', 'yurt obodligi uchun kuyinuvchi', 'soddadil, ishonuvchan odam'], '«Yurt barcha norozi», «Qilg‘on ishi ozor ekan».'],
    ['«Duchandon» so‘zining ma’nosini toping.', 'ikki baravar', ['juda arzon', 'vaqtincha', 'yashirincha'], 'Tanobchilar yer o‘lchamini ikki baravar oshirib yozgan.'],
    ['Birinchi parchaning qofiyalanish tartibini toping.', 'a-a-a-b', ['a-b-a-b', 'a-a-b-a', 'a-b-b-a'], 'G‘ozi, qozi, norozi qofiyadosh («dedi» — radif), to‘rtinchi misra ochiq.'],
    ['Tanobchilarning vazifasini toping.', 'yerni o‘lchab, soliq belgilash', ['bozorda narx-navoni nazorat qilish', 'nizolarni sudda ko‘rib chiqish', 'yo‘l va ko‘priklar qurdirish'], 'Tanob — yer o‘lchovi; tanobchilar yerga qarab soliq solgan.'],
    ['Ikkala parchada shoir asosan nimani tanqid qiladi?', 'amaldorlarning zulmini', ['dehqonlarning yalqovligini', 'yo‘llarning yomonligini', 'shoirlarning maqtanchoqligini'], 'Bo‘lus va tanobchilar xalqqa jabr qiluvchi amaldorlar sifatida ko‘rsatilgan.']]),
  poem('alp', 'To‘rtlikni', '«Devonu lug‘ot at-turk»dan', 'esiz — yomon; o‘zlak — zamon, taqdir; o‘ch — qasos', [
    ['To‘rtlikning janrini toping.', 'marsiya', ['munozara', 'chiston', 'qasida'], 'Qahramon o‘limi munosabati bilan qayg‘u ifodalangan.'],
    ['«Ajun» so‘zining ma’nosini toping.', 'dunyo', ['ajal', 'yurak', 'dushman'], '«Esiz, ajun qaldumu?» — yomon dunyo qoldimi?'],
    ['To‘rtlikning qofiyalanish tartibini toping.', 'a-a-a-b', ['a-a-b-a', 'a-b-a-b', 'a-a-b-b'], 'O‘ldimu, qaldumu, aldumu — qofiyadosh, to‘rtinchi misra ochiq.'],
    ['To‘rtlik misralari necha bo‘g‘indan iborat?', '7', ['5', '8', '11'], 'Alp-Er-To‘n-ga-o‘l-di-mu: 7 bo‘g‘in, turog‘i 4+3.'],
    ['Birinchi uch misradagi so‘roq gaplar nimaga xizmat qiladi?', 'yo‘qotish iztirobini kuchaytirishga', ['noma’lum voqeani aniqlashga', 'suhbatdoshni sinab ko‘rishga', 'topishmoq javobini so‘rashga'], 'Javob kutilmaydi: so‘roqlar hayrat va qayg‘uni ifodalaydi.']]),
  poem('saba', 'Dostondan olingan baytlarni', 'Alisher Navoiy, «Sab’ai sayyor»', 'choh — chuqur; bedil — oshiq; sipoh — qo‘shin; zohir etmoq — ko‘rsatmoq', [
    ['1-bayt mazmuniga mos maqolni toping.', 'Birovga choh qazisang, o‘zing yiqilasan.', ['Ko‘p o‘ylagan yo‘ldan qolar.', 'Birniki mingga, mingniki tumanga.', 'Bir bolaga yetti qo‘shni ota-ona.'], 'Baytda shu maqol she’rga solingan — irsoli masal.'],
    ['2-baytda tazod hosil qilgan so‘zlarni toping.', 'yuqori – quyi', ['dilbar – bedil', 'bir – ikov', 'vale – g‘ofil'], 'Yuqori va quyi — o‘rin jihatdan zid tushunchalar.'],
    ['2-baytdagi «vale» so‘zining ma’nosini toping.', 'lekin', ['agar', 'chunki', 'go‘yo'], 'Vale — ammo, lekin: ikkisi bir-biridan bexabar.'],
    ['3-baytning mazmunini toping.', 'Shohni qo‘shini shoh qiladi.', ['Shoh qo‘shinsiz ham qudratli.', 'Qo‘shin shohdan qo‘rqishi kerak.', 'Shoh jangga yolg‘iz chiqishi kerak.'], 'Sipohi yo‘q shoh — shoh emas.'],
    ['4-baytda lirik qahramon yomonlikka qanday javob berishini aytadi?', 'mardlik bilan', ['yolg‘on bilan', 'qochish bilan', 'sukut bilan'], '«Men senga ko‘rguzay yigitlikni» — itlikka qarshi yigitlik, mardlik.']]),
  poem('hayrat', 'Hikmatli baytlarni', 'Alisher Navoiy', 'nishon — belgi; oniki — uni kim(ning)', [
    ['1-baytga ko‘ra doim rost gapiradigan odam yolg‘on aytib qo‘ysa, nima bo‘ladi?', 'El uni ham rost deb qabul qiladi.', ['El undan darrov yuz o‘giradi.', 'El uni jazolashni talab qiladi.', 'El uning rost gapiga ham ishonmaydi.'], '«Aytsa yolg‘on dog‘i el rost der».'],
    ['1-baytdagi «dog‘i» so‘zining ma’nosini toping.', 'ham', ['izi', 'faqat', 'balki'], '«Yolg‘on dog‘i» — yolg‘on ham.'],
    ['2-baytga ko‘ra insonning belgisi nima?', 'iymon', ['boylik', 'jasorat', 'nasab'], '«Bilki, nishoni anga iymon erur».'],
    ['3-baytning mazmunini toping.', 'Xalq g‘amini yemagan kishi odam hisoblanmaydi.', ['Xalqning g‘ami ko‘p, unga aralashmaslik kerak.', 'Odam o‘z g‘amini xalqdan yashirishi kerak.', 'Xalq ichida yurgan kishining g‘ami bo‘lmaydi.'], 'Xalq g‘amidan g‘ami yo‘q kimsani odam dema, deyilgan.'],
    ['2-baytda qofiyadosh bo‘lib kelgan so‘zlarni toping.', 'inson – iymon', ['erur – erur', 'jahon – nishon', 'kimki – bilki'], '«Erur» — radif, undan oldingi inson va iymon — qofiya.']]),
  poem('hamza', 'She’riy parchani', 'Hamza Hakimzoda Niyoziy, «Dardiga darmon istamas»', 'mohi tobon — porloq oy; asri taraqqiy — taraqqiyot asri', [
    ['She’rda «zulmat» so‘zi nimaning ramzi bo‘lib kelgan?', 'jaholat va qoloqlikning', ['kechki salqin havoning', 'uzoq davom etgan qishning', 'yor bilan ayriliqning'], 'Shoir millatning ilmsizlik zulmatida qolganidan kuyinadi.'],
    ['Birinchi ikki misradagi radifni toping.', 'istamas', ['darmon', 'tobon', 'umri'], 'Darmon – tobon qofiyadosh, «istamas» — radif.'],
    ['«Uxlama ko‘p, o‘zbek eli» misrasidagi «uxlama» so‘zi qanday ma’noda qo‘llangan?', 'g‘aflatda qolma', ['kasal bo‘lma', 'shovqin qilma', 'ishdan qochma'], 'Ko‘chma ma’noda: uyg‘on, taraqqiyotdan orqada qolma.'],
    ['Shoirning xalqqa munosabatini toping.', 'kuyunchaklik', ['befarqlik', 'nafrat', 'xushomad'], 'U millat dardini o‘z dardi deb biladi va uyg‘onishga chorlaydi.'],
    ['She’rning yetakchi g‘oyasi qaysi yo‘nalishga xos?', 'ma’rifatparvarlik', ['tasavvufiy ishq', 'tabiat tasviri', 'saroy madhiyasi'], 'Hamza — jadid shoiri; she’r ilm va taraqqiyotga undaydi.']]),
  poem('bobur', 'Ruboiylardan olingan parchalarni', 'Zahiriddin Muhammad Bobur', 'sori — tomon; tole — baxt, omad', [
    ['Parchalarda yetakchi bo‘lgan kayfiyatni toping.', 'yurt sog‘inchi va iztirob', ['g‘alaba quvonchi va g‘urur', 'bahor shodligi va umid', 'raqibga nafrat va g‘azab'], 'Yor-u diyorsizlik, o‘z yerini tark etish iztirobi ifodalangan.'],
    ['«Diyor» so‘zining ma’nosini toping.', 'yurt', ['do‘st', 'oila', 'boylik'], 'Yor-u diyor — yaqinlar va vatan.'],
    ['Birinchi parchada kelish va ketish haqida nima deyilgan?', 'Kelish o‘z ixtiyorida bo‘lgan, ketish esa emas.', ['Kelish ham, ketish ham o‘z ixtiyorida bo‘lgan.', 'Kelishga majbur bo‘lgan, ketishi esa oson.', 'Kelganidan xursand, ketishni o‘ylamaydi.'], '«Keldim… o‘z ixtiyorim birla, Lekin borurimda ixtiyorim yo‘qdur».'],
    ['Birinchi parchada qofiyadosh bo‘lib kelgan so‘zlarni toping.', 'diyorim – ixtiyorim', ['keldim – borurim', 'yo‘qdur – birla', 'yor – sori'], '«Yo‘qdur» — radif, undan oldingi diyorim va ixtiyorim — qofiya.'],
    ['Ikkinchi parchada lirik qahramon nimadan afsuslanadi?', 'o‘z yurtini tark etib, Hindga yuz burganidan', ['Hind yurtini egallay olmaganidan', 'she’r yozishni kech boshlaganidan', 'do‘stlari bilan safarga chiqmaganidan'], '«O‘z yerni qo‘yub Hind sori yuzlandim… ne yuz qarolig‘ bo‘ldi».']]),
];

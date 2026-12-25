# Tarjima holati (uz → ru, en)

Asl til: o'zbekcha. Tarjima tillari: ruscha (`ru`), inglizcha (`en`).
Davom etish: jadvaldagi birinchi tugallanmagan kursdan. Holatni qayta o'lchash: `node scripts/translate-konspekt.mjs status`.

## Kurslar
| Kurs | ru | en |
| --- | --- | --- |
| adabiyot-10 | tayyor | tayyor |
| adabiyot-11 | tayyor | tayyor |
| adabiyot-5 | tayyor | tayyor |
| adabiyot-6 | tayyor | tayyor |
| adabiyot-7 | tayyor | tayyor |
| adabiyot-8 | tayyor | tayyor |
| adabiyot-9 | tayyor | tayyor |
| algebra-10 | tayyor | tayyor |
| algebra-11 | tayyor | tayyor |
| algebra-7 | tayyor | tayyor |
| algebra-8 | tayyor | tayyor |
| algebra-9 | tayyor | tayyor |
| biologiya-10 | tayyor | tayyor |
| biologiya-11 | tayyor | tayyor |
| biologiya-6 | tayyor | tayyor |
| biologiya-7 | tayyor | tayyor |
| biologiya-8 | tayyor | tayyor |
| biologiya-9 | tayyor | tayyor |
| fizika-10 | tayyor | tayyor |
| fizika-11 | tayyor | tayyor |
| fizika-6 | tayyor | tayyor |
| fizika-7 | tayyor | tayyor |
| fizika-8 | tayyor | tayyor |
| fizika-9 | tayyor | tayyor |
| geometriya-10 | tayyor | tayyor |
| geometriya-11 | tayyor | tayyor |
| geometriya-7 | tayyor | tayyor |
| geometriya-8 | tayyor | tayyor |
| geometriya-9 | tayyor | tayyor |
| jahon-10 | tayyor | tayyor |
| jahon-11 | tayyor | tayyor |
| jahon-7 | tayyor | tayyor |
| jahon-8 | tayyor | tayyor |
| jahon-9 | tayyor | tayyor |
| kimyo-10 | tayyor | tayyor |
| kimyo-11 | tayyor | tayyor |
| kimyo-7 | tayyor | tayyor |
| kimyo-8 | tayyor | tayyor |
| kimyo-9 | tayyor | tayyor |
| matematika-6 | tayyor | tayyor |
| ona-tili-10 | tayyor | tayyor |
| ona-tili-11 | tayyor | tayyor |
| ona-tili-5 | tayyor | tayyor |
| ona-tili-6 | tayyor | tayyor |
| ona-tili-7 | tayyor | tayyor |
| ona-tili-8 | tayyor | tayyor |
| ona-tili-9 | tayyor | tayyor |
| ozbekiston-10 | tayyor | tayyor |
| ozbekiston-11 | tayyor | tayyor |
| ozbekiston-7 | tayyor | tayyor |
| ozbekiston-8 | tayyor | tayyor |
| ozbekiston-9 | tayyor | tayyor |
| pro-biologiya | tayyor | tayyor |
| pro-biologiya-toplam | tayyor | tayyor |
| pro-fizika | tayyor | tayyor |
| pro-fizika-toplam | tayyor | tayyor |
| pro-kimyo | tayyor | tayyor |
| pro-kimyo-toplam | tayyor | tayyor |
| pro-matematika | tayyor | tayyor |
| pro-matematika-toplam | tayyor | tayyor |
| pro-ona-tili | tayyor | tayyor |
| pro-ona-tili-toplam | tayyor | tayyor |
| pro-tarix | tayyor | tayyor |
| pro-tarix-toplam | tayyor | tayyor |
| tarix-6 | tayyor | tayyor |

## Interfeys matnlari
- `src/locales/ru.json`, `en.json`: yo'q kalit 0. «O'zbekcha qolgan» deb chiqqanlari brend nomlari va ro'yxatlar.
- O‘quvchi ko‘radigan sahifa va komponentlar `ui.*` va `errors.*` kalitlariga o‘tkazildi. `npm run i18n:check` ko‘rsatayotgan qolgan qatorlar: admin panellari va menyudan ochilmaydigan eski sahifalar (LessonPage, UzbekGradePage, LiteratureGradePage, eski MathTrack).
- 5-sinf tarixi (49 mavzu): `src/data/historyPdfNotes.{ru,en}.json` — tayyor.

- Qolgan: fizika va biologiya 3D laboratoriyalari (`src/fizlab`, `src/biolab`) matnlari kod ichida, faqat o‘zbekcha.
- Qolgan: `server/content/cert/*.json` mock variantlari faqat o‘zbekcha (sahifada shunday deb yozilgan).

## Asl matnda topilgan xatolar (tuzatilmagan)

- `tarix-6`, 42-mavzu (konspekt, test, karta va imtihonda ham): Oktavian «Avgust» laqabini mil. avv. 29-yilda olgan deyilgan. Odatda bu sana mil. avv. 27-yil. Tarjimada asl matndagidek 29 qoldirildi.
- `fizika-11`, 2-mavzu, «Magnetiklar» kartasi: matn «(μ >> 1, kuchli magnitlanadi.» da uzilib qolgan, qavs yopilmagan. Tarjimada faqat qavs yopildi.
- `fizika-11`, 4-mavzu, «Modulyatsiya» kartasi: matn «(diod — detektorli priyomnik, A.» da uzilib qolgan (A. S. Popov). Tarjimada uzilgan ism olib tashlandi, qavs yopildi.
- `fizika-11`, 6-mavzu: Quyosh uchun T ≈ 6300 K deyilgan. Odatda sirt temperaturasi ≈ 5800 K beriladi. Tarjimada 6300 qoldirildi.
- `algebra-7`, yakuniy imtihon, «7500 ni minglargacha yaxlitlang» izohi: «Yuzlar raqami 4 — o‘zgarmaydi: 8000» deyilgan. Yuzlar raqami 5, xona 1 ga oshadi; javobning o‘zi (8000) to‘g‘ri.
- **biologiya-7**, 22-mavzu testi («Qaysi urug‘ eng sekin nafas oladi?»): variantlar orasida urug‘ bo‘lmaganlar bor («Yosh barg», «O‘sayotgan ildiz»). Javob to‘g‘ri, lekin savol «qaysi biri» deb so‘ralgani ma’qul.
- **adabiyot-10**, 3-mavzu (va imtihon/karta): Turk xoqonligi «545-yilda tashkil topgan» deyilgan; ko'p manbalarda 551–552-yil. 6-mavzu: «Muhokamat ul-lug'atayn» 1498-yil deyilgan; ko'p manbalarda 1499-yil. Darslik bilan solishtirish kerak.
- **adabiyot-9**, 15-mavzu: Shekspirning o'g'li «Hamlet» deb yozilgan; tarixiy ismi — Hamnet (egizagi Judit).
- adabiyot-7, 27-mavzu kartasi: “Abdulla Qahhor qanday ustoz?” — javobi “Oz so‘zda ko‘p ma’no…”, ehtimol “usta” bo‘lishi kerak. Tarjimada “mahoratli usta” ma’nosi berildi, asl matnga tegilmadi.
- adabiyot-7, oraliq imtihon 1-mavzu: to‘g‘ri variant «Bo‘l!», konspekt va izohda esa «Yaral!» («Kun!»). Tarjimada variant o‘zicha qoldirildi.
- adabiyot-5, 4-mavzu: «Al-jome’ as-sahih»da 7397 hadis deyilgan, adabiyot-9 da esa 7275 — ikki darslik konspektida son har xil.
- adabiyot-5, 14-mavzu: durroj «qirg‘ovul, kaptarning bir turi» deb izohlangan — ikkisi boshqa-boshqa qush.
- adabiyot-5, 12-mavzu: Mirtemirning familiyasi «Tursunov», tug‘ilgan qishlog‘i «Iqon»; adabiyot-8 da «Tursunmat o‘g‘li», «Eski Iqon».
- **ozbekiston-7, 22-mavzu:** matnda Nasaviy asarini 1241-yilda «yozdi», sanalar jadvalida esa shu yili «yoza boshladi» deyilgan.
- **ozbekiston-7, 28-mavzu:** «Al-jome’ as-sahih»dagi hadislar soni 7275, adabiyot-5 da esa 7397.
- **ozbekiston-7 va pro-tarix:** Mahmud G‘aznaviy hukmronligi 997–1030 (7-sinf) va 998–1030 (Pro); Shohrux 1409–1447 va 1405–1447; Turk xoqonligining bo‘linishi «VI asrning 80-yillari oxiri» va «603-yil» deb har xil berilgan.
- **ona-tili-7, 17-mavzu (karta):** «Bosh kelishik qaysi kelishiklar qatorida birinchi? | Birinchi.» — savol noto‘g‘ri tuzilgan.
- **ona-tili-7, 21-mavzu (karta):** «-da … qanday yoziladi? | -da (asliday)» — «asliday» tushunarsiz (ehtimol «aslidek»).
- **ona-tili-7, 26-mavzu (karta):** «Kechgacha qadar» — chegara ma’nosi ikki marta berilgan (-gacha va qadar).
- **ona-tili-7, 37-mavzu:** jadvalda «o‘xshatishqiyoslash» — chiziqcha tushib qolgan («o‘xshatish-qiyoslash»).
- **ona-tili-8, 4- va 10-mavzu:** 4-mavzuda ilmiy matn ham sub’ektiv, hissiyotga yo‘nalgan «ijodiy-tavsifiy» turga kiritilgan, 10-mavzuda esa ilmiy bayon xolis deyilgan.
- **ona-tili-8, 15- va 22-mavzu:** «bilim manbai» va «hayot manbayi» — ikki xil imlo.
- **ona-tili-8, 17-mavzu:** «Gap bo‘laklari:; Bosh bo‘laklar:» — ortiqcha tinish belgisi.
- **ona-tili-8, 21-mavzu:** «U og‘zi qulog‘ida keldi» ibora-kesimga misol qilingan, lekin gapning kesimi — «keldi».
- **ona-tili-6, 20-mavzu:** eslab qolish hiylasida «supurindi?» ortiqcha so‘roq belgisi bilan.
- **ona-tili-6, 24-mavzu:** misol «ko‘r → ko‘rsat», lekin qo‘shimchalar ro‘yxatida **-sat** yo‘q.
- **ona-tili-6, 71-mavzu:** «qishloq» -oq qo‘shimchasiga misol qilingan (aslida qish + loq).
- **ona-tili-6, 100-mavzu:** «hozir» ham tub ravishlarga, ham «ikki asosni biriktirish»ga misol qilingan.
- **ona-tili-6, 101-mavzu:** «bolalarcha» -cha qatorida, «mardlarcha, do‘stlarcha» esa -larcha qatorida — bir xil tuzilish ikki joyda.
- **ona-tili-6, 104-mavzu:** chiziqcha tushib qolgan: «voqeahodisalar», «harakatholatning» (2 joyda).
- **ona-tili-6, 28-mavzu 20-karta:** «Harakat nomining lug‘aviy turkumi?» — javob «Fe’l»; tekshirish kerak.
- **ona-tili-6, 62-mavzu 12-karta:** «Ot ismi» → «Ota ismi» bo‘lishi kerak.
- **ona-tili-6, 63-mavzu 19-karta:** savol va javob bir xil («Joy nomlari»).
- **ona-tili-6, 84-mavzu 10-karta:** «qanday harf bilan bog‘lanadi?» — javob «Chiziqcha bilan» (harf emas).
- **ona-tili-5, 17-mavzu:** «*U-*mar» — kursiv belgisi noto‘g‘ri qo‘yilgan (tarjimada aynan qoldirildi).
- **ona-tili-5, 22-mavzu:** «so‘zlarida a kabi,;» — ortiqcha tinish belgisi.
- **ona-tili-5, 25-mavzu:** «muallif» so‘zi ro‘yxatda ikki marta berilgan.
- **ona-tili-5, 34-mavzu:** «singil» n+g qatorida, «tanga» esa ng qatorida; 43-mavzuda «sing-lim»da ng ajratilmaydi — tekshirish kerak.
- **ona-tili-5, 42-mavzu:** qoidada «oy-u quyosh», takrorlash savolida «Oy-u kun».
- **ona-tili-5, 22-mavzu 20-karta va 24-mavzu 20-karta:** «(ikkinchi harf)» izohi savolga mos emas.
- **pro-tarix, 1-mavzu 3-savol:** variantda «Qang’» — boshqa joylarda «Qang‘» (belgi har xil).
- **pro-tarix, 3-mavzu 10-savol:** «Nasrulloh» — konspektda «Nasrullo».
- **pro-biologiya, 1-mavzu 3-savol:** variantlarda «bog’» — boshqa joylarda «bog‘» (belgi har xil).
- **pro-biologiya, 2-mavzu:** «Dissimilatsiya», to‘plamda esa «Dissimilyatsiya» — yozilishi har xil.
- **pro-kimyo, 2-mavzu (karta “σ va π: uch bog’”):** “bog‘” o‘rniga boshqa apostrof (’) ishlatilgan.
- **tarix-5, 1-mavzu 3-savol:** «Arxeolog kim bilan…» — «nima bilan» bo‘lishi kerak.
- **tarix-5, 18-mavzu:** «La'l (lojuvard)» — la'l va lojuvard boshqa-boshqa toshlar (tarjimada: лазурит / lapis lazuli).
- **tarix-5, 33-mavzu:** «25 yillik oraliqlar» — 1395 va 1402 orasi 7 yil.
- **tarix-5, 39-mavzu:** «rejadagi 11 ming o'rniga 120 ming+ … (2 barobar kam)» — sonlar bir-biriga zid.
- **tarix-5, 47-mavzu:** MDH «barcha sobiq sovet respublikalari uchun umumiy» deyilgan, lekin 11 davlat ko‘rsatilgan.
- **tarix-5, `historyCurriculum.js`:** `count: 52`, aslida 49 ta dars bor.

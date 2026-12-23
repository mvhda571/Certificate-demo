# PROGRESS — to'liq audit va tuzatish (branch `fix/full-audit`)

Qoidalar: har bosqichdan keyin `npm test` + `npm run build` + commit. `main`ga push va production DB o'zgarishi — faqat egasining ruxsati bilan. Payme/Click'ga tegilmaydi.
Sessiya uzilsa: shu fayldagi birinchi belgilanmagan banddan davom eting.

## 1. Testlar
- [ ] 1.1 Test API'lari (`/api/content/exam`, `/api/content/konspekt` quiz/exams, `/api/tests/mock`) javob va izohni yubormaydi; server test sessiyasi (`/api/tests/start`, `/api/tests/submit`)
- [ ] 1.2 Tekshirish, ball, XP faqat serverda (klient `percent` yuborib XP olmaydi); izoh faqat yakunlangach
- [ ] 1.3 Natija: to'g'ri variant yashil, tanlangan xato qizil, "nega" izohi
- [ ] 1.4 Taymer: fan bo'yicha rasmiy vaqt, server vaqti (deadline serverda), tugasa avtomatik yakunlash
- [ ] 1.5 Mock rasmiy format (yopiq + moslashtirish + ochiq): matematika 45/150, tarix 45/90; qolgan fanlar spetsifikatsiyadan
- [ ] 1.6 Barcha savollar auditi: noto'g'ri javob, takror, buzuq matn, izohsiz; matematika mustaqil qayta yechish; shubhalilar `needs_review` (o'quvchiga ko'rinmaydi)
- [ ] 1.7 Daraja prognozi "Taxminiy" (Rasch eslatmasi)

## 2. Yangi savollar
- [ ] 2.1 Rasmiy manbalarni ochish (uzbmb.uz, gov.uz/oz/uzbmb; talimxabarlari.uz/84338, /84398 faqat fayl topish uchun)
- [ ] 2.2 Savol sxemasi: fan, sinf, mavzu, tur, javob, izoh, source_url, status; yangi savol `needs_review`
- [ ] 2.3 Admin tasdiqlash oqimi (tasdiqlangach o'quvchiga chiqadi)
- [ ] 2.4 Rasmiy namuna formatida original savollar (matematika, tarix), javoblar ikki marta mustaqil tekshirilgan

## 3. Bosh sahifa
- [ ] 3.1 Matn: kimga, nima beradi, qanday ishlaydi, fanlar, imtihon formati, narx, FAQ (faqat ishlaydigan funksiyalar)
- [ ] 3.2 Prerender (matn HTML'da), SEO/OG teglar, mobil
- [ ] 3.3 Logo 1.2MB -> <50KB

## 4. Boshqa xatolar
- [ ] 4.1 AI Tutor: imtihon faktlari tekshirilgan bazadan, bilmasa "bilmayman"
- [ ] 4.2 AI Tutor kunlik limiti DB'da; "Limit vaqtinchalik xotirada" xabari olib tashlandi
- [ ] 4.3 XP faqat to'g'ri javobga; XP/dars/test/streak bitta manbadan
- [ ] 4.4 Reytingda ism-familiya o'rniga standart taxallus
- [ ] 4.5 Buzilgan konspektlarni topish va tuzatish (5-sinf tarix 1-darsdan)
- [ ] 4.6 "Tez orada" fanlar yashirin, "Barcha fanlar" va'dasi realga mos; A+..C va B1..C1 ajratilgan
- [ ] 4.7 Darslik PDF'lari login'siz ochilmaydi; ro'yxat egasiga
- [ ] 4.8 Oferta, maxfiylik, pul qaytarish — "Qoralama, yurist tekshiruvi kerak"
- [ ] 4.9 Analitika va xatolik monitoringi
- [ ] 4.10 Yakuniy qayta tekshiruv: test, build, brauzer; API'da javob yo'qligini real so'rov bilan isbotlash

## To'siqlar va eslatmalar
(bu yerga to'silgan bandlar sababi bilan yoziladi)

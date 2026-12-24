import { examInfo } from './buildCourse.js'
import manifest from './manifest.json' with { type: 'json' }

// Konspekt asosidagi kurslar (faqat tavsif: matn, karta va testlar serverda — server/content/lessons.mjs).
// `midterm` — oraliq test qamragan oxirgi mavzu. `course` — mavzular ro'yxati (manifest.json, build paytida yangilanadi).
// `key` — progress saqlanadigan kalit (useLearningStore).
// `subject` berilmasa — tarix kursi.
// `period` berilsa, dastur sarlavhasi va mavzular ro'yxati kursning o'zidan olinadi.
// `dir` — konspekt papkasi (tarjimalar `<dir>/ru/` ichida), `ru` — sarlavhalarning ruscha varianti.
export const konspektCourses = {
  'tarix-6': { key: 'tarix-6', dir: 'tarix-6', grade: '6', title: 'Qadimgi dunyo tarixi', period: 'Qadimgi dunyo tarixi', pdf: '/textbooks/tarix-6.pdf', midterm: 20,
    ru: { title: 'История Древнего мира', period: 'История Древнего мира' },
    en: { title: 'Ancient History', period: 'Ancient History' } },
  // 'tarix-7' kaliti eski darslik darslari bilan bir xil — mavzular tartibi mos, progress saqlanadi.
  'tarix-7': { key: 'tarix-7', dir: 'ozbekiston-7', grade: '7', track: 'ozbekiston', title: 'O‘zbekiston tarixi', period: 'IV–XV asrlarda O‘zbekiston tarixi', pdf: '/textbooks/tarix-7.pdf', midterm: 22,
    ru: { title: 'История Узбекистана', period: 'История Узбекистана IV–XV веков' },
    en: { title: 'History of Uzbekistan', period: 'History of Uzbekistan, 4th–15th centuries' } },
  'tarix-7-jahon': { key: 'tarix-7-jahon', dir: 'jahon-7', grade: '7', track: 'jahon', title: 'Jahon tarixi', period: 'O‘rta asrlar tarixi (V–XV asrlar)', midterm: 21,
    ru: { title: 'Всемирная история', period: 'История Средних веков (V–XV века)' },
    en: { title: 'World History', period: 'Medieval History (5th–15th centuries)' } },
  'tarix-8': { key: 'tarix-8', dir: 'ozbekiston-8', grade: '8', track: 'ozbekiston', title: 'O‘zbekiston tarixi', period: 'XV asr oxiri – XIX asr birinchi yarmida O‘zbekiston tarixi', pdf: '/textbooks/tarix-8.pdf', midterm: 21,
    ru: { title: 'История Узбекистана', period: 'История Узбекистана конца XV – первой половины XIX века' },
    en: { title: 'History of Uzbekistan', period: 'History of Uzbekistan, late 15th – first half of the 19th century' } },
  'tarix-8-jahon': { key: 'tarix-8-jahon', dir: 'jahon-8', grade: '8', track: 'jahon', title: 'Jahon tarixi', period: 'Yangi davr tarixi (XV asr oxiri – 1870-yil)', midterm: 19,
    ru: { title: 'Всемирная история', period: 'История Нового времени (конец XV века – 1870 год)' },
    en: { title: 'World History', period: 'Early Modern History (late 15th century – 1870)' } },
  'tarix-9': { key: 'tarix-9', dir: 'ozbekiston-9', grade: '9', track: 'ozbekiston', title: 'O‘zbekiston tarixi', period: 'XIX asr o‘rtalari – XX asr boshlarida O‘zbekiston tarixi', pdf: '/textbooks/tarix-9.pdf', midterm: 19,
    ru: { title: 'История Узбекистана', period: 'История Узбекистана середины XIX – начала XX века' },
    en: { title: 'History of Uzbekistan', period: 'History of Uzbekistan, mid-19th – early 20th century' } },
  'tarix-9-jahon': { key: 'tarix-9-jahon', dir: 'jahon-9', grade: '9', track: 'jahon', title: 'Jahon tarixi', period: 'Eng yangi davr boshlari (XIX asr oxiri – XX asr boshi)', midterm: 18,
    ru: { title: 'Всемирная история', period: 'Начало Новейшего времени (конец XIX – начало XX века)' },
    en: { title: 'World History', period: 'The Dawn of the Contemporary Era (late 19th – early 20th century)' } },
  'tarix-10': { key: 'tarix-10', dir: 'ozbekiston-10', grade: '10', track: 'ozbekiston', title: 'O‘zbekiston tarixi', period: 'O‘zbekiston tarixi (1917–1991-yillar)', pdf: '/textbooks/tarix-10.pdf', midterm: 15,
    ru: { title: 'История Узбекистана', period: 'История Узбекистана (1917–1991 годы)' },
    en: { title: 'History of Uzbekistan', period: 'History of Uzbekistan (1917–1991)' } },
  'tarix-10-jahon': { key: 'tarix-10-jahon', dir: 'jahon-10', grade: '10', track: 'jahon', title: 'Jahon tarixi', period: 'Eng yangi davr tarixi (1918–1991-yillar)', midterm: 14,
    ru: { title: 'Всемирная история', period: 'Новейшая история (1918–1991 годы)' },
    en: { title: 'World History', period: 'Contemporary History (1918–1991)' } },
  'tarix-11': { key: 'tarix-11', dir: 'ozbekiston-11', grade: '11', track: 'ozbekiston', title: 'O‘zbekiston tarixi', period: 'Mustaqil O‘zbekiston tarixi (1991-yildan)', pdf: '/textbooks/tarix-11.pdf', midterm: 11,
    ru: { title: 'История Узбекистана', period: 'История независимого Узбекистана (с 1991 года)' },
    en: { title: 'History of Uzbekistan', period: 'History of Independent Uzbekistan (since 1991)' } },
  'tarix-11-jahon': { key: 'tarix-11-jahon', dir: 'jahon-11', grade: '11', track: 'jahon', title: 'Jahon tarixi', period: 'XX asr oxiri – XXI asr boshlarida jahon tarixi', midterm: 14,
    ru: { title: 'Всемирная история', period: 'Всемирная история конца XX – начала XXI века' },
    en: { title: 'World History', period: 'World History, late 20th – early 21st century' } },
  'adabiyot-5': { key: 'adabiyot-5', dir: 'adabiyot-5', grade: '5', subject: 'adabiyot', title: 'Adabiyot', period: 'Adabiyot – so‘z san’ati', midterm: 13,
    ru: { title: 'Литература', period: 'Литература – искусство слова' },
    en: { title: 'Literature', period: 'Literature – the Art of the Word' } },
  // Eski 6-sinf darslik darslari 'adabiyot-6' kalitida — konspekt progressi ular bilan aralashmasligi uchun alohida kalit.
  'adabiyot-6': { key: 'adabiyot-6-konspekt', dir: 'adabiyot-6', grade: '6', subject: 'adabiyot', title: 'Adabiyot', period: 'Adabiyot – ma’naviyat xazinasi', midterm: 11,
    ru: { title: 'Литература', period: 'Литература – сокровищница духовности' },
    en: { title: 'Literature', period: 'Literature – a Treasury of Spirituality' } },
  'adabiyot-7': { key: 'adabiyot-7-konspekt', dir: 'adabiyot-7', grade: '7', subject: 'adabiyot', title: 'Adabiyot', period: 'Adabiyot – badiiy so‘z qudrati', midterm: 14,
    ru: { title: 'Литература', period: 'Литература – сила художественного слова' },
    en: { title: 'Literature', period: 'Literature – the Power of the Artistic Word' } },
  'adabiyot-8': { key: 'adabiyot-8-konspekt', dir: 'adabiyot-8', grade: '8', subject: 'adabiyot', title: 'Adabiyot', period: 'Adabiyot – xalq ruhining ko‘zgusi', midterm: 9,
    ru: { title: 'Литература', period: 'Литература – зеркало души народа' },
    en: { title: 'Literature', period: 'Literature – a Mirror of the Nation’s Soul' } },
  // Eski 9-sinf darslik darslari 'adabiyot-9' kalitida — konspekt progressi alohida.
  'adabiyot-9': { key: 'adabiyot-9-konspekt', dir: 'adabiyot-9', grade: '9', subject: 'adabiyot', title: 'Adabiyot', period: 'Adabiyot – ruhiy kamolot vositasi', midterm: 8,
    ru: { title: 'Литература', period: 'Литература – средство духовного совершенства' },
    en: { title: 'Literature', period: 'Literature – a Path to Spiritual Growth' } },
  // Eski 10-sinf darslik darslari 'adabiyot-10' kalitida — konspekt progressi alohida.
  'adabiyot-10': { key: 'adabiyot-10-konspekt', dir: 'adabiyot-10', grade: '10', subject: 'adabiyot', title: 'Adabiyot', period: 'Adabiyot – ma’naviyatni yuksaltirish vositasi', midterm: 9,
    ru: { title: 'Литература', period: 'Литература – средство духовного возвышения' },
    en: { title: 'Literature', period: 'Literature – a Means of Spiritual Elevation' } },
  // Eski 11-sinf darslik darslari 'adabiyot-11' kalitida — konspekt progressi alohida.
  'adabiyot-11': { key: 'adabiyot-11-konspekt', dir: 'adabiyot-11', grade: '11', subject: 'adabiyot', title: 'Adabiyot', period: 'Adabiyot – qadimdan bugungacha', midterm: 10,
    ru: { title: 'Литература', period: 'Литература – от древности до наших дней' },
    en: { title: 'Literature', period: 'Literature – from Ancient Times to the Present' } },
  'ona-tili-5': { key: 'ona-tili-5-konspekt', dir: 'ona-tili-5', grade: '5', subject: 'ona-tili', title: 'Ona tili', period: 'Fonetika, imlo, leksikologiya va punktuatsiya', midterm: 43,
    ru: { title: 'Родной язык', period: 'Фонетика, орфография, лексикология и пунктуация' },
    en: { title: 'Uzbek Language', period: 'Phonetics, Spelling, Lexicology and Punctuation' } },
  // Eski 6-sinf ona tili darslari 'ona-tili-6' kalitida — konspekt progressi alohida.
  'ona-tili-6': { key: 'ona-tili-6-konspekt', dir: 'ona-tili-6', grade: '6', subject: 'ona-tili', title: 'Ona tili', period: 'Matn, so‘z tarkibi va mustaqil so‘z turkumlari', midterm: 57,
    ru: { title: 'Родной язык', period: 'Текст, состав слова и самостоятельные части речи' },
    en: { title: 'Uzbek Language', period: 'Text, Word Structure and Content Parts of Speech' } },
  'ona-tili-7': { key: 'ona-tili-7-konspekt', dir: 'ona-tili-7', grade: '7', subject: 'ona-tili', title: 'Ona tili', period: 'Olmosh, kelishiklar va yordamchi so‘zlar', midterm: 23,
    ru: { title: 'Родной язык', period: 'Местоимение, падежи и служебные слова' },
    en: { title: 'Uzbek Language', period: 'Pronouns, Cases and Function Words' } },
  'ona-tili-8': { key: 'ona-tili-8-konspekt', dir: 'ona-tili-8', grade: '8', subject: 'ona-tili', title: 'Ona tili', period: 'Sintaksis: so‘z birikmasi va sodda gap', midterm: 27,
    ru: { title: 'Родной язык', period: 'Синтаксис: словосочетание и простое предложение' },
    en: { title: 'Uzbek Language', period: 'Syntax: Phrases and Simple Sentences' } },
  'ona-tili-9': { key: 'ona-tili-9-konspekt', dir: 'ona-tili-9', grade: '9', subject: 'ona-tili', title: 'Ona tili', period: 'Qo‘shma gap, ko‘chirma gap va nutq uslublari', midterm: 29,
    ru: { title: 'Родной язык', period: 'Сложное предложение, прямая речь и стили речи' },
    en: { title: 'Uzbek Language', period: 'Complex Sentences, Direct Speech and Styles of Speech' } },
  'ona-tili-10': { key: 'ona-tili-10-konspekt', dir: 'ona-tili-10', grade: '10', subject: 'ona-tili', title: 'Ona tili', period: 'Nutq uslublari va so‘z uslubiyati (2-qism)', midterm: 8,
    ru: { title: 'Родной язык', period: 'Стили речи и стилистика слова (2-я часть)' },
    en: { title: 'Uzbek Language', period: 'Styles of Speech and Word Stylistics (Part 2)' } },
  'ona-tili-11': { key: 'ona-tili-11-konspekt', dir: 'ona-tili-11', grade: '11', subject: 'ona-tili', title: 'Ona tili', period: 'Nutq madaniyati me’yorlari (2-qism)', midterm: 9,
    ru: { title: 'Родной язык', period: 'Нормы культуры речи (2-я часть)' },
    en: { title: 'Uzbek Language', period: 'Norms of Speech Culture (Part 2)' } },
  'fizika-6': { key: 'fizika-6', dir: 'fizika-6', grade: '6', subject: 'fizika', title: 'Fizika', period: 'Fizikaga kirish: modda, mexanika, issiqlik, elektr, yorug‘lik va tovush', midterm: 4,
    ru: { title: 'Физика', period: 'Введение в физику: вещество, механика, теплота, электричество, свет и звук' },
    en: { title: 'Physics', period: 'Introduction to Physics: Matter, Mechanics, Heat, Electricity, Light and Sound' } },
  'fizika-7': { key: 'fizika-7', dir: 'fizika-7', grade: '7', subject: 'fizika', title: 'Fizika', period: 'Mexanika: kinematika, dinamika, saqlanish qonunlari', midterm: 4,
    ru: { title: 'Физика', period: 'Механика: кинематика, динамика, законы сохранения' },
    en: { title: 'Physics', period: 'Mechanics: Kinematics, Dynamics and Conservation Laws' } },
  'fizika-8': { key: 'fizika-8', dir: 'fizika-8', grade: '8', subject: 'fizika', title: 'Fizika', period: 'Elektr va magnetizm', midterm: 3,
    ru: { title: 'Физика', period: 'Электричество и магнетизм' },
    en: { title: 'Physics', period: 'Electricity and Magnetism' } },
  'fizika-9': { key: 'fizika-9', dir: 'fizika-9', grade: '9', subject: 'fizika', title: 'Fizika', period: 'Molekulyar fizika, termodinamika va optika', midterm: 3,
    ru: { title: 'Физика', period: 'Молекулярная физика, термодинамика и оптика' },
    en: { title: 'Physics', period: 'Molecular Physics, Thermodynamics and Optics' } },
  'fizika-10': { key: 'fizika-10', dir: 'fizika-10', grade: '10', subject: 'fizika', title: 'Fizika', period: 'Dinamika, tebranishlar, elektrostatika, tok va magnit maydon', midterm: 4,
    ru: { title: 'Физика', period: 'Динамика, колебания, электростатика, ток и магнитное поле' },
    en: { title: 'Physics', period: 'Dynamics, Oscillations, Electrostatics, Current and Magnetic Field' } },
  'fizika-11': { key: 'fizika-11', dir: 'fizika-11', grade: '11', subject: 'fizika', title: 'Fizika', period: 'Magnetizm, to‘lqinlar, optika, kvant, atom va yadro fizikasi', midterm: 4,
    ru: { title: 'Физика', period: 'Магнетизм, волны, оптика, квантовая, атомная и ядерная физика' },
    en: { title: 'Physics', period: 'Magnetism, Waves, Optics, Quantum, Atomic and Nuclear Physics' } },
  // Biologiya: kalitlar papka nomi bilan bir xil ('biologiya-6'), boshqa fanlar bilan kesishmaydi.
  'biologiya-6': { key: 'biologiya-6', dir: 'biologiya-6', grade: '6', subject: 'biologiya', title: 'Biologiya', period: 'O‘simliklar: organlar, fotosintez, ko‘payish, sistematika va oilalar', midterm: 6,
    ru: { title: 'Биология', period: 'Растения: органы, фотосинтез, размножение, систематика и семейства' },
    en: { title: 'Biology', period: 'Plants: Organs, Photosynthesis, Reproduction, Classification and Families' } },
  'biologiya-7': { key: 'biologiya-7', dir: 'biologiya-7', grade: '7', subject: 'biologiya', title: 'Biologiya', period: 'Tirik organizmlar xilma-xilligi, tuzilishi va hayotiy jarayonlari', midterm: 18,
    ru: { title: 'Биология', period: 'Разнообразие, строение и жизненные процессы живых организмов' },
    en: { title: 'Biology', period: 'Diversity, Structure and Life Processes of Living Organisms' } },
  'biologiya-8': { key: 'biologiya-8', dir: 'biologiya-8', grade: '8', subject: 'biologiya', title: 'Biologiya', period: 'Odam organizmi: tuzilishi, boshqarilishi, sistemalari va rivojlanishi', midterm: 7,
    ru: { title: 'Биология', period: 'Организм человека: строение, регуляция, системы и развитие' },
    en: { title: 'Biology', period: 'The Human Body: Structure, Regulation, Systems and Development' } },
  'biologiya-9': { key: 'biologiya-9', dir: 'biologiya-9', grade: '9', subject: 'biologiya', title: 'Biologiya', period: 'Umumiy biologiya: hujayra, metabolizm, genetika va seleksiya', midterm: 8,
    ru: { title: 'Биология', period: 'Общая биология: клетка, метаболизм, генетика и селекция' },
    en: { title: 'Biology', period: 'General Biology: Cell, Metabolism, Genetics and Breeding' } },
  'biologiya-10': { key: 'biologiya-10', dir: 'biologiya-10', grade: '10', subject: 'biologiya', title: 'Biologiya', period: 'Molekulyar biologiya, genetika, ekologiya va evolutsiya masalalari', midterm: 7,
    ru: { title: 'Биология', period: 'Молекулярная биология, генетика, экология и эволюция: задачи' },
    en: { title: 'Biology', period: 'Molecular Biology, Genetics, Ecology and Evolution: Problems' } },
  'biologiya-11': { key: 'biologiya-11', dir: 'biologiya-11', grade: '11', subject: 'biologiya', title: 'Biologiya', period: 'Ekologiya, biosfera va organik olam evolutsiyasi', midterm: 7,
    ru: { title: 'Биология', period: 'Экология, биосфера и эволюция органического мира' },
    en: { title: 'Biology', period: 'Ecology, the Biosphere and the Evolution of Life' } },
  'kimyo-7': { key: 'kimyo-7', dir: 'kimyo-7', grade: '7', subject: 'kimyo', title: 'Kimyo', period: 'Kimyoga kirish: modda, element, kislorod, vodorod, suv va eritmalar', midterm: 12,
    ru: { title: 'Химия', period: 'Введение в химию: вещество, элемент, кислород, водород, вода и растворы' },
    en: { title: 'Chemistry', period: 'Introduction to Chemistry: Matter, Elements, Oxygen, Hydrogen, Water and Solutions' } },
  'kimyo-8': { key: 'kimyo-8', dir: 'kimyo-8', grade: '8', subject: 'kimyo', title: 'Kimyo', period: 'Davriy qonun, kimyoviy bog‘lanish, galogenlar, kislorod va azot guruhchalari', midterm: 14,
    ru: { title: 'Химия', period: 'Периодический закон, химическая связь, галогены, подгруппы кислорода и азота' },
    en: { title: 'Chemistry', period: 'Periodic Law, Chemical Bonding, Halogens, Oxygen and Nitrogen Subgroups' } },
  'kimyo-9': { key: 'kimyo-9', dir: 'kimyo-9', grade: '9', subject: 'kimyo', title: 'Kimyo', period: 'Elektrolitik dissotsiatsiya, uglerod guruhi va metallar', midterm: 13,
    ru: { title: 'Химия', period: 'Электролитическая диссоциация, группа углерода и металлы' },
    en: { title: 'Chemistry', period: 'Electrolytic Dissociation, the Carbon Group and Metals' } },
  'kimyo-10': { key: 'kimyo-10', dir: 'kimyo-10', grade: '10', subject: 'kimyo', title: 'Kimyo', period: 'Organik kimyo: uglevodorodlar, kislorodli va azotli birikmalar, polimerlar', midterm: 13,
    ru: { title: 'Химия', period: 'Органическая химия: углеводороды, кислород- и азотсодержащие соединения, полимеры' },
    en: { title: 'Chemistry', period: 'Organic Chemistry: Hydrocarbons, Oxygen and Nitrogen Compounds, Polymers' } },
  'kimyo-11': { key: 'kimyo-11', dir: 'kimyo-11', grade: '11', subject: 'kimyo', title: 'Kimyo', period: 'Umumiy kimyo: atom tuzilishi, eritmalar, reaksiya tezligi, muvozanat va elektroliz', midterm: 13,
    ru: { title: 'Химия', period: 'Общая химия: строение атома, растворы, скорость реакций, равновесие и электролиз' },
    en: { title: 'Chemistry', period: 'General Chemistry: Atomic Structure, Solutions, Reaction Rates, Equilibrium and Electrolysis' } },
  // Matematika: kalitlar eski mathCurriculum darslari ('matematika-6') bilan aralashmaydi. 7–11-sinfda `track` — algebra | geometriya.
  'matematika-6': { key: 'matematika-6-konspekt', dir: 'matematika-6', grade: '6', subject: 'matematika', title: 'Matematika', period: 'Algebra, kasrlar, nisbat va foizlar, burchaklar, doira, tezlik va hajm', midterm: 5,
    ru: { title: 'Математика', period: 'Алгебра, дроби, отношения и проценты, углы, круг, скорость и объём' },
    en: { title: 'Mathematics', period: 'Algebra, Fractions, Ratios and Percentages, Angles, Circles, Speed and Volume' } },
  'algebra-7': { key: 'algebra-7-konspekt', dir: 'algebra-7', grade: '7', subject: 'matematika', track: 'algebra', title: 'Algebra', period: 'Sonlar, ifodalar, ko‘phadlar, chiziqli tenglama va funksiya, kombinatorika', midterm: 5,
    ru: { title: 'Алгебра', period: 'Числа, выражения, многочлены, линейные уравнения и функции, комбинаторика' },
    en: { title: 'Algebra', period: 'Numbers, Expressions, Polynomials, Linear Equations and Functions, Combinatorics' } },
  'algebra-8': { key: 'algebra-8-konspekt', dir: 'algebra-8', grade: '8', subject: 'matematika', track: 'algebra', title: 'Algebra', period: 'Ratsional ifodalar, ildizlar, tengsizliklar, modul, kvadrat tenglamalar va statistika', midterm: 4,
    ru: { title: 'Алгебра', period: 'Рациональные выражения, корни, неравенства, модуль, квадратные уравнения и статистика' },
    en: { title: 'Algebra', period: 'Rational Expressions, Roots, Inequalities, Absolute Value, Quadratic Equations and Statistics' } },
  'geometriya-7': { key: 'geometriya-7-konspekt', dir: 'geometriya-7', grade: '7', subject: 'matematika', track: 'geometriya', title: 'Geometriya', period: 'Nuqta va chiziqlar, burchaklar, uchburchaklar, parallel chiziqlar va yasashlar', midterm: 3,
    ru: { title: 'Геометрия', period: 'Точки и прямые, углы, треугольники, параллельные прямые и построения' },
    en: { title: 'Geometry', period: 'Points and Lines, Angles, Triangles, Parallel Lines and Constructions' } },
  'algebra-9': { key: 'algebra-9-konspekt', dir: 'algebra-9', grade: '9', subject: 'matematika', track: 'algebra', title: 'Algebra', period: 'Kvadrat funksiya, tengsizliklar, sistemalar, trigonometriya, progressiyalar va ehtimollik', midterm: 4,
    ru: { title: 'Алгебра', period: 'Квадратичная функция, неравенства, системы, тригонометрия, прогрессии и вероятность' },
    en: { title: 'Algebra', period: 'Quadratic function, inequalities, systems, trigonometry, progressions and probability' } },
  'geometriya-8': { key: 'geometriya-8-konspekt', dir: 'geometriya-8', grade: '8', subject: 'matematika', track: 'geometriya', title: 'Geometriya', period: 'Ko‘pburchaklar, o‘rta chiziqlar, simmetriya, yuzlar, Pifagor teoremasi, aylana va vektorlar', midterm: 3,
    ru: { title: 'Геометрия', period: 'Многоугольники, средние линии, симметрия, площади, теорема Пифагора, окружность и векторы' },
    en: { title: 'Geometry', period: 'Polygons, midlines, symmetry, areas, the Pythagorean theorem, circles and vectors' } },
  'algebra-10': { key: 'algebra-10-konspekt', dir: 'algebra-10', grade: '10', subject: 'matematika', track: 'algebra', title: 'Algebra', period: 'Funksiyalar, ratsional va irratsional tenglamalar, ko‘rsatkichli va logarifmik funksiyalar, trigonometriya, ehtimollik', midterm: 4,
    ru: { title: 'Алгебра', period: 'Функции, рациональные и иррациональные уравнения, показательная и логарифмическая функции, тригонометрия, вероятность' },
    en: { title: 'Algebra', period: 'Functions, rational and irrational equations, exponential and logarithmic functions, trigonometry, probability' } },
  'algebra-11': { key: 'algebra-11-konspekt', dir: 'algebra-11', grade: '11', subject: 'matematika', track: 'algebra', title: 'Algebra', period: 'Limit va hosila, funksiyani tekshirish, boshlang‘ich funksiya va integral, kombinatorika, statistika va ehtimollik', midterm: 4,
    ru: { title: 'Алгебра', period: 'Предел и производная, исследование функции, первообразная и интеграл, комбинаторика, статистика и вероятность' },
    en: { title: 'Algebra', period: 'Limits and derivatives, function analysis, antiderivatives and integrals, combinatorics, statistics and probability' } },
  'geometriya-9': { key: 'geometriya-9-konspekt', dir: 'geometriya-9', grade: '9', subject: 'matematika', track: 'geometriya', title: 'Geometriya', period: 'O‘xshashlik, geometrik almashtirishlar, sinuslar va kosinuslar teoremasi, muntazam ko‘pburchaklar, aylana va doira', midterm: 3,
    ru: { title: 'Геометрия', period: 'Подобие, геометрические преобразования, теоремы синусов и косинусов, правильные многоугольники, окружность и круг' },
    en: { title: 'Geometry', period: 'Similarity, transformations, the laws of sines and cosines, regular polygons, circles and discs' } },
  'geometriya-10': { key: 'geometriya-10-konspekt', dir: 'geometriya-10', grade: '10', subject: 'matematika', track: 'geometriya', title: 'Geometriya', period: 'Geometriyaning mantiqiy tuzilishi, stereometriya aksiomalari, fazoda parallellik va perpendikulyarlik, ikki yoqli burchak', midterm: 2,
    ru: { title: 'Геометрия', period: 'Логическое строение геометрии, аксиомы стереометрии, параллельность и перпендикулярность в пространстве, двугранный угол' },
    en: { title: 'Geometry', period: 'Logical structure of geometry, axioms of solid geometry, parallelism and perpendicularity in space, dihedral angles' } },
  'geometriya-11': { key: 'geometriya-11-konspekt', dir: 'geometriya-11', grade: '11', subject: 'matematika', track: 'geometriya', title: 'Geometriya', period: 'Fazoda koordinatalar va vektorlar, prizma, silindr, piramida, konus, sfera va shar', midterm: 3,
    ru: { title: 'Геометрия', period: 'Координаты и векторы в пространстве, призма, цилиндр, пирамида, конус, сфера и шар' },
    en: { title: 'Geometry', period: 'Coordinates and vectors in space, prisms, cylinders, pyramids, cones, spheres and balls' } },
}

for (const entry of Object.values(konspektCourses)) {
  const { topics } = manifest.courses[entry.dir]
  entry.course = { topics, ...examInfo(entry.midterm, topics.length) }
}

// Eski darslik darslari: sinf -> { available, note, lessons: [{ id, cards }] }, matni /api/content/curriculum da.
export const curriculumInfo = manifest.curriculum

export const hasTranslation = (entry, lang) => Boolean(entry && manifest.courses[entry.dir].langs.includes(lang))

export const courseSubject = entry => entry.subject || 'tarix'

// Bir nechta yo'nalishga ega sinflar: sinf bosilganda avval yo'nalish tanlanadi.
export const historyTracks = {
  7: [
    { id: 'ozbekiston', title: 'O‘zbekiston tarixi', description: 'IV–XV asrlarda O‘zbekiston tarixi: 42 ta konspekt, flashcardlar, oraliq va yakuniy test.',
      ru: { title: 'История Узбекистана', description: 'История Узбекистана IV–XV веков: 42 конспекта, флеш-карточки, промежуточный и итоговый тест.' },
      en: { title: 'History of Uzbekistan', description: 'History of Uzbekistan, 4th–15th centuries: 42 notes, flashcards, a midterm and a final test.' } },
    { id: 'jahon', title: 'Jahon tarixi', description: 'O‘rta asrlar jahon tarixi: 44 ta konspekt, flashcardlar, oraliq va yakuniy test.',
      ru: { title: 'Всемирная история', description: 'Всемирная история Средних веков: 44 конспекта, флеш-карточки, промежуточный и итоговый тест.' },
      en: { title: 'World History', description: 'Medieval world history: 44 notes, flashcards, a midterm and a final test.' } },
  ],
  8: [
    { id: 'ozbekiston', title: 'O‘zbekiston tarixi', description: 'XV asr oxiri – XIX asr birinchi yarmida O‘zbekiston tarixi: 40 ta konspekt, flashcardlar, oraliq va yakuniy test.',
      ru: { title: 'История Узбекистана', description: 'История Узбекистана конца XV – первой половины XIX века: 40 конспектов, флеш-карточки, промежуточный и итоговый тест.' },
      en: { title: 'History of Uzbekistan', description: 'History of Uzbekistan, late 15th – first half of the 19th century: 40 notes, flashcards, a midterm and a final test.' } },
    { id: 'jahon', title: 'Jahon tarixi', description: 'Yangi davr jahon tarixi (XV asr oxiri – 1870-yil): 32 ta konspekt, flashcardlar, oraliq va yakuniy test.',
      ru: { title: 'Всемирная история', description: 'Всемирная история Нового времени (конец XV века – 1870 год): 32 конспекта, флеш-карточки, промежуточный и итоговый тест.' },
      en: { title: 'World History', description: 'Early modern world history (late 15th century – 1870): 32 notes, flashcards, a midterm and a final test.' } },
  ],
  9: [
    { id: 'ozbekiston', title: 'O‘zbekiston tarixi', description: 'XIX asr o‘rtalari – XX asr boshlarida O‘zbekiston tarixi: 39 ta konspekt, flashcardlar, oraliq va yakuniy test.',
      ru: { title: 'История Узбекистана', description: 'История Узбекистана середины XIX – начала XX века: 39 конспектов, флеш-карточки, промежуточный и итоговый тест.' },
      en: { title: 'History of Uzbekistan', description: 'History of Uzbekistan, mid-19th – early 20th century: 39 notes, flashcards, a midterm and a final test.' } },
    { id: 'jahon', title: 'Jahon tarixi', description: 'XIX asr oxiri – XX asr boshi jahon tarixi: 41 ta konspekt, flashcardlar, oraliq va yakuniy test.',
      ru: { title: 'Всемирная история', description: 'Всемирная история конца XIX – начала XX века: 41 конспект, флеш-карточки, промежуточный и итоговый тест.' },
      en: { title: 'World History', description: 'World history, late 19th – early 20th century: 41 notes, flashcards, a midterm and a final test.' } },
  ],
  10: [
    { id: 'ozbekiston', title: 'O‘zbekiston tarixi', description: '1917–1991-yillarda O‘zbekiston tarixi: 28 ta konspekt, flashcardlar, oraliq va yakuniy test.',
      ru: { title: 'История Узбекистана', description: 'История Узбекистана в 1917–1991 годах: 28 конспектов, флеш-карточки, промежуточный и итоговый тест.' },
      en: { title: 'History of Uzbekistan', description: 'History of Uzbekistan in 1917–1991: 28 notes, flashcards, a midterm and a final test.' } },
    { id: 'jahon', title: 'Jahon tarixi', description: '1918–1991-yillarda jahon tarixi: 26 ta konspekt, flashcardlar, oraliq va yakuniy test.',
      ru: { title: 'Всемирная история', description: 'Всемирная история 1918–1991 годов: 26 конспектов, флеш-карточки, промежуточный и итоговый тест.' },
      en: { title: 'World History', description: 'World history, 1918–1991: 26 notes, flashcards, a midterm and a final test.' } },
  ],
  11: [
    { id: 'ozbekiston', title: 'O‘zbekiston tarixi', description: 'Mustaqil O‘zbekiston tarixi: 22 ta konspekt, flashcardlar, oraliq va yakuniy test.',
      ru: { title: 'История Узбекистана', description: 'История независимого Узбекистана: 22 конспекта, флеш-карточки, промежуточный и итоговый тест.' },
      en: { title: 'History of Uzbekistan', description: 'History of independent Uzbekistan: 22 notes, flashcards, a midterm and a final test.' } },
    { id: 'jahon', title: 'Jahon tarixi', description: 'XX asr oxiri – XXI asr boshlarida jahon tarixi: 29 ta konspekt, flashcardlar, oraliq va yakuniy test.',
      ru: { title: 'Всемирная история', description: 'Всемирная история конца XX – начала XXI века: 29 конспектов, флеш-карточки, промежуточный и итоговый тест.' },
      en: { title: 'World History', description: 'World history, late 20th – early 21st century: 29 notes, flashcards, a midterm and a final test.' } },
  ],
}

// Sarlavha va tavsiflarning joriy tildagi varianti (tarjima bo'lmasa — o'zbekcha).
export const localize = (item, lang) => (item && lang !== 'uz' && item[lang] ? { ...item, ...item[lang] } : item)

export const TOPIC_TEST_SIZE = 15
export const TEST_DURATION_SECONDS = 20 * 60

export function findKonspektCourse(grade, track, subject = 'tarix') {
  return Object.values(konspektCourses).find(entry => courseSubject(entry) === subject && entry.grade === String(grade) && (entry.track || null) === (track || null)) || null
}

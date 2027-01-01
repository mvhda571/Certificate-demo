// Ingliz tili mashqlarini baholash. Server (server/platform/english.mjs) va testlar ishlatadi; brauzerga to'g'ri javob tekshirgandan keyin qaytadi.
// Mashq id'lari: words (so'z sinovi), grammar-i-j, reading, listening-i, test.
export const XP_EACH = 10
export const WRITING_XP = 50
export const SPEAKING_XP = 10
export const QUIZ_SIZE = 10
const LONG = 14

const quote = s => s.replace(/[‘’`´ʻʼ]/g, "'")
const norm = s =>
  quote(s.toLowerCase())
    .replace(/[?!]|[.,](?!\d)/g, '')
    .replace(/(\d),(?=\d{3})/g, '$1')
    .replace(/(\d)[:](?=\d\d)/g, '$1.')
    .replace(/\s+/g, ' ')
    .trim()
// Katta harf mashqida registr va nuqta ham tekshiriladi.
const same = (v, a, strict) => (strict ? quote(v.trim()).replace(/\s+/g, ' ') === quote(a) : norm(v) === norm(a))

// So'z sinovi: ma'nosi beriladi, so'z tanlanadi. Brauzer ham, server ham `round` bo'yicha bir xil savollarni tuzadi.
export function wordQuiz(unit, round = 0) {
  let seed = (unit.n * 7919 + round * 104729 + 17) >>> 0
  const rnd = n => {
    seed = (Math.imul(seed ^ (seed >>> 15), 2246822519) + 3266489917) >>> 0
    return (seed >>> 8) % n
  }
  const shuffle = list => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = rnd(i + 1)
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  const all = unit.vocab.flatMap((group, g) => group.w.map(w => ({ word: w[0], mean: w[1], g })))
  return shuffle([...all])
    .slice(0, QUIZ_SIZE)
    .map(x => {
      const words = new Set([x.word])
      const others = shuffle(all.filter(y => y.mean !== x.mean))
      for (const y of [...others.filter(y => y.g === x.g), ...others]) if (words.size < 4) words.add(y.word)
      const o = shuffle([...words])
      return { q: x.mean, o, a: o.indexOf(x.word) }
    })
}

// Mashqning bo'sh joylari (g) va variantli savollari (m).
export function exerciseOf(unit, ex, round = 0) {
  const [kind, i, j] = String(ex).split('-')
  if (ex === 'words') return { g: [], m: wordQuiz(unit, round) }
  if (ex === 'reading') return { g: [], m: unit.read.qs }
  if (ex === 'test') return { g: [], m: unit.test }
  const listen = kind === 'listening' && ex === `listening-${+i}` && unit.listen[i]
  if (listen) return { g: listen.gaps, m: listen.qs }
  const task = kind === 'grammar' && ex === `grammar-${+i}-${+j}` && unit.grammar[i]?.ex[j]
  return task ? { g: task.items, m: [], strict: /Katta harf/.test(task.t) } : null
}

/** answers: avval bo'sh joylar (matn), keyin variantlar (tartib raqami). Noto'g'ri shakl bo'lsa null. */
export function gradeExercise(unit, ex, answers, round = 0) {
  const task = exerciseOf(unit, ex, round)
  if (!task || !Array.isArray(answers) || answers.length !== task.g.length + task.m.length) return null
  const gaps = answers.slice(0, task.g.length)
  const picks = answers.slice(task.g.length)
  if (!gaps.every(v => typeof v === 'string' && v.length <= 300) || !picks.every((v, i) => Number.isInteger(v) && v >= 0 && v < task.m[i].o.length)) return null
  const ok = [...task.g.map((x, i) => x.a.some(a => same(gaps[i], a, task.strict))), ...task.m.map((x, i) => x.a === picks[i])]
  const right = ok.filter(Boolean).length
  return { ok, key: [...task.g.map(x => x.a[0]), ...task.m.map(x => x.a)], right, total: ok.length, percent: Math.round((right / ok.length) * 100) }
}

// Brauzerga boradigan unit: to'g'ri javoblar yo'q, uzun javob uchun faqat `long` belgisi.
export function publicUnit(unit) {
  const gaps = items => items.map(({ q, a }) => (a[0].length > LONG ? { q, long: 1 } : { q }))
  const qs = items => items.map(({ q, o }) => ({ q, o }))
  return {
    ...unit,
    test: qs(unit.test),
    read: { ...unit.read, qs: qs(unit.read.qs) },
    listen: unit.listen.map(part => ({ ...part, gaps: gaps(part.gaps), qs: qs(part.qs) })),
    grammar: unit.grammar.map(part => ({ ...part, ex: part.ex.map(x => ({ ...x, items: gaps(x.items) })) })),
  }
}

// Bo'limda olish mumkin bo'lgan eng ko'p XP.
export function sectionXp(unit, section) {
  const sum = (list, f) => list.reduce((n, x) => n + f(x), 0)
  if (section === 'words') return QUIZ_SIZE * XP_EACH
  if (section === 'speaking') return SPEAKING_XP
  if (section === 'writing') return WRITING_XP
  if (section === 'reading') return unit.read.qs.length * XP_EACH
  if (section === 'test') return unit.test.length * XP_EACH
  if (section === 'listening') return sum(unit.listen, x => x.gaps.length + x.qs.length) * XP_EACH
  return sum(unit.grammar, g => sum(g.ex, x => x.items.length)) * XP_EACH
}

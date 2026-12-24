// Kimyo laboratoriyasi hisoblash mexanizmi: brauzer (3D sahna) ham, server (natijani baholash) ham shuni ishlatadi.
// Hech qanday tashqi kutubxonasiz: katalog (server/content/kimyoLab.json) — reaktivlar, reaksiya qoidalari va tajribalar.
// Miqdorlar "ulush"da: har bir quyish 1 ulush modda va (suyuqlik bo'lsa) 1 ulush hajm qo'shadi (`vol` — tomchi uchun kamroq).
// Harorat (st.T) faqat ko'rsatish uchun: baholash (replay) unga bog'liq emas.

const EPS = 1e-6
export const ROOM_T = 22
const get = (o, k) => o[k] || 0
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

export function makeState(catalog, vesselId) {
  const vessel = catalog.vessels[vesselId]
  if (!vessel) throw new Error(`unknown_vessel:${vesselId}`)
  return { vessel: vesselId, cap: vessel.cap, vol: 0, sp: {}, added: {}, gas: {}, head: {}, tests: {}, flames: {}, T: ROOM_T, heated: false, lit: false, broken: false, spilled: 0, fired: {} }
}

const isPiece = (catalog, id) => Boolean(catalog.species[id]?.piece)

// Moddani idishga qo'shadi. `into` — hali aralashmagan qism (brauzerda), aks holda to'g'ridan-to'g'ri eritmaga.
// Qaytaradi: idish to'lib, suyuqlik to'kildimi.
export function pour(catalog, st, reagentId, into = st.sp) {
  const reagent = catalog.reagents[reagentId]
  if (!reagent) throw new Error(`unknown_reagent:${reagentId}`)
  st.added[reagentId] = get(st.added, reagentId) + 1
  for (const [id, n] of Object.entries(reagent.adds)) {
    const target = isPiece(catalog, id) ? st.sp : into
    target[id] = get(target, id) + n
  }
  if (reagent.kind === 'liquid') {
    const v = reagent.vol ?? 1
    st.T = (st.T * st.vol + ROOM_T * v) / (st.vol + v)
    st.vol += v
    if (!reagent.dry) into.W = get(into, 'W') + v
  }
  return overflow(catalog, st, into === st.sp ? null : into)
}

// To'lib ketsa, eritmadagi moddalar (qattiq bo'laklardan tashqari) hajm bilan birga kamayadi.
function overflow(catalog, st, pending) {
  if (st.vol <= st.cap + EPS) return false
  const f = st.cap / st.vol
  for (const bag of [st.sp, pending]) {
    if (!bag) continue
    for (const id of Object.keys(bag)) if (!isPiece(catalog, id)) bag[id] *= f
  }
  st.spilled += st.vol - st.cap
  st.vol = st.cap
  return true
}

// Qoidalarni qo'llaydi. full=true — sekin reaksiyalar ham oxirigacha (server baholashi).
// Qaytaradi: { gas: shu qadamda chiqqan gazlar, rate: gaz chiqish tezligi (ulush/s), fired: birinchi marta ishlagan qoidalar }.
export function react(catalog, st, { dt = 0, full = false, heat = false, stir = 0 } = {}) {
  const gas = {}
  const fired = []
  const apply = (rule, ext) => {
    for (const [id, c] of Object.entries(rule.in)) st.sp[id] = Math.max(0, get(st.sp, id) - c * ext)
    for (const [id, c] of Object.entries(rule.out || {})) st.sp[id] = get(st.sp, id) + c * ext
    for (const [id, c] of Object.entries(rule.gas || {})) {
      st.gas[id] = get(st.gas, id) + c * ext
      gas[id] = get(gas, id) + c * ext
    }
    if (rule.dH) st.T += rule.dH * ext / (st.vol + 0.6)
    for (const [id, c] of Object.entries(rule.gas || {})) st.head[id] = get(st.head, id) + c * ext
    if (!st.fired[rule.id]) { st.fired[rule.id] = 1; fired.push(rule.id) }
  }
  const limit = (rule) => {
    if (rule.heat && !heat) return 0
    if (rule.cold && (heat || (dt > 0 && st.T > 58))) return 0
    if (rule.ignite && !st.lit && !(rule.ignite === 'any' && heat)) return 0
    if (rule.cat && get(st.sp, rule.cat) <= EPS) return 0
    if (rule.if && !evalCond(rule.if, { st, ph: null })) return 0
    let max = Infinity
    for (const [id, c] of Object.entries(rule.in)) max = Math.min(max, get(st.sp, id) / c)
    return max > EPS ? max : 0
  }
  // Tez (ion) reaksiyalar har doim oxirigacha, ketma-ket bir necha marta (biri ikkinchisiga modda beradi).
  const fast = () => {
    for (let round = 0; round < 12; round++) {
      let changed = false
      for (const rule of catalog.rules) {
        if (rule.k != null) continue
        const max = limit(rule)
        if (max) { apply(rule, max); changed = true }
      }
      if (!changed) break
    }
  }
  fast()
  // Sekin reaksiyalar: tezlik cheklovchi modda miqdoriga proporsional, aralashtirish va qizdirish tezlatadi.
  for (const rule of catalog.rules) {
    if (rule.k == null) continue
    const max = limit(rule)
    if (!max) continue
    const ext = full ? max : Math.min(max, rule.k * max * dt * (1 + stir * 0.5) * (heat && !rule.heat ? 1.6 : 1))
    if (ext > EPS) apply(rule, ext)
  }
  fast()
  // Yonib bo'ldi: yonadigan modda qolmagan bo'lsa olov o'chadi.
  if (st.lit && !catalog.rules.some((rule) => rule.ignite && limit(rule))) st.lit = false
  if (dt > 0) {
    const top = st.vol > EPS ? 100 : 320
    st.T += ((heat ? top + 6 : ROOM_T) - st.T) * (heat ? 0.16 : 0.06) * dt
    st.T = Math.min(top, st.T)
  }
  const produced = Object.values(gas).reduce((a, b) => a + b, 0)
  return { gas, rate: dt > 0 ? produced / dt : produced, fired }
}

// pH: ortiqcha kislota/ishqor hajmga bo'linadi; karbonat kuchsiz asos, ba'zi metall tuzlari kuchsiz kislotali.
export function phOf(st) {
  if (st.vol <= EPS) return null
  const base = get(st.sp, 'OH') + 0.6 * get(st.sp, 'CO3') + 0.25 * get(st.sp, 'NH3') + 0.06 * get(st.sp, 'HCO3') + 0.2 * get(st.sp, 'AlOH4') + 0.2 * get(st.sp, 'ZnOH4') + 0.2 * get(st.sp, 'SO3')
  const acid = get(st.sp, 'H') + 0.3 * get(st.sp, 'Fe3') + 0.15 * get(st.sp, 'Cu') + 0.1 * get(st.sp, 'Zn')
    + 2 * get(st.sp, 'SA') + get(st.sp, 'HNO3c') + 0.2 * get(st.sp, 'AcOH') + 0.2 * get(st.sp, 'Al')
  const x = (base - acid) / Math.max(st.vol, 1) * 4
  return clamp(7 + 6.3 * Math.tanh(x), 0, 14)
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')
const lerp = (a, b, k) => hex(a).map((v, i) => v + (hex(b)[i] - v) * k)
const UI_SCALE = [[1, '#e5322d'], [3, '#f39a1f'], [5, '#f2d21b'], [7, '#3fb34f'], [9, '#1e88c7'], [11, '#3b47b8'], [13, '#7b2fa8']]

// Indikatorning shu pH dagi rangi (null — rangsiz).
export function indicatorColor(kind, ph) {
  if (kind === 'php') return ph > 8.2 ? { c: '#ff2f8e', w: clamp((ph - 8.2) / 1.5, 0.15, 1) } : null
  if (kind === 'mo') return { c: ph < 3.1 ? '#e5322d' : ph < 4.4 ? '#ff8a00' : '#f2c40a', w: 1 }
  if (kind === 'lit') return { c: ph < 5 ? '#d63a3a' : ph < 8 ? '#8e44ad' : '#2f5fd6', w: 1 }
  if (kind === 'ui') {
    if (ph <= UI_SCALE[0][0]) return { c: UI_SCALE[0][1], w: 1 }
    for (let i = 1; i < UI_SCALE.length; i++) {
      const [p1, c1] = UI_SCALE[i]
      const [p0, c0] = UI_SCALE[i - 1]
      if (ph <= p1) return { c: toHex(lerp(c0, c1, (ph - p0) / (p1 - p0))), w: 1 }
    }
    return { c: UI_SCALE.at(-1)[1], w: 1 }
  }
  return null
}

// Eritma rangi: rangli ionlar, indikatorlar va loyqalantiruvchi cho'kmalar hajmga nisbatan aralashtiriladi.
export function colorOf(catalog, st, ph = phOf(st)) {
  if (st.vol <= EPS) return null
  const parts = [['#d6eaff', 0.4]]
  let strong = 0 // rangli eritma shaffof qoladi
  let cloud = 0 // cho'kma esa loyqalantiradi
  for (const [id, amount] of Object.entries(st.sp)) {
    if (amount <= EPS) continue
    const s = catalog.species[id]
    if (!s) continue
    if (s.color) { const w = s.k * amount / st.vol * 3; parts.push([s.color, w]); strong += w }
    if (s.ind && ph != null) {
      const ic = indicatorColor(s.ind, ph)
      if (ic) { const w = 3 * Math.min(1, amount) * ic.w; parts.push([ic.c, w]); strong += w }
    }
    if (s.flake) { const w = 0.35 * (s.cloud || 1) * amount / st.vol * 3; parts.push([s.flake, w]); cloud += w * 0.6 }
  }
  const total = parts.reduce((a, [, w]) => a + w, 0)
  const rgb = [0, 0, 0]
  for (const [c, w] of parts) hex(c).forEach((v, i) => { rgb[i] += v * w / total })
  return { c: toHex(rgb), o: Math.min(0.97, 0.34 + 0.4 * clamp(strong / 2.4, 0, 1) + 0.6 * clamp(cloud / 1.2, 0, 1)) }
}

// Shart tili: { added: {naoh: '>=4'} }, { sp: {Zn_s: '<0.05'} }, { gas: {H2: '>1'} }, { ph: '<6' }, { phIn: [a, b] },
// { conc: {H: '>1.3'} } (hajmga nisbatan), { test: {pop: '>=1'} }, { flame: {Li: '>=1'} }, { vol: '>0' }, { T: '>60' }, { vessel: 'probirka' },
// { mixed: true }, { calm: true }, { heated: true }, { all: [...] }, { any: [...] }, { not: {...} }.
function cmp(value, expr) {
  const m = /^(>=|<=|==|>|<)\s*(-?\d+(?:\.\d+)?)$/.exec(String(expr).trim())
  if (!m) return false
  const n = Number(m[2])
  return m[1] === '>=' ? value >= n : m[1] === '<=' ? value <= n : m[1] === '==' ? Math.abs(value - n) < EPS : m[1] === '>' ? value > n : value < n
}

export function evalCond(cond, ctx) {
  if (!cond) return true
  for (const [key, value] of Object.entries(cond)) {
    const ok = key === 'all' ? value.every((c) => evalCond(c, ctx))
      : key === 'any' ? value.some((c) => evalCond(c, ctx))
      : key === 'not' ? !evalCond(value, ctx)
      : key === 'added' ? Object.entries(value).every(([id, e]) => cmp(get(ctx.st.added, id), e))
      : key === 'sp' ? Object.entries(value).every(([id, e]) => cmp(get(ctx.st.sp, id), e))
      : key === 'gas' ? Object.entries(value).every(([id, e]) => cmp(get(ctx.st.gas, id), e))
      : key === 'head' ? Object.entries(value).every(([id, e]) => cmp(get(ctx.st.head, id), e))
      : key === 'conc' ? Object.entries(value).every(([id, e]) => cmp(get(ctx.st.sp, id) / Math.max(ctx.st.vol, 0.5), e))
      : key === 'test' ? Object.entries(value).every(([id, e]) => cmp(get(ctx.st.tests, id), e))
      : key === 'flame' ? Object.entries(value).every(([id, e]) => cmp(get(ctx.st.flames, id), e))
      : key === 'vol' ? cmp(ctx.st.vol, value)
      : key === 'T' ? cmp(ctx.st.T, value)
      : key === 'vessel' ? ctx.st.vessel === value
      : key === 'ph' ? ctx.ph != null && cmp(ctx.ph, value)
      : key === 'phIn' ? ctx.ph != null && ctx.ph >= value[0] && ctx.ph <= value[1]
      : key === 'mixed' ? Boolean(ctx.mixed) === value
      : key === 'calm' ? Boolean(ctx.calm) === value
      : key === 'heating' ? Boolean(ctx.st.heating) === value
      : key === 'heated' ? Boolean(ctx.st.heated) === value
      : false
    if (!ok) return false
  }
  return true
}

// Yonayotgan cho'p idish og'ziga tutilganda nima bo'ladi: vodorod "pop" etadi, kislorodda cho'p ravshan yonadi,
// karbonat angidrid (yoki boshqa yonmaydigan gaz) uni o'chiradi. Yonuvchi modda bo'lsa — yonib ketadi.
export function sparkTest(catalog, st) {
  const h = st.head
  st.lit = true
  const burns = catalog.rules.some((r) => r.ignite && Object.entries(r.in).every(([id]) => get(st.sp, id) > EPS) && (!r.if || evalCond(r.if, { st, ph: null })))
  if (!burns) st.lit = false
  const kind = burns ? 'ignite' : get(h, 'H2') > 0.2 ? 'pop' : get(h, 'O2') > 0.25 ? 'relight'
    : get(h, 'CO2') + get(h, 'SO2') + get(h, 'N2') > 0.25 ? 'out' : 'burn'
  const power = kind === 'pop' ? Math.min(1, h.H2 / 3) : 0
  if (kind === 'pop') h.H2 = 0
  st.tests[kind] = get(st.tests, kind) + 1
  return { kind, power }
}

// Alanga sinovi: natriy boshqa ranglarni to'sib qo'yadi, shuning uchun birinchi tekshiriladi.
const FLAME_IONS = ['Na', 'Li', 'Sr', 'Ba', 'Cu', 'Ca', 'K']
export function flameTest(st, sp = st.sp) {
  const ion = FLAME_IONS.find((id) => get(sp, id) > 0.05) || null
  if (ion) st.flames[ion] = get(st.flames, ion) + 1
  return ion
}

// Xavfli harakat (quyishdan OLDIN tekshiriladi): birinchi mos kelgan qoida yoki null. `pending` — hali aralashmagan qism.
export function hazardOf(catalog, st, action, pending = null) {
  const sp = { ...st.sp }
  for (const [id, n] of Object.entries(pending || {})) sp[id] = get(sp, id) + n
  const reagent = catalog.reagents[action.r]
  const ctx = { st: { ...st, sp }, ph: null }
  return (catalog.hazards || []).find((h) => h.on === action.type
    && (!h.r || (h.r === 'aq' ? reagent?.kind === 'liquid' && !reagent.dry : h.r.includes(action.r)))
    && evalCond(h.when, ctx)) || null
}

export const MAX_ACTIONS = 200

// Harakatlar ro'yxatini (quyish, qizdirish) noldan qayta o'ynaydi. Har harakatdan keyin eritma to'liq aralashgan va
// reaksiyalar tugagan deb olinadi — brauzer qanday ko'rsatgan bo'lishidan qat'i nazar natija bir xil chiqadi.
export function replay(catalog, experiment, actions) {
  const st = makeState(catalog, experiment?.vessel || 'kolba')
  const mistakes = []
  const allowed = experiment ? new Set(experiment.reagents) : null
  const ctx = () => ({ st, ph: phOf(st), mixed: true, calm: true })
  for (const action of actions.slice(0, MAX_ACTIONS)) {
    if (st.broken) break
    if (action.r && (!catalog.reagents[action.r] || (allowed && !allowed.has(action.r)))) continue
    const hazard = hazardOf(catalog, st, action)
    if (hazard) {
      if (!mistakes.includes(hazard.id)) mistakes.push(hazard.id)
      if (hazard.shatter) { st.broken = true; break }
    }
    if (action.type === 'pour') {
      if (!action.r) continue
      if (pour(catalog, st, action.r) && !mistakes.includes('spill')) mistakes.push('spill')
      react(catalog, st, { full: true })
    } else if (action.type === 'heat') {
      if (!catalog.vessels[st.vessel].heatable) continue
      st.heated = true
      react(catalog, st, { full: true, heat: true })
    } else if (action.type === 'spark') {
      sparkTest(catalog, st)
      react(catalog, st, { full: true })
    } else if (action.type === 'flame') {
      flameTest(st, action.r ? catalog.reagents[action.r].adds : st.sp)
    } else continue
    for (const m of experiment?.mistakes || []) {
      if (!mistakes.includes(m.key) && evalCond(m.when, ctx())) mistakes.push(m.key)
    }
  }
  const completed = Boolean(experiment) && !st.broken && evalCond(experiment.goal, ctx())
  return { mistakes, completed, stars: completed ? 3 - Math.min(2, mistakes.length) : 0, state: st }
}

export function mistakeText(catalog, experiment, key) {
  return experiment?.mistakes?.find((m) => m.key === key)?.t || catalog.hazards?.find((h) => h.id === key)?.t || catalog.generic?.[key] || key
}

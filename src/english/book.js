// Ingliz tili kitobining bir bo'limini chizadi (kartalar, mashqlar, audio, yozma ish, test). React faqat qobiq: EnglishUnitPage.jsx.
// Barcha matn serverdagi kitobdan keladi va esc() orqali qo'yiladi; o'quvchi yozgan matn faqat textContent/value bilan chiqadi.
import { ENGLISH_PASS as PASS, isEnglishOnly } from './levels'

/**
 * mountSection(root, { level, unit, section, state, save, gradeTest, checkWriting, nextUnit, map }) → tozalash funksiyasi.
 * state — shu unit progressi (o'zgartiriladigan nusxa), save(state) — saqlash; gradeTest(javoblar) → { key, xpAwarded }; map — faqat A1 1-unit; photo — matn ustidagi surat izohi (src/data/english/photos.json).
 */
export function mountSection(root, { level: L, unit: u, section, state: st, save: store, gradeTest, checkWriting, nextUnit, map, photo }) {
  const $ = (s, r = root) => r.querySelector(s),
    $$ = (s, r = root) => [...r.querySelectorAll(s)]
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
  const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
  const EN = isEnglishOnly(L),
    T = (uz, en) => (EN ? en : uz)
  const save = () => store(st),
    player = new Audio(),
    stops = []
  let dead = false,
    timer,
    abc
  const norm = s =>
    s
      .toLowerCase()
      .replace(/[‘’`´ʻʼ]/g, "'")
      .replace(/[?!]|[.,](?!\d)/g, '')
      .replace(/(\d),(?=\d{3})/g, '$1')
      .replace(/(\d)[:](?=\d\d)/g, '$1.')
      .replace(/\s+/g, ' ')
      .trim()
  // Katta harf mashqida registr va nuqta ham tekshiriladi
  const same = (v, a, strict) =>
    strict
      ? v
          .trim()
          .replace(/[‘’`´ʻʼ]/g, "'")
          .replace(/\s+/g, ' ') === a.replace(/’/g, "'")
      : norm(v) === norm(a)
  const md = L => {
    let h = '',
      i = 0
    while (i < L.length) {
      if (L[i][0] === '|') {
        const r = []
        while (i < L.length && L[i][0] === '|') r.push(L[i++])
        const c = r
          .filter(x => !/^\|\s*-/.test(x))
          .map(x =>
            x
              .slice(1, -1)
              .split('|')
              .map(y => rich(y.trim())),
          )
        const hd = c[0].some(Boolean)
        h +=
          '<div class="scroll"><table>' +
          (hd ? '<tr>' + c[0].map(x => `<th>${x}</th>`).join('') + '</tr>' : '') +
          c
            .slice(1)
            .map(r => '<tr>' + r.map(x => `<td>${x}</td>`).join('') + '</tr>')
            .join('') +
          '</table></div>'
      } else if (L[i].startsWith('- ')) {
        h += '<ul>'
        while (i < L.length && L[i].startsWith('- ')) h += `<li>${rich(L[i++].slice(2))}</li>`
        h += '</ul>'
      } else h += `<p>${rich(L[i++])}</p>`
    }
    return `<div class="md">${h}</div>`
  }
  const gaps = (items, id) =>
    items
      .map((x, i) => {
        const long = x.a[0].length > 14,
          inp = `<input id="${id}-${i}" class="${long ? 'long' : ''}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${esc(x.q)}">`
        return `<div class="row" data-g="${i}">${
          x.q.includes('___')
            ? esc(x.q)
                .split('___')
                .map(s => `<span>${s}</span>`)
                .join(inp)
            : `<span>${esc(x.q)}</span>${inp}`
        }<span class="fix"></span></div>`
      })
      .join('')
  const mcs = (items, id) =>
    items
      .map(
        (x, i) =>
          `<div class="q" data-m="${i}"><p>${i + 1}. ${esc(x.q)}</p><div class="ops">${x.o.map((o, j) => `<button type="button" id="${id}-${i}-${j}" aria-pressed="false">${esc(o)}</button>`).join('')}</div></div>`,
      )
      .join('')
  const EX = []
  const ex = (title, g, m, id, opt = {}) => {
    EX.push({ id, g, m, ...opt })
    return `<div class="ex" id="${id}">${title ? `<h4>${esc(title)}</h4>` : ''}${g.length ? gaps(g, id) : ''}${m.length ? mcs(m, id) : ''}<div class="act"><button class="btn" data-check>${T('Tekshirish', 'Check')}</button><button class="btn alt" data-again>${T('Qaytadan', 'Try again')}</button><span class="res" role="status"></span></div></div>`
  }
  function bind() {
    for (const e of EX) {
      const el = $('#' + e.id)
      if (!el) continue
      $$('.q', el).forEach(q =>
        $$('button', q).forEach(
          b =>
            (b.onclick = () => {
              if (el.dataset.ok) return
              $$('button', q).forEach(x => x.setAttribute('aria-pressed', x === b))
            }),
        ),
      )
      $('[data-check]', el).onclick = async () => {
        if (el.dataset.ok) return
        let ok = 0,
          n = 0,
          empty = 0
        e.g.forEach((x, i) => {
          if (!$(`#${e.id}-${i}`).value.trim()) empty++
        })
        $$('.q', el).forEach(q => {
          if (!$('[aria-pressed=true]', q)) empty++
        })
        if (empty) {
          $('.res', el).textContent = T(`Avval hammasiga javob bering: ${empty} ta qoldi.`, `Answer every question first: ${empty} left.`)
          return
        }
        if (e.server) {
          const btn = $('[data-check]', el)
          btn.disabled = true
          $('.res', el).textContent = T('Tekshirilmoqda…', 'Checking…')
          try {
            const { key, xpAwarded } = await e.server($$('.q', el).map(q => $$('button', q).findIndex(b => b.getAttribute('aria-pressed') === 'true')))
            if (dead) return
            e.m.forEach((x, i) => {
              x.a = key[i]
            })
            e.xp = xpAwarded
          } catch {
            if (!dead)
              $('.res', el).textContent = T('Natija saqlanmadi. Internetni tekshirib, qayta bosing.', 'The result was not saved. Check your connection and try again.')
            return
          } finally {
            btn.disabled = false
          }
        }
        e.g.forEach((x, i) => {
          n++
          const inp = $(`#${e.id}-${i}`),
            y = x.a.some(a => same(inp.value, a, e.strict))
          inp.className = (inp.classList.contains('long') ? 'long ' : '') + (y ? 'y' : 'n')
          inp.readOnly = true
          if (y) ok++
          else inp.closest('.row').querySelector('.fix').textContent = '→ ' + x.a[0]
        })
        e.m.forEach((x, i) => {
          n++
          const q = $(`[data-m="${i}"]`, el)
          $$('button', q).forEach((b, j) => {
            const p = b.getAttribute('aria-pressed') === 'true'
            if (p && j === x.a) ok++
            if (p && j !== x.a) b.classList.add('n')
            if (j === x.a) b.classList.add('y')
          })
        })
        el.dataset.ok = 1
        const pc = Math.round((ok / n) * 100)
        $('.res', el).textContent = T(`${n} tadan ${ok} ta to‘g‘ri (${pc}%)`, `${ok} out of ${n} correct (${pc}%)`)
        if (e.xp) $('.res', el).textContent += ` +${e.xp} XP`
        e.onDone?.(pc, ok, n)
        $$('.script')
          .filter(s => s.dataset.for === e.id)
          .forEach(s => (s.hidden = false))
      }
      $('[data-again]', el).onclick = () => {
        delete el.dataset.ok
        $$('input', el).forEach(i => {
          i.value = ''
          i.readOnly = false
          i.classList.remove('y', 'n')
        })
        $$('.fix', el).forEach(f => (f.textContent = ''))
        $$('.ops button', el).forEach(b => {
          b.className = ''
          b.setAttribute('aria-pressed', 'false')
        })
        $('.res', el).textContent = ''
      }
    }
  }
  const mark = (n, s) => {
    st.done[s] = 1
    save()
  }
  const au = f => `<audio controls preload="none" src="/english/audio/${L}-${f}.mp3"></audio>`
  async function say(n, i) {
    const [a, d] = u.times[i],
      f = `/english/audio/${L}-u${n}-w.mp3`
    clearTimeout(timer)
    if (!player.src.endsWith(f)) {
      player.src = f
      await new Promise(r => {
        player.onloadedmetadata = r
        player.onerror = r
        player.load()
      })
    }
    if (dead) return
    player.currentTime = a
    player.play().catch(() => {})
    timer = setTimeout(() => player.pause(), (d + 0.15) * 1000)
  }
  const V = {}
  V.words = u => {
    const all = []
    u.vocab.forEach(g => g.w.forEach(w => all.push({ w, i: all.length, g: g.t })))
    let extra = ''
    if (L === 'a1' && u.n === 1)
      extra = `<section><h2>Alifbo</h2><p>Sariq harflar unli. Harfni bosing: nomini va misol so‘zni eshitasiz.</p><p id="lw" role="status" style="font-size:22px;font-weight:700;min-height:1.6em"></p><div class="abc">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => `<button data-l="${c}" class="${'AEIOU'.includes(c) ? 'v' : ''}">${c}${c.toLowerCase()}</button>`).join('')}</div></section><section class="map"><h2>Davlatlar xaritada</h2><p id="cn">Davlatni tanlang.</p><div class="chips">${Object.keys(
        map.c,
      )
        .map(c => `<button data-c="${c}" aria-pressed="false">${c}</button>`)
        .join('')}</div><svg viewBox="0 0 1000 500" role="img" aria-label="Dunyo xaritasi"><path d="${map.rest}"/>${Object.entries(map.c)
        .map(([c, x]) => `<path class="c" data-p="${c}" d="${x.d}"/>`)
        .join(
          '',
        )}<circle id="pin" r="13" fill="none" stroke="#ff8a66" stroke-width="5" visibility="hidden"/></svg></section><section><h2>Mashhur joylar</h2><div class="photos">${[
        ['uzbekistan', 'The Registan, Uzbekistan'],
        ['italy', 'The Colosseum, Italy'],
        ['korea', 'Gyeongbokgung Palace, South Korea'],
        ['thailand', 'The Grand Palace, Thailand'],
        ['kenya', 'The Chyulu Hills, Kenya'],
        ['turkey', 'Istanbul, Turkey'],
      ]
        .map(([f, c]) => `<figure><img src="/english/img/${f}.jpg" alt="${c}" loading="lazy"><figcaption>${c}</figcaption></figure>`)
        .join('')}</div></section>`
    if (L === 'a1' && u.n === 3)
      extra = `<section><h2>What time is it?</h2><p>Soatga qarang va to‘g‘ri javobni tanlang.</p><div class="clock"><svg id="ck" viewBox="-100 -100 200 200" role="img" aria-label="Soat"></svg><div><div class="ops" id="co"></div><p id="cr" role="status" style="margin-top:12px"></p><button class="btn alt" id="cx">Boshqa soat</button></div></div></section>`
    return [
      `<section><h2>${T(`So‘zlar: ${all.length} ta`, `${all.length} words`)}</h2><div class="chips" id="gs"><button data-g="">${T('Hammasi', 'All')}</button>${u.vocab.map(g => `<button data-g="${esc(g.t)}">${esc(g.t)}</button>`).join('')}</div><div class="fc"><div><button class="flip" id="fl"></button><div class="act"><button class="btn alt" id="fs">${T('Eshitish', 'Listen')}</button><button class="btn alt" id="fn">${T('Yana takrorlash', 'Again')}</button><button class="btn" id="fk">${T('Bilaman', 'I know it')}</button></div><p id="fp" style="margin-top:10px"></p></div><div class="wl" id="wl"></div></div></section>${extra}`,
      () => {
        let group = u.vocab[0].t,
          deck = [],
          back = false,
          ic = {}
        fetch(`/english/ic/${L}-${u.n}.json`)
          .then(r => r.json())
          .then(j => {
            ic = j
            if (!dead && !back) draw()
          })
          .catch(() => {})
        const kn = st.known,
          list = () => all.filter(x => !group || x.g === group)
        const start = () => {
          const l = list(),
            un = l.filter(x => !kn[x.w[0]])
          deck = (un.length ? un : l).slice()
          back = false
          draw()
        }
        const draw = () => {
          const x = deck[0],
            l = list(),
            f = $('#fl')
          f.className = 'flip' + (back ? ' b' : ' t' + (x.i % 6 === 2 ? 5 : x.i % 6))
          f.innerHTML = back
            ? `<strong class="${EN ? 'd' : ''}">${esc(x.w[1])}</strong><em>${esc(x.w[2])}</em><small>${esc(x.w[0])}</small>`
            : `${ic[x.w[3]] ? `<img src="${ic[x.w[3]]}" alt="">` : ''}<strong>${esc(x.w[0])}</strong><small>${T('Tarjimasi uchun bosing', 'Tap to see the meaning')}</small>`
          $('#fp').textContent = T(
            `Bilgan so‘zlaringiz: ${l.length} tadan ${l.filter(y => kn[y.w[0]]).length} ta`,
            `You know ${l.filter(y => kn[y.w[0]]).length} of ${l.length}`,
          )
          $$('#gs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === group))
          $('#wl').innerHTML = l
            .map(
              y =>
                `<div><button data-i="${y.i}" aria-label="${T('Eshitish', 'Listen')}: ${esc(y.w[0])}">▶</button><b class="${kn[y.w[0]] ? 'k' : ''}">${esc(y.w[0])}</b><span>${esc(y.w[1])}</span></div>`,
            )
            .join('')
        }
        $('#gs').onclick = e => {
          const b = e.target.closest('button')
          if (b) {
            group = b.dataset.g
            start()
          }
        }
        $('#fl').onclick = () => {
          back = !back
          draw()
          if (back) say(u.n, deck[0].i)
        }
        $('#fs').onclick = () => say(u.n, deck[0].i)
        const next = k => {
          const x = deck.shift()
          if (k) {
            kn[x.w[0]] = 1
            if (all.filter(y => kn[y.w[0]]).length >= all.length * 0.8) mark(u.n, 'words')
          } else {
            delete kn[x.w[0]]
            deck.splice(Math.min(4, deck.length), 0, x)
          }
          save()
          back = false
          if (!deck.length) start()
          else draw()
        }
        $('#fk').onclick = () => next(1)
        $('#fn').onclick = () => next(0)
        $('#wl').onclick = e => {
          const b = e.target.closest('button')
          if (b) say(u.n, +b.dataset.i)
        }
        start()
        if (L === 'a1' && u.n === 1) {
          const ab = new Audio('/english/audio/abc.mp3')
          let t
          stops.push(() => {
            clearTimeout(t)
            ab.pause()
          })
          $('.abc').onclick = async e => {
            const b = e.target.closest('button')
            if (!b) return
            const W = 'apple book cat dog egg fish girl hat ice jacket key lamp map name orange pen queen red sun tea umbrella video water box yellow zero'.split(' ')
            $('#lw').textContent = `${b.dataset.l}, as in ${W[b.dataset.l.charCodeAt(0) - 65]}`
            abc ??= await fetch('/english/abc.json').then(r => r.json())
            const [a, d] = abc[b.dataset.l.charCodeAt(0) - 65]
            clearTimeout(t)
            ab.currentTime = a
            ab.play().catch(() => {})
            t = setTimeout(() => ab.pause(), (d + 0.12) * 1000)
          }
          $('.map .chips').onclick = e => {
            const c = e.target.dataset.c
            if (!c) return
            $$('.map .chips button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c))
            $$('.map path.c').forEach(p => p.classList.toggle('on', p.dataset.p === c))
            const [x, y] = map.c[c].p,
              p = $('#pin')
            p.setAttribute('cx', x)
            p.setAttribute('cy', y)
            p.setAttribute('visibility', 'visible')
            const w = all.find(z => z.w[0] === c)
            $('#cn').innerHTML = `<b>${c}</b>: ${esc(w.w[1])}. ${esc(w.w[2])}`
            say(1, w.i)
          }
        }
        if (L === 'a1' && u.n === 3) {
          const H = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'],
            M = {
              0: '',
              5: 'five past',
              10: 'ten past',
              15: 'quarter past',
              20: 'twenty past',
              25: 'twenty-five past',
              30: 'half past',
              35: 'twenty-five to',
              40: 'twenty to',
              45: 'quarter to',
              50: 'ten to',
              55: 'five to',
            }
          const txt = (h, m) => (m ? `${M[m]} ${H[(h + (m > 30)) % 12]}` : `${H[h % 12]} o’clock`),
            rnd = () => [Math.floor(Math.random() * 12), 5 * Math.floor(Math.random() * 12)]
          const go = () => {
            const [h, m] = rnd(),
              a = txt(h, m),
              o = new Set([a])
            if (m && m !== 30) o.add(txt(h, 60 - m))
            o.add(txt(h + 1, m))
            while (o.size < 3) o.add(txt(...rnd()))
            const list = [...o].sort(() => Math.random() - 0.5)
            let s = '<circle r="94" fill="var(--card)" stroke="#0c7a55" stroke-width="8"/>'
            for (let i = 1; i < 13; i++) {
              const r = (i * Math.PI) / 6
              s += `<text x="${(74 * Math.sin(r)).toFixed(1)}" y="${(-74 * Math.cos(r) + 6).toFixed(1)}" text-anchor="middle" font-size="17" font-weight="700" fill="currentColor">${i}</text>`
            }
            s += `<line y2="-42" stroke="currentColor" stroke-width="8" stroke-linecap="round" transform="rotate(${h * 30 + m / 2})"/><line y2="-62" stroke="#0c7a55" stroke-width="5" stroke-linecap="round" transform="rotate(${m * 6})"/><circle r="6" fill="currentColor"/>`
            $('#ck').innerHTML = s
            $('#cr').textContent = ''
            $('#co').innerHTML = list.map(x => `<button>${x}</button>`).join('')
            $('#co').onclick = e => {
              const b = e.target.closest('button')
              if (!b) return
              const y = b.textContent === a
              b.className = y ? 'y' : 'n'
              $('#cr').textContent = y ? 'To‘g‘ri!' : 'Yana bir o‘ylab ko‘ring.'
            }
          }
          $('#cx').onclick = go
          go()
        }
      },
    ]
  }
  V.grammar = u => {
    const ids = []
    const h = u.grammar
      .map(
        (g, i) =>
          `<section><h2>${esc(g.title)}</h2>${md(g.md)}${g.ex
            .map((x, j) => {
              const id = `g${u.n}-${i}-${j}`
              ids.push(id)
              return ex(x.t, x.items, [], id, {
                strict: /Katta harf/.test(x.t),
                onDone: () => {
                  ;(st.g ??= {})[id] = 1
                  save()
                  if (ids.every(k => st.g[k])) mark(u.n, 'grammar')
                },
              })
            })
            .join('')}</section>`,
      )
      .join('')
    return [h]
  }
  V.speaking = u => [
    `<section><h2>${esc(u.pron.title)}</h2><p style="color:var(--mut)">${T('Talaffuz', 'Pronunciation')}</p>${md(u.pron.md)}</section><section><h2>${esc(u.dialog.title)}</h2><p>${T('Tinglang, keyin har gapni ovoz chiqarib takrorlang. So‘ng B rolini o‘zingiz ayting.', 'Listen, then repeat each line aloud. After that, play the role of B yourself.')}</p>${au(`u${u.n}-s`)}<div class="dlg">${u.dialog.lines.map(l => `<p><b>${l[0]}</b><span>${esc(l[1])}</span></p>`).join('')}</div></section><section><h2>${T('Endi siz gapiring', 'Now you speak')}</h2><div class="ex">${u.tasks.map((t, i) => `<div class="row"><label style="display:flex;gap:12px;align-items:start;padding:6px 0"><input type="checkbox" id="k${u.n}-${i}" style="width:24px;height:24px;min-height:0;flex:none"><span>${esc(t)}</span></label></div>`).join('')}</div></section>`,
    () => {
      const c = $$('.ex input[type=checkbox]'),
        k = (st.sp ??= {})
      c.forEach((x, i) => {
        x.checked = !!k[i]
        x.onchange = () => {
          k[i] = x.checked
          save()
          if (c.every(y => y.checked)) mark(u.n, 'speaking')
        }
      })
    },
  ]
  V.writing = u => {
    const w = u.write,
      [lo, hi] = w.task
        .match(/(\d+)–(\d+) (?:so|words)/)
        .slice(1)
        .map(Number)
    return [
      `<section><h2>${esc(w.title)}</h2><p>${esc(w.task)}</p><div class="two"><div><h3>${T('Namuna', 'Example')}</h3><div class="mail">${w.model.map(p => `<p>${esc(p)}</p>`).join('')}</div></div><div><h3>${T('Yozishdan oldin eslang', 'Remember')}</h3><div class="md"><ul>${w.check.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div></div></div></section><section><h2>${T('Endi siz yozing', 'Now you write')}</h2><label for="ml" id="wc"></label><textarea id="ml" spellcheck="false" placeholder="${T('Shu yerga yozing', 'Write here')}"></textarea><div class="act"><button class="btn" id="mc">${T('Tekshirish', 'Check my writing')}</button><span class="res" id="ms" role="status"></span></div><div class="fb" id="mf" hidden></div></section>`,
      () => {
        const t = $('#ml'),
          n = () => (t.value.match(/[A-Za-z0-9’']+/g) || []).length,
          c = () => ($('#wc').textContent = T(`${n()} so‘z (kerak: ${lo}–${hi})`, `${n()} words (you need ${lo}–${hi})`))
        t.value = st.text || ''
        c()
        t.oninput = () => {
          st.text = t.value
          save()
          c()
        }
        $('#mc').onclick = async () => {
          const v = t.value.trim(),
            k = n(),
            f = $('#mf'),
            r = []
          if (k < 8) {
            $('#ms').textContent = T('Avval matningizni yozing.', 'Write your text first.')
            return
          }
          r.push(
            k < lo
              ? T(`Qisqa: ${k} so‘z. Kamida ${lo} so‘z kerak.`, `Too short: ${k} words. Write at least ${lo}.`)
              : k > hi * 1.4
                ? T(`Uzunroq: ${k} so‘z. ${hi} so‘z atrofida yozing.`, `Quite long: ${k} words. Try to write about ${hi}.`)
                : T(`Hajmi yaxshi: ${k} so‘z.`, `Good length: ${k} words.`),
          )
          if (u.mail) {
            r.push(/^(hi|hello|dear)\b/i.test(v) ? T('Salomlashish bor.', 'You have a greeting.') : T('Boshida Hi yoki Hello yozing.', 'Start with a greeting.'))
            r.push(
              /(bye|love|wishes|see you|best|regards)[^\n]*[\n,]/i.test(v.slice(-90) + '\n')
                ? T('Xayrlashish bor.', 'You have a good ending.')
                : T('Oxirida Bye yoki Best wishes va ismingizni yozing.', 'Finish with Best wishes or Kind regards and your name.'),
            )
            if (!EN && !/\?/.test(v)) r.push('Savol ham bering.')
          }
          if (/(^|\s)i(?=['’\s])/.test(v)) r.push(T('I (men) doim katta harf bilan yoziladi.', 'Always write I with a capital letter.'))
          f.hidden = false
          f.textContent = r.join('\n')
          if (k >= lo) mark(u.n, 'writing')
          $('#mc').disabled = true
          $('#ms').textContent = T('AI tekshiryapti…', 'The AI is reading your text…')
          try {
            const a = await checkWriting(v)
            if (dead) return
            f.textContent = r.join('\n') + '\n\n' + a
            $('#ms').textContent = ''
          } catch (e) {
            if (dead) return
            $('#ms').textContent =
              e.message === 'writing_limit'
                ? T('Bugungi AI tekshiruvlari tugadi. Ertaga yana tekshirishingiz mumkin.', 'You have used all your AI checks for today. Come back tomorrow.')
                : T(
                    'AI javob bermadi. Asosiy tekshiruv pastda. Birozdan keyin qayta urining.',
                    'The AI did not answer. See the basic check below and try again in a moment.',
                  )
          }
          $('#mc').disabled = false
        }
      },
    ]
  }
  V.reading = u => [
    `<section>${photo ? `<figure class="shot"><img src="/english/photo/${L}-${u.n}.webp" alt="${esc(photo)}" width="1200" height="675"><figcaption>${esc(photo)}</figcaption></figure>` : ''}<h2>${esc(u.read.title)}</h2><p>${T('Avval matnni bir marta to‘liq o‘qing, keyin savollarga javob bering.', 'Read the whole text once. Then answer the questions.')}</p><div style="font-size:18.5px">${u.read.text.map(p => `<p>${esc(p)}</p>`).join('')}</div>${ex(T('Savollar', 'Questions'), [], u.read.qs, `r${u.n}`, { onDone: () => mark(u.n, 'reading') })}</section>`,
  ]
  V.listening = u => [
    u.listen
      .map((l, i) => {
        const id = `l${u.n}-${i}`
        return `<section><h2>${esc(l.title)}</h2><p>${T('Avval savollarni o‘qing. Audioni ikki marta tinglang.', 'Read the questions first. Then listen twice.')}</p>${au(`u${u.n}-l${i + 1}`)}${ex(
          '',
          l.gaps,
          l.qs,
          id,
          {
            onDone: () => {
              ;(st.l ??= {})[i] = 1
              save()
              if (u.listen.every((_, j) => st.l[j])) mark(u.n, 'listening')
            },
          },
        )}<div class="script dlg" data-for="${id}" hidden><h3 style="margin-top:22px">${T('Audio matni', 'Audio script')}</h3>${l.lines.map(x => `<p><b>–</b><span>${esc(x[1])}</span></p>`).join('')}</div></section>`
      })
      .join(''),
  ]
  V.test = u => [
    `<section><h2>Unit ${u.n}: test</h2><p>${T(`${u.test.length} ta savol. O‘tish uchun kamida ${PASS}% kerak.`, `${u.test.length} questions. You need at least ${PASS}% to pass.`)}</p><div id="tr"></div>${ex(
      '',
      [],
      u.test,
      `t${u.n}`,
      {
        server: gradeTest,
        onDone: p => {
          const s = st
          s.test = Math.max(s.test || 0, p)
          save()
          if (s.test >= PASS) mark(u.n, 'test')
          show(p)
        },
      },
    )}</section>`,
    () => {
      if (st.test) show(st.test, 1)
    },
  ]
  const show = (p, old) => {
    $('#tr').innerHTML =
      `<div class="big">${p}%</div><p>${old ? T('Eng yaxshi natijangiz. ', 'Your best result. ') : ''}${p >= PASS ? T('Test topshirildi. ', 'You passed. ') + (nextUnit ? `<button type="button" class="lnk" data-next>${T('Keyingi unitga o‘tish', 'Go to the next unit')}</button>` : T('Bu kitobni tugatdingiz!', 'You have finished this book!')) : T('Hali o‘tmadi. Xato qilgan mavzuni Grammar bo‘limida qaytaring va testni qayta topshiring.', 'Not yet. Look at the grammar again and take the test one more time.')}</p>`
    if (nextUnit && $('[data-next]')) $('[data-next]').onclick = nextUnit
    if (!old) $('#tr').scrollIntoView({ block: 'center' })
  }

  const [html, ready] = V[section](u)
  root.innerHTML = html
  bind()
  ready?.()
  return () => {
    dead = true
    clearTimeout(timer)
    player.pause()
    stops.forEach(stop => stop())
    root.innerHTML = ''
  }
}

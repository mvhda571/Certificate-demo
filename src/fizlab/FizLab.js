// Fizika 3D laboratoriyasi qobig'i: sarlavha, sahna, panel, topshiriqlar. Rejimlar: circuit, exp, device.
import { createStage, esc, fmt } from './kit';
import { mountCircuit } from './circuitLab';
import { mountExp } from './expLab';
import { mountDevice } from './deviceLab';

const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const HELP = {
  circuit: 'Klemmani bosing, keyin ikkinchisini bosing (yoki sudrab boring): sim ulanadi. Kalitni bosib yoping. Asbobni sudrab suring, bo‘sh joydan ushlab sahnani aylantiring.',
  exp: 'Paneldagi qiymatlarni o‘zgartiring va sahnani kuzating. Barmoq bilan aylantiring, ikki barmoq bilan kattalashtiring.',
  device: '“Ichini ochish” surgichini suring. Qismni bossangiz, u nima ish qilishi chiqadi. Nosozlikni tanlasangiz, tuzatish ketma-ketligi ko‘rsatiladi.',
};
const TEMPLATE = `<section class="lab" data-el="lab">
  <div class="lab-head">
    <button class="btn" data-el="back">${ic('<path d="M15 18l-6-6 6-6"/>')}Mavzular</button>
    <div class="t"><b data-el="title"></b><small data-el="grade"></small></div>
    <div class="lab-tools"><button class="btn pri" data-el="taskBtn">Topshiriq</button>
      <button class="icb on" data-el="panelBtn" title="Panel" aria-label="Panelni ko'rsatish yoki yashirish">${ic('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/>')}</button>
      <button class="icb" data-el="fsBtn" title="To'liq ekran" aria-label="To'liq ekran">${ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button></div>
  </div>
  <div class="warnbar" data-el="warn" hidden></div>
  <div class="lab-body">
    <div class="stage" data-el="stage">
      <div class="labels" data-el="labels"></div>
      <div class="stage-tools">
        <button class="icb on" data-el="lblBtn" title="Yozuvlar" aria-label="Yozuvlar">${ic('<path d="M4 5h16v10H9l-5 4z"/>')}</button>
        <button class="icb" data-el="sndBtn" title="Tovush" aria-label="Tovushni o'chirish yoki yoqish">${ic('<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6"/>')}</button>
        <button class="icb" data-el="resetBtn" title="Ko'rinishni tiklash" aria-label="Ko'rinishni tiklash">${ic('<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>')}</button>
      </div>
      <div class="tl"><div class="task card" data-el="task" hidden></div><div class="guide" data-el="guide" hidden></div></div>
      <div class="hud" data-el="hud"></div>
      <div class="info" data-el="info" hidden role="status"></div>
      <div class="toast" data-el="toast" role="status"></div>
    </div>
    <aside class="panel"><div class="mode" data-el="panel"></div>
      <div class="card"><h3>Nazariya</h3><p class="small" data-el="about"></p><p class="formula" data-el="formula"></p></div>
      <div class="card"><h3>Qanday ishlatiladi</h3><p class="small" data-el="help"></p></div></aside>
  </div></section>`;

export function mountFizLab(root, opts) {
  const { topic } = opts;
  root.classList.add('bl', 'fl'); root.innerHTML = TEMPLATE;
  const $ = (n) => root.querySelector(`[data-el="${n}"]`), listeners = [];
  const on = (t, ev, fn, cap) => { t.addEventListener(ev, fn, cap); listeners.push([t, ev, fn, cap]); };
  $('title').textContent = topic.title; $('grade').textContent = `${topic.gradeLabel} · ${topic.group}`;
  $('about').textContent = topic.about; $('formula').textContent = topic.formula || ''; $('formula').hidden = !topic.formula; $('help').textContent = HELP[topic.type];
  if (topic.warn) { $('warn').hidden = false; $('warn').textContent = topic.warn; }
  $('taskBtn').hidden = !topic.tasks.length;
  $('back').onclick = () => opts.onBack?.();

  const S = createStage($('stage'), $('labels'));
  let T = null, toastT = 0, mode = null, raf = 0, last = performance.now(), nativeFs = false;
  const ui = {
    hud: $('hud'),
    toast(msg, bad) { const t = $('toast'); t.textContent = msg; t.classList.toggle('badt', Boolean(bad)); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1900); },
    info(title, html, cls = '') { const el = $('info'); el.hidden = !title; el.className = `info ${cls}`; if (title) el.innerHTML = `<button class="x" data-act="closeinfo" aria-label="Yopish">✕</button><b>${esc(title)}</b>${html}`; },
    guide(g) { const el = $('guide'); el.hidden = !g; if (g) el.innerHTML = `${g.n ? `<span class="n">${g.i}/${g.n}</span>` : ''}<span>${esc(g.text)}</span>`; },
  };
  const ctx = {
    S, topic, ui, on, panel: $('panel'), taskActive: () => Boolean(T && !T.done), current: () => (T && !T.done ? topic.tasks[T.i] : null), submit,
    onBoom(e) { const q = ctx.current(); if (q?.t === 'build' && !(q.goal === 'himoya' && e.type === 'melt')) { T.log.push({ i: T.i, a: 'boom' }); T.mistakes++; renderTask({ msg: 'Xato ulandi. Sababini pastda o‘qing, asbobni almashtiring va simlarni tuzating.' }); } },
  };
  mode = { circuit: mountCircuit, exp: mountExp, device: mountDevice }[topic.type](ctx);

  /* ---------- topshiriqlar ---------- */
  function submit(a, right, msg) {
    if (!T || T.done) return;
    T.log.push({ i: T.i, a });
    if (right) { ui.toast(msg || 'To‘g‘ri!'); S.sound.click(); T.i++; T.tries = 0; T.done = T.i >= topic.tasks.length; renderTask(); mode.renderPanel?.(); if (T?.done) mode.taskEnd?.(); } else { T.mistakes++; T.tries++; renderTask({ msg: msg || 'Noto‘g‘ri. Yana o‘ylab ko‘ring.' }); }
  }
  const startTask = () => { T = { i: 0, mistakes: 0, tries: 0, done: false, log: [], at: Date.now() }; $('taskBtn').textContent = 'To‘xtatish'; ui.info(null); mode.taskStart?.(); mode.renderPanel?.(); renderTask(); };
  const stopTask = () => { T = null; $('task').hidden = true; $('taskBtn').textContent = 'Topshiriq'; mode.taskEnd?.(); mode.renderPanel?.(); };
  $('taskBtn').onclick = () => (ctx.taskActive() ? stopTask() : startTask());
  function renderTask(fb) {
    const el = $('task'); el.hidden = false; const n = topic.tasks.length;
    if (T.done) {
      const stars = T.mistakes === 0 ? 3 : T.mistakes <= 2 ? 2 : 1;
      el.innerHTML = `<div class="res"><div class="tp"><span>Natija</span><span>${n}/${n}</span></div><div class="big">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><div class="q" data-el="xp">Natija saqlanmoqda…</div><div class="small">Xatolar: ${T.mistakes}</div><div class="opts"><button data-t="again">Qaytadan</button>${opts.onNext ? '<button data-t="next">Keyingi mavzu →</button>' : ''}<button data-t="close">Yopish</button></div></div>`;
      el.querySelector('[data-t=again]').onclick = startTask; el.querySelector('[data-t=close]').onclick = stopTask; const nx = el.querySelector('[data-t=next]'); if (nx) nx.onclick = () => opts.onNext();
      $('taskBtn').textContent = 'Topshiriq';
      const say = (s) => { const x = $('xp'); if (x) x.textContent = s; };
      Promise.resolve(opts.onFinish?.({ answers: T.log, durationSec: Math.round((Date.now() - T.at) / 1000) })).then((r) => say(r ? (r.xpAwarded > 0 ? `+${r.xpAwarded} XP hisobingizga yozildi` : 'Natija saqlandi (bu yulduzlar uchun XP oldin olingan)') : 'Barakalla!')).catch(() => say('Natijani saqlab bo‘lmadi, internetni tekshiring.'));
      return;
    }
    const q = topic.tasks[T.i], kind = { mcq: 'Savol', num: 'Hisoblang', build: 'Zanjir yig‘ing', set: 'Sozlang', find: 'Modelda toping', order: 'Tartibini belgilang' }[q.t];
    let body = `<div class="tp"><span>${kind}</span><span>${T.i + 1}/${n}</span></div><div class="q">${esc(q.q)}</div>`;
    if (q.t === 'mcq') body += `<div class="opts">${q.a.map((a, i) => `<button data-i="${i}">${esc(a)}</button>`).join('')}</div>`;
    if (q.t === 'num') body += `<form class="num"><input inputmode="decimal" autocomplete="off" aria-label="Javob" placeholder="Javob"><span>${esc(q.unit)}</span><button class="btn pri">Tekshirish</button></form>`;
    if (q.t === 'set') body += '<div class="opts"><button class="go" data-t="check">Tekshirish</button></div>';
    if (q.t === 'order') { if (T.order?.i !== T.i) T.order = { i: T.i, got: 0, mix: q.s.map((s, i) => [i, s]).sort((a, b) => ((a[0] * 7 + 3) % (q.s.length + 4)) - ((b[0] * 7 + 3) % (q.s.length + 4))) }; body += `<div class="opts ord">${T.order.mix.map(([i, s]) => `<button data-i="${i}" ${i < T.order.got ? 'disabled' : ''}>${i < T.order.got ? `<b>${i + 1}.</b> ` : ''}${esc(s)}</button>`).join('')}</div>`; }
    if (q.t === 'find') body += '<div class="small">Modeldagi qismni yoki ro‘yxatdagi nomini bosing.</div>';
    if (q.hint && (T.tries > 0 || q.t === 'build')) body += `<div class="small">Maslahat: ${esc(q.hint)}</div>`;
    if (fb) body += `<div class="fb bad">${esc(fb.msg)}</div>`;
    el.innerHTML = `${body}<div class="bar"><i style="width:${Math.round(T.i / n * 100)}%"></i></div>`;
    if (q.t === 'mcq') el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => submit(+b.dataset.i, +b.dataset.i === q.c); });
    if (q.t === 'num') el.querySelector('form').onsubmit = (e) => { e.preventDefault(); const v = parseFloat(el.querySelector('input').value.replace(',', '.').replace(/\s/g, '')); if (!Number.isFinite(v)) { ui.toast('Son kiriting', true); return; } submit(v, Math.abs(v - q.v) <= q.tol, Math.abs(v - q.v) <= q.tol ? `To‘g‘ri: ${fmt(q.v, 2).replace(/,?0+$/, '')} ${q.unit}` : T.tries >= 2 ? `Hali emas. To‘g‘ri javob ${fmt(q.v, 2).replace(/,?0+$/, '')} ${q.unit} atrofida: formulaga qarab qayta hisoblang.` : 'Noto‘g‘ri. Formulani panelda ko‘ring.'); };
    if (q.t === 'set') el.querySelector('[data-t=check]').onclick = () => { const r = mode.checkSet(q.goal); submit(r.params, r.ok, r.ok ? 'Aniq!' : 'Hali maqsadga yetmadi, sozlashni davom ettiring.'); };
    if (q.t === 'order') el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { if (+b.dataset.i === T.order.got) { T.order.got++; if (T.order.got === q.s.length) submit(q.s.map((_, i) => i).join(''), true, 'Tartib to‘g‘ri!'); else renderTask(); } else submit('x', false, 'Bu qadam hali erta. Oldin nima qilinishi kerak?'); }; });
  }

  /* ---------- umumiy tugmalar ---------- */
  on(root, 'click', (e) => { if (e.target.closest('[data-act=closeinfo]')) { ui.info(null); return; } mode.onAct?.(e); });
  $('lblBtn').onclick = (e) => { S.labelsOn = !S.labelsOn; e.currentTarget.classList.toggle('on', S.labelsOn); };
  $('sndBtn').onclick = (e) => { e.currentTarget.classList.toggle('off', S.sound.toggle()); };
  $('resetBtn').onclick = () => S.view();
  $('panelBtn').onclick = () => { const off = $('lab').classList.toggle('nopanel'); $('panelBtn').classList.toggle('on', !off); };
  $('fsBtn').onclick = () => {
    const lab = $('lab'), go = lab.classList.toggle('fs');
    if (go) lab.requestFullscreen?.().then(() => { nativeFs = true; }).catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    $('fsBtn').classList.toggle('on', go);
  };
  on(document, 'fullscreenchange', () => { if (!document.fullscreenElement && nativeFs) { nativeFs = false; $('lab').classList.remove('fs'); $('fsBtn').classList.remove('on'); } });
  const ro = new ResizeObserver(() => S.resize()); ro.observe($('stage')); S.resize(); S.view();

  const frame = (dt) => { mode.tick(dt); S.render(dt); };
  const loop = (t) => { raf = requestAnimationFrame(loop); const dt = Math.min((t - last) / 1000, 0.05); last = t; if (dt > 0) frame(dt); };
  if (!opts.manual) raf = requestAnimationFrame(loop);
  opts.testHook?.({ S, mode, frame, startTask, get T() { return T; }, submit });
  return {
    destroy() {
      cancelAnimationFrame(raf); clearTimeout(toastT); listeners.forEach(([t, e, f, c]) => t.removeEventListener(e, f, c)); ro.disconnect();
      if (document.fullscreenElement === $('lab')) document.exitFullscreen().catch(() => {});
      S.dispose(); root.innerHTML = ''; root.classList.remove('bl', 'fl');
    },
  };
}

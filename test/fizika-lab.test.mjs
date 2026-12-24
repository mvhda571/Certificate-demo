import assert from 'node:assert/strict';
import test from 'node:test';
import catalog from '../server/content/fizikaLab.mjs';
import { checkBuild, COMPS, goalNames, run } from '../src/fizlab/circuit.js';
import { checkSet, EXPS } from '../src/fizlab/formulas.js';

const topics = catalog.topics;
const circuits = topics.filter((t) => t.type === 'circuit');
const solution = (topic, upTo = Infinity) => {
  const w = [], st = { ...topic.st };
  topic.guide.slice(0, upTo).forEach(([a, b]) => (typeof b === 'number' ? (st[a] = b) : w.push([a, b])));
  return { w, st };
};
const topic = (id) => topics.find((t) => t.id === id);

test('fizika katalogi to\'g\'ri tuzilgan', () => {
  assert.equal(new Set(topics.map((t) => t.id)).size, topics.length);
  for (const t of topics) {
    assert.ok(t.title && t.desc && t.about && t.gradeLabel, t.id);
    if (!t.free) assert.ok(t.tasks.length >= 3, t.id);
    for (const q of t.tasks) {
      if (q.t === 'mcq') assert.ok(q.c >= 0 && q.c < q.a.length && new Set(q.a).size === q.a.length, `${t.id}: ${q.q}`);
      else if (q.t === 'num') assert.ok(Number.isFinite(q.v) && q.tol > 0, `${t.id}: ${q.q}`);
      else if (q.t === 'find') assert.ok(t.parts.some((p) => p.id === q.part), `${t.id}: ${q.part}`);
      else if (q.t === 'build') assert.ok(goalNames.includes(q.goal), q.goal);
      else if (q.t === 'set') assert.ok(EXPS[t.exp].goals[q.goal], `${t.id}: ${q.goal}`);
      else assert.ok(q.t === 'order' && q.s.length >= 4, t.id);
    }
    if (t.type === 'device') for (const f of t.faults) for (const [text, part, k] of [...f.steps, ['x', f.part, 0]]) assert.ok(text && k <= 1 && t.parts.some((p) => p.id === part), `${t.id}: ${part}`);
  }
});

test('zanjirlar: klemmalar mavjud, yo\'riqnoma hech narsani kuydirmaydi va topshiriqni bajaradi', () => {
  for (const t of circuits) {
    const terms = new Set(t.kit.flatMap((c) => COMPS[c.k].t.map((x) => `${c.id}.${x}`)));
    for (const [a, b] of [...t.guide.filter((g) => typeof g[1] === 'string'), ...t.demos.flatMap((d) => d.w)]) assert.ok(terms.has(a) && terms.has(b), `${t.id}: ${a}–${b}`);
    if (t.free) continue;
    for (let i = 1; i <= t.guide.length; i++) {
      const s = solution(t, i), c = run(t.kit, s.w, s.st);
      assert.deepEqual(c.broken, {}, `${t.id} ${i}-qadam`);
      assert.ok(c.wires.every((w) => !w.burnt), t.id);
    }
    for (const q of t.tasks.filter((x) => x.t === 'build')) {
      const s = solution(t);
      if (q.goal === 'reostat') s.st.RH = 7;
      if (q.goal === 'himoya') s.w.push(['L1.a', 'L1.b']);
      assert.ok(checkBuild(t, q.goal, s), `${t.id}: ${q.goal}`);
      assert.equal(checkBuild(t, q.goal, { w: [], st: {} }), false, `${t.id}: bo'sh zanjir`);
    }
  }
});

test('noto\'g\'ri ulash oqibatlari hisobdan chiqadi', () => {
  const after = (id, name) => { const t = topic(id), d = t.demos.find((x) => x.name.includes(name)); return run(t.kit, d.w, { ...t.st, ...d.st }); };
  assert.equal(after('oddiy', 'Qisqa').broken.B1, 'boom');
  assert.equal(after('metr', 'parallel').broken.A1, 'burn');
  const series = after('metr', 'ketma-ket');
  assert.ok(Math.abs(series.I.L1) < 0.001 && series.U.V1 > 4.4);
  assert.equal(after('saqlagich', 'BILAN').broken.F1, 'melt');
  assert.equal(after('saqlagich', 'BILAN').broken.B1, undefined);
  assert.equal(after('saqlagich', 'Saqlagichsiz').broken.B1, 'boom');
  assert.equal(after('led', 'Rezistorsiz').broken.D1, 'burn');
  assert.deepEqual(after('led', 'Teskari').broken, {});
  assert.equal(after('kondensator', 'Teskari').broken.C1, 'boom');
  const trip = after('uy', 'avtomat BOR');
  assert.ok(trip.st.Q1_trip && trip.wires.every((w) => !w.burnt));
  assert.ok(after('uy', 'avtomat YO').wires[0].burnt);
  assert.ok(after('uy', 'Kalit nol').V['L1.b'] - after('uy', 'Kalit nol').V['T.N'] > 200);
  assert.equal(after('robot', '5V pinga').broken.U1, 'burn');
  assert.equal(after('robot', 'Qutblarni').broken.U1, 'burn');
  assert.equal(after('robot', 'qisqa').broken.B1, 'boom');
  assert.equal(after('reostat', 'parallel').broken.B1, 'boom');
  assert.equal(after('ekm', 'kuyadi').broken.A1, 'burn');
  assert.equal(after('parallel', 'qisqa').broken.B1, 'boom');
  assert.equal(after('aralash', 'Qisqa').broken.B1, 'boom');
});

test('zanjir hisobi nazariy qiymatlarga mos', () => {
  const near = (a, b, tol = 0.02) => assert.ok(Math.abs(a - b) <= Math.abs(b) * tol, `${a} ≠ ${b}`);
  let s = solution(topic('ketma')); let c = run(topic('ketma').kit, s.w, s.st);
  near(c.I.L1, 4.5 / 30.4);
  s = solution(topic('parallel')); c = run(topic('parallel').kit, s.w, s.st);
  near(c.I.A1, 4.5 / 7.95);
  s = solution(topic('led')); c = run(topic('led').kit, s.w, s.st);
  near(c.I.D1, 2.5 / 230.4);
  s = solution(topic('ekm')); const r1 = run(topic('ekm').kit, s.w, { ...s.st, RH: 20 }), r2 = run(topic('ekm').kit, s.w, { ...s.st, RH: 5 });
  near((r1.U.V1 - r2.U.V1) / (r2.I.A1 - r1.I.A1), 1, 0.03);
  s = solution(topic('kondensator')); c = run(topic('kondensator').kit, s.w, s.st, 4.7);
  near(c.U.C1 / 9, 1 - Math.exp(-1), 0.05);
  // Kalit nol simda bo'lsa, lampa yonadi, lekin topshiriq qabul qilinmaydi.
  assert.equal(checkBuild(topic('uy'), 'uylampa', { w: [['T.L', 'Q1.a'], ['Q1.b', 'L1.a'], ['L1.b', 'S1.a'], ['S1.b', 'T.N']], st: { S1: 1 } }), false);
});

test('tajribalar: har sozlash topshirig\'ining yechimi bor, boshlang\'ich holat yechim emas', () => {
  const answers = { muvozanat: { m1: 300, l1: 20, m2: 200, l2: 30 }, suzadi: { body: 3, liq: 3 }, chokadi: { body: 1, liq: 1 }, birga: { air: 0 }, nishon: { v: 17.5, a: 37 }, chegara: { a: 22 }, ikki: { l: 99 }, ikkiyuz: { V: 1.2, T: 290 }, portlash: { T: 600, V: 1 }, teng: { d: 20 }, lupa: { d: 6 }, tola: { n1: 2, n2: 0, a: 60 }, yonsin: { N: 400, v: 1 }, zaryadlagich: { N2: 55 }, oshir: { N2: 2000 }, ikkimm: { R: 1.4, lam: 570 }, chiqdi: { me: 2, lam: 250 }, toxta: { lam: 450, U: -2 }, rezonans: { f: 50.5 }, yurdi: { kp: 40, kd: 6, v: 0.6 }, olsin: { a1: 67, a2: -75 }, cho: { m: 200 }, osmos: {} };
  for (const t of topics.filter((x) => x.type === 'exp')) {
    const start = Object.fromEntries(t.params.map((p) => [p.id, p.v]));
    for (const q of t.tasks.filter((x) => x.t === 'set')) {
      const custom = t.id === 'interferensiya' ? { d: 0.25, L: 2, lam: 625 } : t.id === 'lorentz' ? { U: 220, B: 1 } : answers[q.goal];
      assert.ok(checkSet(t, q.goal, { ...start, ...custom }), `${t.id}: ${q.goal}`);
      if (q.goal !== 'osmos') assert.equal(checkSet(t, q.goal, start), false, `${t.id}: ${q.goal} boshidan bajarilgan`);
    }
  }
  assert.equal(checkSet(topic('gaz'), 'portlash', { T: 9999, V: 1, n: 0.1 }), false);
});

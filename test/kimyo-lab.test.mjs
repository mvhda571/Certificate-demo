import test from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../server/content/kimyoLab.json' with { type: 'json' };
import { evalCond, makeState, phOf, pour, react, replay } from '../src/lab/engine.js';

const exp = (id) => catalog.experiments.find((e) => e.id === id);
const pours = (...list) => list.flatMap(([r, n]) => Array.from({ length: n }, () => ({ type: 'pour', r })));
const HEAT = { type: 'heat' };

// Har tajriba uchun xatosiz yo'l: yakunlanadi va 3 yulduz.
const perfect = {
  titrlash: pours(['naoh', 4], ['php', 1], ['hcl', 4]),
  'metall-kislota': pours(['zn', 2], ['hcl', 4]),
  'mis-gidroksid': [...pours(['cuso4', 2], ['naoh', 4]), HEAT],
  'xlorid-ion': pours(['nacl', 2], ['agno3', 1]),
  'sulfat-ion': pours(['na2so4', 2], ['bacl2', 1], ['hcl', 1]),
  karbonat: pours(['na2co3', 2], ['hcl', 4]),
  marmar: pours(['marble', 2], ['hcl', 4]),
  indikatorlar: pours(['ui', 1], ['naoh', 2], ['hcl', 3]),
  'orin-olish': pours(['cuso4', 3], ['fe', 2]),
  'kraxmal-yod': pours(['starch', 2], ['i2', 1]),
  katalizator: pours(['h2o2', 3], ['mno2', 1]),
  'temir-gidroksid': pours(['fecl3', 1], ['naoh', 3], ['hcl', 3]),
};

test('kimyo lab: katalog to\'liq va izchil', () => {
  for (const e of catalog.experiments) {
    assert.ok(catalog.vessels[e.vessel], e.id);
    for (const r of e.reagents) assert.ok(catalog.reagents[r], `${e.id}:${r}`);
    for (const s of e.steps) assert.ok(s.r == null || ['stir', 'heat'].includes(s.r) || e.reagents.includes(s.r), `${e.id}:${s.t}`);
    assert.ok(perfect[e.id], `xatosiz yo'l yo'q: ${e.id}`);
  }
  for (const rule of catalog.rules) {
    for (const id of [...Object.keys(rule.in), ...Object.keys(rule.out || {})]) assert.ok(id in catalog.species, `${rule.id}:${id}`);
  }
  for (const r of Object.values(catalog.reagents)) for (const id of Object.keys(r.adds)) assert.ok(id in catalog.species, `${r.f}:${id}`);
});

test('kimyo lab: har tajriba xatosiz yakunlanadi', () => {
  for (const e of catalog.experiments) {
    const res = replay(catalog, e, perfect[e.id]);
    assert.equal(res.completed, true, e.id);
    assert.deepEqual(res.mistakes, [], e.id);
    assert.equal(res.stars, 3, e.id);
  }
});

test('kimyo lab: ortiqcha qo\'shish xato sifatida hisoblanadi', () => {
  const t = replay(catalog, exp('titrlash'), pours(['naoh', 4], ['php', 1], ['hcl', 6]));
  assert.deepEqual(t.mistakes, ['overH']);
  assert.equal(t.completed, false);
  assert.ok(phOf(t.state) < 6);
  // Xatoni tuzatsa (NaOH qo'shsa) tajriba baribir yakunlanadi, lekin yulduz kamayadi.
  const fixed = replay(catalog, exp('titrlash'), pours(['naoh', 4], ['php', 1], ['hcl', 5], ['naoh', 1]));
  assert.equal(fixed.completed, true);
  assert.equal(fixed.stars, 2);
  const spill = replay(catalog, exp('titrlash'), pours(['naoh', 13]));
  assert.ok(spill.mistakes.includes('spill') && spill.mistakes.includes('naoh8'));
  assert.equal(spill.state.vol, 12);
  const cu = replay(catalog, exp('mis-gidroksid'), [...pours(['cuso4', 2], ['naoh', 5]), HEAT]);
  assert.deepEqual(cu.mistakes, ['overOH']);
  assert.equal(cu.stars, 2);
  const zn = replay(catalog, exp('metall-kislota'), pours(['zn', 2], ['hcl', 6]));
  assert.deepEqual(zn.mistakes, ['hcl6']);
  assert.ok(zn.state.sp.Zn_s < 1e-6 && zn.state.sp.H > 1.9);
});

test('kimyo lab: kimyoviy xossalar', () => {
  // Mis kislotada erimaydi, BaSO4 kislotada erimaydi, Cu(OH)2 kislotada eriydi, MnO2 katalizator sarflanmaydi.
  const s = makeState(catalog, 'probirka');
  pour(catalog, s, 'cu'); pour(catalog, s, 'hcl'); react(catalog, s, { full: true });
  assert.equal(s.sp.Cu_s, 1);
  assert.equal(s.gas.H2 || 0, 0);
  const b = replay(catalog, exp('sulfat-ion'), pours(['na2so4', 1], ['bacl2', 1], ['hcl', 3])).state;
  assert.ok(b.sp.BaSO4 > 0.99);
  const c = makeState(catalog, 'stakan');
  for (const r of ['cuso4', 'naoh', 'naoh', 'hcl', 'hcl']) { pour(catalog, c, r); react(catalog, c, { full: true }); }
  assert.ok((c.sp.CuOH2 || 0) < 1e-6 && c.sp.Cu > 0.99);
  const k = replay(catalog, exp('katalizator'), pours(['h2o2', 4], ['mno2', 1])).state;
  assert.equal(k.sp.MnO2_s, 1);
  assert.ok(Math.abs(k.gas.O2 - 2) < 1e-6);
  // Qizdirishsiz Cu(OH)2 qoraymaydi.
  const noHeat = replay(catalog, exp('mis-gidroksid'), pours(['cuso4', 2], ['naoh', 4]));
  assert.equal(noHeat.completed, false);
  // Tajribaga tegishli bo'lmagan reaktiv hisobga olinmaydi.
  assert.equal(replay(catalog, exp('titrlash'), pours(['h2so4', 3])).state.vol, 0);
});

test('kimyo lab: sekin reaksiya vaqt bilan boradi', () => {
  const s = makeState(catalog, 'probirka');
  pour(catalog, s, 'zn'); pour(catalog, s, 'hcl'); pour(catalog, s, 'hcl');
  const first = react(catalog, s, { dt: 0.5 });
  assert.ok(first.rate > 0 && s.sp.Zn_s > 0.8);
  for (let i = 0; i < 400; i++) react(catalog, s, { dt: 0.1 });
  assert.ok(s.sp.Zn_s < 0.01);
  assert.equal(evalCond({ gas: { H2: '>0.95' } }, { st: s }), true);
});

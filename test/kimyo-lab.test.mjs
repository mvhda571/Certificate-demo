import test from 'node:test';
import assert from 'node:assert/strict';
import catalog from '../server/content/kimyoLab.json' with { type: 'json' };
import { evalCond, flameTest, hazardOf, makeState, phOf, pour, react, replay } from '../src/lab/engine.js';

const exp = (id) => catalog.experiments.find((e) => e.id === id);
const pours = (...list) => list.flatMap(([r, n]) => Array.from({ length: n }, () => ({ type: 'pour', r })));
const HEAT = { type: 'heat' };
const SPARK = { type: 'spark' };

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
  'soda-sirka': [...pours(['nahco3', 2], ['acoh', 2]), SPARK],
  'vodorod-sinov': [...pours(['zn', 2], ['hcl', 4]), SPARK],
  'ishqoriy-metallar': pours(['water', 6], ['php', 1], ['li', 1], ['na', 1], ['k', 1]),
  'fil-pasta': pours(['h2o2c', 3], ['soap', 1], ['ki', 1]),
  'kumush-daraxt': pours(['agno3', 4], ['cu', 2]),
  'shakar-komir': pours(['sugar', 4], ['h2so4c', 2]),
  vulqon: [...pours(['adc', 3]), SPARK],
  'glyukoza-mis': [...pours(['cuso4', 1], ['naoh', 3], ['glu', 1]), HEAT],
  biuret: pours(['prot', 2], ['naoh', 3], ['cuso4', 1]),
  'fenol-brom': pours(['phenol', 1], ['br2', 3]),
  suyultirish: pours(['water', 5], ['h2so4c', 2]),
  'mis-ammiakat': pours(['cuso4', 1], ['nh3', 6]),
  'xromat-muvozanat': pours(['k2cro4', 2], ['h2so4', 1], ['naoh', 2]),
  'kobalt-muvozanat': pours(['cocl2', 1], ['hclc', 2], ['water', 4]),
  amfoter: pours(['alcl3', 1], ['naoh', 4], ['hcl', 4]),
  'mis-nitrat': pours(['cu', 1], ['hno3c', 4], ['water', 3]),
  'tiosulfat-tezlik': pours(['na2s2o3', 3], ['hcl', 4]),
  'alanga-rangi': ['licl', 'srcl2', 'kcl', 'cuso4', 'nacl'].map((r) => ({ type: 'flame', r })),
  'temir-ionlari': pours(['fecl3', 3], ['kscn', 1], ['k4fecn', 1]),
  'nikel-dmg': pours(['niso4', 1], ['nh3', 3], ['dmg', 1]),
  permanganatometriya: [...pours(['oxal', 2], ['h2so4', 2]), HEAT, ...pours(['kmno4d', 5])],
  yodometriya: pours(['i2', 2], ['na2s2o3', 3], ['starch', 1], ['na2s2o3', 1]),
  'yod-soat': pours(['ki', 3], ['na2s2o3', 1], ['starch', 1], ['h2so4', 1], ['h2o2', 1]),
  'oltin-yomgir': [...pours(['pbno3', 2], ['ki', 4]), HEAT],
  'kumush-kozgu': [...pours(['agno3', 2], ['nh3', 4], ['glu', 1]), HEAT],
};

test('kimyo lab: katalog to\'liq va izchil', () => {
  for (const e of catalog.experiments) {
    assert.ok(catalog.vessels[e.vessel], e.id);
    for (const r of e.reagents) assert.ok(catalog.reagents[r], `${e.id}:${r}`);
    for (const s of e.steps) assert.ok(s.r == null || ['stir', 'heat', 'spark'].includes(s.r) || e.reagents.includes(s.r.replace('flame:', '')) || e.reagents.includes(s.r), `${e.id}:${s.t}`);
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

test('kimyo lab: xavfli harakat idishni yorib, tajribani yakunlamaydi', () => {
  const e = exp('ishqoriy-metallar');
  const boom = replay(catalog, e, pours(['water', 6], ['php', 1], ['li', 1], ['na', 3], ['k', 1]));
  assert.ok(boom.mistakes.includes('na3'));
  assert.equal(boom.state.broken, true);
  assert.equal(boom.completed, false);
  assert.equal(boom.stars, 0);
  // Portlashdan keyingi harakatlar hisobga olinmaydi.
  assert.equal(boom.state.added.k, undefined);
  // Kislota ustiga suv: sachraydi (xato), lekin tajribani tuzatib yakunlash mumkin.
  const splash = replay(catalog, exp('suyultirish'), pours(['h2so4c', 2], ['water', 5]));
  assert.deepEqual(splash.mistakes, ['acidSplash']);
  assert.equal(splash.stars, 2);
  assert.deepEqual(replay(catalog, exp('suyultirish'), pours(['water', 5], ['h2so4c', 2])).mistakes, []);
  const s = makeState(catalog, 'probirka'); pour(catalog, s, 'water');
  assert.equal(hazardOf(catalog, s, { type: 'pour', r: 'na' })?.id, 'alkTube');
  for (const h of catalog.hazards) assert.ok(h.t && h.real && h.fx, h.id);
});

test('kimyo lab: gaz va alanga sinovlari', () => {
  const kind = (actions) => Object.keys(replay(catalog, { id: 'x', vessel: 'kolba', reagents: Object.keys(catalog.reagents), goal: {} }, [...actions, SPARK]).state.tests)[0];
  assert.equal(kind(pours(['zn', 2], ['hcl', 4])), 'pop');
  assert.equal(kind(pours(['h2o2', 4], ['mno2', 1])), 'relight');
  assert.equal(kind(pours(['na2co3', 2], ['hcl', 4])), 'out');
  assert.equal(kind(pours(['water', 2])), 'burn');
  assert.equal(kind(pours(['etoh', 2])), 'ignite');
  const s = makeState(catalog, 'stakan');
  assert.equal(flameTest(s, catalog.reagents.licl.adds), 'Li');
  assert.equal(flameTest(s, { K: 1, Na: 1 }), 'Na');
  assert.equal(flameTest(s, { H: 1 }), null);
});

test('kimyo lab: reaksiya issiqlik chiqaradi, to\'plamlar va taxmin savollari to\'g\'ri', () => {
  const s = makeState(catalog, 'stakan');
  for (const r of ['water', 'water', 'water', 'h2so4c']) pour(catalog, s, r);
  react(catalog, s, { dt: 0.1 });
  assert.ok(s.T > 40 && s.T <= 100);
  for (const c of catalog.combos) { assert.ok(catalog.vessels[c.v], c.t); assert.ok(c.r.length <= 6 && c.r.every((id) => catalog.reagents[id]), c.t); }
  for (const e of catalog.experiments) { assert.ok(e.reagents.length <= 6, e.id); assert.ok(e.predict.o[e.predict.a] && e.predict.e, e.id); }
  for (const rule of catalog.rules) for (const id of Object.keys(rule.gas || {})) assert.ok(catalog.gases[id], `${rule.id}:${id}`);
});

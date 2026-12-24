// Tajribalar formulalari (brauzer sahnasi va server tekshiruvi bitta hisobdan foydalanadi).
export const G = 9.81, R_GAS = 8.314, H = 6.626e-34, C0 = 2.998e8, QE = 1.602e-19, ME = 9.109e-31;
export const LIQUIDS = [['Suv', 1000], ['Yog‘', 900], ['Sho‘r suv', 1100], ['Simob', 13600]];
export const BODIES = [['Yog‘och', 600], ['Muz', 917], ['Alyuminiy', 2700], ['Temir', 7800], ['Oltin', 19300]];
export const PLANETS = [['Yer', 9.81], ['Oy', 1.62], ['Mars', 3.71], ['Yupiter', 24.8]];
export const MEDIA = [['Havo', 1], ['Suv', 1.33], ['Shisha', 1.5], ['Olmos', 2.42]];
export const METALS = [['Seziy', 2.14], ['Natriy', 2.28], ['Rux', 4.3], ['Platina', 5.65]];
export const SPRINGS = [20, 40, 80];
const rad = (d) => d * Math.PI / 180;
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// Chiziq bo'ylab yuradigan robot: PD-regulyator, yo'l egriligi davriy o'zgaradi.
export function lineSim(p, seconds = 20) {
  const dt = 0.01, v = p.v, lag = 0.09;
  let y = 0.04, th = 0, w = 0, prev = y, max = 0, sum = 0, lost = false, s = 0;
  const path = [];
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) {
    const kappa = 1.3 * Math.sin(s * 1.1) + 0.7 * Math.sin(s * 2.3);
    const cmd = -(p.kp * y + p.kd * (y - prev) / dt);
    prev = y;
    w += (Math.max(-9, Math.min(9, cmd)) - w) * dt / lag; // motorlar darhol javob bermaydi
    th += (w - v * kappa) * dt; y += v * Math.sin(th) * dt; s += v * dt;
    if (Math.abs(y) > 0.18) lost = true;
    if (i > 200) { max = Math.max(max, Math.abs(y)); sum += y * y; }
    if (i % 5 === 0) path.push([s, y, th]);
    if (lost) break;
  }
  return { lost, max, rms: Math.sqrt(sum / Math.max(1, n - 200)), path, s };
}

export const EXPS = {
  richag: { calc: (p) => ({ M1: p.m1 / 1000 * G * p.l1 / 100, M2: p.m2 / 1000 * G * p.l2 / 100 }),
    goals: { muvozanat: (p) => p.m1 !== p.m2 && p.m1 * p.l1 === p.m2 * p.l2 } },
  arximed: { calc: (p) => {
    const rb = BODIES[p.body][1], rl = LIQUIDS[p.liq][1], V = p.V * 1e-6, frac = Math.min(1, rb / rl);
    return { rb, rl, P: rb * V * G, Fa: rl * V * frac * G, frac, floats: rb < rl };
  }, goals: { suzadi: (p, o) => p.body === 3 && o.floats, chokadi: (p, o) => p.body === 1 && p.liq === 1 && !o.floats } },
  tushish: { calc: (p) => ({ g: PLANETS[p.pl][1], t: Math.sqrt(2 * p.h / PLANETS[p.pl][1]), v: Math.sqrt(2 * p.h * PLANETS[p.pl][1]) }),
    goals: { birga: (p) => p.air === 0 && p.pl === 0 } },
  otish: { calc: (p) => {
    const g = PLANETS[p.pl][1], a = rad(p.a);
    return { g, L: p.v * p.v * Math.sin(2 * a) / g, H: (p.v * Math.sin(a)) ** 2 / 2 / g, t: 2 * p.v * Math.sin(a) / g };
  }, goals: { nishon: (p, o) => p.pl === 0 && near(o.L, 30, 1), oy: (p, o) => p.pl === 1 && near(o.L, 100, 3) } },
  qiya: { calc: (p) => {
    const a = rad(p.a), N = p.m * G * Math.cos(a), F = p.m * G * Math.sin(a), slides = Math.tan(a) > p.mu;
    return { N, F, Ff: slides ? p.mu * N : F, slides, acc: slides ? G * (Math.sin(a) - p.mu * Math.cos(a)) : 0, crit: Math.atan(p.mu) * 180 / Math.PI };
  }, goals: { chegara: (p, o) => p.mu === 0.4 && o.slides && p.a - o.crit < 1.2 } },
  prujina: { calc: (p) => { const k = SPRINGS[p.s], m = p.m / 1000; return { k, F: m * G, x: m * G / k, T: 2 * Math.PI * Math.sqrt(m / k) }; },
    goals: { cho: (p, o) => near(o.x * 100, 10, 0.5) } },
  mayatnik: { calc: (p) => ({ g: PLANETS[p.pl][1], T: 2 * Math.PI * Math.sqrt(p.l / 100 / PLANETS[p.pl][1]) }),
    goals: { ikki: (p, o) => p.pl === 0 && near(o.T, 2, 0.025) } },
  gaz: { calc: (p) => { const P = p.n * R_GAS * p.T / (p.V / 1000); return { P: P / 1000, burst: P > 450e3, vrms: Math.sqrt(3 * R_GAS * p.T / 0.028) }; },
    goals: { ikkiyuz: (p, o) => near(o.P, 200, 4), portlash: (p, o) => o.burst } },
  linza: { calc: (p) => { const f = p.d === p.F ? Infinity : p.d * p.F / (p.d - p.F); return { f, G: Math.abs(f / p.d), real: f > 0 && Number.isFinite(f) }; },
    goals: { teng: (p) => p.d === 2 * p.F, lupa: (p, o) => p.d < p.F && o.G >= 2 } },
  sinish: { calc: (p) => { const n1 = MEDIA[p.n1][1], n2 = MEDIA[p.n2][1], s = n1 * Math.sin(rad(p.a)) / n2; return { n1, n2, total: s > 1, b: s > 1 ? null : Math.asin(s) * 180 / Math.PI, crit: n1 > n2 ? Math.asin(n2 / n1) * 180 / Math.PI : null }; },
    goals: { tola: (p, o) => o.total, osmos: (p, o) => p.n1 === 0 && p.n2 === 2 && p.a > 0 && o.b !== null } },
  induksiya: { flux: (z) => 4e-4 / (1 + (z / 0.03) ** 2) ** 1.5,
    calc: (p) => ({ max: p.N * p.v * 4e-4 / 0.03 * 0.8587 }),
    goals: { yonsin: (p, o) => o.max >= 2 } },
  transformator: { calc: (p) => { const U2 = 220 * p.N2 / p.N1, I2 = U2 / p.R; return { U2, I2, I1: U2 * I2 / 220, P: U2 * I2, k: p.N1 / p.N2 }; },
    goals: { zaryadlagich: (p, o) => near(o.U2, 12, 0.35), oshir: (p, o) => near(o.U2, 440, 10) } },
  interferensiya: { calc: (p) => ({ dx: p.lam * 1e-9 * p.L / (p.d * 1e-3) * 1000 }),
    goals: { besh: (p, o) => near(o.dx, 5, 0.2) } },
  nyuton: { calc: (p) => ({ r: (m) => Math.sqrt(m * p.lam * 1e-9 * p.R) * 1000 }),
    goals: { ikkimm: (p, o) => near(o.r(5), 2, 0.05) } },
  fotoeffekt: { calc: (p) => {
    const E = H * C0 / (p.lam * 1e-9) / QE, A = METALS[p.me][1], Ek = E - A;
    const I = Ek <= 0 ? 0 : p.I * Math.max(0, Math.min(1, p.U >= 0 ? 0.6 + 0.4 * Math.min(1, p.U / 2) : 0.6 * (1 + p.U / Ek)));
    return { E, A, Ek: Math.max(0, Ek), on: Ek > 0, I, red: H * C0 / (A * QE) * 1e9 };
  }, goals: { chiqdi: (p, o) => p.me === 2 && o.on, toxta: (p, o) => p.me === 0 && o.on && p.U < 0 && o.I === 0 } },
  rlc: { calc: (p) => {
    const w = 2 * Math.PI * p.f, L = p.L / 1000, C = p.C * 1e-6, XL = w * L, XC = 1 / (w * C), Z = Math.hypot(p.R, XL - XC);
    return { XL, XC, Z, I: 10 / Z, f0: 1 / (2 * Math.PI * Math.sqrt(L * C)), Q: Math.sqrt(L / C) / p.R, phi: Math.atan2(XL - XC, p.R) };
  }, goals: { rezonans: (p, o) => Math.abs(p.f / o.f0 - 1) < 0.015 } },
  lorentz: { calc: (p) => { const v = Math.sqrt(2 * QE * p.U / ME); return { v, r: ME * v / (QE * p.B * 1e-3) * 100 }; },
    goals: { besh: (p, o) => near(o.r, 5, 0.15) } },
  chiziq: { calc: (p) => lineSim(p), goals: { yurdi: (p, o) => !o.lost && p.v >= 0.6 && o.max < 0.1 } },
  qol: { calc: (p) => { const a = rad(p.a1), b = rad(p.a1 + p.a2); return { x: 25 * Math.cos(a) + 20 * Math.cos(b), y: 25 * Math.sin(a) + 20 * Math.sin(b) }; },
    goals: { olsin: (p, o) => near(o.x, 30, 1.2) && near(o.y, 20, 1.2) } },
};

export function checkSet(topic, goal, params) {
  const exp = EXPS[topic.exp];
  if (!exp?.goals[goal] || !params) return false;
  const p = {};
  for (const q of topic.params) {
    const v = Number(params[q.id]);
    if (!Number.isFinite(v) || v < q.min - 1e-9 || v > q.max + 1e-9) return false;
    p[q.id] = v;
  }
  return Boolean(exp.goals[goal](p, exp.calc(p)));
}

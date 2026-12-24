// Elektr zanjir mexanizmi (brauzer ham, server ham ishlatadi).
// Tugun potensiallari usuli: Kirxgof qonunlari haqiqiy hisoblanadi, "oldindan yozilgan" javob yo'q.
// Nosozliklar (kuyish, erish, portlash) ham hisoblangan tok va quvvatdan kelib chiqadi; vaqt tezlashtirilgan.

const WIRE_R = 0.01;      // har bir ulovchi sim, Om
const WIRE_MAX = 25;      // sim ko'tara oladigan tok, A
const GMIN = 1e-9;

// t — klemmalar, d — standart qiymatlar
export const COMPS = {
  battery: { name: 'Batareya', t: ['p', 'n'], d: { E: 4.5, r: 0.4, max: 4 }, info: "Tok manbai. Uzun chiziq (+) musbat, qisqa chiziq (−) manfiy qutb. Tok tashqi zanjirda + dan − ga oqadi." },
  switch: { name: 'Kalit', t: ['a', 'b'], d: {}, info: 'Zanjirni ulaydi yoki uzadi. Ustiga bossangiz holati o‘zgaradi. Istalgan joyga ketma-ket ulanadi.' },
  lamp: { name: 'Lampochka', t: ['a', 'b'], d: { U: 4.5, R: 15 }, info: 'Volfram tolasi tokdan cho‘g‘lanib yorug‘lik beradi. Qutbi yo‘q: ikki tomondan ham ulasa bo‘ladi. Kuchlanish me’yordan ancha oshsa, tola uziladi.' },
  resistor: { name: 'Rezistor', t: ['a', 'b'], d: { R: 220, P: 2 }, info: 'Tokni cheklaydi: I = U / R. Ortiqcha quvvatda qizib kuyadi.' },
  rheo: { name: 'Reostat', t: ['a', 'b'], d: { R: 30, P: 20 }, info: 'Qarshiligi o‘zgaradigan asbob. Zanjirga ketma-ket ulanadi; surgich surilsa tok kuchi o‘zgaradi.' },
  ammeter: { name: 'Ampermetr', t: ['p', 'n'], d: { R: 0.05, max: 3 }, info: 'Tok kuchini o‘lchaydi. Faqat KETMA-KET ulanadi. Ichki qarshiligi juda kichik, shuning uchun manbaga to‘g‘ridan to‘g‘ri ulansa kuyadi.' },
  voltmeter: { name: 'Voltmetr', t: ['p', 'n'], d: { R: 10000 }, info: 'Kuchlanishni o‘lchaydi. Faqat PARALLEL ulanadi: o‘lchanadigan asbobning ikki uchiga. Ichki qarshiligi juda katta.' },
  fuse: { name: 'Eruvchan saqlagich', t: ['a', 'b'], d: { R: 0.05, max: 2 }, info: 'Ichida ingichka sim bor. Tok me’yordan oshsa, sim eriydi va zanjirni uzib, qolgan asboblarni saqlab qoladi.' },
  coil: { name: 'Elektromagnit', t: ['a', 'b'], d: { R: 3, P: 12 }, info: 'Temir o‘zakka o‘ralgan g‘altak. Tok o‘tganda magnitga aylanadi, tok uzilsa magnitlik deyarli yo‘qoladi.' },
  led: { name: 'LED (svetodiod)', t: ['p', 'n'], d: { Vf: 2, r: 10, max: 0.03 }, info: 'Yarimo‘tkazgichli diod: tokni faqat bir tomonga o‘tkazadi. Uzun oyog‘i anod (+), qisqasi katod (−). Albatta rezistor bilan ketma-ket ulanadi.' },
  cap: { name: 'Elektrolitik kondensator', t: ['p', 'n'], d: { C: 0.0047, U: 16 }, info: 'Zaryad to‘playdi: q = C·U. Bu turi qutbli: “−” belgisi bor oyog‘i manfiy tomonga ulanadi. Teskari ulansa ichida gaz hosil bo‘lib, yorilishi mumkin.' },
  motor: { name: 'Elektr motor', t: ['a', 'b'], d: { R: 12, U: 6 }, info: 'Tokli ramka magnit maydonda aylanadi (Amper kuchi). Qutblar almashsa, teskari tomonga aylanadi.' },
  mains: { name: 'Uy tarmog‘i 220 V', t: ['L', 'N', 'PE'], d: { E: 220, r: 0.5 }, info: 'L — faza (jigarrang), N — nol (ko‘k), PE — himoya yerlagichi (sariq-yashil). 220 V hayot uchun xavfli! Haqiqiy tarmoqda faqat elektrik ishlaydi.' },
  breaker: { name: 'Avtomat 16 A', t: ['a', 'b'], d: { max: 16 }, info: 'Avtomatik o‘chirgich. Tok 16 A dan oshsa yoki qisqa tutashuv bo‘lsa, fazani o‘zi uzadi. Qayta yoqishdan oldin sababi topiladi.' },
  lamp220: { name: 'Lampa 220 V, 60 W', t: ['a', 'b'], d: { U: 220, R: 806.7 }, info: 'Uy lampasi: P = U² / R = 60 W, tok kuchi 0,27 A.' },
  kettle: { name: 'Choynak 2 kW', t: ['L', 'N', 'PE'], d: { R: 24.2 }, info: 'Metall korpusli asbob. PE simi korpusga ulanadi: faza korpusga tegib qolsa, tok yerga ketib avtomat uziladi, odamni tok urmaydi.' },
  uno: { name: 'Arduino Uno', t: ['VIN', 'GND', '5V', 'D4', 'D5', 'D6', 'D7', 'D9', 'D10'], d: {}, info: 'Robotning “miyasi”: mikrokontroller. VIN ga 7–12 V beriladi, 5V chiqishidan sensor oziqlanadi, D-pinlar signal beradi va o‘qiydi.' },
  l298: { name: 'L298N motor drayveri', t: ['12V', 'GND', 'IN1', 'IN2', 'IN3', 'IN4', 'OUT1', 'OUT2', 'OUT3', 'OUT4'], d: {}, info: 'Arduino pini motorni aylantira olmaydi (toki juda kichik). Drayver kuchsiz signalga qarab batareya tokini motorlarga beradi. Ichida H-ko‘prik bor.' },
  sonar: { name: 'HC-SR04 masofa sensori', t: ['VCC', 'TRIG', 'ECHO', 'GND'], d: {}, info: 'Ultratovush (40 kHz) yuboradi va aks sadosini kutadi. Masofa = tovush tezligi × vaqt / 2.' },
};

const key = (id, t) => `${id}.${t}`;
export const makeKit = (list) => list.map((c) => ({ ...COMPS[c.k].d, ...c }));

export function createCircuit(kit, wires = [], st = {}) {
  return {
    kit, wires: wires.map((w) => ({ a: w[0], b: w[1], heat: 0, burnt: false, I: 0 })),
    st: { ...st }, broken: {}, heat: {}, capV: {}, on: {}, V: {}, I: {}, U: {}, t: 0, ready: false,
  };
}

const isClosed = (c, comp) => (comp.k === 'switch' ? Boolean(c.st[comp.id]) : comp.k === 'breaker' ? !c.st[`${comp.id}_trip`] : true);

function gauss(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    if (p !== i) { [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; }
    const d = A[i][i];
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / d;
      if (!f) continue;
      for (let k = i; k < n; k++) A[r][k] -= f * A[i][k];
      b[r] -= f * b[i];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let k = i + 1; k < n; k++) s -= A[i][k] * b[k];
    b[i] = s / A[i][i];
  }
  return b;
}

// Faqat simlar bilan (asboblarsiz) tutashgan klemmalar bitta tugun: signal pinlari shu bilan tekshiriladi.
export function netOf(c) {
  const parent = {};
  const find = (x) => { while (parent[x] !== undefined && parent[x] !== x) x = parent[x]; return x; };
  for (const w of c.wires) if (!w.burnt) { const a = find(w.a), b = find(w.b); if (a !== b) parent[a] = b; }
  return { same: (x, y) => find(x) === find(y) };
}

export function solve(c, dt = 0.02) {
  const idx = {};
  let n = 0;
  for (const comp of c.kit) for (const t of COMPS[comp.k].t) idx[key(comp.id, t)] = n++;
  if (!n) return c;
  const net = netOf(c);
  let x = [];
  for (let iter = 0; iter < 12; iter++) {
    const A = Array.from({ length: n }, () => new Float64Array(n));
    const J = new Array(n).fill(0);
    for (let i = 0; i < n; i++) A[i][i] = GMIN;
    const g = (a, b, y) => { A[a][a] += y; A[b][b] += y; A[a][b] -= y; A[b][a] -= y; };
    const src = (a, b, E, r) => { g(a, b, 1 / r); J[a] += E / r; J[b] -= E / r; };
    let ground = false;
    for (const w of c.wires) if (!w.burnt && idx[w.a] !== undefined && idx[w.b] !== undefined) g(idx[w.a], idx[w.b], 1 / WIRE_R);
    for (const comp of c.kit) {
      const T = (t) => idx[key(comp.id, t)];
      const [t0, t1] = COMPS[comp.k].t;
      const a = T(t0), b = T(t1), id = comp.id;
      if (!ground && (comp.k === 'battery' || comp.k === 'mains')) { A[b][b] += 1; ground = true; }
      if (c.broken[id]) continue;
      switch (comp.k) {
        case 'battery': src(a, b, comp.E, comp.r); break;
        case 'mains': src(a, b, comp.E, comp.r); g(b, T('PE'), 1 / 0.5); break;
        case 'switch': case 'breaker': if (isClosed(c, comp)) g(a, b, 100); break;
        case 'rheo': g(a, b, 1 / Math.max(0.1, (c.st[id] ?? comp.R / 2))); break;
        case 'led': if (c.on[id]) src(a, b, comp.Vf, comp.r); break;
        case 'cap':
          g(a, b, comp.C / dt); J[a] += comp.C / dt * (c.capV[id] || 0); J[b] -= comp.C / dt * (c.capV[id] || 0);
          if (c.on[id]) src(b, a, 1, 5); // teskari qutbda oksid qatlam buziladi va tok o'ta boshlaydi
          break;
        case 'uno': g(a, b, 1 / 150); if (c.on[id]) src(T('5V'), b, 5, 1); else g(T('5V'), b, 1 / 1e5); break;
        case 'l298':
          g(a, b, 1 / 500);
          if (c.on[id]) {
            const drive = Math.max(0, c.on[`${id}_u`] - 2); // tranzistorlarda ~2 V yo'qoladi
            for (const [k, o1, o2] of [['A', 'OUT1', 'OUT2'], ['B', 'OUT3', 'OUT4']]) if (c.on[`${id}_${k}`]) src(T(o1), T(o2), drive, 1);
          }
          break;
        case 'sonar': g(a, T('GND'), 1 / 330); break;
        default: g(a, b, 1 / comp.R);
      }
    }
    x = gauss(A, J);
    let changed = false;
    const set = (k, v) => { if (c.on[k] !== v) { c.on[k] = v; changed = true; } };
    for (const comp of c.kit) {
      const id = comp.id, v = (t) => x[idx[key(id, t)]];
      if (c.broken[id]) { set(id, false); continue; }
      if (comp.k === 'led') set(id, v('p') - v('n') > comp.Vf);
      if (comp.k === 'cap') set(id, v('p') - v('n') < -1);
      if (comp.k === 'uno') set(id, v('VIN') - v('GND') > 6.5);
      if (comp.k === 'l298') {
        const u = v('12V') - v('GND');
        set(id, u > 5);
        c.on[`${id}_u`] = Math.min(u, 24);
        // Dastur "oldinga": har juft kirish Arduino'ning D4/D5 va D6/D7 pinlaridan signal olishi kerak.
        for (const [k, i1, i2, d1, d2] of [['A', 'IN1', 'IN2', 'D4', 'D5'], ['B', 'IN3', 'IN4', 'D6', 'D7']]) {
          const brain = c.kit.find((q) => q.k === 'uno' && !c.broken[q.id]);
          set(`${id}_${k}`, Boolean(brain && c.on[brain.id] && net.same(key(id, i1), key(brain.id, d1)) && net.same(key(id, i2), key(brain.id, d2)) && net.same(key(id, 'GND'), key(brain.id, 'GND'))));
        }
      }
    }
    if (!changed) break;
  }
  for (const k in idx) c.V[k] = x[idx[k]];
  for (const w of c.wires) w.I = w.burnt || idx[w.a] === undefined || idx[w.b] === undefined ? 0 : (c.V[w.a] - c.V[w.b]) / WIRE_R;
  for (const comp of c.kit) {
    const id = comp.id, [t0, t1] = COMPS[comp.k].t;
    const u = c.V[key(id, t0)] - c.V[key(id, comp.k === 'sonar' ? 'GND' : t1)];
    c.U[id] = u;
    let i = 0;
    if (!c.broken[id]) {
      if (comp.k === 'battery' || comp.k === 'mains') i = (comp.E - u) / comp.r;
      else if (comp.k === 'switch' || comp.k === 'breaker') i = isClosed(c, comp) ? u * 100 : 0;
      else if (comp.k === 'rheo') i = u / Math.max(0.1, (c.st[id] ?? comp.R / 2));
      else if (comp.k === 'led') i = c.on[id] ? (u - comp.Vf) / comp.r : 0;
      else if (comp.k === 'cap') i = comp.C / dt * (u - (c.capV[id] || 0)) + (c.on[id] ? (u + 1) / 5 : 0);
      else if (comp.k === 'uno') i = u / 150;
      else if (comp.k === 'l298') i = u / 500;
      else if (comp.k === 'sonar') i = u / 330;
      else i = u / comp.R;
    }
    c.I[id] = i;
  }
  c.ready = true;
  return c;
}

const num = (v, d = 1) => v.toFixed(d).replace('.', ',');

// Bitta vaqt qadami. Hodisalar: { type: 'burn'|'boom'|'melt'|'trip'|'arc', id, why, fix }
export function step(c, dt = 0.02) {
  solve(c, dt);
  c.t += dt;
  const events = [];
  const warm = (id, rate, limit) => {
    c.heat[id] = Math.max(0, (c.heat[id] || 0) + (rate > 0 ? rate * dt : -0.5 * dt));
    return c.heat[id] > limit;
  };
  const kill = (type, id, why, fix) => { c.broken[id] = type; events.push({ type, id, why, fix }); };
  // Avval himoya asboblari ishlaydi: shu qadamda ular uzsa, boshqalarga zarar yetmaydi.
  for (const comp of c.kit) {
    if (c.broken[comp.id]) continue;
    const I = Math.abs(c.I[comp.id]);
    if (comp.k === 'fuse' && warm(comp.id, I / comp.max - 1, 0.06)) kill('melt', comp.id, `Saqlagichdan ${num(I)} A tok o‘tdi, u esa ${comp.max} A ga mo‘ljallangan. Ichidagi ingichka sim erib, zanjirni uzdi va boshqa asboblarni saqlab qoldi.`, 'Avval qisqa tutashuv sababini toping (ortiqcha simni oling), keyin saqlagichni xuddi shunday toklisiga almashtiring. O‘rniga sim qo‘yish mumkin emas.');
    if (comp.k === 'breaker' && isClosed(c, comp) && warm(comp.id, I / comp.max - 1, 0.02)) {
      c.st[`${comp.id}_trip`] = true; c.heat[comp.id] = 0;
      events.push({ type: 'trip', id: comp.id, why: `Avtomatdan ${num(I, 0)} A o‘tdi (chegara ${comp.max} A). U zanjirni uzdi, shuning uchun simlar yonmadi.`, fix: 'Qisqa tutashuv yoki ortiqcha yuklamani toping, tuzating, shundan keyingina avtomatni qayta ko‘taring.' });
    }
  }
  if (events.length) return events;
  for (const comp of c.kit) {
    const id = comp.id;
    if (c.broken[id]) continue;
    const I = Math.abs(c.I[id]), U = c.U[id], P = Math.abs(I * U);
    if (comp.k === 'battery' && warm(id, I / comp.max - 1, 1.6)) kill('boom', id, `Batareyaning ikki qutbi deyarli qarshiliksiz tutashdi: ${num(I)} A tok oqdi (I = ℰ / r). Ichida ajralgan issiqlik elektrolitni qizdirdi va u yorildi. Haqiqatda bu bir necha daqiqada bo‘ladi, bu yerda tezlashtirilgan.`, 'Batareyani almashtiring. “+” va “−” orasida doim iste’molchi (lampa, rezistor) bo‘lishi shart.');
    if ((comp.k === 'lamp' || comp.k === 'lamp220') && warm(id, P / (comp.U * comp.U / comp.R * 1.7) - 1, 0.5)) kill('burn', id, `Lampaga ${num(Math.abs(U))} V tushdi, u esa ${comp.U} V ga mo‘ljallangan. Tola haddan tashqari qizib, uzildi.`, 'Lampani almashtiring va kuchlanishni kamaytiring yoki ketma-ket qarshilik qo‘ying.');
    if (comp.k === 'resistor' && warm(id, P / (comp.P * 2) - 1, 1)) kill('burn', id, `Rezistorda ${num(P)} W quvvat ajraldi, u ${comp.P} W ga chidaydi.`, 'Qarshiligi yoki quvvati kattaroq rezistor qo‘ying.');
    if (comp.k === 'coil' && warm(id, P / comp.P - 1, 2)) kill('burn', id, `G‘altakda ${num(P)} W ajraldi va lak izolyatsiya kuydi.`, 'Kuchlanishni kamaytiring.');
    if (comp.k === 'ammeter' && warm(id, I / comp.max - 1, 0.5)) kill('burn', id, `Ampermetrdan ${num(I)} A o‘tdi (chegarasi ${comp.max} A). Uning qarshiligi deyarli nol, shuning uchun manbaga parallel ulansa, qisqa tutashuv bo‘ladi.`, 'Ampermetrni almashtiring va zanjirga faqat KETMA-KET ulang: tok lampadan ham, ampermetrdan ham o‘tsin.');
    if (comp.k === 'led') {
      if (warm(id, I / (comp.max * 1.6) - 1, 0.5)) kill('burn', id, `LED dan ${num(I * 1000, 0)} mA o‘tdi, u ${num(comp.max * 1000, 0)} mA ga chidaydi. Diodning o‘zi tokni cheklamaydi, shuning uchun kristall kuydi.`, 'LED ni almashtiring va ketma-ket rezistor qo‘ying: R = (U − U_LED) / I.');
      else if (U < -30) kill('burn', id, 'LED ga katta teskari kuchlanish berildi va p–n o‘tish teshildi.', 'Qutblarni to‘g‘ri ulang.');
    }
    if (comp.k === 'cap') {
      c.capV[id] = U;
      if (warm(id, U < 0 ? P / 1.5 - 0.5 : 0, 1.5)) kill('boom', id, `Elektrolitik kondensator teskari ulandi: oksid qatlami buzilib, ichidan ${num(I)} A o‘tdi. Elektrolit qaynab gaz hosil qildi va korpusni yordi.`, 'Kondensatorni almashtiring. “−” chizig‘i bor oyoq manfiy tomonga, uzun oyoq musbat tomonga ulanadi.');
      else if (U > comp.U * 1.15) kill('boom', id, `Kondensatorga ${num(U)} V tushdi, u ${comp.U} V ga mo‘ljallangan. Dielektrik teshildi.`, 'Ish kuchlanishi manbadan kattaroq kondensator oling.');
    }
    if (comp.k === 'motor' && warm(id, Math.abs(U) / (comp.U * 2) - 1, 0.6)) kill('burn', id, `Motorga ${num(Math.abs(U))} V berildi, u ${comp.U} V ga mo‘ljallangan. Chulg‘am kuydi.`, 'Motorni almashtiring va kuchlanishni kamaytiring.');
    if (comp.k === 'rheo' && warm(id, P / comp.P - 1, 1.5)) kill('burn', id, `Reostatda ${num(P)} W ajraldi, simi qizib ketdi.`, 'Reostat bilan ketma-ket lampa yoki rezistor ulang.');
    if (comp.k === 'uno') {
      const u5 = c.V[key(id, '5V')] - c.V[key(id, 'GND')];
      if (U < -1) kill('burn', id, 'Arduino’ga qutblar teskari berildi: batareyaning “+” simi GND ga, “−” simi VIN ga ulangan.', 'Platani almashtiring. “+” → VIN, “−” → GND.');
      else if (U > 20) kill('burn', id, 'VIN ga 20 V dan ortiq berildi, stabilizator kuydi.', 'VIN uchun 7–12 V tavsiya etiladi.');
      else if (u5 > 5.8) kill('burn', id, `5V pinga ${num(u5)} V berildi. Bu pin to‘g‘ridan to‘g‘ri mikrosxemaga boradi, himoyasi yo‘q.`, 'Batareyani 5V ga emas, VIN ga ulang.');
      else if (c.on[id] && u5 < 3.6) { if (warm(id, 1, 0.8)) kill('burn', id, '5V chiqishi GND bilan qisqa tutashdi, platadagi stabilizator qizib kuydi.', '5V va GND orasidagi simni oling.'); }
    }
    if (comp.k === 'l298' && U < -1) kill('burn', id, 'Drayverga qutblar teskari ulandi: mikrosxema kuydi.', 'Batareya “+” → 12V, “−” → GND.');
    if (comp.k === 'sonar' && (U < -0.7 || U > 5.8)) kill('burn', id, U < 0 ? 'Sensorga qutblar teskari ulandi.' : `Sensorga ${num(U)} V berildi, u 5 V da ishlaydi.`, 'VCC ni Arduino’ning 5V piniga, GND ni GND ga ulang.');
  }
  for (const w of c.wires) {
    if (w.burnt) continue;
    const over = Math.abs(w.I) / WIRE_MAX - 1;
    w.heat = Math.max(0, w.heat + (over > 0 ? over * dt : -dt));
    if (w.heat > 0.5) {
      w.burnt = true;
      events.push({ type: 'arc', wire: w, why: `Qisqa tutashuv: simdan ${num(Math.abs(w.I), 0)} A tok o‘tdi. Sim bir zumda erib, elektr yoyi (uchqun) hosil bo‘ldi. Uyda yong‘in aynan shunday boshlanadi.`, fix: 'Faza va nol hech qachon to‘g‘ridan to‘g‘ri tutashmasin, zanjir boshida avtomat tursin.' });
    }
  }
  return events;
}

// Zanjirni yig'ib, barqaror holatgacha "ishlatib" ko'radi (topshiriq tekshiruvi: brauzer va serverda bir xil).
export function run(kitList, wires, st = {}, seconds = 24) {
  const c = createCircuit(makeKit(kitList), wires, st);
  let t = 0;
  while (t < 3) { step(c, 0.02); t += 0.02; }
  while (t < seconds) { step(c, 0.3); t += 0.3; }
  solve(c, 0.3);
  return c;
}

export const litLevel = (c, id) => {
  const comp = c.kit.find((q) => q.id === id);
  if (!comp || c.broken[id]) return 0;
  if (comp.k === 'led') return Math.max(0, Math.min(1.4, c.I[id] / 0.012));
  return Math.max(0, Math.abs(c.I[id] * c.U[id]) / (comp.U * comp.U / comp.R));
};
const near = (a, b, tol) => Math.abs(a - b) <= Math.abs(b) * tol;
const ok = (c) => !Object.keys(c.broken).length && c.wires.every((w) => !w.burnt);

// Topshiriq maqsadlari: aniq sxema emas, natija tekshiriladi (to'g'ri ulashning har qanday varianti qabul qilinadi).
const GOALS = {
  oddiy: (c, again) => ok(c) && litLevel(c, 'L1') > 0.5 && litLevel(again({ S1: 0 }), 'L1') < 0.01,
  metr: (c) => ok(c) && litLevel(c, 'L1') > 0.5 && near(c.I.A1, Math.abs(c.I.L1), 0.03) && near(c.U.V1, Math.abs(c.U.L1), 0.03),
  ketma: (c) => ok(c) && Math.abs(c.I.L1) > 0.1 && near(Math.abs(c.I.L1), Math.abs(c.I.L2), 0.02) && near(Math.abs(c.U.L1) + Math.abs(c.U.L2), c.U.B1, 0.06),
  parallel: (c) => ok(c) && [c.U.L1, c.U.L2].every((u) => near(Math.abs(u), c.U.B1, 0.06)),
  parallelA: (c) => GOALS.parallel(c) && near(c.I.A1, Math.abs(c.I.L1) + Math.abs(c.I.L2), 0.03),
  aralash: (c) => {
    if (!ok(c)) return false;
    const i = ['L1', 'L2', 'L3'].map((id) => Math.abs(c.I[id])).sort((a, b) => a - b);
    return i[0] > 0.05 && near(i[2], i[0] + i[1], 0.05) && near(i[0], i[1], 0.05);
  },
  reostat: (c) => ok(c) && near(Math.abs(c.I.A1), 0.2, 0.04) && near(Math.abs(c.I.L1), 0.2, 0.05),
  saqlagich: (c) => ok(c) && litLevel(c, 'L1') > 0.5 && near(Math.abs(c.I.F1), Math.abs(c.I.B1), 0.03),
  himoya: (c) => c.broken.F1 === 'melt' && Object.keys(c.broken).length === 1,
  magnit: (c) => ok(c) && Math.abs(c.I.M1) > 0.8,
  led: (c) => ok(c) && c.I.D1 > 0.004 && c.I.D1 <= 0.03,
  zaryad: (c) => ok(c) && c.U.C1 > 0.9 * 9 && c.t > 0,
  ekm: (c) => ok(c) && c.I.A1 > 0.1 && near(c.I.A1, Math.abs(c.I.RH), 0.03) && near(c.U.V1, c.U.B1, 0.02),
  uylampa: (c, again) => {
    if (!ok(c) || c.st.Q1_trip || litLevel(c, 'L1') < 0.8 || Math.abs(c.I.Q1) < Math.abs(c.I.L1) * 0.95) return false;
    const off = again({ S1: 0 }), n = off.V['T.N'];
    return Math.abs(off.V['L1.a'] - n) < 5 && Math.abs(off.V['L1.b'] - n) < 5; // kalit fazani uzishi shart
  },
  choynak: (c) => ok(c) && !c.st.Q1_trip && Math.abs(c.I.K1) > 8 && Math.abs(c.I.Q1) > 8 && c.V['K1.L'] - c.V['T.N'] > 200 && netOf(c).same('K1.PE', 'T.PE'),
  robotquvvat: (c) => ok(c) && c.on.U1 && c.on.H1,
  robotsensor: (c) => GOALS.robotquvvat(c) && c.U.R1 > 4.5 && netOf(c).same('R1.TRIG', 'U1.D9') && netOf(c).same('R1.ECHO', 'U1.D10'),
  robot: (c) => GOALS.robotsensor(c) && c.I.M1 > 0.1 && c.I.M2 > 0.1,
};
export const goalNames = Object.keys(GOALS);

export function checkBuild(topic, goal, answer) {
  if (!GOALS[goal]) return false;
  const again = (st) => run(topic.kit, answer.w, { ...answer.st, ...st }, 3.5);
  return Boolean(GOALS[goal](run(topic.kit, answer.w, answer.st), again));
}

// O'quvchiga maslahat: zanjir nega ishlamayapti?
export function diagnose(c) {
  const src = c.kit.find((q) => q.k === 'battery' || q.k === 'mains');
  if (!src) return 'Avval tok manbai qo‘shing.';
  if (Object.keys(c.broken).length) return 'Buzilgan asbob bor. Uni almashtiring, keyin davom eting.';
  if (!c.wires.length) return 'Klemmani bosing, keyin ikkinchi klemmani bosing: sim ulanadi.';
  const vm = c.kit.find((q) => q.k === 'voltmeter');
  const load = c.kit.filter((q) => ['lamp', 'lamp220', 'led', 'coil', 'motor', 'kettle'].includes(q.k));
  if (load.some((q) => q.k === 'led' && c.U[q.id] < -1)) return 'LED teskari ulangan: tok o‘tmayapti. Uchlarini almashtiring.';
  if (c.kit.some((q) => q.k === 'cap' && c.U[q.id] < -0.5)) return 'Kondensator qutbi teskari! “+” oyoq manbaning “+” tomoniga ulanishi kerak.';
  if (c.kit.some((q) => q.k === 'breaker' && c.st[`${q.id}_trip`])) return 'Avtomat uzilgan. Sababini tuzatib, ustiga bosib qayta yoqing.';
  if (Math.abs(c.I[src.id]) > (src.max || 16)) return 'Qisqa tutashuv! Tok iste’molchidan o‘tmay, manbaga qaytmoqda. Tezda bitta simni oling.';
  if (vm && load.length && load.every((q) => Math.abs(c.I[q.id]) < 0.003) && Math.abs(c.U[vm.id]) > src.E * 0.8 && Math.abs(c.I[src.id]) > 1e-4 && Math.abs(c.I[src.id]) < 0.002 && load.some((q) => Math.abs(c.I[q.id]) > 1e-4)) return 'Voltmetr ketma-ket ulangan: qarshiligi katta, shuning uchun tok deyarli o‘tmayapti. Uni lampaga parallel ulang.';
  if (c.kit.some((q) => q.k === 'ammeter' && c.I[q.id] < -0.005)) return 'Ampermetr teskari ulangan: ko‘rsatkichi manfiy. Uchlarini almashtiring.';
  if (vm && c.U[vm.id] < -0.2) return 'Voltmetr teskari ulangan: ko‘rsatkichi manfiy. Uchlarini almashtiring.';
  if (Math.abs(c.I[src.id]) < 0.003) return c.kit.some((q) => q.k === 'switch' && !c.st[q.id]) ? 'Tok yo‘q. Kalit ochiq yoki zanjir yopilmagan: “+” dan “−” gacha uzluksiz yo‘l bo‘lishi kerak.' : 'Tok yo‘q: zanjir yopiq emas. “+” dan boshlab simlarni ketma-ket kuzatib chiqing.';
  return 'Zanjir yopiq, tok oqmoqda.';
}

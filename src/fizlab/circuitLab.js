// Elektr zanjir stoli: haqiqiy maktab asboblari, simlarni qo'lda ulash, tok oqimi, kuyish va portlash.
import { THREE, V, mat, steel, copper, brass, black, plastic, glass, mesh, box, cyl, ball, lathe, tube, group, helix, canvasTex, textPlane, flat, table, glow, fmt, esc, clamp, disposeObj } from './kit';
import { checkBuild, COMPS, createCircuit, diagnose, litLevel, makeKit, solve, step } from './circuit';
import { schemeSvg } from './scheme';

const TERMS = {
  mains: { L: [-0.55, 0.75], N: [0, 0.75], PE: [0.55, 0.75] },
  kettle: { L: [-0.55, 0.85], N: [0, 0.85], PE: [0.55, 0.85] },
  uno: { VIN: [-0.9, 0.72], GND: [-0.55, 0.72], '5V': [-0.2, 0.72], D10: [-0.8, -0.72], D9: [-0.48, -0.72], D7: [0, -0.72], D6: [0.3, -0.72], D5: [0.6, -0.72], D4: [0.9, -0.72] },
  l298: { '12V': [-0.85, 0.75], GND: [-0.5, 0.75], IN1: [0, 0.75], IN2: [0.28, 0.75], IN3: [0.56, 0.75], IN4: [0.84, 0.75], OUT1: [0.9, -0.7], OUT2: [0.9, -0.38], OUT3: [0.9, 0], OUT4: [0.9, 0.32] },
  sonar: { VCC: [-0.45, 0.42], TRIG: [-0.15, 0.42], ECHO: [0.15, 0.42], GND: [0.45, 0.42] },
};
const BOARD = new Set(['uno', 'l298', 'sonar']);
const LONG = { VIN: 'VIN', GND: 'GND', PE: 'PE (yerlash)', L: 'L (faza)', N: 'N (nol)', p: '+', n: '−', a: '1-uch', b: '2-uch' };
const POLAR = new Set(['battery', 'ammeter', 'voltmeter', 'led', 'cap']);
const WIRE_COLORS = [0xe5a50a, 0x2e9e4f, 0x8e44ad, 0xe8762d, 0x2b8fb3, 0xd6478a];

function bands(R) {
  const C = [0x111111, 0x7a4320, 0xc62828, 0xe8762d, 0xf2c12e, 0x2e7d32, 0x1e55b3, 0x7b3fa0, 0x777777, 0xffffff];
  const e = Math.floor(Math.log10(R)) - 1, d = Math.round(R / 10 ** e);
  return [C[Math.floor(d / 10)], C[d % 10], C[e], 0xd6ab4f];
}
function meterFace(sym, unit) {
  let last = '';
  const paint = (txt) => (c, W, H) => {
    c.fillStyle = '#0b1a14'; c.fillRect(0, 0, W, H); c.fillStyle = '#5dffb0'; c.textAlign = 'right'; c.textBaseline = 'middle';
    c.font = '700 74px ui-monospace, Menlo, monospace'; c.fillText(txt, W - 62, H / 2 + 4); c.font = '700 40px Inter, system-ui'; c.fillText(unit, W - 16, H / 2 + 14);
  };
  const t = canvasTex(320, 128, paint('0,00'));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.42), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  return { m, set(txt) { if (txt !== last) { last = txt; t.redraw(paint(txt)); } } };
}

// Har bir asbob: { g: model, tick(c, comp, dt, t), broke(type) }
const MODEL = {
  battery(comp) {
    const g = group();
    if (comp.liion || comp.E > 9.5) for (const z of [-0.24, 0.24]) g.add(mesh(cyl(0.22, 1.05), plastic(0x1f6fd1), 0, 0.36, z - 0.1, 0, 0, Math.PI / 2), mesh(cyl(0.1, 0.06), steel(), 0.55, 0.36, z - 0.1, 0, 0, Math.PI / 2));
    else if (comp.E > 5) { g.add(mesh(box(1, 0.55, 0.62, 0.05), plastic(0x20242c), 0, 0.4, -0.14), mesh(box(1.01, 0.56, 0.2, 0.04), brass(), 0, 0.4, -0.14)); for (const z of [-0.28, 0]) g.add(mesh(cyl(0.09, 0.07), steel(), 0.53, 0.42, z, 0, 0, Math.PI / 2)); } else for (const z of [-0.4, -0.13, 0.14]) g.add(mesh(cyl(0.13, 0.78), plastic(0x1c1f26), -0.1, 0.26, z - 0.1, 0, 0, Math.PI / 2), mesh(cyl(0.132, 0.26), brass(), 0.3, 0.26, z - 0.1, 0, 0, Math.PI / 2), mesh(cyl(0.045, 0.07), steel(), 0.46, 0.26, z - 0.1, 0, 0, Math.PI / 2));
    const body = group(...g.children.slice()); g.add(body);
    g.add(flat(textPlane(`${fmt(comp.E, 1)} V`, 0.6, 0.2), 0, 0.146, 0.42));
    return { g, broke() { body.visible = false; g.add(mesh(box(0.9, 0.1, 0.6, 0.04), mat(0x17120f, { r: 1 }), 0, 0.17, -0.1), mesh(cyl(0.12, 0.5), mat(0x2a211c, { r: 1 }), -0.2, 0.24, -0.2, 0.3, 0.4, Math.PI / 2)); } };
  },
  switch() {
    const g = group(), lever = group(mesh(box(1, 0.05, 0.13, 0.02), copper(), 0.5, 0, 0), mesh(ball(0.1), plastic(0xc62828), 1, 0.03, 0));
    lever.position.set(-0.46, 0.32, -0.12);
    g.add(lever, mesh(box(0.1, 0.24, 0.2, 0.02), brass(), -0.46, 0.22, -0.12), mesh(box(0.05, 0.26, 0.04, 0.01), brass(), 0.42, 0.24, -0.04), mesh(box(0.05, 0.26, 0.04, 0.01), brass(), 0.42, 0.24, -0.2));
    let a = 0.75;
    return { g, tick(c, comp, dt) { a += ((c.st[comp.id] ? 0 : 0.75) - a) * Math.min(1, dt * 14); lever.rotation.z = a; } };
  },
  lamp: (comp) => bulb(comp, 0.27),
  lamp220: (comp) => bulb(comp, 0.42),
  resistor(comp) {
    const g = group(mesh(cyl(0.035, 1.3), steel(), 0, 0.3, 0, 0, 0, Math.PI / 2)), body = mesh(lathe([[0, -0.36], [0.13, -0.35], [0.155, -0.26], [0.125, -0.16], [0.125, 0.16], [0.155, 0.26], [0.13, 0.35], [0, 0.36]]), plastic(0xd9b98a), 0, 0.3, 0, 0, 0, Math.PI / 2);
    g.add(body); const bs = bands(comp.R).map((c, i) => mesh(cyl(i === 0 || i === 3 ? 0.158 : 0.129, 0.05), mat(c, { r: 0.4 }), [-0.25, -0.1, 0.02, 0.25][i], 0.3, 0, 0, 0, Math.PI / 2)); g.add(...bs);
    g.add(flat(textPlane(comp.R >= 1000 ? `${fmt(comp.R / 1000, comp.R % 1000 ? 1 : 0)} kΩ` : `${comp.R} Ω`, 0.6, 0.18), 0, 0.146, 0.4));
    return { g, broke() { body.material.color.set(0x1a1512); bs.forEach((b) => b.material.color.set(0x2b211b)); } };
  },
  rheo(comp) {
    const g = group(mesh(cyl(0.2, 1.35), mat(0xd8d2c4, { r: 0.8 }), 0, 0.46, -0.12, 0, 0, Math.PI / 2), mesh(helix(0.215, 1.2, 34, 0.014), copper(), 0, 0.46, -0.12), mesh(cyl(0.025, 1.45), steel(), 0, 0.82, -0.12, 0, 0, Math.PI / 2));
    for (const x of [-0.72, 0.72]) g.add(mesh(box(0.07, 0.85, 0.42, 0.02), black(), x, 0.5, -0.12));
    const s = group(mesh(box(0.16, 0.2, 0.2, 0.03), black(), 0, 0.82, 0), mesh(cyl(0.06, 0.14), plastic(0xc62828), 0, 0.98, 0), mesh(box(0.05, 0.12, 0.05, 0.01), brass(), 0, 0.71, 0)); s.position.z = -0.12; g.add(s);
    return { g, tick(c) { s.position.x = -0.55 + 1.1 * ((c.st[comp.id] ?? comp.R / 2) / comp.R); } };
  },
  ammeter: (comp) => meter(comp, 'A', 0x1f6fd1, (c) => fmt(c.I[comp.id], 2)),
  voltmeter: (comp) => meter(comp, 'V', 0xc62828, (c) => fmt(c.U[comp.id], 2)),
  fuse() {
    const g = group(mesh(cyl(0.12, 0.62), glass(0xeef6ff, 0.28), 0, 0.32, 0, 0, 0, Math.PI / 2));
    for (const x of [-0.36, 0.36]) g.add(mesh(cyl(0.14, 0.18), steel(), x, 0.32, 0, 0, 0, Math.PI / 2), mesh(box(0.08, 0.2, 0.2, 0.02), brass(), x, 0.2, 0));
    const wire = mesh(cyl(0.012, 0.6, 0.012, 8), steel(), 0, 0.32, 0, 0, 0, Math.PI / 2); g.add(wire, flat(textPlane('2 A', 0.4, 0.18), 0, 0.146, 0.36));
    return { g, tick(c, comp) { const k = clamp(Math.abs(c.I[comp.id] || 0) / comp.max, 0, 2); wire.material.emissive.setRGB(k * k * 0.9, k * k * 0.25, 0); }, broke() { wire.visible = false; g.add(mesh(cyl(0.115, 0.3), mat(0x15120f, { op: 0.75, ds: true }), 0, 0.32, 0, 0, 0, Math.PI / 2)); for (const x of [-0.24, 0.24]) g.add(mesh(cyl(0.012, 0.1, 0.03, 8), steel(), x, 0.32, 0, 0, 0, Math.PI / 2)); } };
  },
  coil() {
    const g = group(mesh(cyl(0.13, 1.5), mat(0x6d7178, { m: 0.9, r: 0.5 }), 0.2, 0.52, -0.1, 0, 0, Math.PI / 2), mesh(helix(0.22, 0.8, 26, 0.022), copper(), 0, 0.52, -0.1), mesh(helix(0.265, 0.74, 24, 0.022), copper(), 0, 0.52, -0.1));
    for (const x of [-0.45, 0.45]) g.add(mesh(cyl(0.34, 0.05), black(), x, 0.52, -0.1, 0, 0, Math.PI / 2), mesh(box(0.06, 0.3, 0.3, 0.02), black(), x, 0.26, -0.1));
    const nails = Array.from({ length: 9 }, (_, i) => {
      const n = group(mesh(cyl(0.014, 0.3, 0.014, 8), steel()), mesh(cyl(0.035, 0.015, 0.035, 12), steel(), 0, 0.15, 0));
      n.userData.rest = { p: V(1.35 + (i % 3) * 0.2 - 0.1, 0.03, -0.35 + Math.floor(i / 3) * 0.25), r: [Math.PI / 2, 0, i * 1.7] };
      const a = i / 9 * Math.PI * 2, rr = 0.03 + (i % 3) * 0.045;
      n.userData.held = { p: V(0.98 + (i % 2) * 0.12, 0.5 + Math.cos(a) * rr - 0.05, -0.1 + Math.sin(a) * rr), r: [Math.sin(a) * 0.5, 0, Math.PI / 2 + Math.cos(a) * 0.45] };
      g.add(n); return n;
    });
    let k = 0;
    return { g, tick(c, comp, dt) { k += ((Math.abs(c.I[comp.id] || 0) > 0.8 ? 1 : 0) - k) * Math.min(1, dt * 9); nails.forEach((n) => { const { rest, held } = n.userData; n.position.lerpVectors(rest.p, held.p, k); n.rotation.set(...rest.r.map((v, i) => v + (held.r[i] - v) * k)); }); } };
  },
  led() {
    const m = mat(0xff2a2a, { r: 0.12, op: 0.85, cc: 1, e: 0xff1a1a, ei: 0 }), dome = mesh(lathe([[0, 0.34], [0.1, 0.31], [0.16, 0.22], [0.17, 0.1], [0.17, 0], [0.2, 0], [0.2, -0.05], [0, -0.05]]), m, 0, 0.5, -0.05);
    const g = group(dome, mesh(cyl(0.015, 0.34, 0.015, 8), steel(), 0.07, 0.3, -0.05), mesh(cyl(0.015, 0.34, 0.015, 8), steel(), -0.07, 0.3, -0.05)), gl = glow(0xff3030, 1.6), li = new THREE.PointLight(0xff3a2a, 0, 5); gl.position.set(0, 0.66, -0.05); li.position.copy(gl.position); g.add(gl, li);
    return { g, tick(c, comp) { const k = litLevel(c, comp.id); m.emissiveIntensity = k * 2.4; gl.material.opacity = Math.min(1, k * 0.9); li.intensity = k * 5; }, broke() { m.color.set(0x1b0d0d); } };
  },
  cap() {
    const can = group(mesh(cyl(0.26, 0.85), plastic(0x1d3f8f), 0, 0.6, -0.08), mesh(cyl(0.255, 0.03), steel(), 0, 1.035, -0.08), mesh(new THREE.CylinderGeometry(0.263, 0.263, 0.84, 20, 1, true, Math.PI * 0.33, Math.PI * 0.34), mat(0xdfe6ee, { ds: true }), 0, 0.6, -0.08)), g = group(can);
    for (let i = 0; i < 3; i++) can.add(mesh(box(0.012, 0.04, 0.1, 0), black(), 0.262, 0.4 + i * 0.22, -0.08));
    g.add(flat(textPlane('4700 μF 16 V', 0.9, 0.17), 0, 0.146, 0.36));
    return { g, tick(c, comp, dt, t) { const h = c.heat[comp.id] || 0; if (!c.broken[comp.id]) can.scale.set(1 + h * 0.08, 1 + h * 0.06 + (h > 0.3 ? Math.sin(t * 50) * 0.01 : 0), 1 + h * 0.08); }, broke() { can.visible = false; g.add(mesh(lathe([[0.26, 0], [0.27, 0.35], [0.36, 0.5]]), mat(0x1b2a4d, { ds: true, r: 0.9 }), 0, 0.17, -0.08), mesh(cyl(0.16, 0.3), mat(0x8b7355, { r: 1 }), 0, 0.3, -0.08, 0.2, 0, 0.2)); } };
  },
  motor() {
    const sp = group(), g = group(mesh(cyl(0.3, 0.7), steel(), -0.1, 0.5, -0.05, 0, 0, Math.PI / 2), mesh(cyl(0.305, 0.12), black(), -0.42, 0.5, -0.05, 0, 0, Math.PI / 2), mesh(cyl(0.03, 0.4), steel(), 0.4, 0.5, -0.05, 0, 0, Math.PI / 2), sp, mesh(box(0.5, 0.12, 0.5, 0.02), black(), -0.1, 0.18, -0.05));
    sp.position.set(0.62, 0.5, -0.05); sp.add(mesh(cyl(0.36, 0.16), mat(0x1b1d21, { r: 0.9 }), 0, 0, 0, 0, 0, Math.PI / 2), mesh(cyl(0.22, 0.17), plastic(0xf2c12e), 0, 0, 0, 0, 0, Math.PI / 2)); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; sp.add(mesh(box(0.18, 0.05, 0.1, 0.01), black(), 0, Math.cos(a) * 0.13, Math.sin(a) * 0.13, a, 0, 0)); }
    return { g, tick(c, comp, dt) { sp.rotation.x += (c.I[comp.id] || 0) * 26 * dt; } };
  },
  mains() {
    const g = group(mesh(box(1.8, 0.9, 0.25, 0.06), plastic(0xf1f3f5), 0, 0.6, -0.25)); g.add(mesh(cyl(0.34, 0.06), plastic(0xdfe3e8), 0, 0.6, -0.12, Math.PI / 2)); for (const x of [-0.13, 0.13]) g.add(mesh(cyl(0.045, 0.02), black(), x, 0.6, -0.085, Math.PI / 2)); for (const y of [0.32, 0.88]) g.add(mesh(box(0.1, 0.05, 0.05, 0.01), brass(), 0, y, -0.1));
    const w = textPlane('220 V ~', 0.55, 0.2, { color: '#c62828' }); w.position.set(-0.6, 0.86, -0.12); g.add(w);
    return { g };
  },
  breaker() {
    const lev = group(mesh(box(0.2, 0.3, 0.12, 0.03), plastic(0x1f6fd1), 0, 0.14, 0)); lev.position.set(0, 0.72, 0.0);
    const g = group(mesh(box(0.6, 0.72, 0.75, 0.04), plastic(0xeceff1), 0, 0.44, -0.12), lev), l = textPlane('C16', 0.4, 0.18); l.position.set(0, 0.42, 0.265); g.add(l);
    let a = -0.6;
    return { g, tick(c, comp, dt) { const off = c.st[`${comp.id}_trip`]; a += ((off ? 0.9 : -0.6) - a) * Math.min(1, dt * 20); lev.rotation.x = a; } };
  },
  kettle() {
    const g = group(mesh(lathe([[0, 0], [0.5, 0], [0.52, 0.08], [0.46, 0.7], [0.38, 1.05], [0, 1.05]]), steel(), 0, 0.24, -0.25), mesh(cyl(0.55, 0.1), black(), 0, 0.19, -0.25), mesh(lathe([[0, 0.12], [0.1, 0.1], [0.36, 0]]), black(), 0, 1.29, -0.25), mesh(ball(0.06), black(), 0, 1.44, -0.25), mesh(tube([V(-0.42, 1.15, -0.25), V(-0.82, 1.1, -0.25), V(-0.82, 0.6, -0.25), V(-0.48, 0.5, -0.25)], 0.055), black()), mesh(cyl(0.05, 0.4, 0.11, 14), steel(), 0.5, 1.05, -0.25, 0, 0, -0.75));
    const led = mesh(ball(0.04), mat(0x2a6bff, { e: 0x2a6bff, ei: 0 }), 0, 0.3, 0.27); g.add(led);
    let acc = 0;
    return { g, tick(c, comp, dt, t, S) { const on = Math.abs(c.I[comp.id] || 0) > 5; led.material.emissiveIntensity = on ? 3 : 0; acc += on ? dt : 0; if (acc > 0.35) { acc = 0; S.fx.smoke(g.localToWorld(V(0.72, 1.3, -0.25)), 1, 0xffffff, 0.35); } } };
  },
  uno() {
    const g = group(mesh(box(2.1, 0.06, 1.6, 0.03), mat(0x00798a, { r: 0.4, cc: 0.6 }), 0, 0.12, 0), mesh(box(0.45, 0.26, 0.38, 0.02), steel(), -0.98, 0.28, -0.3), mesh(box(0.42, 0.24, 0.32, 0.03), black(), -0.95, 0.27, 0.34), mesh(box(0.95, 0.1, 0.24, 0.02), black(), 0.3, 0.2, 0.22), mesh(box(0.26, 0.05, 0.26, 0.01), black(), -0.3, 0.17, -0.12), mesh(cyl(0.05, 0.05), brass(), 0.78, 0.17, -0.2));
    g.add(mesh(box(1, 0.16, 0.12, 0.01), black(), -0.55, 0.2, 0.72), mesh(box(1.95, 0.16, 0.12, 0.01), black(), 0.05, 0.2, -0.72)); g.add(flat(textPlane('ARDUINO UNO', 0.9, 0.16, { color: '#ffffff' }), 0.35, 0.155, -0.12));
    const led = mesh(box(0.07, 0.04, 0.05, 0.01), mat(0x35ff6b, { e: 0x35ff6b, ei: 0 }), 0.75, 0.17, 0.02); g.add(led);
    return { g, tick(c, comp) { led.material.emissiveIntensity = c.on[comp.id] ? 3 : 0; }, broke() { g.add(mesh(cyl(0.24, 0.012), mat(0x0a0807, { r: 1, op: 0.85 }), -0.3, 0.2, -0.05)); } };
  },
  l298() {
    const g = group(mesh(box(2, 0.06, 1.75, 0.03), mat(0xb3202a, { r: 0.4, cc: 0.6 }), 0, 0.12, 0), mesh(box(0.6, 0.22, 0.2, 0.02), plastic(0x2b63c9), -0.68, 0.25, 0.75), mesh(box(0.2, 0.22, 0.62, 0.02), plastic(0x2b63c9), 0.9, 0.25, -0.54), mesh(box(0.2, 0.22, 0.62, 0.02), plastic(0x2b63c9), 0.9, 0.25, 0.16));
    for (let i = 0; i < 7; i++) g.add(mesh(box(0.05, 0.62, 0.5, 0), black(), -0.42 + i * 0.12, 0.46, -0.45)); g.add(mesh(box(0.8, 0.62, 0.05, 0), black(), -0.06, 0.46, -0.45), mesh(cyl(0.14, 0.32), black(), -0.65, 0.3, 0.05), mesh(cyl(0.14, 0.32), black(), 0.35, 0.3, 0.15));
    const led = mesh(box(0.07, 0.04, 0.05, 0.01), mat(0xff4040, { e: 0xff3030, ei: 0 }), -0.2, 0.17, 0.45); g.add(led, flat(textPlane('L298N', 0.5, 0.16, { color: '#ffffff' }), -0.15, 0.155, 0.2));
    return { g, tick(c, comp) { led.material.emissiveIntensity = c.on[comp.id] ? 3 : 0; }, broke() { g.add(mesh(cyl(0.3, 0.012), mat(0x0a0807, { r: 1, op: 0.85 }), -0.1, 0.16, -0.1)); } };
  },
  sonar() {
    const g = group(mesh(box(1.5, 0.7, 0.06, 0.03), mat(0x1c5fb8, { r: 0.4, cc: 0.6 }), 0, 0.5, 0.05)); for (const x of [-0.42, 0.42]) g.add(mesh(cyl(0.27, 0.3), steel(), x, 0.54, -0.12, Math.PI / 2), mesh(cyl(0.21, 0.02), mat(0x3a3d42, { r: 0.9 }), x, 0.54, -0.28, Math.PI / 2));
    const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.012, 6, 32), mat(0x6fd3ff, { op: 0, e: 0x6fd3ff })); r.raycast = () => {}; g.add(r); return r; });
    return { g, tick(c, comp, dt, t) { const on = c.U[comp.id] > 4.5; rings.forEach((r, i) => { const k = (t * 0.7 + i / 3) % 1; r.position.set(-0.42, 0.54, -0.3 - k * 1.3); r.scale.setScalar(1 + k * 1.5); r.material.opacity = on ? (1 - k) * 0.6 : 0; }); } };
  },
};
function meter(comp, sym, color, read) {
  const f = meterFace(sym, sym), g = group(mesh(box(1.4, 0.75, 0.42, 0.06), plastic(color), 0, 0.5, -0.12, -0.18), mesh(box(1.16, 0.5, 0.04, 0.03), black(), 0, 0.555, 0.085, -0.18));
  f.m.position.set(0, 0.565, 0.112); f.m.rotation.x = -0.18; g.add(f.m);
  let acc = 1;
  return { g, tick(c, _, dt) { acc += dt; if (acc > 0.15) { acc = 0; f.set(c.broken[comp.id] ? 'ERR' : read(c)); } }, broke() { f.set('ERR'); } };
}
function bulb(comp, R) {
  const k = R / 0.27, y0 = 0.36 * k, gm = glass(0xfff6e0, 0.2), fm = mat(0x6b5a48, { e: 0xffa63d, ei: 0 });
  const g = group(mesh(cyl(0.24 * k, 0.12), black(), 0, 0.2, -0.05), mesh(cyl(0.15 * k, 0.3 * k), brass(), 0, 0.2 + 0.1 * k, -0.05), mesh(helix(0.155 * k, 0.24 * k, 4, 0.014 * k, 'y'), brass(), 0, 0.2 + 0.12 * k, -0.05));
  const gl = mesh(lathe([[0.13 * k, 0], [0.15 * k, 0.1 * k], [0.24 * k, 0.24 * k], [0.29 * k, 0.4 * k], [0.26 * k, 0.56 * k], [0.15 * k, 0.67 * k], [0, 0.7 * k]]), gm, 0, y0 + 0.02, -0.05); gl.castShadow = false;
  const fil = mesh(helix(0.022 * k, 0.24 * k, 12, 0.007 * k), fm, 0, y0 + 0.42 * k, -0.05); g.add(gl, fil);
  for (const x of [-0.12, 0.12]) g.add(mesh(cyl(0.008 * k, 0.42 * k, 0.008 * k, 6), steel(), x * 0.85 * k, y0 + 0.21 * k, -0.05, 0, 0, x * -0.35));
  const halo = glow(0xffc766, 2 * k), li = new THREE.PointLight(0xffc27a, 0, 9, 1.7); halo.position.set(0, y0 + 0.42 * k, -0.05); li.position.copy(halo.position); g.add(halo, li);
  let lv = 0;
  return { g, tick(c, _, dt) { lv += (Math.min(2.2, litLevel(c, comp.id)) - lv) * Math.min(1, dt * 10); const e = lv ** 1.6; fm.emissiveIntensity = e * 5; fm.emissive.setHSL(0.07 + Math.min(0.05, lv * 0.04), 1, 0.5); gm.emissive.setRGB(1, 0.72, 0.35); gm.emissiveIntensity = Math.min(1, e) * 0.5; halo.material.opacity = Math.min(0.9, e * 0.6); li.intensity = Math.min(16, e * 5); }, broke() { fil.visible = false; gm.color.set(0x2a2320); gm.opacity = 0.72; } };
}

export function mountCircuit(ctx) {
  const { S, topic, panel, ui } = ctx, items = new Map();
  let circuit, wires = [], st = { ...topic.st }, sel = null, pending = null, guideAt = 0, auto = 0, showFlow = true, acc = 0, uiAcc = 0, checkAt = 0, time = 0, colorIdx = 0, demoNote = '';
  let kitList = makeKit(topic.kit);
  const big = topic.id === 'robot';
  S.root.add(table(big ? 16 : 13, big ? 10.5 : 9.5));
  const wireRoot = group(); S.root.add(wireRoot);
  S.setView(big ? [0.2, 11, 8.8] : [0, 7.9, 7.3], [big ? 0.2 : 0, 0, big ? 0 : 0.15], 4, 32);

  const termLocal = (comp, t) => { const m = TERMS[comp.k]?.[t]; if (m) return V(m[0], 0.3, m[1]); return V(t === COMPS[comp.k].t[0] ? -0.8 : 0.8, 0.3, 0.42); };
  const termPos = (key) => { const [id, t] = key.split('.'), it = items.get(id); return it.g.localToWorld(termLocal(it.comp, t)); };

  function addComp(comp) {
    const g = group(), model = MODEL[comp.k](comp), board = BOARD.has(comp.k), wide = TERMS[comp.k] && !board;
    if (!board) g.add(mesh(box(wide ? 1.9 : 2.05, 0.14, wide ? 1.9 : 1.25, 0.05), plastic(0xe9edf2), 0, 0.07, 0));
    else if (comp.k === 'sonar') g.add(mesh(box(1.6, 0.1, 0.7, 0.03), black(), 0, 0.05, 0.12));
    g.add(model.g);
    COMPS[comp.k].t.forEach((t) => {
      const p = termLocal(comp, t), col = t === 'p' || t === '12V' || t === 'VIN' || t === 'VCC' || t === '5V' ? 0xd32f2f : t === 'PE' ? 0x3aa84a : t === 'n' || t === 'GND' || t === 'N' ? 0x1b1e24 : 0x44505f;
      const r = board ? 0.055 : 0.11;
      g.add(board ? mesh(cyl(r, 0.1, r, 10), brass(), p.x, 0.28, p.z) : group(mesh(cyl(r, 0.18), plastic(t === 'L' ? 0x7a4320 : t === 'N' ? 0x1f6fd1 : col), p.x, 0.2, p.z), mesh(cyl(r * 0.5, 0.08), brass(), p.x, 0.31, p.z)));
      const name = board || wide ? t : POLAR.has(comp.k) ? { p: '+', n: '−' }[t] : '';
      if (name) g.add(flat(textPlane(name, board ? 0.3 : 0.32, board ? 0.13 : 0.2, { color: board ? '#ffffff' : t === 'p' || t === 'L' ? '#c62828' : '#0f172a' }), p.x - (t.startsWith('OUT') ? 0.28 : 0), board ? 0.158 : 0.146, t.startsWith('OUT') ? p.z : board ? p.z - Math.sign(p.z) * 0.15 : p.z + (wide ? -0.22 : -0.27)));
    });
    g.position.set(comp.x, 0, comp.z); g.traverse((o) => { o.userData.comp = comp.id; }); S.root.add(g);
    const it = { comp, g, model, label: S.label(COMPS[comp.k].name + (kitList.filter((q) => q.k === comp.k).length > 1 ? ` ${comp.id.replace(/\D/g, '')}` : ''), () => g.localToWorld(V(0, 0.1, board ? 1.1 : wide ? 1.3 : 0.98)), 'dim') };
    items.set(comp.id, it);
    return it;
  }
  function removeComp(id) { const it = items.get(id); if (!it) return; wires.filter((w) => w.a.startsWith(`${id}.`) || w.b.startsWith(`${id}.`)).forEach(removeWire); it.label.remove(); disposeObj(it.g); items.delete(id); }
  kitList.forEach(addComp);

  /* ---------- simlar ---------- */
  function wireColor(a, b) {
    const has = (re) => re.test(a) || re.test(b);
    if (has(/\.PE$/)) return 0x7fb52b; if (has(/^T\.L$/)) return 0x7a4320; if (has(/^T\.N$/)) return 0x1f6fd1;
    if (has(/^B\d*\.p$/)) return 0xd32f2f; if (has(/^B\d*\.n$/) || has(/\.GND$/)) return 0x23272e; if (has(/\.5V$/)) return 0xe8762d;
    return WIRE_COLORS[colorIdx++ % WIRE_COLORS.length];
  }
  function shape(w) {
    const a = termPos(w.a), b = termPos(w.b), d = a.distanceTo(b), n = wires.indexOf(w), side = ((n * 7) % 5 - 2) * 0.09;
    const lift = 0.45 + d * 0.11 + (n % 3) * 0.08, m = a.clone().lerp(b, 0.5), dir = b.clone().sub(a).setY(0).normalize(), perp = V(-dir.z, 0, dir.x).multiplyScalar(side + (d < 1 ? 0.25 : 0));
    const p1 = a.clone().lerp(b, 0.2).add(perp), p2 = a.clone().lerp(b, 0.8).add(perp); p1.y = p2.y = a.y + lift * 0.85; m.add(perp); m.y = a.y + lift;
    return new THREE.CatmullRomCurve3([a, a.clone().setY(a.y + lift * 0.5), p1, m, p2, b.clone().setY(b.y + lift * 0.5), b], false, 'centripetal');
  }
  function buildWire(w) {
    if (w.g) disposeObj(w.g);
    const r = BOARD.has(items.get(w.a.split('.')[0]).comp.k) || BOARD.has(items.get(w.b.split('.')[0]).comp.k) ? 0.03 : 0.045, curve = shape(w);
    w.m = plastic(w.color); w.m.emissive.set(0xff3a00); w.m.emissiveIntensity = 0;
    w.tube = mesh(new THREE.TubeGeometry(curve, 48, r, 8, false), w.m); w.g = group(w.tube);
    for (const p of [termPos(w.a), termPos(w.b)]) w.g.add(mesh(cyl(r * 1.9, 0.26, r * 1.5, 14), w.m, p.x, p.y + 0.1, p.z));
    w.pts = curve.getSpacedPoints(80); w.len = curve.getLength(); w.g.traverse((o) => { o.userData.wire = w; });
    const n = Math.max(2, Math.round(w.len / 0.34)); w.dots = new THREE.InstancedMesh(DOT_G, DOT_M, n); w.dots.userData.k = r < 0.04 ? 0.62 : 1; w.dots.raycast = () => {}; w.dots.frustumCulled = false; w.dots.visible = false; w.g.add(w.dots); w.ph = 0;
    wireRoot.add(w.g);
  }
  const DOT_G = new THREE.SphereGeometry(0.068, 10, 8), DOT_M = new THREE.MeshBasicMaterial({ color: 0xffe45c, toneMapped: false });
  function addWire(a, b, grow = false) {
    if (a === b || wires.some((w) => (w.a === a && w.b === b) || (w.a === b && w.b === a))) return null;
    const w = { a, b, color: wireColor(a, b), grow: grow ? 0 : 1 }; wires.push(w); buildWire(w); S.sound.click(); changed(); return w;
  }
  function removeWire(w) { wires = wires.filter((q) => q !== w); disposeObj(w.g); if (sel?.wire === w) select(null); changed(); }
  function changed() {
    const old = circuit;
    circuit = createCircuit(makeKit(kitList), wires.map((w) => [w.a, w.b]), st); st = circuit.st;
    if (old) { circuit.broken = old.broken; circuit.capV = old.capV; circuit.heat = old.heat; circuit.on = old.on; }
    solve(circuit, 0.025); checkAt = time + 0.9;
  }
  function reset(keepSt) {
    wires.slice().forEach((w) => { disposeObj(w.g); }); wires = []; colorIdx = 0; pending = null; demoNote = '';
    st = keepSt ? { ...topic.st, ...keepSt } : { ...topic.st }; circuit = null; repair(false); changed(); select(null); ui.info(null); drawGuide();
  }
  function repair(msg = true) {
    const broken = circuit ? Object.keys(circuit.broken) : [];
    for (const it of [...items.values()]) if (it.dead) { const c = it.comp, pos = it.g.position.clone(); it.label.remove(); disposeObj(it.g); items.delete(c.id); addComp(c).g.position.copy(pos); }
    if (circuit) { broken.forEach((id) => delete circuit.broken[id]); circuit.heat = {}; circuit.capV = {}; circuit.on = {}; }
    if (msg) { ui.toast('Asbob yangisiga almashtirildi'); ui.info(null); checkAt = time + 0.9; }
    renderPanel();
  }

  function onEvent(e) {
    if (e.type === 'trip') { S.sound.click(); S.fx.flash(items.get(e.id).g.position, 8, 0x9fd0ff); } else if (e.wire) {
      const w = wires.find((q) => q.a === e.wire.a && q.b === e.wire.b); if (w) { S.fx.arc(w.pts[40]); S.fx.sparks(w.pts[2], 40); S.fx.sparks(w.pts[78], 40); wires = wires.filter((q) => q !== w); disposeObj(w.g); changed(); }
    } else {
      const it = items.get(e.id), p = it.g.localToWorld(V(0, 0.5, 0)); it.dead = true; it.model.broke?.(e.type);
      if (e.type === 'boom') { S.fx.explode(p, e.id[0] === 'C' ? 0x1d3f8f : 0xd6ab4f); const sc = mesh(cyl(0.9, 0.01), mat(0x0d0a08, { r: 1, op: 0.7 }), 0, 0.15, 0); sc.castShadow = false; it.g.add(sc); } else if (e.type === 'melt') { S.fx.flash(p, 14); S.fx.sparks(p, 12, 1.2); S.sound.pop(); } else S.fx.burn(p);
    }
    const name = e.id ? COMPS[items.get(e.id).comp.k].name : 'Sim', head = { boom: 'portladi!', burn: 'kuydi', melt: 'erib uzildi', trip: 'uzildi (himoya ishladi)', arc: 'erib ketdi!' }[e.type];
    ui.info(`${name} ${head}`, `<p><b class="k">Nega?</b> ${esc(e.why)}</p><p><b class="k">Nima qilish kerak?</b> ${esc(e.fix)}</p>${e.id && e.type !== 'trip' ? '<button class="btn pri" data-act="repair">Yangisiga almashtirish</button>' : ''}`, e.type === 'trip' || e.type === 'melt' ? 'warn' : 'bad');
    renderPanel(); ctx.onBoom?.(e);
  }

  /* ---------- tanlash va boshqaruv ---------- */
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 32), new THREE.MeshBasicMaterial({ color: 0x34d399, depthTest: false, transparent: true })); ring.rotation.x = Math.PI / 2; ring.renderOrder = 5; ring.visible = false; ring.raycast = () => {}; S.root.add(ring);
  const ring2 = ring.clone(); ring2.material = ring.material.clone(); ring2.raycast = () => {}; S.root.add(ring2);
  const rubber = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(), V()]), new THREE.LineBasicMaterial({ color: 0x34d399 })); rubber.visible = false; rubber.frustumCulled = false; rubber.raycast = () => {}; S.root.add(rubber);
  function nearestTerm(e, max = 30) {
    const r = S.renderer.domElement.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = null, bd = max;
    for (const it of items.values()) for (const t of COMPS[it.comp.k].t) { const q = S.project(termPos(`${it.comp.id}.${t}`)), d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = `${it.comp.id}.${t}`; } }
    return best;
  }
  const termName = (k) => { const [id, t] = k.split('.'); const c = items.get(id).comp; return `${COMPS[c.k].name}: ${BOARD.has(c.k) ? t : LONG[t] || t}`; };
  function select(s) {
    sel = s;
    if (s?.comp) { const c = s.comp; ui.info(COMPS[c.k].name, `<p>${esc(COMPS[c.k].info)}</p>`); }
    renderPanel();
  }
  function toggle(comp) {
    const key = comp.k === 'breaker' ? `${comp.id}_trip` : comp.id; st[key] = comp.k === 'breaker' ? !st[key] : st[key] ? 0 : 1; circuit.st = st; S.sound.click(); checkAt = time + 0.9;
    if (comp.k === 'breaker' && !st[key]) ui.info(null);
    if (comp.k === 'switch') ui.toast(st[key] ? 'Kalit yopiq: zanjir ulandi' : 'Kalit ochiq: zanjir uzildi'); renderPanel();
  }
  const plane = new THREE.Plane(V(0, 1, 0), 0); let drag = null;
  const hit = (e) => S.rayAt(e).intersectObjects([...[...items.values()].map((i) => i.g), wireRoot], true).find((h) => h.object.userData.comp || h.object.userData.wire)?.object.userData;
  ctx.on(S.renderer.domElement, 'pointerdown', (e) => {
    if (!e.isPrimary) { drag = null; S.controls.enabled = true; rubber.visible = false; return; }
    const t = nearestTerm(e, big ? 18 : 26); drag = { x: e.clientX, y: e.clientY, moved: false };
    if (t) { drag.term = t; S.controls.enabled = false; return; }
    const u = hit(e); if (u?.wire) drag.wire = u.wire; else if (u?.comp) { drag.comp = items.get(u.comp); S.controls.enabled = false; const p = V(); S.rayAt(e).ray.intersectPlane(plane, p); drag.off = drag.comp.g.position.clone().sub(p); }
  }, true);
  ctx.on(S.renderer.domElement, 'pointermove', (e) => {
    if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) drag.moved = true; if (!drag.moved) return;
    const p = V(); if (!S.rayAt(e).ray.intersectPlane(plane, p)) return;
    if (drag.term) { const o = nearestTerm(e, 30), a = termPos(drag.term), b = o && o !== drag.term ? termPos(o) : p.setY(0.5); rubber.geometry.setFromPoints([a, a.clone().lerp(b, 0.5).setY(1.1), b]); rubber.visible = true; } else if (drag.comp) {
      const g = drag.comp.g, id = drag.comp.comp.id; g.position.set(clamp(p.x + drag.off.x, big ? -6.8 : -5.3, big ? 6.8 : 5.3), 0, clamp(p.z + drag.off.z, -4, 4)); wires.filter((w) => w.a.startsWith(`${id}.`) || w.b.startsWith(`${id}.`)).forEach(buildWire);
    }
  });
  ctx.on(window, 'pointerup', (e) => {
    if (!drag) return; const d = drag; drag = null; S.controls.enabled = true; rubber.visible = false;
    if (d.term) {
      if (d.moved) { const o = nearestTerm(e, 34); if (o && o !== d.term) { addWire(d.term, o); pending = null; } return; }
      if (pending && pending !== d.term) { if (!addWire(pending, d.term)) ui.toast('Bu sim allaqachon ulangan', true); pending = null; } else if (pending === d.term) pending = null; else { pending = d.term; ui.toast(`${termName(d.term)}. Endi ikkinchi klemmani bosing`); }
      renderPanel(); return;
    }
    if (d.moved) return;
    if (d.wire) select({ wire: d.wire }); else if (d.comp) { const c = d.comp.comp; if (c.k === 'switch' || c.k === 'breaker') toggle(c); select({ comp: c }); if (d.comp.dead) ui.info(`${COMPS[c.k].name} buzilgan`, '<p>Yangisiga almashtiring.</p><button class="btn pri" data-act="repair">Yangisiga almashtirish</button>', 'bad'); } else { pending = null; if (e.target === S.renderer.domElement) { select(null); ui.info(null); } }
  });

  /* ---------- qadam-baqadam yig'ish ---------- */
  function doStep(i, animate = true) { const [a, b] = topic.guide[i]; if (typeof b === 'number') { st[a] = b; circuit.st = st; S.sound.click(); checkAt = time + 0.9; } else addWire(a, b, animate); }
  function guideNext() { if (!guideAt) reset(); if (guideAt < topic.guide.length) doStep(guideAt++); drawGuide(); }
  function guideBack() { const n = Math.max(0, guideAt - 1); reset(); for (let i = 0; i < n; i++) doStep(i, false); guideAt = n; drawGuide(); }
  function drawGuide() { if (ctx.taskActive()) return; ui.guide(guideAt ? { i: guideAt, n: topic.guide.length, text: topic.guide[guideAt - 1][2] } : demoNote ? { text: demoNote } : null); renderPanel(); }
  const acts = {
    next() { auto = 0; guideNext(); }, back() { auto = 0; guideBack(); }, auto() { if (auto) auto = 0; else { if (guideAt >= topic.guide.length) guideAt = 0; auto = time; } renderPanel(); },
    clear() { auto = 0; guideAt = 0; reset(); }, repair() { repair(); }, delwire() { if (sel?.wire) removeWire(sel.wire); },
    flow() { showFlow = !showFlow; renderPanel(); }, delcomp() { const id = sel?.comp?.id; if (!id) return; kitList = kitList.filter((c) => c.id !== id); removeComp(id); select(null); ui.info(null); changed(); },
    demo(i) { auto = 0; guideAt = 0; const d = topic.demos[i]; reset(); demoNote = d.text; d.w.forEach(([a, b]) => addWire(a, b, true)); Object.assign(st, d.st); drawGuide(); },
    add(k) {
      if (kitList.length >= 16) { ui.toast('Stolda joy qolmadi', true); return; }
      const pre = { battery: 'B', switch: 'S', lamp: 'L', resistor: 'R', rheo: 'P', ammeter: 'A', voltmeter: 'V', fuse: 'F', led: 'D', cap: 'C', motor: 'M', coil: 'E' }[k]; let n = 1; while (kitList.some((c) => c.id === pre + n)) n++;
      let x = 0, z = 0; outer: for (z = 3.4; z >= -3.6; z -= 1.75) for (x = -4.2; x <= 4.3; x += 2.8) if (![...items.values()].some((it) => Math.abs(it.g.position.x - x) < 2.2 && Math.abs(it.g.position.z - z) < 1.4)) break outer;
      const [c] = makeKit([{ id: pre + n, k, x: clamp(x, -4.2, 4.2), z: Math.max(-3.6, z) }]); kitList.push(c); addComp(c); changed(); renderPanel();
    },
  };

  /* ---------- panel ---------- */
  function measure() {
    const rows = circuit.kit.filter((c) => !['switch', 'breaker'].includes(c.k)).map((c) => `<tr><td>${esc(COMPS[c.k].name)} ${esc(c.id)}</td><td>${fmt(circuit.U[c.id] || 0)} V</td><td>${Math.abs(circuit.I[c.id] || 0) < 0.1 ? `${fmt((circuit.I[c.id] || 0) * 1000, 1)} mA` : `${fmt(circuit.I[c.id])} A`}</td></tr>`).join('');
    return `<table class="meas"><tr><th>Asbob</th><th>U</th><th>I</th></tr>${rows}</table>`;
  }
  function renderPanel() {
    const task = ctx.taskActive(), c = sel?.comp, R = c?.k === 'rheo', broken = circuit && Object.keys(circuit.broken).length;
    panel.innerHTML = `
      ${c || sel?.wire ? `<div class="card"><h3>${c ? esc(COMPS[c.k].name) : 'Tanlangan sim'}</h3>${R ? `<div class="ln"><span>Qarshilik</span><b id="rhv">${fmt(st[c.id] ?? c.R / 2, 1)} Ω</b></div><input type="range" id="rh" min="0.1" max="${c.R}" step="0.1" value="${st[c.id] ?? c.R / 2}" aria-label="Reostat qarshiligi">` : ''}<div class="acts">${c && ['switch', 'breaker'].includes(c.k) ? '<button class="btn on" data-act="tog">Holatini o‘zgartirish</button>' : ''}${sel.wire ? '<button class="btn" data-act="delwire">Simni olib tashlash</button>' : ''}${c && topic.free ? '<button class="btn" data-act="delcomp">Asbobni olib tashlash</button>' : ''}</div></div>` : ''}
      ${topic.free ? `<div class="card"><h3>Asboblar javoni</h3><div class="parts">${topic.palette.map((k) => `<button data-act="add" data-v="${k}">+ ${esc(COMPS[k].name)}</button>`).join('')}</div></div>` : ''}
      <div class="card"><h3>Zanjir holati</h3><p class="diag" id="diag"></p><div class="acts">${broken ? '<button class="btn pri" data-act="repair">Buzilganini almashtirish</button>' : ''}<button class="btn" data-act="clear">Tozalash</button><button class="btn ${showFlow ? 'on' : ''}" data-act="flow">Tok oqimi</button></div></div>
      ${!task && topic.guide.length ? `<div class="card"><h3>Qanday ulanadi? Qadam-baqadam</h3><div class="acts"><button class="btn" data-act="back" ${guideAt ? '' : 'disabled'}>← Orqaga</button><button class="btn pri" data-act="next" ${guideAt >= topic.guide.length ? 'disabled' : ''}>${guideAt ? 'Keyingi sim →' : 'Boshlash'}</button><button class="btn ${auto ? 'on' : ''}" data-act="auto">${auto ? 'To‘xtatish' : 'Avtomatik ko‘rsat'}</button></div><ol class="steps">${topic.guide.map((g, i) => `<li class="${i < guideAt ? 'done' : i === guideAt ? 'now' : ''}">${esc(g[2])}</li>`).join('')}</ol></div>` : ''}
      ${!task && topic.demos.length ? `<div class="card"><h3>Xato ulansa nima bo‘ladi?</h3><div class="acts col">${topic.demos.map((d, i) => `<button class="btn danger" data-act="demo" data-v="${i}">${esc(d.name)}</button>`).join('')}</div></div>` : ''}
      ${topic.scheme ? `<div class="card"><h3>Elektr sxemasi</h3>${schemeSvg(topic.scheme)}</div>` : ''}
      <div class="card"><h3>O‘lchovlar</h3><div id="meas"></div></div>`;
    live();
    panel.querySelector('#rh')?.addEventListener('input', (e) => { st[c.id] = +e.target.value; circuit.st = st; panel.querySelector('#rhv').textContent = `${fmt(st[c.id], 1)} Ω`; checkAt = time + 0.9; });
  }
  function live() { const m = panel.querySelector('#meas'), d = panel.querySelector('#diag'); if (m && circuit) m.innerHTML = measure(); if (d && circuit) d.textContent = diagnose(circuit); }
  const onAct = (e) => { const b = e.target.closest('[data-act]'); if (!b) return; const { act, v } = b.dataset; if (act === 'tog') toggle(sel.comp); else if (acts[act]) acts[act](v); };

  changed(); renderPanel();
  const up = V(0, 1, 0), M4 = new THREE.Matrix4(), P = V();
  return {
    onAct, acts, get circuit() { return circuit; }, addWire, setSt(o) { Object.assign(st, o); checkAt = time + 0.9; }, termPos, items,
    taskStart() { auto = 0; guideAt = 0; reset(); ui.guide(null); }, taskEnd() { drawGuide(); }, renderPanel,
    dangerous: () => Object.keys(circuit.broken).length > 0,
    tick(dt) {
      time += dt; acc = Math.min(acc + dt, 0.1);
      while (acc >= 0.025) { acc -= 0.025; const n = wires.length; for (const e of step(circuit, 0.025)) onEvent(e); if (n !== wires.length) { acc = 0; break; } }
      for (const it of items.values()) it.model.tick?.(circuit, it.comp, dt, time, S);
      wires.forEach((w, i) => {
        const cw = circuit.wires[i]; if (!cw) return; const I = cw.I;
        if (w.grow < 1) { w.grow = Math.min(1, w.grow + dt * 1.6); w.tube.geometry.setDrawRange(0, Math.floor(w.grow * 48) * 48); }
        w.m.emissiveIntensity = clamp(cw.heat * 3 + Math.max(0, Math.abs(I) - 6) / 30, 0, 2.5) + (sel?.wire === w ? 0.35 + 0.2 * Math.sin(time * 6) : 0);
        const on = showFlow && Math.abs(I) > 0.0004 && w.grow >= 1; w.dots.visible = on; if (!on) return;
        w.ph = (w.ph + Math.sign(I) * dt * clamp(0.35 + Math.log10(1 + Math.abs(I) * 100) * 0.7, 0.35, 4) / w.len + 1) % 1; const n = w.dots.count;
        for (let k = 0; k < n; k++) { const u = ((k / n + w.ph) % 1) * 80, j = Math.floor(u); P.lerpVectors(w.pts[j], w.pts[Math.min(80, j + 1)], u - j); M4.makeScale(w.dots.userData.k, w.dots.userData.k, w.dots.userData.k).setPosition(P); w.dots.setMatrixAt(k, M4); } w.dots.instanceMatrix.needsUpdate = true;
      });
      const nx = !ctx.taskActive() && guideAt && guideAt < topic.guide.length ? topic.guide[guideAt] : null, ks = pending ? [pending] : nx && typeof nx[1] === 'string' ? [nx[0], nx[1]] : [];
      [ring, ring2].forEach((r, i) => { r.visible = Boolean(ks[i]); if (ks[i]) { r.position.copy(termPos(ks[i])).addScaledVector(up, 0.08); r.scale.setScalar(1 + 0.18 * Math.sin(time * 6)); } });
      if (auto && time - auto > 2.6) { if (guideAt >= topic.guide.length) { auto = 0; renderPanel(); } else { auto = time; guideNext(); } } else if (auto && !guideAt) guideNext();
      uiAcc += dt; if (uiAcc > 0.3) { uiAcc = 0; live(); }
      const q = ctx.current();
      if (q?.t === 'build' && checkAt && time > checkAt) { checkAt = 0; const ans = { w: wires.map((w) => [w.a, w.b]), st: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, Number(v)])) }; if (wires.length && checkBuild(topic, q.goal, ans)) ctx.submit(ans, true, 'Zanjir to‘g‘ri yig‘ildi!'); }
    },
  };
}

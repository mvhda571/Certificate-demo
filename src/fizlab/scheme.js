// Prinsipial elektr sxema (SVG): standart shartli belgilar.
const K = 44, PAD = 26;
const SYM = {
  battery: '<path d="M-22 0H-9M-9 -13V13M-3 -6V6M3 -13V13M9 -6V6M9 0H22"/><text x="-17" y="-9" class="s">+</text><text x="17" y="-9" class="s">−</text>',
  switch: '<path d="M-22 0H-11M-11 0L10 -11M11 0H22"/><circle cx="-11" cy="0" r="2.4" class="f"/><circle cx="11" cy="0" r="2.4" class="f"/>',
  lamp: '<path d="M-22 0H-12M12 0H22"/><circle r="12"/><path d="M-8.5 -8.5L8.5 8.5M-8.5 8.5L8.5 -8.5"/>',
  resistor: '<path d="M-22 0H-15M15 0H22"/><rect x="-15" y="-6" width="30" height="12"/>',
  rheo: '<path d="M-22 0H-15M15 0H22"/><rect x="-15" y="-6" width="30" height="12"/><path d="M-13 13L13 -13M13 -13l-7 1M13 -13l-1 7"/>',
  fuse: '<path d="M-22 0H22"/><rect x="-15" y="-6" width="30" height="12"/>',
  ammeter: '<path d="M-22 0H-12M12 0H22"/><circle r="12"/><text y="5">A</text>',
  voltmeter: '<path d="M-22 0H-12M12 0H22"/><circle r="12"/><text y="5">V</text>',
  motor: '<path d="M-22 0H-12M12 0H22"/><circle r="12"/><text y="5">M</text>',
  led: '<path d="M-22 0H-8M8 0H22M-8 -9V9L8 0ZM8 -9V9M1 -11l6 -7M7 -18l-4 1M7 -18l-1 4M7 -10l6 -7M13 -17l-4 1M13 -17l-1 4"/>',
  cap: '<path d="M-22 0H-4M-4 -12V12M4 -12V12M4 0H22"/><text x="-13" y="-6" class="s">+</text>',
  coil: '<path d="M-22 0H-16a4 4 0 0 1 8 0a4 4 0 0 1 8 0a4 4 0 0 1 8 0a4 4 0 0 1 8 0H22M-16 -9H16"/>',
  breaker: '<path d="M-22 0H-11M-11 0L10 -11M11 0H22M8 -3l6 6M8 3l6 -6"/>',
  mains: '<path d="M-22 0H-12M12 0H22"/><circle r="12"/><path d="M-7 0q3.5 -7 7 0t7 0"/>',
};
export function schemeSvg(list) {
  let mx = 0, my = 0, out = '';
  const X = (v) => PAD + v * K, Y = (v) => PAD + v * K;
  for (const [k, ...a] of list) {
    if (k === 'w') { out += `<polyline points="${a.map((v, i) => (i % 2 ? Y(v) : X(v))).join(' ')}"/>`; a.forEach((v, i) => { if (i % 2) my = Math.max(my, v); else mx = Math.max(mx, v); }); continue; }
    if (k === 'dot') { out += `<circle cx="${X(a[0])}" cy="${Y(a[1])}" r="3" class="f"/>`; continue; }
    const [x1, y1, x2, y2, txt] = a; mx = Math.max(mx, x1, x2); my = Math.max(my, y1, y2);
    if (k === 'box') { out += `<rect x="${X(x1)}" y="${Y(y1)}" width="${(x2 - x1) * K}" height="${(y2 - y1) * K}" rx="5"/><text x="${X((x1 + x2) / 2)}" y="${Y((y1 + y2) / 2) + 4}" class="s">${txt}</text>`; continue; }
    const cx = (X(x1) + X(x2)) / 2, cy = (Y(y1) + Y(y2)) / 2, L = Math.hypot(x2 - x1, y2 - y1) * K / 2, ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    out += `<g transform="translate(${cx} ${cy}) rotate(${ang})"><path d="M${-L} 0H-22M22 0H${L}"/>${SYM[k].replace(/<text([^>]*)>/g, (m, at) => (ang && !at.includes('class') ? `<text${at} transform="rotate(${-ang})">` : m))}</g>`;
  }
  return `<svg viewBox="0 0 ${mx * K + PAD * 2} ${my * K + PAD * 2}" class="scheme" role="img" aria-label="Elektr sxema">${out}</svg>`;
}

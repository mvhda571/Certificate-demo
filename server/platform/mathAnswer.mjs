// Yozma javobni songa aylantiradi: "13/12", "2+2√2+2√3", "2(1+√2)", "-√3/2", "π/6", "sqrt(7)", "3^2".
// Faqat son, + - * / ^, qavs, √ va π tushuniladi; boshqa har qanday belgi — null (matnli javob).
export function evalAnswer(value) {
  const text = String(value ?? '').toLowerCase().replace(/[\s°]+/g, '').replace(/,/g, '.').replace(/[−–—]/g, '-').replace(/[·×∙]/g, '*').replace(/:/g, '/')
    .replace(/sqrt/g, '√').replace(/pi/g, 'π').replace(/²/g, '^2').replace(/³/g, '^3').replace(/\.$/, '');
  if (!text || text.length > 80 || /[^\d.+\-*/^()√π]/.test(text)) return null;
  let i = 0;
  const primary = () => {
    if (text[i] === '(') { i += 1; const v = sum(); if (text[i] !== ')') throw new SyntaxError('qavs'); i += 1; return v; }
    if (text[i] === '√') { i += 1; return Math.sqrt(primary()); }
    if (text[i] === 'π') { i += 1; return Math.PI; }
    const number = text.slice(i).match(/^\d+(\.\d+)?/)?.[0];
    if (!number) throw new SyntaxError('son');
    i += number.length;
    return Number(number);
  };
  const power = () => { const base = primary(); if (text[i] !== '^') return base; i += 1; return base ** signed(power); };
  const signed = (next) => { if (text[i] !== '-' && text[i] !== '+') return next(); const minus = text[i] === '-'; i += 1; const v = next(); return minus ? -v : v; };
  const product = () => {
    let v = power();
    while (i < text.length && !'+-)'.includes(text[i])) {
      const op = '*/'.includes(text[i]) ? text[i] : '';
      i += op.length;
      const next = power();
      v = op === '/' ? v / next : v * next;
    }
    return v;
  };
  const sum = () => { let v = signed(product); while (text[i] === '+' || text[i] === '-') { const minus = text[i] === '-'; i += 1; const next = product(); v += minus ? -next : next; } return v; };
  try { const v = sum(); return i === text.length && Number.isFinite(v) ? v : null; } catch { return null; }
}

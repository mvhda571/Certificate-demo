// Kubok — reyting mukofoti.
// <Kubok tier="bronza | kumush | oltin | zumrad | yoqut | olmos" />  bosqich oshgan sari bezagi ko'payadi

const TIERS = {
  bronza: { level: 1, label: 'Bronza kubok', main: '#D9824A', dark: '#A85A2A', light: '#F4B88E' },
  kumush: { level: 2, label: 'Kumush kubok', main: '#B4BFCE', dark: '#8390A5', light: '#E6EBF2' },
  oltin: { level: 3, label: 'Oltin kubok', main: '#FBBF24', dark: '#D08E00', light: '#FFE391' },
  zumrad: { level: 4, label: 'Zumrad kubok', main: '#17B88A', dark: '#087F5B', light: '#A3F3DA' },
  yoqut: { level: 5, label: 'Yoqut kubok', main: '#E8365F', dark: '#A3163F', light: '#FFB3C4' },
  olmos: { level: 6, label: 'Olmos kubok', main: '#58C4F0', dark: '#1F8ABC', light: '#D6F4FF' },
}
const GOLD = { main: '#FBBF24', dark: '#D08E00' }
const SPARK = 'M0 -16L4 -4L16 0L4 4L0 16L-4 4L-16 0L-4 -4Z'

// Bitiruv qalpog'i orqaga egilgan: taxtasining tagi va bosh qismining oldi ko'rinadi, popugi chetidan osiladi
function Cap() {
  return <>
    <g transform="rotate(-7 120 74)">
      <path d="M36 28L120 -4L204 28L120 58Z" fill="#8B5CF6" stroke="#8B5CF6" strokeWidth="5" strokeLinejoin="round" />
      <path d="M36 34L120 3L204 34L120 64Z" fill="#3C1587" stroke="#3C1587" strokeWidth="5" strokeLinejoin="round" />
      <path d="M80 38Q120 20 160 38L166 84H74Z" fill="#5B25BE" />
      <path d="M76 66Q120 52 164 66L166 84H74Z" fill="#7440DC" />
    </g>
    <path d="M200 20C206 26 206 34 206 44" fill="none" stroke={GOLD.main} strokeWidth="5" strokeLinecap="round" />
    <circle cx="199" cy="19" r="5" fill={GOLD.main} />
    <path d="M201 48H211L216 74H196Z" fill={GOLD.main} stroke={GOLD.main} strokeWidth="3" strokeLinejoin="round" />
    <path d="M199.5 54H212.5" stroke={GOLD.dark} strokeWidth="4" />
  </>
}

function Laurel({ color }) {
  const leaves = [-62, -44, -26, -8, 10]
  return [1, -1].map((side) => <g key={side} transform={side < 0 ? 'translate(240 0) scale(-1 1)' : undefined}>
    <path d="M60 236C32 214 22 180 30 146" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" />
    {leaves.map((a, i) => <path key={a} d="M0 0C-9 -7 -9 -20 0 -28C9 -20 9 -7 0 0Z" fill={color} transform={`translate(${[52, 39, 31, 28, 30][i]} ${[230, 214, 194, 172, 148][i]}) rotate(${a})`} />)}
    {[[46, 222, 34], [34, 202, 48], [29, 180, 58]].map(([x, y, a]) => <path key={y} d="M0 0C-7 -6 -7 -16 0 -23C7 -16 7 -6 0 0Z" fill={color} transform={`translate(${x} ${y}) rotate(${a})`} />)}
  </g>)
}

export function Kubok({ tier = 'oltin', className = '' }) {
  const c = TIERS[tier] ?? TIERS.bronza
  const n = c.level
  return <svg viewBox="8 -14 224 284" role="img" aria-label={c.label} className={className}>
    {n >= 4 && <Laurel color={n === 4 ? '#8BD450' : GOLD.main} />}
    <g fill="none" stroke={c.dark} strokeWidth="12" strokeLinecap="round">
      <path d="M72 90H46C42 124 58 146 86 150" /><path d="M168 90H194C198 124 182 146 154 150" />
    </g>
    {n >= 3 && <g fill={c.main}><circle cx="46" cy="90" r="9" /><circle cx="194" cy="90" r="9" /></g>}
    <Cap />
    <path d="M68 82H172V116C172 158 148 182 120 182C92 182 68 158 68 116Z" fill={c.main} />
    {n === 6 && <><path d="M120 92L152 116L120 180L88 116Z" fill={c.light} /><path d="M120 92L152 116H88Z" fill="#fff" /><path d="M120 116V180L88 116Z" fill="#A6E4FB" /></>}
    {n >= 2 && n < 6 && <path d="M68 104H172V116H68Z" fill={c.dark} />}
    {n < 6 && <path d="M83 98V118C83 138 89 151 98 160" fill="none" stroke={c.light} strokeWidth="9" strokeLinecap="round" />}
    {n === 5 && [106, 130, 154].map((x) => <path key={x} d={`M${x} 100L${x + 9} 110L${x} 120L${x - 9} 110Z`} fill={GOLD.main} />)}
    <rect x="58" y="74" width="124" height="18" rx="9" fill={c.dark} />
    <path d="M109 178H131V208H109Z" fill={c.dark} />
    {n >= 3 && <rect x="100" y="188" width="40" height="11" rx="5.5" fill={c.main} />}
    <path d="M92 206H148L156 222H84Z" fill={c.main} />
    {n < 3
      ? <><rect x="72" y="222" width="96" height="36" rx="9" fill="#5B25BE" /><rect x="96" y="234" width="48" height="12" rx="4" fill={c.light} /></>
      : <><rect x="78" y="221" width="84" height="22" rx="6" fill="#5B25BE" /><rect x="62" y="240" width="116" height="24" rx="7" fill="#3C1587" /><rect x="94" y="247" width="52" height="10" rx="4" fill={c.light} /></>}
    {n === 6 && [[20, 72, .8], [214, 118, .8], [26, 118, .65]].map(([x, y, k]) => <path key={y + x} d={SPARK} fill={GOLD.main} transform={`translate(${x} ${y}) scale(${k})`} />)}
  </svg>
}

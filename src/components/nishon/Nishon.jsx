import { useEffect, useRef, useState } from 'react'
import './Nishon.css'

// Nishon — Certificate Academy personaji: sertifikat muhri + sakkiz qirrali yulduz.
// <Nishon mood="topdi" className="w-32" />
// mood: salom | oyla | imtihon | dam | xato, natijaga qarab: zor | topdi | norm | xafa | yiqildi
// back: orqadan ko'rinishi (logotip faqat shu yerda)
// <NishonFlip /> — bosilganda orqasiga o'giriladi
// skin: oddiy | kumush | oltin (yutuqlar uchun)
// pro: qalpog'i tilla rang (Pro obuna)
// Bosilsa yoki sichqoncha ustiga kelsa harakatlanadi (REACTIONS); sakraganda qiyofasi ham bir zum o'zgaradi
// face: qo'l va lentasiz, avatar va kichik ikonka uchun

// tilt: gavda burchagi; legs: lenta burchaklari; look: ko'z siljishi; arms: [chap, o'ng] qo'l chizig'i
const DOWN_L = 'M104 214Q74 226 64 262'
const DOWN_R = 'M296 214Q326 226 336 262'
const MOODS = {
  salom: { tilt: -7, legs: [14, -14], look: [0, 0], arms: [DOWN_L, 'M294 206Q340 204 354 150'] },
  oyla: { tilt: 6, legs: [10, -10], look: [-12, -8], arms: ['M108 204Q46 214 100 250', 'M294 210Q338 214 334 156'] },
  topdi: { tilt: 0, legs: [30, -30], look: [0, 0], arms: ['M106 206Q60 204 46 150', 'M294 206Q340 204 354 150'] },
  zor: { tilt: 0, legs: [38, -38], look: [0, 0], arms: ['M106 200Q58 190 50 126', 'M294 200Q342 190 350 126'] },
  norm: { tilt: 4, legs: [8, -8], look: [0, 0], arms: [DOWN_L, 'M294 210Q336 216 346 176'] },
  xafa: { tilt: -4, legs: [3, -3], look: [0, 6], arms: ['M108 216Q86 236 90 270', 'M292 216Q314 236 310 270'] },
  yiqildi: { tilt: 13, legs: [64, -64], look: [0, 2], arms: ['M106 212Q66 234 62 286', 'M294 224Q334 244 340 290'], drop: 62 },
  xato: { tilt: 7, legs: [10, -10], look: [-4, 4], arms: [DOWN_L, 'M294 212Q326 226 362 206'] },
  imtihon: { tilt: 0, legs: [6, -6], look: [0, 2], arms: [DOWN_L, DOWN_R] },
  dam: { tilt: 7, legs: [12, -12], look: [0, 4], arms: [DOWN_L, DOWN_R] },
}

// face — ko'z, og'iz va orqadagi logotip rangi
const SKINS = {
  oddiy: { body: '#8B5CF6', rim: '#6D3FE0', face: '#fff', top: '#5B25BE', side: '#3C1587', tassel: '#FBBF24', knot: '#B87708' },
  kumush: { body: '#C5CEDB', rim: '#8E9BB0', face: '#1E293B', top: '#5B25BE', side: '#3C1587', tassel: '#FBBF24', knot: '#B87708' },
  oltin: { body: '#FBBF24', rim: '#D99400', face: '#3B1F05', top: '#5B25BE', side: '#3C1587', tassel: '#FFE08A', knot: '#D99400' },
}

// Pro qalpog'i. Oltin Nishonning tanasi ham sariq, shuning uchun unda qalpoq ochroq va yon tomoni to'qroq.
const PRO_CAP = {
  oddiy: { top: '#FBBF24', side: '#B87708', tassel: '#FDE68A', knot: '#92400E' },
  kumush: { top: '#FBBF24', side: '#B87708', tassel: '#FDE68A', knot: '#92400E' },
  oltin: { top: '#FDE68A', side: '#A85D06', tassel: '#7C3AED', knot: '#4C1D95' },
}

// Tegilganda: har bosishda navbatdagisi (transform, oyoq ostidan)
const REACTIONS = [
  { ms: 900, frames: [{ transform: 'none' }, { transform: 'scale(1.12, .84)', offset: .15 }, { transform: 'translateY(-46px) scale(.95, 1.07)', offset: .42 }, { transform: 'scale(1.1, .88)', offset: .68 }, { transform: 'translateY(-10px)', offset: .84 }, { transform: 'none' }] },
  { ms: 800, frames: [{ transform: 'none' }, { transform: 'rotate(-13deg)', offset: .18 }, { transform: 'rotate(12deg)', offset: .38 }, { transform: 'rotate(-8deg)', offset: .58 }, { transform: 'rotate(5deg)', offset: .78 }, { transform: 'none' }] },
  { ms: 950, frames: [{ transform: 'none' }, { transform: 'translateY(-26px) scaleX(.05)', offset: .25 }, { transform: 'translateY(-34px) scaleX(-1)', offset: .45 }, { transform: 'translateY(-20px) scaleX(.05)', offset: .65 }, { transform: 'scale(1.08, .9)', offset: .85 }, { transform: 'none' }] },
  { ms: 750, frames: [{ transform: 'none' }, { transform: 'scale(1.2, .72)', offset: .22 }, { transform: 'scale(.86, 1.16)', offset: .48 }, { transform: 'scale(1.07, .94)', offset: .72 }, { transform: 'none' }] },
]
const HOVER = { ms: 520, frames: [{ transform: 'none' }, { transform: 'rotate(-6deg)', offset: .3 }, { transform: 'rotate(5deg)', offset: .65 }, { transform: 'none' }] }
// Bosilganda bir zumga ko'rinadigan qiyofa: xafa va yiqilgan Nishon dadillanadi, qolganlari quvonadi
const CHEER = { topdi: 'zor', zor: 'zor', xafa: 'norm', yiqildi: 'norm' }

function useReaction() {
  const group = useRef(null)
  const count = useRef(0)
  const timer = useRef(0)
  const [cheer, setCheer] = useState(false)
  const [touched, setTouched] = useState(false)
  useEffect(() => () => clearTimeout(timer.current), [])
  const play = ({ frames, ms }) => {
    if (!group.current?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    group.current.getAnimations().forEach((item) => item.cancel())
    group.current.animate(frames, { duration: ms, easing: 'ease-in-out' })
  }
  const poke = (event) => {
    // Karta (havola) ichida turganda ham Nishonga tegish boshqa sahifaga olib ketmaydi
    event.preventDefault()
    event.stopPropagation()
    play(REACTIONS[count.current++ % REACTIONS.length])
    setTouched(true)
    setCheer(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCheer(false), 1400)
  }
  const hover = (event) => { if (event.pointerType === 'mouse' && !cheer) play(HOVER) }
  return { group, cheer, touched, poke, hover }
}

const SPARK = 'M0 -16L4 -4L16 0L4 4L0 16L-4 4L-16 0L-4 -4Z'

const stroke = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' }

function Eyes({ mood }) {
  const xs = [168, 232]
  if (mood === 'topdi') return xs.map((x) => <path key={x} d={`M${x - 16} 158Q${x} 130 ${x + 16} 158`} {...stroke} strokeWidth="13" />)
  if (mood === 'dam') return xs.map((x) => <path key={x} d={`M${x - 17} 146Q${x} 166 ${x + 17} 146`} {...stroke} strokeWidth="11" />)
  if (mood === 'zor') return xs.map((x) => [0, 45].map((a) => <rect key={`${x}-${a}`} x={x - 14} y={134} width="28" height="28" rx="3" fill="currentColor" transform={`rotate(${a} ${x} 148)`} />))
  if (mood === 'yiqildi') return <><path d="M154 134L180 148L154 162" {...stroke} strokeWidth="10" /><path d="M246 134L220 148L246 162" {...stroke} strokeWidth="10" /></>
  if (mood === 'xafa') return <>{xs.map((x) => <rect key={x} x={x - 10} y="136" width="20" height="30" rx="10" fill="currentColor" />)}<path d="M150 128L178 116M250 128L222 116" {...stroke} strokeWidth="8" /></>
  const h = { imtihon: 28, xato: 40, norm: 36 }[mood] ?? 48
  return xs.map((x) => <rect key={x} x={x - 11} y={148 - h / 2} width="22" height={h} rx="11" fill="currentColor" />)
}

function Mouth({ mood }) {
  if (mood === 'dam') return <ellipse className="ns-breath" cx="200" cy="200" rx="10" ry="12" fill="currentColor" />
  if (mood === 'zor') return <path d="M168 184H232Q230 226 200 226Q170 226 168 184Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
  if (mood === 'topdi') return <path d="M178 188H222Q220 216 200 216Q180 216 178 188Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
  const d = { salom: 'M182 194Q202 212 222 190', oyla: 'M190 201L212 197', xato: 'M184 198Q200 208 216 198', imtihon: 'M186 200H214', norm: 'M184 196Q202 204 218 192', xafa: 'M182 208Q200 190 218 208', yiqildi: 'M176 204Q184 192 192 202T208 202T224 200' }[mood]
  return <path d={d} {...stroke} strokeWidth="9" />
}

// Bitiruv qalpog'i: popugi taxtasining o'rtasidan osiladi
function Cap({ skin, mood }) {
  // Yiqilganda qalpoq qiyshayib qoladi, a'lo natijada osmonga uchadi
  const at = { dam: 'translate(4 6) rotate(7 200 92)', yiqildi: 'translate(34 12) rotate(17 200 92)', zor: 'translate(6 -16) rotate(-7 200 60)' }[mood]
  return <g transform={at}><g className="ns-cap">
    <path d="M138 44V92Q200 116 262 92V44Z" fill={skin.side} />
    <path d="M78 38L200 76L322 38V47L200 86L78 47Z" fill={skin.side} stroke={skin.side} strokeWidth="6" strokeLinejoin="round" />
    <path d="M78 38L200 0L322 38L200 76Z" fill={skin.top} stroke={skin.top} strokeWidth="6" strokeLinejoin="round" />
    <path d="M200 37L286 45Q298 47 298 58" fill="none" stroke={skin.tassel} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <ellipse cx="200" cy="37" rx="11" ry="6" fill={skin.tassel} />
    <g className="ns-tassel"><path d="M298 58V92" fill="none" stroke={skin.tassel} strokeWidth="6" strokeLinecap="round" /><path d="M291 94H305L310 126H286Z" fill={skin.tassel} stroke={skin.tassel} strokeWidth="4" strokeLinejoin="round" /><path d="M289 101H307" stroke={skin.knot} strokeWidth="4" /></g>
  </g></g>
}

// Sayt logotipi, orqasiga bosilgan
function BackLogo() {
  return <>
    <g transform="translate(400 0) scale(-1 1) translate(200 176) scale(.19) translate(-400 -333)" fill="currentColor">
      <path d="M58 248L400 43L740 247L540 367L338 247L400 208L538 290L607 248L400 122L190 248L461 411L400 449Z" />
      <path d="M156 343L220 381V436L400 542L578 436V381L642 343V475L400 620L156 475Z" />
      <path d="M91 262H105V395H91Z" /><circle cx="98" cy="412" r="22" /><path d="M86 428H110L126 508H72Z" />
    </g>
  </>
}

// O'ylayotganda bosh yonida so'roq belgisi suzadi
function Question({ face }) {
  return <g transform={face ? 'translate(338 30) rotate(10) scale(.95)' : 'translate(374 30) rotate(10) scale(1.2)'}><g className="ns-ask">
    <path d="M-21 -20C-21 -50 23 -50 23 -20C23 2 0 0 0 24" fill="none" stroke="#FBBF24" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
    <circle cy="50" r="8.5" fill="#FBBF24" />
  </g></g>
}

// Uxlaganda bosh yonidan z harflari birin-ketin ko'tariladi
function Snore() {
  return <g>{[[336, 48, 10], [362, 12, 14], [396, -32, 19]].map(([x, y, k], i) => <path key={x} className="ns-z" style={{ animationDelay: `${i * .5}s` }} d={`M${x - k} ${y - k}H${x + k}L${x - k} ${y + k}H${x + k}`} fill="none" stroke="#8B5CF6" strokeWidth={6 + i * 2} strokeLinecap="round" strokeLinejoin="round" />)}</g>
}

// Yulduzlar qalpoq atrofida aylanadi: orqa yarmi personaj ortidan, old yarmi oldidan o'tadi
function Orbit({ front = false }) {
  return <g className="ns-ring" transform="translate(246 116) rotate(10)"><svg x="-170" y={front ? 0 : -90} width="340" height="90" viewBox={`-170 ${front ? 0 : -90} 340 90`}>
    <g transform="scale(1 .44)"><g className="ns-orbit">{[0, 1, 2, 3, 4, 5, 6].map((i) => <g key={i} transform={`rotate(${i * 360 / 7}) translate(130 0) rotate(${-i * 360 / 7})`}><g className="ns-orbit-back"><path d={SPARK} fill="#FBBF24" transform="scale(1.35 3.07)" /></g></g>)}</g></g>
  </svg></g>
}

export function Nishon({ mood = 'salom', skin = 'oddiy', pro = false, back = false, face = false, animated = true, className = '', title }) {
  const { group, cheer, touched, poke, hover } = useReaction()
  const colors = SKINS[skin] ?? SKINS.oddiy
  const cap = pro ? PRO_CAP[skin] ?? PRO_CAP.oddiy : colors
  const base = MOODS[mood] ? mood : 'salom'
  const key = cheer ? CHEER[base] ?? 'topdi' : base
  const { tilt, legs, look, arms, drop = 0 } = MOODS[key]
  const arm = (i, color) => <path className={i ? 'ns-arm ns-right' : 'ns-arm ns-left'} d={arms[i]} fill="none" stroke={color} strokeWidth="22" strokeLinecap="round" />
  return <svg viewBox={face ? '44 -14 312 312' : '26 -24 348 414'} role="img" aria-label={title ?? 'Nishon'} onClick={poke} onPointerEnter={hover} className={`ns-${key} ns-touch ${animated ? 'ns-live' : ''} ${touched ? 'ns-touched' : ''} ${className}`}><g ref={group} className="ns-react">
    {key === 'yiqildi' && !face && <Orbit />}
    <g transform={back ? 'translate(400 0) scale(-1 1)' : drop ? `translate(-14 ${drop})` : undefined}><g className="ns-body">
      {!face && <>
        <g transform={`translate(166 236) rotate(${legs[0]})`}><path className="ns-leg ns-leg-0" d="M-27 0H27V136L0 114L-27 136Z" fill="#10B981" /></g>
        <g transform={`translate(234 236) rotate(${legs[1]})`}><path className="ns-leg ns-leg-1" d="M-27 0H27V136L0 114L-27 136Z" fill="#0A9A6B" /></g>
        {arm(0, '#10B981')}{arm(1, '#0A9A6B')}
      </>}
      <g transform={`rotate(${tilt} 200 162)`} color={colors.face}>
        {[0, 45].map((a) => <rect key={a} x="106" y="68" width="188" height="188" rx="20" fill={colors.body} transform={`rotate(${a} 200 162)`} />)}
        {/* Medal hoshiyasi: yulduz konturi, chiziqlari kesishmaydi */}
        {!back && [[80, colors.rim, 12], [74.5, colors.body, 8]].map(([r, color, rx]) => [0, 45].map((a) => <rect key={`${r}-${a}`} x={200 - r} y={162 - r} width={r * 2} height={r * 2} rx={rx} fill={color} transform={`rotate(${a} 200 162)`} />))}
        {back ? <BackLogo /> : <><g transform={`translate(${look[0]} ${look[1]})`}><g className="ns-eyes"><Eyes mood={key} /></g></g>
        <g transform={`translate(${look[0] / 2} 0)`}><Mouth mood={key} /></g></>}
        <Cap skin={cap} mood={key} />
      </g>
    </g></g>
    {key === 'zor' && !face && [[62, 74, 1.2], [340, 66, 1.4], [44, 250, .8], [358, 240, .9]].map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`}><path className="ns-spark" style={{ animationDelay: `${(x % 4) * .18}s` }} d={SPARK} fill="#FBBF24" /></g>)}
    {key === 'xafa' && !face && <path d="M156 178C146 192 148 202 156 202C164 202 166 192 156 178Z" fill="#7DD3FC" className="ns-tear" />}
    {key === 'yiqildi' && !face && <Orbit front />}
    {key === 'oyla' && !back && <Question face={face} />}
    {key === 'dam' && !face && !back && <Snore />}
    {skin === 'oltin' && !face && [[52, 112, 1.1], [352, 92, .8], [340, 318, 1]].map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`}><path className="ns-spark" style={{ animationDelay: `${(x % 5) * .3}s` }} d={SPARK} fill="#FBBF24" /></g>)}
  </g></svg>
}

export function NishonFlip({ className = '', ...props }) {
  const [turned, setTurned] = useState(false)
  return <button type="button" aria-pressed={turned} aria-label="Nishonni aylantirish" onClick={() => setTurned((v) => !v)} className={`ns-flip ${className}`}>
    <span className={`ns-card ${turned ? 'ns-turned' : ''}`}>
      <span className="ns-side"><Nishon {...props} /></span>
      <span className="ns-side ns-rear"><Nishon {...props} back /></span>
    </span>
  </button>
}

export default Nishon

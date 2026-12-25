import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAwards } from '../../store/useAwardsStore'
import { STREAK_GOAL } from '../../utils/streak'
import { Kubok } from './Kubok'
import { MyNishon } from './MyNishon'

const TIERS = ['bronza', 'kumush', 'oltin', 'zumrad', 'yoqut', 'olmos']

// Telefonda: o'rtada bitta katta kubok, yonlarida qo'shnilari. Barmoq bilan suriladi.
function CupSlider({ cups, current }) {
  const { t } = useTranslation()
  const track = useRef(null)
  const [active, setActive] = useState(current)

  const show = (index, behavior) => {
    const box = track.current
    const item = box?.children[index]
    if (item) box.scrollTo({ left: item.offsetLeft + item.offsetWidth / 2 - box.clientWidth / 2, behavior })
  }
  useEffect(() => { show(current, 'instant') }, [current])

  const onScroll = () => {
    const box = track.current
    setActive(Math.max(0, Math.min(TIERS.length - 1, Math.round(box.scrollLeft / box.children[0].offsetWidth))))
  }

  return <div className="sm:hidden">
    <p className="text-center text-xs font-bold text-slate-500 dark:text-slate-400">{t('nishon.total', { count: cups.length, total: TIERS.length })}</p>
    <ul ref={track} onScroll={onScroll} className="relative -mx-5 mt-2 flex snap-x snap-mandatory overflow-x-auto px-[33%] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{TIERS.map((tier, index) => {
      const won = cups.includes(tier)
      const on = index === active
      return <li key={tier} className="w-full shrink-0 snap-center text-center">
        <button type="button" onClick={() => show(index, 'smooth')} aria-current={index === current || undefined} className="mx-auto block">
          <Kubok tier={tier} className={`mx-auto h-36 w-auto origin-bottom transition duration-300 motion-reduce:transition-none ${on ? '' : 'scale-[.56]'} ${won ? '' : on ? 'opacity-60 grayscale' : 'opacity-40 grayscale'}`}/>
          <b className={`mt-2 block transition-opacity ${on ? 'text-base' : 'text-xs opacity-60'}`}>{t(`nishon.cup.${tier}`)}</b>
          {on && <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-bold ${index === current ? 'bg-violet-700 text-white' : 'text-slate-500 dark:text-slate-400'}`}>{index === current ? t(cups.length ? 'nishon.here' : 'nishon.first') : won ? t('nishon.won') : t(`nishon.rule.${tier}`)}</span>}
        </button>
      </li>
    })}</ul>
    <div aria-hidden="true" className="mt-3 flex justify-center gap-1.5">{TIERS.map((tier, index) => <i key={tier} className={`h-2 rounded-full transition-all ${index === active ? 'w-5 bg-violet-700 dark:bg-violet-400' : cups.includes(tier) ? 'w-2 bg-violet-300 dark:bg-violet-700' : 'w-2 bg-slate-200 dark:bg-slate-700'}`}/>)}</div>
  </div>
}

// Reyting sarlavhasidagi olti kubok va haftalik o'rin. Ma'lumotni server beradi (useAwardsStore).
export function CupRow() {
  const { t } = useTranslation()
  const awards = useAwards()
  if (!awards) return null
  const { cups, week, skin } = awards
  const current = Math.max(0, TIERS.findLastIndex(tier => cups.includes(tier)))
  return <div className="mt-5 border-t border-amber-200/60 pt-4 dark:border-white/10">
    <CupSlider cups={cups} current={current}/>
    <ul className="hidden grid-cols-6 gap-3 sm:grid">{TIERS.map(tier => {
      const won = cups.includes(tier)
      return <li key={tier} className="min-w-0 text-center">
        <Kubok tier={tier} className={`mx-auto h-24 w-auto ${won ? '' : 'opacity-40 grayscale'}`}/>
        <b className="mt-2 block truncate text-sm">{t(`nishon.cup.${tier}`)}</b>
        <span className="block text-xs text-slate-500 dark:text-slate-400">{won ? t('nishon.won') : t(`nishon.rule.${tier}`)}</span>
      </li>
    })}</ul>
    <div className="mt-4 text-center text-sm sm:text-left">
      {week.nextCup && <p className="font-semibold text-violet-700 dark:text-violet-300">{t(week.place ? 'nishon.week' : 'nishon.weekNone', { rank: week.place, cup: t(`nishon.cup.${week.nextCup}`), count: week.weeksLeft })}</p>}
      <p className="mt-1 text-slate-500 dark:text-slate-400">{t('nishon.how', { goal: STREAK_GOAL })}</p>
    </div>
    <div className="mt-4 flex items-center gap-4 rounded-2xl bg-violet-50 p-3 text-left dark:bg-violet-500/10">
      <MyNishon mood={skin === 'oltin' ? 'topdi' : 'norm'} className="h-16 w-auto shrink-0"/>
      <div className="min-w-0"><b className="text-sm">{t(`nishon.skin.${skin}`)}</b><p className="text-sm text-slate-600 dark:text-slate-300">{t(`nishon.next.${skin}`)}</p></div>
    </div>
  </div>
}

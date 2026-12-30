import { Fragment, useState } from 'react'
import { HiArrowLeft as FiArrowLeft, HiArrowRight as FiArrowRight, HiArrowsExpand as FiExpand, HiBookOpen as FiBookOpen, HiCheck as FiCheck, HiClock as FiClock, HiCollection as FiLayers, HiLightBulb as FiBulb, HiPencilAlt as FiEdit } from 'react-icons/hi'
import { useTranslation } from 'react-i18next'
import { MathText } from './MathText'

const STEPS = [['read', 'konspekt.stepRead', FiBookOpen], ['cards', 'konspekt.stepCards', FiLayers], ['quiz', 'konspekt.stepQuiz', FiEdit]]
// Rangli blokda ko'rsatiladigan bo'limlar (o'zbekcha, ruscha va inglizcha konspektlar).
const MAP_SECTIONS = ['Xotira xaritasi', 'Карта памяти', 'Memory map']
const MNEMONIC_SECTIONS = ['Eslab qolish hiylasi', 'Как запомнить', 'Memory trick', ...MAP_SECTIONS]
const HIGHLIGHT_SECTIONS = ['Asosiy g‘oya', 'Главная идея', 'Main idea', ...MNEMONIC_SECTIONS]
const HIGHLIGHT_BOX = 'rounded-2xl border border-orange-200 bg-orange-50/60 p-5 dark:border-orange-500/20 dark:bg-orange-500/5'
const headingClass = highlight => `mb-3 flex items-center gap-2 text-xs font-black uppercase tracking-[.2em] ${highlight ? 'text-orange-600 dark:text-orange-300' : 'text-slate-400'}`
// Modda ostidagi izoh: "> Izoh (qonun matni emas): ...", "> Izoh (qisqacha mazmun, rasmiy matn emas). ...".
const NOTE = /^>\s*((?:Izoh|Комментарий|Note) \([^)]+\))[:.]\s*(.+)$/
// Matni o'zbekcha qoladigan rasmiy kitoblarda bizning sarlavhalarimiz interfeys tilida chiqadi.
const HEADING_KEYS = { 'Asosiy g‘oya': 'main', 'Xotira xaritasi': 'map', 'Izoh (qonun matni emas)': 'note' }

function Inline({ text }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => part.startsWith('**') && part.endsWith('**')
    ? <strong key={index} className="font-extrabold text-slate-950 dark:text-white"><MathText text={part.slice(2, -2)}/></strong>
    : <Fragment key={index}><MathText text={part}/></Fragment>)
}

function Heading({ text }) {
  const { t } = useTranslation()
  return HEADING_KEYS[text] ? t(`konspekt.headings.${HEADING_KEYS[text]}`) : text
}

// Xotira xaritasi telefonda: har qator alohida kartochka (sarlavha katak ustida), yonga surish kerak emas.
function MapCards({ head, rows }) {
  return <ul className="space-y-2.5 sm:hidden">{rows.map((row, rowIndex) => <li key={rowIndex} className="rounded-xl border border-orange-200 bg-white p-4 dark:border-orange-500/20 dark:bg-slate-900"><dl className="space-y-2">{row.map((cell, cellIndex) => <div key={cellIndex}><dt className="text-xs font-bold text-orange-800 dark:text-orange-200">{head[cellIndex]}</dt><dd className={`break-words leading-6 ${cellIndex === 0 ? 'text-lg font-extrabold text-slate-950 dark:text-white' : ''}`}><Inline text={cell}/></dd></div>)}</dl></li>)}</ul>
}

function MarkdownBlock({ body, isMap = false }) {
  const lines = body.split('\n')
  const blocks = []
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line || line === '>') continue
    if (line.startsWith('|')) {
      const rows = []
      while (index < lines.length && lines[index].trim().startsWith('|')) { rows.push(lines[index].trim()); index += 1 }
      index -= 1
      const cells = rows.filter(row => !/^\|\s*-/.test(row)).map(row => row.slice(1, -1).split('|').map(cell => cell.trim()))
      const [head, ...rest] = cells
      if (isMap) blocks.push(<MapCards key={`cards-${index}`} head={head} rows={rest}/>)
      blocks.push(<div key={index} className={`overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 ${isMap ? 'hidden sm:block' : ''}`}><table className="w-full text-left text-sm"><thead className="bg-orange-50 text-orange-800 dark:bg-orange-500/10 dark:text-orange-200"><tr>{head.map((cell, cellIndex) => <th key={cellIndex} className="px-4 py-2.5 font-bold">{cell}</th>)}</tr></thead><tbody>{rest.map((row, rowIndex) => <tr key={rowIndex} className="border-t border-slate-100 dark:border-slate-800">{row.map((cell, cellIndex) => <td key={cellIndex} className="px-4 py-2.5 align-top"><Inline text={cell}/></td>)}</tr>)}</tbody></table></div>)
    } else if (/^(-|\d+\.)\s/.test(line)) {
      const items = []
      const ordered = /^\d+\./.test(line)
      while (index < lines.length && /^(-|\d+\.)\s/.test(lines[index].trim())) { items.push(lines[index].trim().replace(/^(-|\d+\.)\s+/, '')); index += 1 }
      index -= 1
      const List = ordered ? 'ol' : 'ul'
      blocks.push(<List key={index} className={`space-y-2 pl-5 ${ordered ? 'list-decimal' : 'list-disc'} marker:text-orange-500`}>{items.map((item, itemIndex) => <li key={itemIndex}><Inline text={item}/></li>)}</List>)
    } else if (NOTE.test(line)) {
      const [, title, text] = line.match(NOTE)
      blocks.push(<aside key={index} className={HIGHLIGHT_BOX}><p className={headingClass(true)}><FiBulb className="h-4 w-4"/><Heading text={title}/></p><p><Inline text={text}/></p></aside>)
    } else if (line.startsWith('>')) {
      blocks.push(<blockquote key={index} className="rounded-r-xl border-l-4 border-orange-400 bg-orange-50/60 px-4 py-2.5 italic text-slate-700 dark:bg-orange-500/10 dark:text-slate-200"><Inline text={line.replace(/^>\s*/, '')}/></blockquote>)
    } else {
      blocks.push(<p key={index}><Inline text={line}/></p>)
    }
  }
  return <div className="space-y-3 text-[15px] leading-7 text-slate-600 dark:text-slate-300">{blocks}</div>
}

function TopicText({ topic }) {
  return <div className="space-y-7">{topic.sections.map(section => {
    const highlight = HIGHLIGHT_SECTIONS.includes(section.heading)
    return <section key={section.heading} className={highlight ? HIGHLIGHT_BOX : ''}>
      <h3 className={headingClass(highlight)}>{MNEMONIC_SECTIONS.includes(section.heading) && <FiBulb className="h-4 w-4"/>}<Heading text={section.heading}/></h3>
      <MarkdownBlock body={section.body} isMap={MAP_SECTIONS.includes(section.heading)}/>
    </section>
  })}</div>
}

function Flashcards({ cards }) {
  const { t } = useTranslation()
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const card = cards[index]
  const go = (next) => { setIndex(next); setFlipped(false) }
  return <div>
    <p className="text-sm text-slate-500">{t('konspekt.cardHint', { current: index + 1, total: cards.length })}</p>
    <button type="button" onClick={() => setFlipped(value => !value)} className={`mt-4 grid min-h-56 w-full place-items-center rounded-3xl border-2 p-8 text-center transition ${flipped ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-500/10' : 'border-orange-300 bg-orange-50 hover:border-orange-400 dark:bg-orange-500/10'}`}>
      <span>
        <span className={`text-xs font-black uppercase tracking-[.25em] ${flipped ? 'text-emerald-600' : 'text-orange-500'}`}>{flipped ? t('konspekt.answer') : t('konspekt.question')}</span>
        <span className="mt-4 block text-xl font-black leading-snug text-slate-900 dark:text-white sm:text-2xl"><MathText text={flipped ? card.back : card.front}/></span>
      </span>
    </button>
    <div className="mt-4 flex items-center justify-between gap-3">
      <button type="button" disabled={index === 0} onClick={() => go(index - 1)} className="btn-secondary disabled:opacity-40"><FiArrowLeft/> {t('konspekt.prev')}</button>
      <div className="flex max-w-[11rem] flex-wrap justify-center gap-1.5">{cards.map((_, dot) => <span key={dot} className={`h-2 w-2 rounded-full ${dot === index ? 'bg-orange-500' : 'bg-slate-200 dark:bg-slate-700'}`}/>)}</div>
      <button type="button" disabled={index === cards.length - 1} onClick={() => go(index + 1)} className="btn-secondary disabled:opacity-40">{t('konspekt.next')} <FiArrowRight/></button>
    </div>
  </div>
}

export function KonspektLesson({ topic, done, best = -1, isLast, midtermAfter, testSize, durationMinutes, notice, onStartTest, onNext, onFinal, onMidterm }) {
  const { t } = useTranslation()
  const [step, setStep] = useState('read')

  return <div>
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="eyebrow text-orange-600">{topic.section}</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">{t('konspekt.topicHeading', { id: topic.id, title: topic.title })}</h2></div>{done && <span className="pill inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"><FiCheck/> {t('konspekt.mastered')}</span>}</div>
    {notice && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">{notice}</p>}
    <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800">{STEPS.map(([key, label, Icon], index) => <button type="button" key={key} onClick={() => setStep(key)} className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-bold transition sm:text-sm ${step === key ? 'bg-white text-orange-600 shadow-sm dark:bg-slate-700 dark:text-orange-300' : 'text-slate-500'}`}><Icon className="hidden h-4 w-4 sm:block"/>{index + 1}. {t(label)}</button>)}</div>

    <div className="mt-7">
      {step === 'read' && <><TopicText topic={topic}/><div className="mt-8 flex justify-end"><button type="button" onClick={() => setStep('cards')} className="btn-primary bg-orange-500 hover:bg-orange-600">{t('konspekt.toCards')} <FiArrowRight/></button></div></>}
      {step === 'cards' && <>{/* Til almashganda kartalar to'plami boshqa bo'ladi — holat (joriy karta) noldan boshlanadi. */}<Flashcards key={`${topic.id}:${topic.flashcards[0]?.front || ''}`} cards={topic.flashcards}/><div className="mt-8 flex justify-end"><button type="button" onClick={() => setStep('quiz')} className="btn-primary bg-orange-500 hover:bg-orange-600">{t('konspekt.toQuiz')} <FiArrowRight/></button></div></>}
      {step === 'quiz' && <div className="rounded-3xl border border-orange-200 bg-orange-50/60 p-6 dark:border-orange-500/20 dark:bg-orange-500/5 sm:p-8">
        <p className="eyebrow text-orange-600">{t('konspekt.stepQuiz')}</p>
        <h3 className="mt-2 text-2xl font-black">{topic.title}</h3>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <span className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold dark:bg-slate-900"><FiEdit className="text-orange-500"/> {t('konspekt.quizCount', { count: testSize })}</span>
          <span className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold dark:bg-slate-900"><FiClock className="text-orange-500"/> {t('konspekt.minutes', { count: durationMinutes })}</span>
          <span className="flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold dark:bg-slate-900"><FiExpand className="text-orange-500"/> {t('konspekt.fullscreen')}</span>
        </div>
        <p className="mt-5 text-sm leading-6 text-slate-600 dark:text-slate-300">{t('konspekt.quizInfo')}</p>
        {!done && best >= 0 && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">{t('konspekt.needScore', { percent: best })}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={onStartTest} className="btn-primary bg-orange-500 hover:bg-orange-600">{done ? t('konspekt.retakeTest') : best >= 0 ? t('konspekt.redo') : t('konspekt.startTest')} <FiArrowRight/></button>
          {midtermAfter && <button type="button" onClick={onMidterm} className="btn-secondary"><FiEdit/> {t('konspekt.midterm')}</button>}
          {(isLast ? <button type="button" onClick={onFinal} className="btn-secondary">{t('konspekt.final')} <FiArrowRight/></button> : <button type="button" onClick={onNext} className="btn-secondary">{t('konspekt.nextTopic')} <FiArrowRight/></button>)}
        </div>
      </div>}
    </div>
  </div>
}

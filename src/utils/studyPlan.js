import { findKonspektCourse, historyTracks, localize } from '../data/konspekt/index.js'

const GRADES = { grade9: '9', grade10: '10' }
const MATH = [['algebra', 'Algebra', 'Алгебра', 'Algebra'], ['geometriya', 'Geometriya', 'Геометрия', 'Geometry']]
const LANGUAGE = ['uz', 'ru', 'en']

// Fan bo'yicha shu sinfdagi kurslar va ularning sahifasi.
function coursesOf(subject, grade, lang) {
  if (subject === 'matematika') return MATH.map(([track, ...names]) => ({ entry: findKonspektCourse(grade, track, subject), track: names[Math.max(0, LANGUAGE.indexOf(lang))], to: `/subjects/matematika/grade/${grade}/${track}` }))
  if (subject === 'tarix') return (historyTracks[grade] || []).map(item => ({ entry: findKonspektCourse(grade, item.id), track: localize(item, lang).title, to: `/subjects/tarix/grade/${grade}/${item.id}` }))
  if (subject === 'ona-tili-adabiyot') return ['ona-tili', 'adabiyot'].map(section => { const entry = findKonspektCourse(grade, null, section); return { entry, track: localize(entry, lang)?.title, to: `/subjects/ona-tili-adabiyot/grade/${grade}/${section}` } })
  if (['fizika', 'biologiya', 'kimyo', 'huquq'].includes(subject)) return [{ entry: findKonspektCourse(grade, null, subject), to: `/subjects/${subject}/grade/${grade}` }]
  return []
}

// Har tanlangan fan uchun bitta keyingi dars: kam o'zlashtirilgan yo'nalishning birinchi yakunlanmagan mavzusi.
export function studyPlan(profile, completed, lang = 'uz') {
  const grade = GRADES[profile.learnerStage] || '11'
  return (profile.focusSubjects || []).flatMap(subject => {
    const options = coursesOf(subject, grade, lang).filter(item => item.entry).map(item => {
      const topics = (localize(item.entry, lang) || item.entry).course.topics
      const done = topics.filter(topic => completed[`${item.entry.key}:${topic.id}`]).length
      return { ...item, total: topics.length, done, topic: topics.find(topic => !completed[`${item.entry.key}:${topic.id}`]) || null }
    }).sort((a, b) => a.done / a.total - b.done / b.total)
    const [best] = options
    return best ? [{ subject, grade, track: best.track, topic: best.topic, done: best.done, total: best.total, to: `${best.to}?dars=1` }] : []
  })
}

import { useTranslation } from 'react-i18next'
import { useLearningStore } from '../store/useLearningStore'
import { historyGrades } from '../data/historyCurriculum'
import { courseSubject, curriculumInfo, findKonspektCourse, konspektCourses } from '../data/konspekt'

const konspektTotal = subject => Object.values(konspektCourses).filter(entry => courseSubject(entry) === subject).reduce((sum, entry) => sum + entry.course.topics.length, 0)
// `skip(grade)` — o'rniga konspekt kursi ochiladigan eski darslik sinflari hisobga olinmaydi.
const countLessons = (data, skip = () => false) => Object.entries(data).reduce((sum, [key, grade]) => sum + (grade.available === false || skip(key) ? 0 : (grade.lessons?.length || 0)), 0)
// Tarix: 5-sinf eski darslari + 6–11-sinf konspekt kurslarining mavzulari.
const historyTotal = countLessons(historyGrades) + konspektTotal('tarix')
const subjects = [
  { id: 'matematika', color: '#3b82f6', total: countLessons(curriculumInfo.matematika, grade => Object.values(konspektCourses).some(entry => courseSubject(entry) === 'matematika' && entry.grade === grade)) + konspektTotal('matematika') },
  { id: 'ona-tili', color: '#8b5cf6', total: countLessons(curriculumInfo['ona-tili'], grade => findKonspektCourse(grade, null, 'ona-tili')) + konspektTotal('ona-tili') },
  { id: 'adabiyot', color: '#f43f5e', total: countLessons(curriculumInfo.adabiyot, grade => findKonspektCourse(grade, null, 'adabiyot')) + konspektTotal('adabiyot') },
  { id: 'tarix', color: '#f97316', total: historyTotal },
  { id: 'fizika', color: '#0ea5e9', total: konspektTotal('fizika') },
  { id: 'biologiya', color: '#10b981', total: konspektTotal('biologiya') },
  { id: 'kimyo', color: '#14b8a6', total: konspektTotal('kimyo') },
  { id: 'huquq', color: '#d97706', total: konspektTotal('huquq') },
]

function SubjectPieChart({ title, color, completed, total }) {
  const { t } = useTranslation()
  const percent = total ? Math.min(100, Math.round(completed / total * 100)) : 0
  const radius = 44
  const circumference = 2 * Math.PI * radius
  return <article className="card-panel flex items-center gap-5 p-5"><div className="relative h-28 w-28 shrink-0" role="img" aria-label={t('ui.charts.aria', { title, percent })}><svg viewBox="0 0 104 104" className="h-full w-full -rotate-90"><circle cx="52" cy="52" r={radius} fill="none" stroke="currentColor" strokeWidth="10" className="text-slate-100 dark:text-slate-800"/><circle cx="52" cy="52" r={radius} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - percent / 100)} className="transition-all duration-700"/></svg><strong className="absolute inset-0 grid place-items-center text-xl">{percent}%</strong></div><div><h3 className="font-bold">{title}</h3><p className="mt-2 text-sm text-slate-500">{t('ui.charts.done', { completed, total })}</p></div></article>
}

export function SubjectProgressCharts() {
  const { t } = useTranslation()
  const completed = useLearningStore(state => state.completed)
  const completedKeys = Object.keys(completed).filter(key => completed[key])
  const countFor = id => completedKeys.filter(key => key.split(':')[0] === id || key.split(':')[0].startsWith(`${id}-`)).length
  return <section><div className="mb-4"><p className="eyebrow text-blue-600">{t('ui.charts.eyebrow')}</p><h2 className="mt-1 text-2xl font-black">{t('ui.charts.title')}</h2></div><div className="grid gap-5 md:grid-cols-2">{subjects.map(subject => <SubjectPieChart key={subject.id} {...subject} title={t(`mock.subjects.${subject.id === 'ona-tili' ? 'til' : subject.id}`)} completed={countFor(subject.id)}/>)}</div></section>
}

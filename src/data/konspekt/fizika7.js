import { buildCourse } from './buildCourse'
import quiz from './fizika-7/quiz.json'
import flashcards from './fizika-7/flashcards-1.json'

// 7-sinf "Fizika" konspektlari: har bir .md fayl bitta bob (manba: content/fizika.md).
const files = import.meta.glob('./fizika-7/*.md', { query: '?raw', import: 'default', eager: true })

// Oraliq va yakuniy test mavzu savollari va kartalardan tuziladi (HistoryProgram), alohida exams.json yo'q.
export const physics7Course = buildCourse({ files, quiz, exams: { midterm: [], final: [] }, flashcards, midtermLastTopic: 4 })

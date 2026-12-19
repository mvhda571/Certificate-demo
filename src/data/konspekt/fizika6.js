import { buildCourse } from './buildCourse'
import quiz from './fizika-6/quiz.json'
import flashcards from './fizika-6/flashcards-1.json'

// 6-sinf "Fizika" konspektlari: har bir .md fayl bitta bob (manba: content/fizika.md).
const files = import.meta.glob('./fizika-6/*.md', { query: '?raw', import: 'default', eager: true })

// Oraliq va yakuniy test mavzu savollari va kartalardan tuziladi (HistoryProgram), alohida exams.json yo'q.
export const physics6Course = buildCourse({ files, quiz, exams: { midterm: [], final: [] }, flashcards, midtermLastTopic: 4 })

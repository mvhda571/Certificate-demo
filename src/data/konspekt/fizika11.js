import { buildCourse } from './buildCourse'
import quiz from './fizika-11/quiz.json'
import flashcards from './fizika-11/flashcards-1.json'

// 11-sinf "Fizika" konspektlari: har bir .md fayl bitta bob (manba: content/fizika.md).
const files = import.meta.glob('./fizika-11/*.md', { query: '?raw', import: 'default', eager: true })

// Oraliq va yakuniy test mavzu savollari va kartalardan tuziladi (HistoryProgram), alohida exams.json yo'q.
export const physics11Course = buildCourse({ files, quiz, exams: { midterm: [], final: [] }, flashcards, midtermLastTopic: 4 })

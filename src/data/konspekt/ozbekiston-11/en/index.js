// ozbekiston-11: English translation — konspektlar, testlar va flesh-kartalar (scripts/translate-konspekt.mjs).
import quiz from './quiz.json'
import exams from './exams.json'
import flashcards from './flashcards.json'

const files = import.meta.glob('./*.md', { query: '?raw', import: 'default', eager: true })

export default { files, quiz, exams, flashcards }

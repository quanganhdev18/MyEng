import rawBank from './bank.generated.json'
import type { Bank, Lesson, Passage, Question } from '../domain/types'

const questions = rawBank.questions as Question[]
const passages: Passage[] = rawBank.passages
const lessons = rawBank.lessons as Lesson[]

export const bank: Bank = {
  questions: Object.fromEntries(questions.map(question => [question.id, question])),
  passages: Object.fromEntries(passages.map(passage => [passage.id, passage])),
  lessons,
}

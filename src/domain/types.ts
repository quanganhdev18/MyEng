export const questionTypes = ['single', 'cloze', 'error', 'multi', 'truefalse', 'reading'] as const
export const levels = ['A1', 'A2', 'B1', 'B2'] as const
export const keys = ['A', 'B', 'C', 'D', 'E', 'F'] as const

export type QuestionType = typeof questionTypes[number]
export type Level = typeof levels[number]
export type Key = typeof keys[number]
export interface Option { key: Key; text: string }
export interface Question {
  id: string
  set: string
  type: QuestionType
  level: Level
  topic: string
  passageId?: string
  prompt: string
  options: Option[]
  answers: Key[]
  explanation: string
  howTo: string
  contentHash: string
}
export interface Passage { id: string; title: string; content: string }
export interface Lesson { id: string; number: number; title: string; level: Level; questionIds: string[] }
export interface Bank {
  questions: Record<string, Question>
  passages: Record<string, Passage>
  lessons: Lesson[]
}

export const typeNames: Record<QuestionType, string> = {
  single: 'Chọn một đáp án',
  cloze: 'Điền chỗ trống',
  error: 'Tìm lỗi sai',
  multi: 'Chọn nhiều đáp án',
  truefalse: 'Đúng hoặc sai',
  reading: 'Đọc hiểu',
}

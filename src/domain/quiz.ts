import { keys } from './types'
import type { Bank, Key, Question, QuestionType } from './types'

export interface Attempt { picked: Key[]; correct: boolean; contentHash: string }
export interface Progress {
  attempts: number
  correct: number
  lastCorrect: boolean | null
  lastAnswer: Key[]
  lastAt: number | null
  flagged: boolean
  contentHash: string
}
export interface Session {
  runId: string
  title: string
  source: string
  ids: string[]
  hashes: Record<string, string>
  position: number
  answers: Record<string, Attempt>
  optionOrders: Record<string, Key[]>
  drafts: Record<string, Key[]>
  finished: boolean
}
export interface Settings { shuffleQuestions: boolean; shuffleOptions: boolean }
export const defaultSettings: Settings = { shuffleQuestions: false, shuffleOptions: false }

export function grade(question: Question, picked: Key[]) {
  const selected = new Set(picked)
  return selected.size === picked.length && selected.size === question.answers.length
    && question.answers.every(key => selected.has(key))
}

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const list = [...items]
  for (let index = list.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    ;[list[index], list[other]] = [list[other], list[index]]
  }
  return list
}

export function createSession(
  bank: Bank, ids: string[], title: string, source: string, settings: Settings,
): Session {
  const unique = [...new Set(ids)].filter(id => bank.questions[id])
  const ordered = settings.shuffleQuestions
    ? [...shuffle(unique.filter(id => bank.questions[id].type !== 'reading')),
      ...unique.filter(id => bank.questions[id].type === 'reading')]
    : unique
  const optionOrders: Session['optionOrders'] = {}
  const hashes: Session['hashes'] = {}
  for (const id of ordered) {
    const question = bank.questions[id]
    hashes[id] = question.contentHash
    if (settings.shuffleOptions && question.type !== 'error' && question.type !== 'truefalse') {
      optionOrders[id] = shuffle(question.options.map(option => option.key))
    }
  }
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return { runId, title, source, ids: ordered, hashes, position: 0, answers: {}, optionOrders, drafts: {}, finished: false }
}

export function displayOptions(question: Question, order?: Key[]) {
  const original = question.options
  const arranged = order ? order.map(key => original.find(option => option.key === key)!) : original
  return arranged.map((option, index) => ({ ...option, label: keys[index] }))
}

export function summarize(session: Session, bank: Bank) {
  const byType: Partial<Record<QuestionType, { correct: number; total: number; answered: number }>> = {}
  const wrong: string[] = []
  let correct = 0
  let answered = 0
  for (const id of session.ids) {
    const type = bank.questions[id].type
    const stats = byType[type] ??= { correct: 0, total: 0, answered: 0 }
    const attempt = session.answers[id]
    stats.total++
    if (!attempt) continue
    answered++
    stats.answered++
    if (attempt.correct) {
      correct++
      stats.correct++
    } else {
      wrong.push(id)
    }
  }
  return { correct, answered, total: session.ids.length, wrong, byType }
}

import { defaultSettings, grade } from '../domain/quiz'
import type { Attempt, Progress, Session, Settings } from '../domain/quiz'
import type { Bank, Key, Question } from '../domain/types'

export const storageKey = 'eq:v1:state'
const corruptKey = `${storageKey}:corrupt`
const unavailable = 'Trình duyệt không lưu được tiến độ. Tiến độ hiện chỉ được giữ trong tab này.'
const recovered = 'Dữ liệu lưu trên trình duyệt bị lỗi và đã được khởi tạo lại.'

export interface StudyState {
  progress: Record<string, Progress>
  session: Session | null
  settings: Settings
}

interface StorageAccess {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
const nonnegative = (value: unknown) =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0
const validKeys = (value: unknown, question: Question): Key[] => Array.isArray(value)
  ? [...new Set(value.filter((key): key is Key => question.options.some(option => option.key === key)))]
  : []
const empty = (): StudyState => ({ progress: {}, session: null, settings: { ...defaultSettings } })

function restoreSession(value: unknown, bank: Bank): Session | null {
  const record = object(value)
  const { runId, title, source } = record
  if (!Array.isArray(record.ids) || typeof runId !== 'string' || typeof title !== 'string' || typeof source !== 'string') return null
  const storedHashes = object(record.hashes)
  const ids = [...new Set(record.ids.filter((id): id is string =>
    typeof id === 'string' && Object.hasOwn(bank.questions, id) && bank.questions[id].contentHash === storedHashes[id]))]
  if (!ids.length) return null
  const previousId = record.ids[nonnegative(record.position)]
  const matchingPosition = ids.indexOf(previousId)
  const position = matchingPosition >= 0 ? matchingPosition : Math.min(nonnegative(record.position), ids.length - 1)
  const answers: Record<string, Attempt> = {}
  const drafts: Record<string, Key[]> = {}
  const optionOrders: Record<string, Key[]> = {}
  const hashes: Record<string, string> = {}
  const storedAnswers = object(record.answers)
  const storedDrafts = object(record.drafts)
  const storedOptions = object(record.optionOrders)
  for (const id of ids) {
    const question = bank.questions[id]
    hashes[id] = question.contentHash
    const answer = object(storedAnswers[id])
    const picked = validKeys(answer.picked, question)
    const limit = question.type === 'multi' ? question.options.length : 1
    if (answer.contentHash === question.contentHash && picked.length > 0 && picked.length <= limit) {
      answers[id] = { picked, correct: grade(question, picked), contentHash: question.contentHash }
    }
    const draft = validKeys(storedDrafts[id], question)
    if (!answers[id] && question.type === 'multi' && draft.length) drafts[id] = draft
    const order = validKeys(storedOptions[id], question)
    if (order.length === question.options.length && question.type !== 'truefalse' && question.type !== 'error') optionOrders[id] = order
  }
  return { runId, title, source, ids, hashes, position, answers, drafts, optionOrders, finished: record.finished === true }
}

function restore(value: unknown, bank: Bank): StudyState {
  const record = object(value)
  if (record.schemaVersion !== 1) throw new Error('Phiên bản lưu trữ không hợp lệ')
  const progress: StudyState['progress'] = {}
  const savedProgress = object(record.progress)
  for (const [id, value] of Object.entries(savedProgress)) {
    if (!Object.hasOwn(bank.questions, id)) continue
    const question = bank.questions[id]
    const entry = object(value)
    if (question.contentHash !== entry.contentHash) continue
    const attempts = nonnegative(entry.attempts)
    progress[id] = {
      attempts,
      correct: Math.min(nonnegative(entry.correct), attempts),
      flagged: entry.flagged === true,
      lastCorrect: attempts > 0 && typeof entry.lastCorrect === 'boolean' ? entry.lastCorrect : null,
      lastAnswer: validKeys(entry.lastAnswer, question),
      lastAt: nonnegative(entry.lastAt) || null,
      contentHash: question.contentHash,
    }
  }
  const settings = object(record.settings)
  return {
    progress,
    session: restoreSession(record.session, bank),
    settings: { shuffleQuestions: settings.shuffleQuestions === true, shuffleOptions: settings.shuffleOptions === true },
  }
}

export function createStudyStore(bank: Bank, access: StorageAccess) {
  const listeners = new Set<() => void>()
  let snapshot: { study: StudyState; warning: string } = { study: empty(), warning: '' }
  let memoryOnly = false

  function read() {
    if (memoryOnly) return snapshot
    let text: string | null
    try {
      text = access.getItem(storageKey)
    } catch {
      memoryOnly = true
      return { study: snapshot.study, warning: unavailable }
    }
    if (text === null) return { study: empty(), warning: snapshot.warning }
    try {
      return { study: restore(JSON.parse(text), bank), warning: snapshot.warning }
    } catch {
      const study = empty()
      try {
        access.setItem(corruptKey, text)
        access.setItem(storageKey, JSON.stringify({ schemaVersion: 1, ...study }))
        return { study, warning: recovered }
      } catch {
        memoryOnly = true
        return { study, warning: unavailable }
      }
    }
  }

  function publish(next: typeof snapshot) {
    snapshot = next
    listeners.forEach(listener => listener())
  }

  snapshot = read()
  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    reload() { if (!memoryOnly) publish(read()) },
    update(change: (study: StudyState) => StudyState) {
      const { study: latest, warning } = read()
      const study = change(latest)
      if (!memoryOnly && study !== latest) {
        try {
          access.setItem(storageKey, JSON.stringify({ schemaVersion: 1, ...study }))
        } catch {
          memoryOnly = true
          publish({ study, warning: unavailable })
          return
        }
      }
      publish({ study, warning })
    },
  }
}

export function browserStore(bank: Bank) {
  const store = createStudyStore(bank, {
    getItem: key => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  })
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) store.reload()
  })
  return {
    ...store,
    async update(change: (study: StudyState) => StudyState) {
      if (navigator.locks) {
        await navigator.locks.request(storageKey, () => { store.update(change) })
      } else {
        store.update(change)
      }
    },
  }
}

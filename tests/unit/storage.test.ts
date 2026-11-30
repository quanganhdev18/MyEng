import { describe, expect, it } from 'vitest'
import { bank } from '../../src/data/bank'
import { createSession, defaultSettings } from '../../src/domain/quiz'
import { createStudyStore, storageKey } from '../../src/storage/store'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { map.set(key, value) },
  }
}

describe('Lưu tiến độ', () => {
  it('khôi phục câu, lựa chọn và tiến độ sau khi mở lại', () => {
    const access = memoryStorage()
    const store = createStudyStore(bank, access)
    const lesson = bank.lessons[0]
    const id = lesson.questionIds[0]
    const { answers, contentHash } = bank.questions[id]
    const session = createSession(bank, lesson.questionIds, lesson.title, lesson.id, defaultSettings)
    session.answers[id] = { picked: answers, correct: true, contentHash }
    store.update(study => ({ ...study, session, progress: {
      [id]: { attempts: 1, correct: 1, lastCorrect: true, lastAnswer: answers, lastAt: 1, flagged: true, contentHash },
    } }))
    expect(createStudyStore(bank, access).getSnapshot().study).toEqual(store.getSnapshot().study)
    const updatedBank = { ...bank, questions: { ...bank.questions, [id]: { ...bank.questions[id], contentHash: 'new' } } }
    const restored = createStudyStore(updatedBank, access).getSnapshot().study
    expect(restored.session?.ids).not.toContain(id)
    expect(restored.progress[id]).toBeUndefined()
  })

  it('lưu lại chuỗi hỏng và khởi tạo trạng thái sạch', () => {
    const access = memoryStorage()
    access.setItem(storageKey, '{ broken')
    const store = createStudyStore(bank, access)
    expect(access.getItem(`${storageKey}:corrupt`)).toBe('{ broken')
    expect(store.getSnapshot().warning).toContain('bị lỗi')
    expect(store.getSnapshot().study.session).toBeNull()
  })

  it('giữ các lần cập nhật trong bộ nhớ khi localStorage bị chặn hoặc đầy', () => {
    const access = {
      getItem: () => null,
      setItem: () => { throw new DOMException('full', 'QuotaExceededError') },
    }
    const store = createStudyStore(bank, access)
    store.update(study => ({ ...study, settings: { ...study.settings, shuffleOptions: true } }))
    store.update(study => ({ ...study, settings: { ...study.settings, shuffleQuestions: true } }))
    expect(store.getSnapshot()).toMatchObject({
      study: { settings: { shuffleOptions: true, shuffleQuestions: true } },
      warning: expect.stringContaining('không lưu được'),
    })
    expect(createStudyStore(bank, {
      ...access, getItem: () => { throw new DOMException('blocked', 'SecurityError') },
    }).getSnapshot().warning).toContain('không lưu được')
  })

  it('áp dụng thay đổi lên dữ liệu mới nhất từ tab khác', () => {
    const access = memoryStorage()
    const firstTab = createStudyStore(bank, access)
    const secondTab = createStudyStore(bank, access)
    firstTab.update(study => ({ ...study, settings: { ...study.settings, shuffleOptions: true } }))
    secondTab.update(study => ({ ...study, settings: { ...study.settings, shuffleQuestions: true } }))
    firstTab.reload()
    expect(firstTab.getSnapshot().study.settings).toEqual({ shuffleOptions: true, shuffleQuestions: true })
  })
})

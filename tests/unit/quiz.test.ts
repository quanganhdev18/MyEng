import { describe, expect, it } from 'vitest'
import { bank } from '../../src/data/bank'
import { createSession, defaultSettings, displayOptions, grade, summarize } from '../../src/domain/quiz'
import type { Key } from '../../src/domain/types'

const ids = bank.lessons[0].questionIds

describe('Ngân hàng và chấm điểm', () => {
  it('dùng đầy đủ 200 câu và chấm chính xác cả sáu dạng', () => {
    expect(Object.keys(bank.questions)).toHaveLength(200)
    expect(Object.keys(bank.passages)).toHaveLength(10)
    for (const question of Object.values(bank.questions)) {
      expect(grade(question, [...question.answers].reverse())).toBe(true)
      expect(grade(question, [])).toBe(false)
      expect(grade(question, [...question.answers, question.answers[0]])).toBe(false)
      const wrong = question.options.find(option => !question.answers.includes(option.key))!.key
      expect(grade(question, [wrong])).toBe(false)
      if (question.type === 'multi') {
        expect(grade(question, question.answers.slice(1))).toBe(false)
        expect(grade(question, [...question.answers, wrong])).toBe(false)
      }
    }
  })

  it('chấm theo khóa gốc sau khi đổi nhãn và giữ thứ tự truefalse, error', () => {
    const question = bank.questions[ids[0]]
    const order = ['D', 'C', 'B', 'A'] satisfies Key[]
    const [correct] = question.answers
    const shuffledAnswer = displayOptions(question, order).find(option => option.key === correct)!
    expect(shuffledAnswer.label).not.toBe(correct)
    expect(grade(question, [shuffledAnswer.key])).toBe(true)
    const session = createSession(bank, ids, 'Bài 1', 'L01', { shuffleQuestions: true, shuffleOptions: true })
    expect(session.ids.slice(-3)).toEqual(ids.slice(-3))
    expect(new Set(session.ids)).toEqual(new Set(ids))
    for (const id of ids.filter(id => ['truefalse', 'error'].includes(bank.questions[id].type))) {
      expect(session.optionOrders[id]).toBeUndefined()
    }
  })

  it('tách câu sai và câu bỏ qua trong kết quả', () => {
    const [first, second, third] = ids
    const session = createSession(bank, [first, second, third], 'Mẫu', 'mẫu', defaultSettings)
    const correct = bank.questions[first]
    const incorrect = bank.questions[second]
    const wrong = incorrect.options.find(option => !incorrect.answers.includes(option.key))!.key
    session.answers[first] = { picked: correct.answers, correct: true, contentHash: correct.contentHash }
    session.answers[second] = { picked: [wrong], correct: false, contentHash: incorrect.contentHash }
    expect(summarize(session, bank)).toMatchObject({ total: 3, correct: 1, answered: 2, wrong: [second] })
  })
})

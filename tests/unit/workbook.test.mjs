import { readFileSync } from 'node:fs'
import { URL } from 'node:url'
import XLSX from 'xlsx'
import { describe, expect, it } from 'vitest'
import { compileBank } from '../../scripts/compile-bank.mjs'

const file = readFileSync(new URL('../../data/ngan-hang-200-cau.xlsx', import.meta.url))
const open = () => XLSX.read(file, { type: 'buffer' })

describe('Đọc nguồn Excel ở bước build', () => {
  it('giữ nội dung tiếng Việt, bài học và thứ tự đoạn đọc', () => {
    const bank = compileBank(open())
    expect(bank.questions).toHaveLength(200)
    expect(bank.lessons[0].title).toBe('Giới thiệu công việc và lịch dạy')
    expect(bank.questions[17].passageId).toBe('P01')
    expect(bank.passages[0].content).toContain('\n\nOur math teachers')
    expect(bank.lessons.map(lesson => lesson.questionIds.length)).toEqual(Array(10).fill(20))
    expect(bank.questions.filter(question => question.level === 'A2')).toHaveLength(120)
    expect(bank.questions.filter(question => question.level === 'B1')).toHaveLength(80)
  })

  it('báo lỗi cho thiếu cột, đáp án sai, công thức và tham chiếu rỗng', () => {
    const cases = [
      ['A1', { t: 's', v: 'unknown' }, 'thiếu cột id'],
      ['N2', { t: 's', v: 'E' }, 'dòng 2'],
      ['G2', { t: 's', v: 'I ___ Minh.', f: '"I ___ Minh."' }, 'Questions!G2'],
      ['F19', { t: 's', v: 'P99' }, 'passage_id không hợp lệ'],
    ]
    for (const [cell, replacement, message] of cases) {
      const workbook = open()
      workbook.Sheets.Questions[cell] = replacement
      expect(() => compileBank(workbook)).toThrow(message)
    }
  })
})

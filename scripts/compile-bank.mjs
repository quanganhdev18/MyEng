import { createHash } from 'node:crypto'
import console from 'node:console'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL, URL } from 'node:url'
import process from 'node:process'
import XLSX from 'xlsx'

const keys = ['A', 'B', 'C', 'D', 'E', 'F']
const optionColumns = keys.map(key => `option_${key.toLowerCase()}`)
const questionColumns = [
  'id', 'set', 'type', 'level', 'topic', 'passage_id', 'prompt',
  ...optionColumns, 'answer', 'explanation', 'how_to',
]
const passageColumns = ['passage_id', 'title', 'content']
const typeCounts = { single: 5, cloze: 5, error: 3, multi: 2, truefalse: 2, reading: 3 }
const curriculum = [
  ['A2', 'Giới thiệu công việc và lịch dạy', 50, 75],
  ['A2', 'Hướng dẫn học sinh làm bài', 50, 75],
  ['A2', 'Giải thích phân số và hình học', 55, 80],
  ['A2', 'Giao bài trực tuyến và xử lý lỗi', 55, 80],
  ['A2', 'Hẹn họp và chia sẻ tài liệu', 60, 85],
  ['A2', 'Thử công cụ và hỏi ý kiến học sinh', 60, 85],
  ['B1', 'Dự giờ và phỏng vấn ngắn', 75, 105],
  ['B1', 'Đọc bài báo và viết email cho người hướng dẫn', 75, 105],
  ['B1', 'Mô tả kết quả và phản hồi', 80, 110],
  ['B1', 'Trình bày và đề xuất bước tiếp theo', 80, 110],
]
const twoDigits = number => String(number).padStart(2, '0')

function assert(condition, location, message) {
  if (!condition) throw new Error(`${location}: ${message}`)
}

function rowsFromSheet(workbook, name, columns) {
  const sheet = workbook.Sheets[name]
  assert(sheet?.['!ref'], name, 'thiếu sheet hoặc sheet trống')
  const range = XLSX.utils.decode_range(sheet['!ref'])
  assert(range.s.r === 0, name, 'tiêu đề cột phải nằm ở dòng 1')
  const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', blankrows: true })
  const [header, ...body] = matrix
  assert(new Set(header.filter(Boolean)).size === header.filter(Boolean).length, name, 'tên cột bị trùng')
  const indices = columns.map(column => {
    const index = header.indexOf(column)
    assert(index >= 0, name, `thiếu cột ${column}`)
    return index
  })
  return body.flatMap((values, offset) => {
    if (values.every(value => value === '')) return []
    const row = offset + 2
    const entries = columns.map((column, index) => {
      const position = indices[index]
      const cell = XLSX.utils.encode_cell({ r: row - 1, c: range.s.c + position })
      const value = String(values[position] ?? '').trim()
      assert(sheet[cell]?.f === undefined && !value.startsWith('='), `${name}!${cell}`, 'ô phải là văn bản, không chứa công thức')
      return [column, value.normalize('NFC')]
    })
    return [{ row, ...Object.fromEntries(entries) }]
  })
}

function parseQuestion(row, passageById) {
  const location = `Questions dòng ${row.row} (${row.id || 'thiếu id'})`
  const { id, set, type, level, topic, prompt, explanation } = row
  assert(Object.hasOwn(typeCounts, type), location, `dạng câu hỏi không hợp lệ: ${type}`)
  assert(topic && prompt && explanation && row.how_to, location, 'thiếu chủ điểm, câu hỏi, giải thích hoặc cách làm')
  assert(!/(?:đáp án|phương án|lựa chọn)\s+[A-F]\b/u.test(`${explanation} ${row.how_to}`), location, 'không tham chiếu chữ cái đáp án trong phần phản hồi')
  const passageId = row.passage_id
  assert(type === 'reading' ? passageById.has(passageId) : !passageId, location, 'passage_id không hợp lệ cho dạng câu này')
  const cells = optionColumns.map(column => row[column])
  const count = cells.filter(Boolean).length
  const expected = type === 'error' || type === 'truefalse' ? 0 : type === 'multi' ? 5 : 4
  assert(count === expected && cells.slice(0, count).every(Boolean), location, `cần đúng ${expected} lựa chọn liên tiếp`)
  assert(new Set(cells.slice(0, count).map(text => text.toLowerCase())).size === count, location, 'lựa chọn bị trùng')
  assert(!cells.some(text => /^(?:all of the above|both [a-f] and [a-f])\b/i.test(text)), location, 'lựa chọn phụ thuộc thứ tự')
  let options = cells.slice(0, count).map((text, index) => ({ key: keys[index], text }))
  let answers = row.answer.split(',').map(key => key.trim().toUpperCase())
  if (type === 'truefalse') {
    assert(['TRUE', 'FALSE'].includes(row.answer), location, 'answer cần TRUE hoặc FALSE')
    options = [{ key: 'A', text: 'True' }, { key: 'B', text: 'False' }]
    answers = [row.answer === 'TRUE' ? 'A' : 'B']
  }
  if (type === 'error') {
    const marker = /\{\{([A-D]):([^{}]+)\}\}/g
    const segments = [...prompt.matchAll(marker)]
    assert(segments.map(segment => segment[1]).join('') === 'ABCD' && !/[{}]/.test(prompt.replaceAll(marker, '')), location, 'cần bốn đoạn A–D theo thứ tự')
    options = segments.map(([, key, text]) => ({ key, text }))
  }
  if (type === 'cloze') assert((prompt.match(/_+/g) ?? []).join('') === '___' && (prompt.match(/_+/g) ?? []).length === 1, location, 'cần đúng một chỗ trống ___')
  if (type === 'multi') assert(prompt.endsWith('(Choose all correct answers.)'), location, 'thiếu yêu cầu chọn nhiều đáp án')
  assert(type === 'multi' ? [2, 3].includes(answers.length) : answers.length === 1, location, 'số lượng đáp án sai')
  assert(new Set(answers).size === answers.length && answers.every(key => options.some(option => key === option.key)), location, 'đáp án trùng hoặc trỏ tới lựa chọn không tồn tại')
  const contentHash = createHash('sha256').update(JSON.stringify([
    type, prompt, options, [...answers].sort(), passageById.get(passageId),
  ])).digest('hex').slice(0, 16)
  return { id, set, type, level, topic, ...(passageId ? { passageId } : {}), prompt, options, answers, explanation, howTo: row.how_to, contentHash }
}

export function compileBank(workbook) {
  const passages = rowsFromSheet(workbook, 'Passages', passageColumns)
    .map(({ passage_id: id, title, content }) => ({ id, title, content }))
  const passageById = new Map(passages.map(passage => [passage.id, passage]))
  assert(passages.length === 10 && passageById.size === 10, 'Passages', 'cần đúng 10 đoạn đọc riêng biệt')
  assert(workbook.Sheets.HuongDan, 'HuongDan', 'thiếu sheet hướng dẫn')
  const rows = rowsFromSheet(workbook, 'Questions', questionColumns)
  assert(rows.length === 200, 'Questions', 'cần đúng 200 câu')
  const questions = rows.map(row => parseQuestion(row, passageById))
  const signatures = new Set()
  const errorAnswers = [0, 0, 0, 0]
  const lessons = curriculum.map(([level, title, minimum, maximum], index) => {
    const number = index + 1
    const code = twoDigits(number)
    const set = `Bài ${code} - ${title}`
    const passage = passageById.get(`P${code}`)
    const words = passage?.content.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0
    assert(passage?.title && words >= minimum && words <= maximum, `P${code}`, `cần tiêu đề và ${minimum}–${maximum} từ, hiện có ${words}`)
    const items = questions.slice(index * 20, number * 20)
    const reviewCount = number === 1 ? 0 : number === 10 ? 8 : 5
    const counts = Object.fromEntries(Object.keys(typeCounts).map(type => [type, 0]))
    let previous = 0
    let trueCount = 0
    items.forEach((question, position) => {
      const id = `L${code}-Q${twoDigits(position + 1)}`
      assert(question.id === id && question.set === set && question.level === level, id, 'kiểm tra thứ tự id, set và level')
      assert((question.type === 'reading') === (position >= 17), id, 'ba câu đọc hiểu phải nằm cuối bài')
      if (question.type === 'reading') assert(question.passageId === `P${code}`, id, 'đoạn đọc không thuộc bài')
      const review = question.topic.match(/^Ôn Bài (\d{2}): .+$/u)
      assert(position < reviewCount ? review && Number(review[1]) >= 1 && Number(review[1]) < number : !question.topic.startsWith('Ôn Bài'), id, 'chủ điểm hoặc thứ tự ôn tập chưa đúng')
      if (Number(review?.[1]) === number - 1) previous++
      counts[question.type]++
      if (question.type === 'error') errorAnswers[keys.indexOf(question.answers[0])]++
      if (question.type === 'truefalse' && question.answers[0] === 'A') trueCount++
      const signature = JSON.stringify([
        question.prompt.toLowerCase(), question.options.map(option => option.text.toLowerCase()).sort(),
      ])
      assert(!signatures.has(signature), id, 'nội dung câu hỏi bị trùng')
      signatures.add(signature)
    })
    for (const [type, count] of Object.entries(typeCounts)) assert(counts[type] === count, set, `cần ${count} câu dạng ${type}`)
    assert(number === 1 || number === 10 || previous >= 3, set, 'cần ít nhất ba câu ôn bài liền trước')
    assert(trueCount === 1, set, 'cần một câu TRUE và một câu FALSE')
    return { id: `L${code}`, number, title, level, questionIds: items.map(question => question.id) }
  })
  assert(Math.max(...errorAnswers) - Math.min(...errorAnswers) <= 1, 'Questions', 'đáp án tìm lỗi sai cần phân bố đều A–D')
  return { questions, passages, lessons }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = new URL('../data/ngan-hang-200-cau.xlsx', import.meta.url)
    const output = new URL('../src/data/bank.generated.json', import.meta.url)
    const bank = compileBank(XLSX.read(readFileSync(input), { type: 'buffer' }))
    writeFileSync(output, JSON.stringify(bank))
    console.log(`Excel → ${bank.questions.length} câu trong ${bank.lessons.length} bài`)
  } catch (error) {
    console.error(`Lỗi ngân hàng đề: ${error.message}`)
    process.exitCode = 1
  }
}

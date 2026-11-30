import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type { Question } from '../../src/domain/types'

const { questions: bankQuestions } = JSON.parse(
  readFileSync(new URL('../../src/data/bank.generated.json', import.meta.url), 'utf8'),
) as { questions: Question[] }

test('hoàn thành 20 câu qua bàn phím và tiếp tục đúng vị trí sau reload', async ({ page }) => {
  const errors: string[] = []
  const external: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(`${message.text()} [${message.location().url}]`)
  })
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:4173/')) external.push(request.url())
  })
  await page.goto('/')
  const start = page.getByRole('button', { name: 'Bắt đầu', exact: true })
  await start.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/quiz$/)
  const questions = bankQuestions.slice(0, 20)
  const feedback = page.locator('.feedback')
  for (const [index, question] of questions.entries()) {
    await expect(page.getByText(`Câu ${index + 1}/20`, { exact: true })).toBeVisible()
    if (question.type === 'reading') await expect(page.getByText('A new teacher in the group', { exact: true })).toBeVisible()
    const answers = index === 1
      ? [question.options.find(option => !question.answers.includes(option.key))!.key]
      : question.answers
    for (const answer of answers) await page.keyboard.press(answer)
    if (question.type === 'multi') {
      if (index === 9) {
        await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(answers.length)
        await page.reload()
        await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(answers.length)
      }
      await page.keyboard.press('Enter')
    }
    await expect(feedback.getByText(index === 1 ? '✕ Sai' : '✓ Đúng', { exact: true })).toBeVisible()
    await expect(feedback.getByRole('heading', { name: 'Giải thích' })).toBeVisible()
    await expect(feedback.getByRole('heading', { name: 'Cách làm' })).toBeVisible()
    if (index === 1) {
      await page.reload()
      await expect(page.getByText('Câu 2/20', { exact: true })).toBeVisible()
      await expect(page.getByRole('radio', { checked: true })).toBeDisabled()
      await expect(feedback.getByText('✕ Sai', { exact: true })).toBeVisible()
      await page.keyboard.press('ArrowLeft')
      await expect(page.getByText('Câu 1/20', { exact: true })).toBeVisible()
      await page.keyboard.press('ArrowRight')
      await expect(page.getByText('Câu 2/20', { exact: true })).toBeVisible()
    }
    await page.keyboard.press('Enter')
  }
  await expect(page.getByRole('heading', { name: 'Kết quả luyện tập' })).toBeVisible()
  await expect(page.getByText('19/20', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Làm lại câu sai' }).click()
  await expect(page.getByText('Câu 1/1', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
  expect(external).toEqual([])
})

for (const width of [360, 1280]) {
  test(`lọc đề, đánh dấu và đọc hiểu ở ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Lộ trình luyện tập' })).toBeVisible()
    const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    expect(await noOverflow()).toBe(true)
    await page.getByRole('button', { name: 'B1', exact: true }).click()
    await page.getByRole('combobox', { name: 'Lọc theo dạng câu hỏi' }).selectOption('reading')
    await expect(page.locator('.lesson-card')).toHaveCount(4)
    await page.getByRole('button', { name: 'Bắt đầu bài 10' }).click()
    await expect(page.getByText('Câu 1/3', { exact: true })).toBeVisible()
    const passage = page.getByText('A plan for the next trial', { exact: true })
    await expect(passage).toBeVisible()
    await page.getByText('Đoạn đọc', { exact: true }).click()
    await expect(passage).toBeHidden()
    await page.getByText('Đoạn đọc', { exact: true }).click()
    await page.getByRole('button', { name: 'Đánh dấu', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Đã đánh dấu' })).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('radio', { name: /A short example\./ }).click()
    await expect(page.locator('.feedback')).toContainText('✓ Đúng')
    expect(await noOverflow()).toBe(true)
    await page.getByRole('link', { name: 'Thoát bài' }).click()
    await page.getByRole('link', { name: 'Ôn tập' }).click()
    await page.getByRole('button', { name: 'Ôn đã đánh dấu' }).click()
    await expect(page.getByText('Câu 1/1', { exact: true })).toBeVisible()
  })
}

test('lưu câu trả lời và đánh dấu từ hai tab', async ({ context, page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click()
  await expect(page).toHaveURL(/#\/quiz$/)
  const other = await context.newPage()
  await other.goto('/#/quiz')
  await expect(other.getByText('Câu 1/20', { exact: true })).toBeVisible()
  await Promise.all([
    page.keyboard.press(bankQuestions[0].answers[0]),
    other.getByRole('button', { name: 'Đánh dấu', exact: true }).click(),
  ])
  for (const tab of [page, other]) {
    await expect(tab.locator('.feedback')).toContainText('✓ Đúng')
    await expect(tab.getByRole('button', { name: 'Đã đánh dấu' })).toHaveAttribute('aria-pressed', 'true')
  }
})

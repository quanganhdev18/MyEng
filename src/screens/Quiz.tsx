import { useEffect, useRef } from 'react'
import { ProgressBar } from '../components/ProgressBar'
import { displayOptions } from '../domain/quiz'
import type { Attempt, Session } from '../domain/quiz'
import { keys, typeNames } from '../domain/types'
import type { Bank, Key, Question } from '../domain/types'

interface Props {
  bank: Bank
  session: Session
  flagged: boolean
  choose: (key: Key) => void
  check: () => void
  move: (delta: number) => void
  flag: () => void
}

function Prompt({ question, attempt }: { question: Question; attempt?: Attempt }) {
  if (question.type === 'error') {
    return question.prompt.split(/(\{\{[A-D]:[^{}]+\}\})/g).map((part, index) => {
      const match = part.match(/^\{\{([A-D]):([^{}]+)\}\}$/)
      if (!match) return part
      const [, key, text] = match
      return <label className="error-segment" key={index} htmlFor={`option-${question.id}-${key}`}>
        <span aria-hidden="true">{key}</span><u>{text}</u>
      </label>
    })
  }
  if (question.type === 'cloze') {
    const [before, after] = question.prompt.split('___')
    const fill = question.options.find(option => option.key === attempt?.picked[0])?.text
    return <>{before}<span className="cloze-slot">{fill ?? '___'}</span>{after}</>
  }
  return question.prompt.replace(/\s*\(Choose all correct answers\.\)$/, '')
}

export function Quiz({ bank, session, flagged, choose, check, move, flag }: Props) {
  const id = session.ids[session.position]
  const question = bank.questions[id]
  const attempt = session.answers[id]
  const draft = session.drafts[id] ?? []
  const picked = attempt?.picked ?? draft
  const options = displayOptions(question, session.optionOrders[id])
  const passage = question.passageId ? bank.passages[question.passageId] : null
  const multiple = question.type === 'multi'
  const last = session.position === session.ids.length - 1
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [id])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('select, textarea, [contenteditable="true"]')) return
      const key = event.key.toUpperCase()
      if (key === 'ARROWLEFT' || key === 'ARROWRIGHT') {
        event.preventDefault()
        move(key === 'ARROWLEFT' ? -1 : 1)
      } else if (key === 'ENTER') {
        if (target instanceof HTMLElement && target.closest('button, a, summary')) return
        event.preventDefault()
        if (!attempt && multiple) check()
        else move(1)
      } else if (!attempt) {
        const index = /^[1-6]$/.test(key) ? Number(key) - 1 : keys.indexOf(key as Key)
        if (index >= 0 && options[index]) {
          event.preventDefault()
          choose(options[index].key)
        }
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [attempt, check, choose, move, multiple, options])

  return (
    <main className={`quiz ${passage ? 'quiz-reading' : ''}`} id="main" tabIndex={-1}>
      <header className="quiz-header">
        <a className="button secondary" href="#/">Thoát bài</a>
        <span>{session.title}</span>
        <button type="button" className={`button flag ${flagged ? 'flagged' : 'secondary'}`} aria-pressed={flagged} onClick={flag}>
          <span aria-hidden="true">⚑</span> {flagged ? 'Đã đánh dấu' : 'Đánh dấu'}
        </button>
      </header>
      <div className="quiz-progress">
        <div><strong>Câu {session.position + 1}/{session.ids.length}</strong><span>Đã trả lời {Object.keys(session.answers).length}</span></div>
        <ProgressBar value={Object.keys(session.answers).length} max={session.ids.length} label="Số câu đã trả lời" />
      </div>
      <div className="question-layout">
        {passage && <details className="passage panel" key={passage.id} open>
          <summary>Đoạn đọc</summary>
          <div lang="en"><h2>{passage.title}</h2><p>{passage.content}</p></div>
        </details>}
        <article className="question-panel panel" aria-labelledby="question-heading">
          <div className="question-meta"><span className="level-chip">{question.level}</span><span>{typeNames[question.type]}</span></div>
          <h1 id="question-heading" ref={heading} tabIndex={-1} lang="en"><Prompt question={question} attempt={attempt} /></h1>
          <fieldset className="options" aria-labelledby="question-heading">
            <legend className="sr-only">{multiple ? 'Chọn các đáp án đúng' : 'Chọn đáp án'}</legend>
            {multiple && <p className="multi-hint" lang="en">Choose all correct answers.</p>}
            {options.map(option => {
              const selected = picked.includes(option.key)
              const correct = question.answers.includes(option.key)
              const status = attempt
                ? correct ? selected ? 'correct' : 'missed' : selected ? 'wrong' : ''
                : selected ? 'selected' : ''
              return <label className={`option ${status}`} key={option.key}>
                <input id={`option-${id}-${option.key}`} name={`answer-${id}`} type={multiple ? 'checkbox' : 'radio'}
                  aria-label={`${option.label}. ${option.text}`} checked={selected} disabled={!!attempt} onChange={() => choose(option.key)} />
                <span className="option-key">{option.label}</span>
                <span className="option-text" lang="en">{option.text}</span>
                {status === 'correct' && <span className="option-status">✓ Đúng</span>}
                {status === 'wrong' && <span className="option-status">✕ Sai</span>}
                {status === 'missed' && <span className="option-status">✓ Đáp án đúng</span>}
              </label>
            })}
          </fieldset>
          <div aria-live="polite" aria-atomic="true">
            {attempt && <div className="feedback">
              <p className={`feedback-status ${attempt.correct ? 'is-correct' : 'is-wrong'}`}>{attempt.correct ? '✓ Đúng' : '✕ Sai'}</p>
              <div><h2>Giải thích</h2><p>{question.explanation}</p></div>
              <div><h2>Cách làm</h2><p>{question.howTo}</p></div>
            </div>}
          </div>
          <div className="quiz-actions">
            <button className="button secondary" type="button" onClick={() => move(-1)} disabled={session.position === 0}>Câu trước</button>
            {multiple && !attempt
              ? <div className="quiz-action-group">
                <button className="button secondary" type="button" onClick={() => move(1)}>{last ? 'Kết quả' : 'Bỏ qua'}</button>
                <button className="button primary" type="button" onClick={check} disabled={!draft.length}>Kiểm tra</button>
              </div>
              : <button className="button primary" type="button" onClick={() => move(1)}>
                {last ? 'Xem kết quả' : attempt ? 'Câu tiếp theo' : 'Bỏ qua'}
              </button>}
          </div>
        </article>
      </div>
      <p className="keyboard-tip"><kbd>1</kbd>–<kbd>6</kbd> hoặc <kbd>A</kbd>–<kbd>F</kbd> chọn · <kbd>Enter</kbd> kiểm tra hoặc đi tiếp · <kbd>←</kbd> <kbd>→</kbd> chuyển câu</p>
    </main>
  )
}

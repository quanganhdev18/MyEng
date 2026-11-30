import { useState } from 'react'
import type { CSSProperties } from 'react'
import { ProgressBar } from '../components/ProgressBar'
import { levels, questionTypes, typeNames } from '../domain/types'
import type { Bank, Level, QuestionType } from '../domain/types'
import type { Settings } from '../domain/quiz'
import type { StudyState } from '../storage/store'

interface Props {
  bank: Bank
  study: StudyState
  start: (ids: string[], title: string, source: string) => void
  setSettings: (settings: Partial<Settings>) => void
}

export function Home({ bank, study, start, setSettings }: Props) {
  const [level, setLevel] = useState<Level | ''>('')
  const [type, setType] = useState<QuestionType | ''>('')
  const completed = Object.values(study.progress).filter(entry => entry.attempts > 0).length
  const total = Object.keys(bank.questions).length
  const percent = Math.round(completed / total * 100)
  const done = (ids: string[]) => ids.filter(id => study.progress[id]?.attempts > 0).length
  const next = bank.lessons.find(lesson => done(lesson.questionIds) < lesson.questionIds.length) ?? bank.lessons[0]
  const session = study.session?.finished ? null : study.session
  const matches = bank.lessons.filter(lesson => !level || lesson.level === level)
  const heroTitle = session?.title ?? next.title

  return (
    <main className="dashboard" id="main" tabIndex={-1}>
      <header className="page-header">
        <div>
          <h1>Lộ trình luyện tập</h1>
          <p>Tiếng Anh A2 đến đầu B1 qua các tình huống dạy Toán THCS và nghiên cứu giáo dục số.</p>
        </div>
        <details className="settings">
          <summary><span aria-hidden="true">⚙</span> Tùy chọn</summary>
          <div className="settings-panel">
            <label><input type="checkbox" checked={study.settings.shuffleQuestions}
              onChange={event => setSettings({ shuffleQuestions: event.target.checked })} /> Xáo thứ tự câu hỏi</label>
            <label><input type="checkbox" checked={study.settings.shuffleOptions}
              onChange={event => setSettings({ shuffleOptions: event.target.checked })} /> Xáo thứ tự lựa chọn</label>
            <small>Áp dụng khi bắt đầu lượt mới.</small>
          </div>
        </details>
      </header>

      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <p className="hero-label">{session ? 'ĐANG LUYỆN TẬP' : completed === total ? 'ĐÃ HOÀN THÀNH LỘ TRÌNH' : `BÀI ${String(next.number).padStart(2, '0')} · ${next.level}`}</p>
          <h2 id="hero-heading">{heroTitle}</h2>
          <p>{session ? `Đã trả lời ${Object.keys(session.answers).length}/${session.ids.length} câu trong lượt này.` : `${next.questionIds.length} câu hỏi · 6 dạng bài`}</p>
          {session
            ? <a className="button hero-button" href="#/quiz">Tiếp tục</a>
            : <button type="button" className="button hero-button" onClick={() => start(next.questionIds, next.title, next.id)}>{completed === total ? 'Luyện lại' : 'Bắt đầu'}</button>}
        </div>
        <div className="hero-progress">
          <div className="ring" style={{ '--completion': `${percent}%` } as CSSProperties} aria-hidden="true"><strong>{percent}%</strong></div>
          <span>{completed}/{total} câu đã làm</span>
        </div>
      </section>

      <section className="lessons" aria-labelledby="lesson-heading">
        <div className="section-heading">
          <h2 id="lesson-heading">Các bài luyện tập</h2>
          <span>{matches.length} bài</span>
        </div>
        <div className="filters">
          <div className="level-filter" role="group" aria-label="Lọc theo cấp độ">
            <button type="button" aria-pressed={level === ''} onClick={() => setLevel('')}>Tất cả</button>
            {levels.map(item => <button type="button" key={item} aria-pressed={level === item} onClick={() => setLevel(item)}>{item}</button>)}
          </div>
          <label className="type-filter">
            <span className="sr-only">Lọc theo dạng câu hỏi</span>
            <select value={type} onChange={event => setType(event.target.value as QuestionType | '')}>
              <option value="">Tất cả dạng câu</option>
              {questionTypes.map(item => <option key={item} value={item}>{typeNames[item]}</option>)}
            </select>
          </label>
        </div>
        <div className="lesson-grid">
          {matches.map(lesson => {
            const ids = lesson.questionIds.filter(id => !type || bank.questions[id].type === type)
            const answered = done(ids)
            const source = type ? `${lesson.id}/${type}` : lesson.id
            const resume = session?.source === source
            const title = type ? `${lesson.title} · ${typeNames[type]}` : lesson.title
            return (
              <article className="lesson-card" key={lesson.id}>
                <div className="lesson-top">
                  <span className="lesson-number"><span className="sr-only">Bài </span>{String(lesson.number).padStart(2, '0')}</span>
                  <span className="level-chip">{lesson.level}</span>
                </div>
                <h3>{lesson.title}</h3>
                <div className="lesson-progress">
                  <ProgressBar value={answered} max={ids.length} label={`Tiến độ bài ${lesson.number}`} />
                  <span>{answered}/{ids.length} câu</span>
                </div>
                {resume
                  ? <a className="button secondary lesson-action" href="#/quiz" aria-label={`Tiếp tục bài ${lesson.number}`}>Tiếp tục</a>
                  : <button type="button" className="button secondary lesson-action" aria-label={`${answered === ids.length ? 'Luyện lại' : 'Bắt đầu'} bài ${lesson.number}`} onClick={() => start(ids, title, source)}>
                    {answered === ids.length ? 'Luyện lại' : 'Bắt đầu'}
                  </button>}
              </article>
            )
          })}
        </div>
      </section>
    </main>
  )
}

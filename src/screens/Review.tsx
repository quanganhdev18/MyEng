import { typeNames } from '../domain/types'
import type { Bank } from '../domain/types'
import type { StudyState } from '../storage/store'

export function Review({ bank, study, start }: {
  bank: Bank
  study: StudyState
  start: (ids: string[], title: string, source: string) => void
}) {
  const ids = bank.lessons.flatMap(lesson => lesson.questionIds)
  const wrong = ids.filter(id => study.progress[id]?.lastCorrect === false)
  const flagged = ids.filter(id => study.progress[id]?.flagged)

  return (
    <main className="dashboard" id="main" tabIndex={-1}>
      <header className="page-header">
        <div><h1>Ôn tập</h1><p>Luyện lại các câu sai hoặc câu đã đánh dấu.</p></div>
      </header>
      <div className="lesson-grid">
        {[{ title: 'Câu sai', ids: wrong, source: 'wrong', icon: '✕' }, { title: 'Đã đánh dấu', ids: flagged, source: 'flagged', icon: '⚑' }].map(group => (
          <section className="panel review-panel" key={group.source}>
            <div className="review-icon" aria-hidden="true">{group.icon}</div>
            <h2>{group.title}</h2>
            <p>{group.ids.length ? `${group.ids.length} câu` : 'Chưa có câu nào.'}</p>
            {group.ids.length > 0 && <button className="button primary" onClick={() => start(group.ids, group.title, group.source)}>Ôn {group.title.toLowerCase()}</button>}
            {group.ids.length > 0 && <ul className="review-list">
              {group.ids.map(id => {
                const question = bank.questions[id]
                return <li key={id}><strong>{question.topic}</strong><span>{question.level} · {typeNames[question.type]}</span></li>
              })}
            </ul>}
          </section>
        ))}
      </div>
    </main>
  )
}

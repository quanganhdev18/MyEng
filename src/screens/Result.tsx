import { summarize } from '../domain/quiz'
import type { Session } from '../domain/quiz'
import { questionTypes, typeNames } from '../domain/types'
import type { Bank, Question } from '../domain/types'

export function plainPrompt(question: Question) {
  return question.prompt.replace(/\{\{[A-D]:([^{}]+)\}\}/g, '$1')
}

export function Result({ bank, session, restartWrong }: { bank: Bank; session: Session; restartWrong: (ids: string[]) => void }) {
  const { correct, answered, total, wrong, byType } = summarize(session, bank)
  return (
    <main className="result" id="main" tabIndex={-1}>
      <header className="result-header">
        <a className="button secondary" href="#/">Về lộ trình</a>
        <div className="result-icon" aria-hidden="true">✓</div>
        <h1>Kết quả luyện tập</h1>
        <p>{session.title}</p>
      </header>
      <section className="result-score panel" aria-label="Tổng điểm">
        <div><strong>{correct}/{total}</strong><span>Câu đúng</span></div>
        <div><strong>{wrong.length}</strong><span>Câu sai</span></div>
        <div><strong>{total - answered}</strong><span>Bỏ qua</span></div>
      </section>
      <section className="result-detail panel">
        <h2>Kết quả theo dạng câu</h2>
        <ul className="type-results">
          {questionTypes.map(type => {
            const stat = byType[type]
            return stat && <li key={type}><span>{typeNames[type]}</span><strong>{stat.correct}/{stat.total} đúng</strong></li>
          })}
        </ul>
      </section>
      {wrong.length > 0 && <section className="result-detail panel">
        <div className="section-heading"><h2>Câu trả lời sai</h2><button className="button primary" onClick={() => restartWrong(wrong)}>Làm lại câu sai</button></div>
        <ol className="wrong-list">
          {wrong.map(id => {
            const question = bank.questions[id]
            return <li key={id}>
              <p lang="en">{plainPrompt(question)}</p>
              <p><strong>Đáp án đúng</strong> <span lang="en">{question.options.filter(option => question.answers.includes(option.key)).map(option => option.text).join(', ')}</span></p>
              <p>{question.explanation}</p>
            </li>
          })}
        </ol>
      </section>}
    </main>
  )
}

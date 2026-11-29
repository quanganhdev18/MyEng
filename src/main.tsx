import { StrictMode, useEffect, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { bank } from './data/bank'
import { createSession, grade } from './domain/quiz'
import type { Progress, Session } from './domain/quiz'
import type { Key } from './domain/types'
import { Home } from './screens/Home'
import { Quiz } from './screens/Quiz'
import { Result } from './screens/Result'
import { Review } from './screens/Review'
import { browserStore } from './storage/store'
import type { StudyState } from './storage/store'
import './styles/tokens.css'
import './styles/base.css'

const store = browserStore(bank)
const routes = ['/', '/review', '/quiz', '/result']
const readRoute = () => window.location.hash.slice(1)
const subscribeRoute = (notify: () => void) => {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

function App() {
  const { study, warning } = useSyncExternalStore(store.subscribe, store.getSnapshot)
  const hash = useSyncExternalStore(subscribeRoute, readRoute)
  const session = study.session
  let page = routes.includes(hash) ? hash : '/'
  if ((page === '/quiz' || page === '/result') && !session) page = '/'
  if (session?.finished && page === '/quiz') page = '/result'
  if (session && !session.finished && page === '/result') page = '/quiz'

  useEffect(() => {
    if (page === '/quiz') return
    document.getElementById('main')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [page])

  async function start(ids: string[], title: string, source: string) {
    if (!ids.length) return
    await store.update(latest => ({ ...latest, session: createSession(bank, ids, title, source, latest.settings) }))
    window.location.hash = '/quiz'
  }

  const id = session?.ids[session.position] ?? ''
  const question = bank.questions[id]

  function updateCurrent(change: (latest: StudyState, current: Session) => StudyState) {
    return store.update(latest => {
      const current = latest.session
      if (!current || current.finished || current.runId !== session?.runId || current.ids[current.position] !== id) return latest
      return change(latest, current)
    })
  }

  function currentProgress(latest: StudyState): Progress {
    return latest.progress[id] ?? {
      attempts: 0, correct: 0, lastCorrect: null, lastAnswer: [], lastAt: null, flagged: false, contentHash: question.contentHash,
    }
  }

  function submit(latest: StudyState, current: Session, picked: Key[]): StudyState {
    if (current.answers[id] || !picked.length) return latest
    const correct = grade(question, picked)
    const previous = currentProgress(latest)
    const drafts = { ...current.drafts }
    delete drafts[id]
    return {
      ...latest,
      session: { ...current, drafts, answers: { ...current.answers, [id]: { picked, correct, contentHash: question.contentHash } } },
      progress: { ...latest.progress, [id]: {
        ...previous, attempts: previous.attempts + 1, correct: previous.correct + Number(correct),
        lastCorrect: correct, lastAnswer: picked, lastAt: Date.now(),
      } },
    }
  }

  function choose(key: Key) {
    updateCurrent((latest, current) => {
      if (current.answers[id] || !question.options.some(option => option.key === key)) return latest
      if (question.type !== 'multi') return submit(latest, current, [key])
      const picked = current.drafts[id] ?? []
      const draft = picked.includes(key) ? picked.filter(item => item !== key) : [...picked, key]
      return { ...latest, session: { ...current, drafts: { ...current.drafts, [id]: draft } } }
    })
  }

  async function move(delta: number) {
    let finished = false
    await updateCurrent((latest, current) => {
      const next = current.position + delta
      if (next < 0) return latest
      if (next >= current.ids.length) {
        finished = true
        return { ...latest, session: { ...current, finished } }
      }
      return { ...latest, session: { ...current, position: next } }
    })
    if (finished) window.location.hash = '/result'
  }

  function flag() {
    updateCurrent(latest => {
      const progress = currentProgress(latest)
      return { ...latest, progress: { ...latest.progress, [id]: { ...progress, flagged: !progress.flagged } } }
    })
  }

  const sidebar = page === '/' || page === '/review'
  return (
    <>
      <a className="skip-link" href="#main" onClick={event => {
        event.preventDefault()
        const main = document.getElementById('main')
        main?.focus()
        main?.scrollIntoView()
      }}>Đến nội dung chính</a>
      {warning && <div className="storage-warning" role="status">⚠ {warning}</div>}
      <div className={sidebar ? 'app-shell' : 'practice-shell'}>
        {sidebar && <aside className="sidebar">
          <a className="brand" href="#/"><span className="brand-mark" aria-hidden="true">M</span><span>MyEng</span></a>
          <nav aria-label="Điều hướng chính">
            <a className="nav-link" aria-current={page === '/' ? 'page' : undefined} href="#/"><span aria-hidden="true">▤</span> Lộ trình</a>
            <a className="nav-link" aria-current={page === '/review' ? 'page' : undefined} href="#/review"><span aria-hidden="true">↻</span> Ôn tập</a>
          </nav>
        </aside>}
        {page === '/' && <Home bank={bank} study={study} start={start} setSettings={settings => store.update(latest => ({ ...latest, settings: { ...latest.settings, ...settings } }))} />}
        {page === '/review' && <Review bank={bank} study={study} start={start} />}
        {page === '/quiz' && session && <Quiz bank={bank} session={session} flagged={study.progress[id]?.flagged ?? false}
          choose={choose} move={move} flag={flag} check={() => updateCurrent((latest, current) => submit(latest, current, current.drafts[id] ?? []))} />}
        {page === '/result' && session && <Result bank={bank} session={session} restartWrong={ids => start(ids, 'Làm lại câu sai', 'result-wrong')} />}
      </div>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { CodeForm } from '../components/CodeForm'
import { EnvelopeFront } from '../components/Envelope'
import { EMAIL_NOTICE } from '../config'
import { api, message } from '../lib/api'
import { dDay, isOpenable, korean } from '../lib/dates'
import type { Letter } from '../types'

export function Box() {
  const [email, setEmail] = useState<string | null | undefined>(undefined)
  const [letters, setLetters] = useState<Letter[] | null>(null)
  const [asking, setAsking] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const who = await api.email()
      setEmail(who)
      if (who) setLetters(await api.list())
    } catch (e) {
      setError(message(e))
    }
  }, [])
  useEffect(() => { load() }, [load])

  async function run(job: Promise<void>) {
    try { await job; setAsking(null); await load() } catch (e) { setError(message(e)) }
  }

  if (email === null) return <Login onDone={load} />
  const arrived = letters?.filter((l) => isOpenable(l.openAt)).reverse() ?? []
  const waiting = letters?.filter((l) => !isOpenable(l.openAt)) ?? []

  return (
    <main className="box">
      <div className="wrap">
        <div className="row"><h1>편지함</h1>{!api.demo && email && <button className="link" onClick={() => run(api.signOut())}>로그아웃</button>}</div>
        {api.demo ? <p className="hint">체험 모드예요. 예시 편지 두 통이 들어 있고, 기다리는 편지도 바로 열어 볼 수 있어요.</p> : email && <p className="hint">{email}</p>}
        {error && <p className="note" role="alert">{error} <button className="link" onClick={load}>다시 불러오기</button></p>}
        {!letters && !error && <p>편지를 가져오는 중</p>}
        {letters?.length === 0 && <div className="panel"><h2>아직 맡긴 편지가 없어요</h2><p>오늘의 이야기를 한 통 보내 두세요.</p><a className="btn" href="#write">편지 쓰기</a></div>}
        {arrived.length > 0 && <h2>도착한 편지</h2>}
        <ul className="letters">
          {arrived.map((l) => (
            <li key={l.id}>
              <a href={`#l-${l.id}`}><EnvelopeFront {...l} /></a>
              <div className="row"><p><b>{l.openedAt ? '읽은 편지' : '새 편지가 왔어요'}</b><br />{korean(l.createdAt)}에 씀</p><a className="btn btn-small" href={`#l-${l.id}`}>{l.openedAt ? '다시 읽기' : '열어 보기'}</a></div>
            </li>
          ))}
        </ul>
        {waiting.length > 0 && <h2>기다리는 편지</h2>}
        <ul className="letters">
          {waiting.map((l) => (
            <li key={l.id}>
              <EnvelopeFront {...l} />
              {asking === l.id ? (
                <div className="ask"><p>이 편지를 버릴까요? 되돌릴 수 없고, 메일도 가지 않아요.</p><div className="row"><button className="btn btn-small btn-red" onClick={() => run(api.remove(l.id))}>버리기</button><button className="link" onClick={() => setAsking(null)}>그대로 두기</button></div></div>
              ) : (
                <div className="row">
                  <p><b>{dDay(l.openAt)}</b><br />{korean(l.openAt)} 도착</p>
                  <span>
                    {api.skipWait && <button className="link" onClick={() => run(api.skipWait!(l.id))}>지금 도착시키기</button>}
                    <button className="link" onClick={() => setAsking(l.id)}>버리기</button>
                  </span>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}

function Login({ onDone }: { onDone: () => Promise<void> }) {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const to = email.trim().toLowerCase()
    try { await api.sendCode(to); setEmail(to); setSent(true) } catch (err) { setError(message(err)) }
    setBusy(false)
  }
  return (
    <main className="desk"><div className="wrap narrow">
      {sent ? <CodeForm email={email} action="편지함 열기" onDone={onDone} onBack={() => setSent(false)} /> : (
        <form className="panel" onSubmit={submit}>
          <h1>편지함 열기</h1>
          <p>편지를 맡길 때 쓴 이메일로 인증번호를 보내 드려요. 비밀번호는 없어요.</p>
          <p className="hint">{EMAIL_NOTICE} 맡긴 편지가 모두 도착한 뒤에는 편지함 대신 메일 속 링크로 열어 주세요.</p>
          <label className="field">이메일<input id="login-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          {error && <p className="note" role="alert">{error}</p>}
          <button className="btn" disabled={busy}>{busy ? '보내는 중' : '인증번호 받기'}</button>
        </form>
      )}
    </div></main>
  )
}

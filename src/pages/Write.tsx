import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { DELIVERY_HOUR, EMAIL_NOTICE, MAX_BODY, MAX_YEARS } from '../config'
import { CodeForm } from '../components/CodeForm'
import { EnvelopeFront, Stamp } from '../components/Envelope'
import { Paper } from '../components/Paper'
import { Picker } from '../components/Picker'
import { api, message } from '../lib/api'
import { addYears, dayToOpenAt, korean, tomorrow } from '../lib/dates'
import { ENVELOPES, FONTS, PAPERS, paperSvg, STAMPS, svgUrl } from '../lib/designs'
import { clearDraft, loadDraft, saveDraft } from '../lib/draft'
import type { Draft, Letter } from '../types'

const PRESETS = [1, 3, 5, 10]

export function Write() {
  const [draft, setDraft] = useState<Draft>(loadDraft)
  const [stage, setStage] = useState<'write' | 'envelope' | 'code'>('write')
  const [email, setEmail] = useState('')
  const [done, setDone] = useState<Letter | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const area = useRef<HTMLTextAreaElement>(null)
  const set = (change: Partial<Draft>) => setDraft((d) => ({ ...d, ...change }))

  useEffect(() => { if (!done) saveDraft(draft) }, [draft, done])
  useEffect(() => { if (!api.demo) api.email().then((e) => e && setEmail(e)) }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [stage, done])

  // 글이 길어지면 편지지도 길어집니다.
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    const fit = () => {
      el.style.height = '0'
      el.style.height = `${el.scrollHeight}px`
    }
    fit()
    document.fonts.ready.then(fit)
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [draft.body, draft.font, stage])

  async function seal() {
    const letter = await api.seal(draft)
    clearDraft()
    setDone(letter)
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const to = email.trim().toLowerCase()
    try {
      if (api.demo || (await api.email()) === to) await seal()
      else {
        await api.sendCode(to)
        setEmail(to)
        setStage('code')
      }
    } catch (err) {
      setError(message(err))
    }
    setBusy(false)
  }

  if (done) {
    return (
      <main className="sealed">
        <div className="wrap narrow">
          <EnvelopeFront {...done} animate />
          <h1>{korean(done.openAt)}에 다시 만나요</h1>
          <p>{api.demo ? '체험 모드라 메일은 가지 않아요. 편지함에서 개봉일을 앞당겨 열어 볼 수 있어요.' : `그날 오전 ${DELIVERY_HOUR}시쯤 ${email}로 편지가 도착해요.`}</p>
          <a className="btn btn-yellow" href="#box">편지함 보기</a>
        </div>
      </main>
    )
  }

  if (stage === 'code') {
    return <main className="desk"><div className="wrap narrow"><CodeForm email={email} action="확인하고 편지 봉하기" onDone={seal} onBack={() => setStage('envelope')} /></div></main>
  }

  if (stage === 'envelope') {
    return (
      <main className="desk">
        <form className="wrap two" onSubmit={submit}>
          <div className="stick"><EnvelopeFront envelope={draft.envelope} stamp={draft.stamp} createdAt={new Date()} openAt={dayToOpenAt(draft.openOn || tomorrow())} /></div>
          <div className="panel">
            <Picker label="봉투" options={ENVELOPES} value={draft.envelope} onChange={(envelope) => set({ envelope })}
              render={(e) => <svg viewBox="0 0 60 40"><rect width="60" height="40" fill={e.base} stroke={e.edge ? '#1d3fd1' : 'none'} strokeWidth="4" /><path d="M0 0L30 23 60 0" fill={e.flap} /><circle cx="30" cy="20" r="5" fill={e.seal} /></svg>} />
            <Picker label="우표" options={STAMPS} value={draft.stamp} onChange={(stamp) => set({ stamp })}
              render={(s) => <svg viewBox="-7 -7 62 70"><Stamp id={s.id} /></svg>} />
            <div>
              <label className="field">받을 날짜
                <input id="open-on" type="date" required value={draft.openOn} min={tomorrow()} max={addYears(MAX_YEARS)} onChange={(e) => set({ openOn: e.target.value })} />
              </label>
              <div className="chips chips-ink">
                {PRESETS.map((y) => <button type="button" key={y} aria-pressed={draft.openOn === addYears(y)} onClick={() => set({ openOn: addYears(y) })}>{y}년 뒤</button>)}
              </div>
            </div>
            {!api.demo && (
              <label className="field">받을 이메일
                <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
                <small>오래 쓸 주소를 적어 주세요. 본인 확인을 위해 인증번호를 보내요.</small>
              </label>
            )}
            <p className="hint">봉한 편지는 개봉일까지 읽거나 고칠 수 없어요.<br />{EMAIL_NOTICE} 도착한 편지는 메일 속 링크로 다시 볼 수 있어요.</p>
            {error && <p className="note" role="alert">{error}</p>}
            <button className="btn" disabled={busy}>{busy ? '잠시만요' : '편지 봉하기'}</button>
            <button type="button" className="link" onClick={() => setStage('write')}>편지로 돌아가기</button>
          </div>
        </form>
      </main>
    )
  }

  const left = MAX_BODY - draft.body.length
  return (
    <main className="desk">
      <div className="wrap two">
        <Paper paper={draft.paper} font={draft.font}>
          <textarea ref={area} id="letter-body" aria-label="편지 내용" value={draft.body} maxLength={MAX_BODY} onChange={(e) => set({ body: e.target.value })}
            placeholder={'그때의 나는 어떤 하루를 보내고 있을까요?\n지금 가장 자주 하는 생각부터 적어 보세요.'} />
          <div className="sign">
            <span>{korean(new Date())},</span>
            <input id="from-name" aria-label="보내는 이름" value={draft.fromName} maxLength={20} onChange={(e) => set({ fromName: e.target.value })} placeholder="이름" />
          </div>
        </Paper>
        <div className="panel stick">
          <Picker label="편지지" options={PAPERS} value={draft.paper} onChange={(paper) => set({ paper })} render={(p) => <img src={svgUrl(paperSvg(p.id, 200, 250))} alt="" />} />
          <Picker label="글씨체" options={FONTS} value={draft.font} onChange={(font) => set({ font })} render={(f) => <span style={{ fontFamily: `"${f.family}"`, fontSize: f.size * 1.4 }}>안녕</span>} />
          <button className="btn" disabled={!draft.body.trim()} onClick={() => setStage('envelope')}>봉투 고르기</button>
          <p className="hint">{draft.body.trim() ? `${left.toLocaleString('ko-KR')}자 더 쓸 수 있어요. 자동으로 저장돼요.` : '편지를 한 글자라도 쓰면 봉투를 고를 수 있어요.'}</p>
        </div>
      </div>
    </main>
  )
}

import { useState, type FormEvent } from 'react'
import { api, message } from '../lib/api'

/** 이메일로 받은 인증번호 입력 */
export function CodeForm({ email, action, onDone, onBack }: { email: string; action: string; onDone: () => Promise<void> | void; onBack: () => void }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setNote('')
    try {
      // 인증은 됐는데 다음 단계에서 실패했다면, 이미 쓴 번호를 다시 보내지 않습니다.
      if ((await api.email()) !== email) await api.verifyCode(email, code)
      await onDone()
    } catch (err) {
      setNote(message(err))
      setBusy(false)
    }
  }
  async function resend() {
    try {
      await api.sendCode(email)
      setNote('새 인증번호를 보냈어요.')
    } catch (err) {
      setNote(message(err))
    }
  }
  return (
    <form className="panel" onSubmit={submit}>
      <h2>인증번호를 입력하세요</h2>
      <p><b>{email}</b>로 보냈어요. 안 보이면 스팸함도 확인해 주세요.</p>
      <label className="field">
        인증번호
        <input id="otp" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} required autoFocus />
      </label>
      {note && <p className="note" role="status">{note}</p>}
      <button className="btn" disabled={busy}>{busy ? '확인하는 중' : action}</button>
      <div className="row">
        <button type="button" className="link" onClick={resend}>번호 다시 받기</button>
        <button type="button" className="link" onClick={onBack}>이메일 바꾸기</button>
      </div>
    </form>
  )
}

import { useEffect, useRef, useState } from 'react'
import { APP_NAME } from '../config'
import type { Letter } from '../types'
import { api, message } from '../lib/api'
import { dotted } from '../lib/dates'
import { letterImage, saveImage } from '../lib/image'

/** 이미지 저장과 SNS 공유 */
export function ShareSheet({ letter, letterKey, onClose }: { letter: Letter; letterKey: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [token, setToken] = useState(letter.shareToken)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => { dialog.current?.showModal() }, [])

  // 공유 창은 손가락으로 누른 직후에만 열리므로 이미지를 미리 만들어 둡니다.
  useEffect(() => {
    let url = ''
    let gone = false
    letterImage(letter).then((blob) => {
      if (gone) return
      setFile(new File([blob], `letter-${dotted(letter.createdAt).replaceAll('.', '-')}.png`, { type: 'image/png' }))
      setPreview((url = URL.createObjectURL(blob)))
    }).catch(() => setNote('이미지를 만들지 못했어요. 창을 닫고 다시 열어 주세요.'))
    return () => { gone = true; if (url) URL.revokeObjectURL(url) }
  }, [letter])

  const canShareFile = !!file && !!navigator.canShare?.({ files: [file] })
  const link = `${location.origin}${location.pathname}#s-${token}`
  const text = `${dotted(letter.createdAt)}의 내가 보낸 편지`

  async function save() {
    try {
      await saveImage(file!)
    } catch {
      setNote('저장하지 못했어요. 위 이미지를 길게 눌러 저장해 주세요.')
    }
  }
  async function share() {
    try {
      await navigator.share({ files: [file!], text })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setNote('공유 창을 열지 못했어요. 이미지를 저장해서 올려 주세요.')
    }
  }
  async function toggle(on: boolean) {
    setBusy(true)
    setNote('')
    try {
      const next = await api.share(letterKey, on)
      setToken(next)
      letter.shareToken = next // 창을 닫았다 열어도 같은 상태
    } catch (e) {
      setNote(message(e))
    }
    setBusy(false)
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setNote('링크를 복사했어요.')
    } catch {
      setNote('복사하지 못했어요. 주소를 길게 눌러 복사해 주세요.')
    }
  }
  const q = encodeURIComponent

  return (
    <dialog ref={dialog} className="sheet" onClose={onClose} onClick={(e) => e.target === dialog.current && dialog.current?.close()} aria-label="저장하고 공유하기">
      <div className="sheet-body">
        <div className="row"><h2>저장하고 공유하기</h2><button className="link" onClick={() => dialog.current?.close()}>닫기</button></div>
        <div className="preview">{preview ? <img src={preview} alt="편지 이미지 미리보기" /> : <p>이미지를 그리는 중</p>}</div>
        <button className="btn" onClick={save} disabled={!file}>이미지 저장</button>
        {canShareFile && <button className="btn btn-line" onClick={share}>인스타그램, 카카오톡 등으로 공유</button>}
        <label className="switch">
          <input type="checkbox" role="switch" checked={!!token} disabled={busy} onChange={(e) => toggle(e.target.checked)} />
          <span><b>공개 링크</b><br />링크를 아는 누구나 이 편지를 읽을 수 있어요. 언제든 끌 수 있어요.</span>
        </label>
        {token && (
          <>
            <p className="url">{link}</p>
            <div className="trio">
              <button className="btn btn-line" onClick={copy}>링크 복사</button>
              <a className="btn btn-line" target="_blank" rel="noreferrer" href={`https://twitter.com/intent/tweet?text=${q(`${text} | ${APP_NAME}`)}&url=${q(link)}`}>X</a>
              <a className="btn btn-line" target="_blank" rel="noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${q(link)}`}>페이스북</a>
            </div>
            {api.demo && <p className="hint">체험 모드의 링크는 이 브라우저에서만 열려요.</p>}
          </>
        )}
        {note && <p className="note" role="status">{note}</p>}
      </div>
    </dialog>
  )
}

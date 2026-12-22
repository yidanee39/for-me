import { useCallback, useEffect, useState } from 'react'
import { EnvelopeBack, EnvelopeFront } from '../components/Envelope'
import { Paper } from '../components/Paper'
import { ShareSheet } from '../components/ShareSheet'
import { api, message } from '../lib/api'
import { korean } from '../lib/dates'
import type { Letter } from '../types'

/** 봉투를 열고 편지를 읽는 화면. shared면 공개 링크로 들어온 사람입니다. */
export function Read({ id, shared }: { id: string; shared: boolean }) {
  const [letter, setLetter] = useState<Letter | null | undefined>(undefined)
  const [step, setStep] = useState<'closed' | 'opening' | 'open'>('closed')
  const [sheet, setSheet] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setError('')
    ;(shared ? api.readShared(id) : api.open(id)).then(setLetter).catch((e) => {
      // 잘못된 주소(uuid가 아님)는 없는 편지로 다룹니다.
      if (e?.code === '22P02') setLetter(null)
      else setError(message(e))
    })
  }, [id, shared])
  useEffect(load, [load])

  function open() {
    if (step !== 'closed') return
    setStep('opening')
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    setTimeout(() => { setStep('open'); window.scrollTo(0, 0) }, still ? 0 : 1900)
  }

  if (error) return <main className="sealed"><div className="wrap narrow"><p role="alert">{error}</p><button className="btn btn-yellow" onClick={load}>다시 불러오기</button></div></main>
  if (letter === undefined) return <main className="sealed"><p className="wrap">편지를 찾는 중</p></main>
  if (!letter) {
    return <main className="sealed"><div className="wrap narrow"><h1>편지를 찾을 수 없어요</h1><p>{shared ? '보낸 사람이 공개를 껐거나 주소가 잘못됐어요.' : '주소가 잘못됐거나, 편지를 맡긴 이메일로 로그인하지 않은 상태예요.'}</p><a className="btn btn-yellow" href={shared ? '#home' : '#box'}>{shared ? '나도 편지 쓰기' : '편지함으로 가기'}</a></div></main>
  }
  if (letter.body === null) {
    return <main className="sealed"><div className="wrap narrow"><EnvelopeFront {...letter} /><h1>아직 열 수 없어요</h1><p>{korean(letter.openAt)}에 도착하는 편지예요.</p><a className="btn btn-yellow" href="#box">편지함으로 가기</a></div></main>
  }
  if (step !== 'open') {
    return (
      <main className="sealed">
        <button className={`opener wrap narrow ${step}`} onClick={open}>
          <span className="opener-title">{korean(letter.createdAt)}에서 온 편지</span>
          <EnvelopeBack envelope={letter.envelope} open={step === 'opening'} />
          <span className="opener-hint">{step === 'closed' ? '봉투를 눌러 열어 보세요' : '여는 중'}</span>
        </button>
      </main>
    )
  }
  return (
    <main className="desk reading">
      <div className="wrap narrow">
        <Paper paper={letter.paper} font={letter.font}>
          <div className="text">{letter.body}</div>
          <p className="sign">{[korean(letter.createdAt), letter.fromName].filter(Boolean).join(', ')}</p>
        </Paper>
      </div>
      <div className="bar">
        {shared ? <a className="btn" href="#write">나도 편지 쓰기</a> : (
          <><button className="btn" onClick={() => setSheet(true)}>저장하고 공유하기</button><a className="btn btn-line" href="#write">답장 쓰기</a></>
        )}
      </div>
      {sheet && <ShareSheet letter={letter} letterKey={id} onClose={() => setSheet(false)} />}
    </main>
  )
}

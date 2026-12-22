import { useState } from 'react'
import { APP_NAME, EMAIL_NOTICE } from '../config'
import { EnvelopeFront } from '../components/Envelope'
import { api } from '../lib/api'
import { addYears, dayToOpenAt } from '../lib/dates'
import { loadDraft, saveDraft } from '../lib/draft'

const YEARS = [1, 3, 5, 10]

export function Home() {
  const [years, setYears] = useState(5)
  const [draft] = useState(loadDraft)
  const write = () => {
    // 쓰던 편지가 있으면 그 날짜를 그대로 둡니다.
    if (!draft.body) saveDraft({ ...draft, openOn: addYears(years) })
    location.hash = 'write'
  }
  return (
    <main className="home">
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>오늘 쓴 편지를 {`${years}년\u00a0뒤에`} 받아 보세요</h1>
            <p>편지를 봉투에 넣고 날짜를 정하면, 그날 아침 이메일로 도착합니다. 그 전에는 아무도 열 수 없어요.</p>
          </div>
          <div className="hero-art"><EnvelopeFront envelope="airmail" stamp="sun" createdAt={new Date()} openAt={dayToOpenAt(addYears(years))} /></div>
          <div className="hero-act">
            <div className="chips" role="group" aria-label="몇 년 뒤에 받을까요">
              {YEARS.map((y) => <button key={y} aria-pressed={y === years} onClick={() => setYears(y)}>{y}년 뒤</button>)}
            </div>
            <button className="btn btn-yellow" onClick={write}>{draft.body ? '쓰던 편지 이어 쓰기' : '편지 쓰기'}</button>
            {api.demo && <p className="hint">체험 모드예요. 편지는 이 브라우저에만 저장되고 메일은 발송되지 않아요.</p>}
          </div>
        </div>
      </section>
      <section className="how">
        <ol className="wrap">
          <li><h2>쓰기</h2><p>편지지와 글씨체를 고르고 하고 싶은 말을 적어요. 쓰던 편지는 자동으로 남아 있어요.</p></li>
          <li><h2>봉하기</h2><p>봉투와 우표, 받을 날짜를 정해요. 내일부터 30년 뒤까지 고를 수 있어요.</p></li>
          <li><h2>받기</h2><p>메일의 링크로 돌아와 봉투를 열어요. 이미지로 저장하거나 친구에게 보여 줄 수도 있어요.</p></li>
        </ol>
      </section>
      <footer><b>{EMAIL_NOTICE}</b><br />{APP_NAME}</footer>
    </main>
  )
}

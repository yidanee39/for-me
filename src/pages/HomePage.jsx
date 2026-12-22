import { useState } from "react";
import DayChoice, { TERMS } from "../components/DayChoice.jsx";
import { EnvelopeFront } from "../components/Envelope.jsx";
import Sticker from "../components/Sticker.jsx";
import { addDays, korean, monthName, openAtOf } from "../lib/dates.js";
import { loadDraft, saveDraft } from "../lib/draft.js";
import { BASE, navigate } from "../lib/router.jsx";
import { crossesYear, isYearEnd } from "../lib/season.js";
import { BACKEND_READY } from "../lib/supabase.js";

export default function HomePage() {
  const [draft] = useState(loadDraft);
  // 쓰던 편지가 있으면 그 편지에 정해 둔 날부터 보여 줘요.
  const [day, setDay] = useState(() => (draft.body ? draft.openOn : addDays(100)));
  const openAt = openAtOf(day);
  const now = Date.now();
  // 연말에 새해의 나에게 보낼 때만 연말 문구를 써요. 올해 안의 날짜를 고르면 평소 문구예요.
  const newYear = isYearEnd() && crossesYear({ createdAt: now, openAt });
  const term = TERMS.find((t) => t.day() === day);
  const me = newYear ? "올해의 나" : `${monthName(now)}의 나`;
  const future = newYear ? "새해의 나" : `${monthName(openAt)}의 나`;

  const write = () => {
    saveDraft({ ...draft, openOn: day });
    navigate(`${BASE}write`);
  };

  return (
    <main className="home">
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            {newYear ? (
              <><h1>새해의 나,<br />좀 달라졌어?</h1><p>올해의 내가 쓰고, 새해의 내가 확인! 내가 고른 날까지 나도 못 열어요.</p></>
            ) : (
              <><h1>{term ? `${term.label} 뒤의 나,` : `${korean(openAt).slice(6)}의 나,`}<br />잘 지내?</h1><p>편지 쓰고, 꾸미고, 봉인! 내가 고른 날까지 나도 못 열어요.</p></>
            )}
          </div>
          <div className="hero-art">
            <div className="bar-title" aria-hidden="true">letter.exe<i /><i /><i /></div>
            <div className="scene">
              <EnvelopeFront envelope="pink" sticker="heart" createdAt={Date.now()} openAt={openAt} />
              <Sticker id="star" /><Sticker id="cherry" />
            </div>
          </div>
          <div className="hero-act">
            <DayChoice day={day} onChange={setDay} />
            <button className="btn big" onClick={write}>{draft.body ? "쓰던 편지 이어 쓰기" : "편지 쓰기"}</button>
            {!BACKEND_READY && <p className="soft">지금은 체험 모드예요. 편지는 이 브라우저에만 저장돼요.</p>}
          </div>
        </div>
      </section>

      <section className="talk">
        <div className="wrap narrow">
          <h2>어떻게 쓰는 거냐면</h2>
          <ul>
            <li className="me">편지지랑 글씨체 고르고, 하고 싶은 말 쓰면 끝</li>
            <li><b>{future}</b>언제 열어 볼 수 있어?</li>
            <li className="me">네가 고른 날! 길어도 6개월 안이야. 그 전엔 나도 못 봐</li>
            <li><b>{future}</b>까먹으면 어떡해</li>
            <li className="me">알림 받을 방법을 고를 수 있어! 카톡이나 캘린더 중에 골라</li>
            <li><b>{future}</b>가입할 때 이것저것 물어봐?</li>
            <li className="me">아니, 카카오로 로그인만. 이름도 프로필도 안 받아</li>
            <li><b>{future}</b>좋아, {me}. 기다릴게</li>
          </ul>
        </div>
      </section>
    </main>
  );
}

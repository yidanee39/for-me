import { useState } from "react";
import { EnvelopeFront } from "../components/Envelope.jsx";
import Sticker from "../components/Sticker.jsx";
import { addDays, addMonths, monthName, openAtOf } from "../lib/dates.js";
import { loadDraft, saveDraft } from "../lib/draft.js";
import { BASE, navigate } from "../lib/router.jsx";
import { isYearEnd } from "../lib/season.js";
import { BACKEND_READY } from "../lib/supabase.js";

export const TERMS = [
  { label: "한 달", title: "한 달 뒤의 나,", day: () => addMonths(1) },
  { label: "100일", title: "100일 뒤의 나,", day: () => addDays(100) },
  { label: "3개월", title: "3개월 뒤의 나,", day: () => addMonths(3) },
  { label: "6개월", title: "6개월 뒤의 나,", day: () => addMonths(6) },
];

export default function HomePage() {
  const [term, setTerm] = useState(TERMS[1]);
  const [draft] = useState(loadDraft);
  const openAt = openAtOf(term.day());
  const now = monthName(Date.now());

  const write = () => {
    // 쓰던 편지가 있으면 그 날짜를 그대로 둬요.
    if (!draft.body) saveDraft({ ...draft, openOn: term.day() });
    navigate(`${BASE}write`);
  };

  return (
    <main className="home">
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            {isYearEnd() ? (
              <><h1>새해의 나,<br />좀 달라졌어?</h1><p>올해의 내가 쓰고, 새해의 내가 확인! 내가 고른 날까지 나도 못 열어요.</p></>
            ) : (
              <><h1>{term.title}<br />잘 지내?</h1><p>편지 쓰고, 꾸미고, 봉인! 내가 고른 날까지 나도 못 열어요.</p></>
            )}
          </div>
          <div className="hero-art">
            <EnvelopeFront envelope="pink" sticker="smile" createdAt={Date.now()} openAt={openAt} />
            <Sticker id="star" /><Sticker id="cherry" /><Sticker id="ribbon" />
          </div>
          <div className="hero-act">
            <div className="chips" role="group" aria-label="언제 열어 볼까요">
              {TERMS.map((t) => <button key={t.label} aria-pressed={t === term} onClick={() => setTerm(t)}>{t.label}</button>)}
            </div>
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
            <li><b>{monthName(openAt)}의 나</b>언제 열어 볼 수 있어?</li>
            <li className="me">네가 고른 날! 길어도 6개월 안이야. 그 전엔 나도 못 봐</li>
            <li><b>{monthName(openAt)}의 나</b>까먹으면 어떡해</li>
            <li className="me">이메일 적어 두면 도착한 날 알려 줘. 주소는 보내자마자 삭제돼. 캘린더에 넣어도 되고</li>
            <li><b>{monthName(openAt)}의 나</b>가입할 때 이것저것 물어봐?</li>
            <li className="me">아니, 카카오로 로그인만. 이름도 프로필도 안 받아</li>
            <li><b>{monthName(openAt)}의 나</b>좋아, {now}의 나. 기다릴게</li>
          </ul>
        </div>
      </section>
    </main>
  );
}

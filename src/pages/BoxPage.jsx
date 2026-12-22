import { useCallback, useEffect, useState } from "react";
import CalendarButtons from "../components/CalendarButtons.jsx";
import { EnvelopeFront } from "../components/Envelope.jsx";
import LoginModal from "../components/LoginModal.jsx";
import Sticker from "../components/Sticker.jsx";
import WithdrawModal from "../components/WithdrawModal.jsx";
import { api, errorMessage, isLoginError } from "../lib/api.js";
import { signOut } from "../lib/auth.js";
import { daysLeft, isOpenable, korean, koreanTime } from "../lib/dates.js";
import { Link } from "../lib/router.jsx";
import { BACKEND_READY } from "../lib/supabase.js";

const NOTICE = {
  kakao: "카톡 나와의 채팅으로 보낼게요",
  failed: "알림이 끊겼어요. 그날 직접 들어와 주세요",
};

export default function BoxPage({ user, authError }) {
  const [letters, setLetters] = useState(null);
  const [asking, setAsking] = useState(null);
  const [adding, setAdding] = useState(null); // 캘린더 버튼을 펼친 편지
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setLetters(await api.listLetters());
    } catch (e) {
      if (isLoginError(e)) signOut({ local: true });
      else setError(errorMessage(e));
    }
  }, []);
  const userId = user?.id;
  useEffect(() => { if (userId) load(); else setLetters(null); }, [userId, load]);

  async function run(job) {
    try {
      await job;
      setAsking(null);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  if (!user) {
    return (
      <main className="stage">
        <div className="wrap narrow">
          <Sticker id="heart" className="lead" />
          <h1>내 편지함 열기</h1>
          <p>카카오로 로그인하면 맡겨 둔 편지를 볼 수 있어요.</p>
          {authError && <p className="note" role="alert">{authError}</p>}
          <button className="btn kakao" onClick={() => setModal("login")}>카카오로 로그인</button>
        </div>
        {modal === "login" && <LoginModal onClose={() => setModal(null)} />}
      </main>
    );
  }

  const arrived = letters?.filter((l) => isOpenable(l.openAt)).reverse() ?? [];
  const waiting = letters?.filter((l) => !isOpenable(l.openAt)) ?? [];
  const remove = (l) => (
    <div className="ask">
      <p>이 편지를 버릴까요? 되돌릴 수 없어요.{!isOpenable(l.openAt) && " 캘린더에 넣었다면 일정은 직접 지워 주세요."}</p>
      <div className="row"><button className="btn small danger" onClick={() => run(api.deleteLetter(l.id))}>버리기</button><button className="link" onClick={() => setAsking(null)}>그대로 두기</button></div>
    </div>
  );

  return (
    <main className="box">
      <div className="wrap">
        <h1>편지함</h1>
        {!BACKEND_READY && <p className="soft">체험 모드예요. 예시 편지 두 통을 넣어 뒀고, 기다리는 편지도 바로 열어 볼 수 있어요.</p>}
        {error && <p className="note" role="alert">{error} <button className="link" onClick={load}>다시 불러오기</button></p>}
        {!letters && !error && <p>편지 가져오는 중</p>}
        {letters?.length === 0 && (
          <div className="empty"><Sticker id="flower" className="lead" /><h2>아직 텅 비었어요</h2><p>오늘 있었던 일부터 한 통 보내 볼까요?</p><Link className="btn" to="write">편지 쓰기</Link></div>
        )}
        <div className="box-cols">
          {arrived.length > 0 && <section>
            <h2>도착했어요 <i>{arrived.length}</i></h2>
            <ul className="letters">
              {arrived.map((l) => (
                <li key={l.id} className={l.openedAt ? "" : "is-new"}>
                  <Link to={`letter/${l.id}`}><EnvelopeFront {...l} /></Link>
                  {asking === l.id ? remove(l) : (
                    <div className="row">
                      <p><b>{l.openedAt ? "읽은 편지" : "새 편지!"}</b><br />{korean(l.createdAt)}에 씀</p>
                      <span><Link className={l.openedAt ? "mini" : "btn small"} to={`letter/${l.id}`}>{l.openedAt ? "다시 읽기" : "열어 보기"}</Link>{l.openedAt && <button className="mini quiet" onClick={() => setAsking(l.id)}>버리기</button>}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>}
          {waiting.length > 0 && <section>
            <h2>기다리는 중 <i>{waiting.length}</i></h2>
            <ul className="letters">
              {waiting.map((l) => (
                <li key={l.id}>
                  <EnvelopeFront {...l} />
                  {asking === l.id ? remove(l) : (
                    <div className="row">
                      <p><b>{daysLeft(l.openAt) || "오늘"}{daysLeft(l.openAt) > 0 && "일 남음"}</b><br />{korean(l.openAt)}<br />{koreanTime(l.openAt)}{NOTICE[l.mail === "failed" ? "failed" : l.channel] && <><br /><small>{NOTICE[l.mail === "failed" ? "failed" : l.channel]}</small></>}</p>
                      <span>{api.arriveNow && <button className="btn small" onClick={() => run(api.arriveNow(l.id))}>바로 도착</button>}<button className="mini" aria-expanded={adding === l.id} onClick={() => setAdding(adding === l.id ? null : l.id)}>캘린더에 넣기</button><button className="mini quiet" onClick={() => setAsking(l.id)}>버리기</button></span>
                    </div>
                  )}
                  {adding === l.id && asking !== l.id && <CalendarButtons openAt={l.openAt} />}
                </li>
              ))}
            </ul>
          </section>}
        </div>
        {BACKEND_READY && letters && <div className="account"><button className="link" onClick={() => signOut()}>로그아웃</button><button className="link" onClick={() => setModal("withdraw")}>회원 탈퇴</button></div>}
      </div>
      {modal === "withdraw" && <WithdrawModal count={letters?.length ?? 0} onClose={() => setModal(null)} />}
    </main>
  );
}

import { useCallback, useEffect, useState } from "react";
import { Message } from "../components/Chrome.jsx";
import { EnvelopeBack, EnvelopeFront } from "../components/Envelope.jsx";
import LoginModal from "../components/LoginModal.jsx";
import Paper from "../components/Paper.jsx";
import ShareModal from "../components/ShareModal.jsx";
import { api, errorMessage, isLoginError } from "../lib/api.js";
import { korean, koreanTime } from "../lib/dates.js";
import { crossesYear } from "../lib/season.js";
import { Link } from "../lib/router.jsx";

// 봉투를 열고 편지를 읽는 화면. token은 공개 링크, code는 카톡 알림으로 들어온 사람이에요(둘 다 로그인 필요 없음).
// code 화면은 위 막대 없이 봉투와 맨 아래 [홈에 접속하기]만 있어요.
export default function LetterPage({ id, token, code, user }) {
  const [letter, setLetter] = useState(undefined);
  const [step, setStep] = useState("closed"); // closed → opening → open
  const [modal, setModal] = useState(null);
  const [error, setError] = useState("");
  const needLogin = !token && !code && !user;
  const stage = code ? "stage solo" : "stage";
  const home = code && <Link className="btn plain go-home">홈에 접속하기</Link>;

  const load = useCallback(() => {
    if (needLogin) return;
    setError("");
    (code ? api.openLetterByCode(code) : token ? api.readSharedLetter(token) : api.openLetter(id)).then(setLetter).catch((e) => {
      if (e?.code === "22P02") setLetter(null); // 주소가 잘못됨
      else if (isLoginError(e)) setModal("login");
      else setError(errorMessage(e));
    });
  }, [id, token, code, needLogin]);
  useEffect(load, [load]);

  function open() {
    if (step !== "closed") return;
    setStep("opening");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      setStep("open");
      window.scrollTo(0, 0);
    }, still ? 0 : 2100);
  }

  const login = modal === "login" && <LoginModal onClose={() => setModal(null)} />;
  if (needLogin) return <main className="stage"><div className="wrap narrow"><h1>로그인하면 열 수 있어요</h1><button className="btn kakao" onClick={() => setModal("login")}>카카오로 로그인</button></div>{login}</main>;
  if (error) return <main className={stage}><div className="wrap narrow"><p role="alert">{error}</p><button className="btn" onClick={load}>다시 불러오기</button></div>{home}</main>;
  if (letter === undefined) return <main className={stage}><p className="wrap">편지 찾는 중</p>{login}</main>;
  if (!letter && code) return <main className={stage}><div className="wrap narrow"><h1>편지를 찾을 수 없어요</h1><p>버린 편지이거나 주소가 잘못됐어요.</p></div>{home}</main>;
  if (!letter) return token
    ? <Message title="편지를 찾을 수 없어요" action="나도 편지 쓰기"><p>보낸 사람이 공개를 껐거나 주소가 잘못됐어요.</p></Message>
    : <Message title="편지를 찾을 수 없어요" to="box" action="편지함 가기"><p>주소가 잘못됐거나 다른 계정으로 쓴 편지예요.</p></Message>;
  if (letter.body === null && code) return <main className={stage}><div className="wrap narrow"><EnvelopeFront {...letter} /><h1>아직이에요!</h1><p>{korean(letter.openAt)} {koreanTime(letter.openAt)}에 열려요.</p></div>{home}</main>;
  if (letter.body === null) return <Message title="아직이에요!" to="box" action="편지함 가기"><EnvelopeFront {...letter} /><p>{korean(letter.openAt)} {koreanTime(letter.openAt)}에 열려요.</p></Message>;

  if (step !== "open") {
    return (
      <main className={stage}>
        <button className={`opener wrap narrow ${step}`} onClick={open}>
          <span className="opener-title">{crossesYear(letter) ? "작년의" : `${korean(letter.createdAt)}의`}<br />내가 보냈어요</span>
          <EnvelopeBack envelope={letter.envelope} sticker={letter.sticker} open={step === "opening"} />
          <span className="opener-hint">{crossesYear(letter) && <>그때랑 뭐가 달라졌어?<br /></>}봉투를 톡 눌러 봐요</span>
        </button>
        {home}
      </main>
    );
  }
  return (
    <main className={code ? "desk reading solo" : "desk reading"}>
      <div className="wrap narrow">
        <Paper paper={letter.paper} font={letter.font}>
          <div className="text">{letter.body}</div>
          <p className="sign">{[korean(letter.createdAt), letter.fromName].filter(Boolean).join(", ")}</p>
        </Paper>
      </div>
      <div className="bar">
        {token ? <Link className="btn" to="write">나도 편지 쓰기</Link> : (
          <><button className="btn" onClick={() => setModal("share")}>저장하고 자랑하기</button>{code ? <Link className="btn ghost">홈에 접속하기</Link> : <Link className="btn ghost" to="write">답장</Link>}</>
        )}
      </div>
      {modal === "share" && <ShareModal letter={letter} link={!code} onShared={(shareToken) => setLetter((l) => ({ ...l, shareToken }))} onClose={() => setModal(null)} />}
    </main>
  );
}

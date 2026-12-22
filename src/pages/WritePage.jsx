import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MAX_BODY, MAX_NAME } from "../config.js";
import DatePicker from "../components/DatePicker.jsx";
import { EnvelopeFront } from "../components/Envelope.jsx";
import LoginModal from "../components/LoginModal.jsx";
import Paper from "../components/Paper.jsx";
import Picker from "../components/Picker.jsx";
import Sticker from "../components/Sticker.jsx";
import { api, errorMessage, isLoginError } from "../lib/api.js";
import { signOut } from "../lib/auth.js";
import { fitSlot, isOpenable, korean, koreanTime, openAtOf } from "../lib/dates.js";
import { ENVELOPES, FONTS, PAPERS, STICKERS, paperSvg, svgUrl } from "../lib/designs.js";
import { clearDraft, loadDraft, saveDraft } from "../lib/draft.js";
import { Link } from "../lib/router.jsx";
import { readSession, writeSession } from "../lib/storage.js";
import { BACKEND_READY } from "../lib/supabase.js";
import { TERMS } from "./HomePage.jsx";

export default function WritePage({ user }) {
  const [draft, setDraft] = useState(loadDraft);
  // 카카오 로그인에 다녀오면 봉투 단계로 돌아와요. 이메일은 탭을 닫으면 사라지는 곳에만 둬요.
  const [stage, setStage] = useState(() => (readSession("stage") === "envelope" && draft.body.trim() ? "envelope" : "write"));
  const [email, setEmail] = useState(() => readSession("email") ?? "");
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [login, setLogin] = useState(false);
  const area = useRef(null);
  const set = (change) => setDraft((d) => ({ ...d, ...change }));

  useEffect(() => { if (!done) saveDraft(draft); }, [draft, done]);
  useEffect(() => { writeSession("stage", done ? null : stage); window.scrollTo(0, 0); }, [stage, done]);
  useEffect(() => { writeSession("email", done ? null : email || null); }, [email, done]);

  // 글이 길어지면 편지지도 길어져요.
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return undefined;
    const fit = () => {
      el.style.height = "0";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    document.fonts.ready.then(fit);
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [draft.body, draft.font, stage]);

  async function seal(e) {
    e.preventDefault();
    if (!user) return setLogin(true);
    // 화면을 오래 열어 둬서 고른 시간이 지났으면 다시 고르게 해요.
    if (isOpenable(openAtOf(draft.openOn, draft.openTime))) {
      set(fitSlot(draft.openOn, draft.openTime));
      return setError("고른 시간이 벌써 지났어요. 가장 빠른 시간으로 바꿔 뒀으니 확인하고 다시 눌러 주세요.");
    }
    setBusy(true);
    setError("");
    try {
      const letter = await api.sealLetter({ ...draft, email: email.trim() });
      clearDraft();
      setDone(letter);
    } catch (err) {
      if (isLoginError(err)) {
        await signOut({ local: true });
        setLogin(true);
      } else setError(errorMessage(err));
    }
    setBusy(false);
  }

  if (done) {
    return (
      <main className="stage">
        <div className="wrap narrow">
          <EnvelopeFront {...done} stamped />
          <h1>봉인 완료!<br />{korean(done.openAt)}에 만나</h1>
          <p>{done.mail ? `${koreanTime(done.openAt)}쯤 메일로 알려 줄게요.` : `${koreanTime(done.openAt)}부터 편지함에서 열 수 있어요.`}</p>
          <Link className="btn" to="box">편지함 가기</Link>
        </div>
      </main>
    );
  }

  if (stage === "envelope") {
    return (
      <main className="desk">
        <form className="wrap two" onSubmit={seal}>
          <div className="stick"><EnvelopeFront envelope={draft.envelope} sticker={draft.sticker} createdAt={Date.now()} openAt={openAtOf(draft.openOn, draft.openTime)} /></div>
          <div className="panel">
            <Picker label="봉투" options={ENVELOPES} value={draft.envelope} onChange={(envelope) => set({ envelope })}
              render={(o) => <svg viewBox="0 0 60 42"><rect width="60" height="42" rx="8" fill={o.base} /><path d="M3 3L26 22q4 3 8 0L57 3" fill="none" stroke={o.deep} strokeWidth="4" strokeLinecap="round" /></svg>} />
            <Picker label="스티커" options={STICKERS} value={draft.sticker} onChange={(sticker) => set({ sticker })} render={(o) => <Sticker id={o.id} />} />
            <div>
              <h3 className="label">언제 열까?</h3>
              <div className="chips small">
                {TERMS.map((t) => <button type="button" key={t.label} aria-pressed={draft.openOn === t.day()} onClick={() => set({ openOn: t.day() })}>{t.label}</button>)}
              </div>
              <DatePicker day={draft.openOn} time={draft.openTime} onChange={(day, time) => set(fitSlot(day, time))} />
            </div>
            {BACKEND_READY ? (
              <label className="field">도착하면 메일로 알려 줄까? (선택)
                <input id="email" type="email" autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="비워 둬도 돼요" />
                <small>이메일 주소는 알림을 보낸 직후 삭제돼요. 메일에는 편지 내용을 넣지 않아요.</small>
              </label>
            ) : <p className="soft">서버를 연결하면 도착 알림을 받을 이메일을 적을 수 있어요. 주소는 알림을 보낸 직후 삭제돼요.</p>}
            {error && <p className="note" role="alert">{error}</p>}
            <button className="btn big" disabled={busy}>{busy ? "봉하는 중" : "봉인하기"}</button>
            <p className="soft">봉인하면 그날까지 읽거나 고칠 수 없어요.</p>
            <button type="button" className="link" onClick={() => setStage("write")}>편지 다시 보기</button>
          </div>
        </form>
        {login && <LoginModal reason="편지를 맡아 두려면 로그인이 필요해요. 쓰던 편지는 그대로 있어요." onClose={() => setLogin(false)} />}
      </main>
    );
  }

  const ready = !!draft.body.trim();
  return (
    <main className="desk">
      <div className="wrap two">
        <Paper paper={draft.paper} font={draft.font}>
          <textarea ref={area} id="letter-body" aria-label="편지 내용" value={draft.body} maxLength={MAX_BODY} onChange={(e) => set({ body: e.target.value })}
            placeholder={"요즘 뭐에 빠져 있어?\n그때의 나한테 다 말해 봐."} />
          <div className="sign">
            <span>{korean(Date.now())},</span>
            <input id="from-name" aria-label="보내는 이름" value={draft.fromName} maxLength={MAX_NAME} onChange={(e) => set({ fromName: e.target.value })} placeholder="이름" />
          </div>
        </Paper>
        <div className="panel stick">
          <Picker label="편지지" options={PAPERS} value={draft.paper} onChange={(paper) => set({ paper })} render={(o) => <img src={svgUrl(paperSvg(o.id, 170, 190))} alt="" />} />
          <Picker label="글씨체" options={FONTS} value={draft.font} onChange={(font) => set({ font })} render={(o) => <span style={{ fontFamily: `"${o.family}"`, fontSize: o.size * 1.35, fontWeight: o.weight }}>안녕</span>} />
          <button className="btn big" disabled={!ready} onClick={() => setStage("envelope")}>봉투에 넣기</button>
          <p className="soft">{ready ? `${(MAX_BODY - draft.body.length).toLocaleString("ko-KR")}자 더 쓸 수 있어요. 자동으로 저장돼요.` : "한 글자라도 쓰면 봉투에 넣을 수 있어요."}</p>
        </div>
      </div>
    </main>
  );
}

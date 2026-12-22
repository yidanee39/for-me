import { useEffect, useState } from "react";
import { APP_NAME } from "../config.js";
import { api, errorMessage } from "../lib/api.js";
import { dayOf, dotted } from "../lib/dates.js";
import { letterImage, saveFile } from "../lib/letterImage.js";
import { BASE } from "../lib/router.jsx";
import { BACKEND_READY } from "../lib/supabase.js";
import Modal from "./Modal.jsx";

export default function ShareModal({ letter, onShared, onClose, link: canLink = true }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  // 공유 창은 손가락으로 누른 직후에만 열려서 이미지를 미리 만들어 둬요.
  useEffect(() => {
    let url = "";
    let gone = false;
    letterImage(letter)
      .then((blob) => {
        if (gone) return;
        setFile(new File([blob], `letter-${dayOf(letter.createdAt)}.png`, { type: "image/png" }));
        setPreview((url = URL.createObjectURL(blob)));
      })
      .catch(() => setNote("이미지를 만들지 못했어요. 창을 닫고 다시 열어 주세요."));
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
    // 편지 내용은 바뀌지 않아요. 공개 상태가 바뀔 때 다시 그리지 않게 id만 봐요.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letter.id]);

  const token = letter.shareToken;
  const link = `${location.origin}${BASE}?s=${token}`;
  const text = `${dotted(letter.createdAt)}의 내가 보낸 편지`;
  const q = encodeURIComponent;

  const save = () => saveFile(file).catch(() => setNote("저장하지 못했어요. 이미지를 길게 눌러 저장해 주세요."));
  async function share() {
    try {
      await navigator.share({ files: [file], text });
    } catch (e) {
      if (e.name !== "AbortError") setNote("공유 창을 열지 못했어요. 이미지를 저장해서 올려 주세요.");
    }
  }
  async function toggle(on) {
    setBusy(true);
    setNote("");
    try {
      onShared(await api.shareLetter(letter.id, on));
    } catch (e) {
      setNote(errorMessage(e));
    }
    setBusy(false);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNote("링크를 복사했어요.");
    } catch {
      setNote("복사하지 못했어요. 주소를 길게 눌러 복사해 주세요.");
    }
  }

  // canLink: 공개 링크는 로그인한 본인만 켤 수 있어요.
  return (
    <Modal title="자랑하기" onClose={onClose}>
      <div className="preview">{preview ? <img src={preview} alt="편지 이미지 미리보기" /> : <p>이미지 만드는 중</p>}</div>
      <button className="btn" onClick={save} disabled={!file}>이미지 저장</button>
      {file && navigator.canShare?.({ files: [file] }) && <button className="btn ghost" onClick={share}>X, 스레드, 인스타로 보내기</button>}
      {canLink && <label className="switch">
        <input type="checkbox" role="switch" checked={!!token} disabled={busy} onChange={(e) => toggle(e.target.checked)} />
        <span><b>공개 링크</b><br />링크를 아는 사람은 누구나 읽을 수 있어요. 언제든 끌 수 있어요.</span>
      </label>}
      {canLink && token && (
        <>
          <p className="url">{link}</p>
          <div className="trio">
            <button className="btn ghost" onClick={copy}>링크 복사</button>
            <a className="btn ghost" target="_blank" rel="noreferrer" href={`https://x.com/intent/tweet?text=${q(text)}&url=${q(link)}`}>X</a>
            <a className="btn ghost" target="_blank" rel="noreferrer" href={`https://www.threads.com/intent/post?text=${q(text)}&url=${q(link)}`}>스레드</a>
          </div>
          {!BACKEND_READY && <p className="soft">체험 모드의 링크는 이 브라우저에서만 열려요.</p>}
        </>
      )}
      {note && <p className="note" role="status">{note}</p>}
    </Modal>
  );
}

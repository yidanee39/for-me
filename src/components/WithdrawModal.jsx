import { useState } from "react";
import { deleteMyAccount, errorMessage } from "../lib/api.js";
import { signOut } from "../lib/auth.js";
import { clearDraft } from "../lib/draft.js";
import Modal from "./Modal.jsx";

// 회원 탈퇴 확인. 되돌릴 수 없어서 무엇이 지워지는지 먼저 보여 줘요.
export default function WithdrawModal({ count, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);

  async function withdraw() {
    setBusy(true);
    setError("");
    try {
      const unlinked = await deleteMyAccount();
      clearDraft();
      setDone({ unlinked });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }
  if (done) {
    return (
      <Modal title="탈퇴했어요" onClose={() => signOut({ local: true })}>
        <p>{done.unlinked ? "편지를 모두 지우고 카카오와의 연결도 끊었어요." : "편지를 모두 지웠어요. 카카오와의 연결은 끊지 못했으니, 카카오계정의 ‘연결된 서비스 관리’에서 직접 끊어 주세요."}</p>
      </Modal>
    );
  }
  return (
    <Modal title="정말 탈퇴할까요?" onClose={onClose}>
      <p>편지 {count}통과 계정이 바로 사라져요. 아직 안 열린 편지도 다시는 볼 수 없어요.</p>
      <p>캘린더에 넣은 일정은 남아 있으니 직접 지워 주세요.</p>
      {error && <p className="note" role="alert">{error}</p>}
      <button className="btn danger" onClick={withdraw} disabled={busy}>{busy ? "지우는 중" : "모두 지우고 탈퇴하기"}</button>
    </Modal>
  );
}

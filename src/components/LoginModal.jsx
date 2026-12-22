import { useState } from "react";
import { signInWithKakao } from "../lib/auth.js";
import { getRememberMe } from "../lib/supabase.js";
import Modal from "./Modal.jsx";

// talk: 카톡 알림 동의도 받아요. user가 있으면 이미 로그인한 사람이라 동의만 받아요.
export default function LoginModal({ reason, talk = false, user = null, onClose }) {
  const [remember, setRemember] = useState(getRememberMe);
  const [error, setError] = useState("");
  const login = () => signInWithKakao(remember, { talk }).catch(() => setError("카카오에 연결하지 못했어요. 다시 눌러 주세요."));
  return (
    <Modal title={talk ? "카톡 알림 동의" : "로그인"} onClose={onClose}>
      {reason && <p>{reason}</p>}
      <button className="btn kakao" onClick={login}>{!talk ? "카카오로 로그인" : user ? "카카오에서 동의하기" : "카카오로 로그인하고 동의하기"}</button>
      {!user && <label className="check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />로그인 유지</label>}
      {error && <p className="note" role="alert">{error}</p>}
      {talk && <p className="soft">‘카카오톡 메시지 전송’에 동의해 주세요. 알림을 보내는 데 필요한 연결 정보만 암호화해 두고, 탈퇴하면 지워요. 친구 목록이나 대화는 볼 수 없어요.</p>}
      <p className="soft"><b>개인정보는 받지 않아요.</b> {!talk && "카카오에서는 회원을 구분하는 번호만 받아요. "}이름, 프로필 사진, 이메일, 전화번호는 저장하지 않아요.</p>
    </Modal>
  );
}

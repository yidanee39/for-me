import { useState } from "react";
import { signInWithKakao } from "../lib/auth.js";
import { getRememberMe } from "../lib/supabase.js";
import Modal from "./Modal.jsx";

export default function LoginModal({ reason, onClose }) {
  const [remember, setRemember] = useState(getRememberMe);
  const [error, setError] = useState("");
  const login = () => signInWithKakao(remember).catch(() => setError("카카오에 연결하지 못했어요. 다시 눌러 주세요."));
  return (
    <Modal title="로그인" onClose={onClose}>
      {reason && <p>{reason}</p>}
      <button className="btn kakao" onClick={login}>카카오로 로그인</button>
      <label className="check"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />로그인 유지</label>
      {error && <p className="note" role="alert">{error}</p>}
      <p className="soft"><b>개인정보는 받지 않아요.</b> 카카오에서는 회원을 구분하는 번호만 받아요. 이름, 프로필 사진, 이메일, 전화번호는 저장하지 않아요.</p>
    </Modal>
  );
}

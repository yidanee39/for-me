import { useEffect, useRef } from "react";

// 아래에서 올라오는 창. 안에 글자 입력칸은 두지 않아요(아이폰 키보드가 위치를 어긋나게 해요).
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
  }, []);
  const close = () => ref.current.close();
  return (
    <dialog ref={ref} className="modal" onClose={onClose} onClick={(e) => e.target === ref.current && close()} aria-label={title}>
      <div className="modal-body">
        <div className="row">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={close} aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

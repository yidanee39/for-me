import { useState } from "react";
import { addDays, addMonths } from "../lib/dates.js";
import DatePicker from "./DatePicker.jsx";

export const TERMS = [
  { label: "한 달", day: () => addMonths(1) },
  { label: "100일", day: () => addDays(100) },
  { label: "3개월", day: () => addMonths(3) },
  { label: "6개월", day: () => addMonths(6) },
];

// 여는 날 고르기: 자주 쓰는 기간 버튼과 [직접 선택] 달력. 홈과 봉투 꾸미기에서 같이 써요.
export default function DayChoice({ day, onChange, small = false }) {
  // [직접 선택]을 눌렀거나, 고른 날이 버튼에 없는 날이면 달력을 펼쳐요.
  const [custom, setCustom] = useState(() => !TERMS.some((t) => t.day() === day));
  return (
    <div className="day-choice">
      <div className={small ? "chips small" : "chips"} role="group" aria-label="언제 열어 볼까요">
        {TERMS.map((t) => (
          <button type="button" key={t.label} aria-pressed={!custom && day === t.day()} onClick={() => { setCustom(false); onChange(t.day()); }}>{t.label}</button>
        ))}
        <button type="button" className="wide" aria-pressed={custom} aria-expanded={custom} onClick={() => setCustom(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10.5h16M8.5 3.5V8M15.5 3.5V8" /></svg>
          날짜 직접 선택
        </button>
      </div>
      {custom && <DatePicker day={day} onChange={onChange} />}
    </div>
  );
}

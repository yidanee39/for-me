import { useEffect, useState } from "react";
import { TIME_STEP } from "../config.js";
import { firstSlot, hourName, korean, koreanTime, maxDay, openAtOf } from "../lib/dates.js";

const pad = (n) => String(n).padStart(2, "0");
const range = (n) => Array.from({ length: n }, (_, i) => i);

// 여는 날짜 고르기. 고를 수 없는 날은 눌리지 않아요.
export default function DatePicker({ day, onChange }) {
  const [month, setMonth] = useState(day.slice(0, 7));
  useEffect(() => setMonth(day.slice(0, 7)), [day]); // [100일] 같은 버튼으로 바뀌면 그 달을 보여 줘요

  const first = firstSlot();
  const last = maxDay();
  const [y, m] = month.split("-").map(Number);
  const blanks = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const move = (n) => setMonth(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));

  return (
    <div className="cal">
      <div className="cal-head">
        <button type="button" className="icon-btn" aria-label="이전 달" disabled={month <= first.day.slice(0, 7)} onClick={() => move(-1)}><svg viewBox="0 0 24 24"><path d="M14.5 6l-6 6 6 6" /></svg></button>
        <b aria-live="polite">{y}년 {m}월</b>
        <button type="button" className="icon-btn" aria-label="다음 달" disabled={month >= last.slice(0, 7)} onClick={() => move(1)}><svg viewBox="0 0 24 24"><path d="M9.5 6l6 6-6 6" /></svg></button>
      </div>
      <div className="cal-grid">
        {[..."일월화수목금토"].map((w) => <span key={w}>{w}</span>)}
        {range(days).map((i) => {
          const d = `${month}-${pad(i + 1)}`;
          return (
            <button type="button" key={d} style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined} aria-pressed={d === day} aria-label={`${m}월 ${i + 1}일`}
              disabled={d < first.day || d > last} onClick={() => onChange(d)}>{i + 1}</button>
          );
        })}
      </div>
    </div>
  );
}

// 여는 시간 고르기. 이미 지난 시간은 고를 수 없어요.
export function TimePicker({ day, time, onChange }) {
  const [hour, minute] = time.split(":");
  const first = firstSlot();
  const isFirst = day === first.day;
  const [firstHour, firstMinute] = first.time.split(":");

  return (
    <>
      <div className="cal-time">
        <select id="open-hour" aria-label="시" value={hour} onChange={(e) => onChange(`${e.target.value}:${minute}`)}>
          {range(24).map((h) => <option key={h} value={pad(h)} disabled={isFirst && pad(h) < firstHour}>{hourName(h)}</option>)}
        </select>
        <select id="open-minute" aria-label="분" value={minute} onChange={(e) => onChange(`${hour}:${e.target.value}`)}>
          {range(60 / TIME_STEP).map((i) => pad(i * TIME_STEP)).map((v) => <option key={v} value={v} disabled={isFirst && hour === firstHour && v < firstMinute}>{v}분</option>)}
        </select>
      </div>
      <p className="picked">{korean(openAtOf(day, time))} {koreanTime(openAtOf(day, time))}에 열려요</p>
    </>
  );
}

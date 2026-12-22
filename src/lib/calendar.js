import { APP_NAME } from "../config.js";
import { BASE } from "./router.jsx";

// 캘린더 일정 만들기. 기기 안에서만 하고 서버로 보내지 않아요. 편지 내용은 넣지 않아요.
const TITLE = `편지 여는 날 (${APP_NAME})`;
// 캘린더는 다른 사람과 함께 보기도 해서, 로그인한 본인만 열 수 있는 주소를 넣어요.
const letterUrl = (id) => `${location.origin}${BASE}letter/${id}`;
// 20270322T080000Z
const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
const HALF_HOUR = 18e5;

export function googleCalendarUrl({ id, openAt }) {
  const at = Date.parse(openAt);
  const q = new URLSearchParams({
    action: "TEMPLATE", text: TITLE, dates: `${stamp(at)}/${stamp(at + HALF_HOUR)}`, details: `편지 열기: ${letterUrl(id)}`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function icsFile({ id, openAt }) {
  const at = Date.parse(openAt);
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//for-me//KO", "BEGIN:VEVENT",
    `UID:${stamp(at)}-${Math.random().toString(36).slice(2)}@for-me`, `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(at)}`, `DTEND:${stamp(at + HALF_HOUR)}`,
    `SUMMARY:${TITLE}`, `DESCRIPTION:편지 열기`, `URL:${letterUrl(id)}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${TITLE}`, "TRIGGER:PT0M", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ];
  return new File([lines.join("\r\n")], "letter.ics", { type: "text/calendar" });
}

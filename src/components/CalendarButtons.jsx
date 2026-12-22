import { useState } from "react";
import { googleCalendarUrl, icsFile } from "../lib/calendar.js";
import { saveFile } from "../lib/letterImage.js";

export default function CalendarButtons({ letter }) {
  const [error, setError] = useState("");
  const save = () => saveFile(icsFile(letter)).catch(() => setError("파일을 만들지 못했어요. 구글 캘린더로 추가해 주세요."));
  return (
    <>
      <div className="duo">
        <a className="btn" target="_blank" rel="noreferrer" href={googleCalendarUrl(letter)}>구글 캘린더</a>
        <button className="btn" onClick={save}>아이폰·다른 캘린더</button>
      </div>
      {error && <p className="note" role="alert">{error}</p>}
    </>
  );
}

import { DEFAULT_TIME } from "../config.js";
import { addMonths, firstSlot, maxDay } from "./dates.js";
import { readLocal, writeLocal } from "./storage.js";

const empty = () => ({
  body: "", fromName: "", openOn: addMonths(3), openTime: DEFAULT_TIME,
  paper: "window", font: "basic", envelope: "pink", sticker: "heart",
  notify: "calendar", // email | kakao | calendar | none
});

// 쓰던 편지는 이 기기에만 남겨요. 카카오 로그인에 다녀와도 그대로예요.
export function loadDraft() {
  const saved = readLocal("draft");
  const d = { ...empty(), ...(saved && typeof saved === "object" ? saved : {}) };
  d.openTime = `${d.openTime.slice(0, 2)}:00`; // 분까지 고르던 때의 초안
  return d.openOn < firstSlot().day || d.openOn > maxDay() ? { ...d, openOn: addMonths(3) } : d;
}
export const saveDraft = (d) => writeLocal("draft", d);
export const clearDraft = () => writeLocal("draft", null);

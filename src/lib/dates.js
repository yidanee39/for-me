import { DEFAULT_TIME, MAX_MONTHS, TIME_STEP } from "../config.js";

// 날짜는 기기 시간대와 상관없이 모두 한국 시간이에요.
const pad = (n) => String(n).padStart(2, "0");
const parts = (value) => {
  const d = new Date(new Date(value).getTime() + 9 * 36e5);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
};

export const dayOf = (value) => {
  const { y, m, d } = parts(value);
  return `${y}-${pad(m)}-${pad(d)}`;
};
export const today = () => dayOf(Date.now());

export function addDays(n, from = today()) {
  const d = new Date(`${from}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
// 없는 날짜는 그 달의 마지막 날로 맞춰요(8월 31일 + 6개월 → 2월 28일). DB의 계산과 같아요.
export function addMonths(n, from = today()) {
  const [y, m, d] = from.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10);
}

// 지금부터 10분 뒤 이후로, 고를 수 있는 가장 빠른 날짜와 시간
export function firstSlot() {
  const step = TIME_STEP * 6e4;
  const at = Math.ceil((Date.now() + step) / step) * step;
  return { day: dayOf(at), time: timeOf(at) };
}
export const maxDay = () => addMonths(MAX_MONTHS);
export const openAtOf = (day, time = DEFAULT_TIME) => `${day}T${time}:00+09:00`;

// 고를 수 있는 범위 안으로 맞춰요. 이미 지난 시간이면 가장 빠른 시간이 돼요.
export function fitSlot(day, time) {
  const first = firstSlot();
  if (day < first.day || (day === first.day && time < first.time)) return { openOn: first.day, openTime: first.time };
  return { openOn: day > maxDay() ? maxDay() : day, openTime: time };
}
export const isOpenable = (openAt) => new Date(openAt).getTime() <= Date.now();

// 날짜 중간에서 줄이 바뀌지 않게 붙임 공백(\u00a0)을 써요.
export const korean = (value) => {
  const { y, m, d } = parts(value);
  return `${y}년\u00a0${m}월\u00a0${d}일`;
};
export function timeOf(value) {
  const d = new Date(new Date(value).getTime() + 9 * 36e5);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
export const hourName = (h) => `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시`;
export function koreanTime(value) {
  const [h, m] = timeOf(value).split(":").map(Number);
  return hourName(h) + (m ? ` ${m}분` : "");
}
export const dotted = (value) => dayOf(value).replaceAll("-", ".");
export const monthName = (value) => `${parts(value).m}월`;

export const daysLeft = (openAt) =>
  Math.max(0, Math.round((Date.parse(dayOf(openAt)) - Date.parse(today())) / 864e5));

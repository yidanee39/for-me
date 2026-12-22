import { dayOf } from "./dates.js";

const yearOf = (value) => dayOf(value).slice(0, 4);

// 12월에는 연말 문구를 보여 줘요. 새해가 되면 저절로 평소 문구로 돌아가요.
export const isYearEnd = () => dayOf(Date.now()).slice(5, 7) === "12";
// 해를 넘겨 여는 편지인지. 봉인 완료와 봉투 열기 문구에 써요.
export const crossesYear = (letter) => yearOf(letter.createdAt) < yearOf(letter.openAt);

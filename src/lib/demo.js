import { addDays, isOpenable, openAtOf } from "./dates.js";
import { readLocal, writeLocal } from "./storage.js";

// 체험 모드. 서버 없이 이 브라우저에만 저장해요. api.js와 같은 함수를 가져요.
const base = { openedAt: null, shareToken: null, channel: null, mail: null };
const seed = () => [
  {
    ...base, id: "sample-arrived", fromName: "", paper: "aurora", font: "melody", envelope: "lime", sticker: "smile",
    createdAt: openAtOf(addDays(-100)), openAt: new Date(Date.now() - 6e4).toISOString(),
    body: "야 100일 뒤의 나!\n\n나 오늘 드디어 첫콘 티켓팅 성공했어. 손 떨려서 결제하다가 카드번호 두 번 틀림ㅋㅋ\n\n이거 읽을 때쯤이면 공연 보고 왔겠다. 재밌었어? 울었지? 울었을 것 같아.\n\n요즘 좀 지쳤는데 이거 하나 보고 버틴다. 너도 다음에 버틸 거 하나 만들어 놔.\n\n사랑한다 나야!",
  },
  {
    ...base, id: "sample-sealed", fromName: "", paper: "night", font: "pen", envelope: "night", sticker: "star",
    createdAt: new Date().toISOString(), openAt: openAtOf(addDays(100)),
    body: "새벽 두 시에 쓴다.\n\n지금 하는 걱정, 100일 뒤에도 하고 있어?\n\n아니면 좋겠다. 까먹었으면 더 좋고.",
  },
];

let letters = null;
const load = () => (letters ??= readLocal("demo-letters") ?? seed());
const save = (next) => writeLocal("demo-letters", (letters = next));
const patch = (id, change) => save(load().map((l) => (l.id === id ? { ...l, ...change } : l)));
const hide = (l) => (isOpenable(l.openAt) ? l : { ...l, body: null });

export const demoApi = {
  async sealLetter({ openOn, openTime, notify: _notify, ...d }) {
    const letter = { ...base, ...d, id: `demo-${Date.now().toString(36)}`, createdAt: new Date().toISOString(), openAt: openAtOf(openOn, openTime) };
    save([...load(), letter]);
    return hide(letter);
  },
  listLetters: async () => load().map((l) => ({ ...l, body: null })).sort((a, b) => a.openAt.localeCompare(b.openAt)),
  async openLetter(id) {
    const l = load().find((x) => x.id === id);
    if (!l) return null;
    if (isOpenable(l.openAt) && !l.openedAt) patch(id, { openedAt: new Date().toISOString() });
    return hide(load().find((x) => x.id === id));
  },
  async shareLetter(id, on) {
    const token = on ? id : null;
    patch(id, { shareToken: token });
    return token;
  },
  openLetterByCode: async () => null, // 카톡 알림이 없어서 쓰지 않아요
  readSharedLetter: async (token) => load().find((l) => l.shareToken === token) ?? null,
  deleteLetter: async (id) => save(load().filter((l) => l.id !== id)),
  // 체험 모드에만 있어요: 개봉일을 지금으로 당겨요.
  arriveNow: async (id) => patch(id, { openAt: new Date().toISOString() }),
};

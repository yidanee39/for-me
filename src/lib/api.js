import { demoApi } from "./demo.js";
import { openAtOf } from "./dates.js";
import { BACKEND_READY, getSupabase } from "./supabase.js";

// DB 호출 모음. 서버가 꺼져 있으면 demo.js가 대신해요.
async function rpc(name, args) {
  const sb = await getSupabase();
  const { data, error } = await sb.rpc(name, args);
  if (error) throw error;
  return data;
}

const serverApi = {
  sealLetter: (d) =>
    rpc("seal_letter", {
      p_body: d.body, p_from_name: d.fromName, p_open_at: openAtOf(d.openOn, d.openTime),
      p_paper: d.paper, p_font: d.font, p_envelope: d.envelope, p_sticker: d.sticker,
      p_email: d.email || null,
    }),
  listLetters: () => rpc("list_letters"),
  openLetter: (id) => rpc("open_letter", { p_id: id }),
  shareLetter: (id, on) => rpc("share_letter", { p_id: id, p_on: on }),
  readSharedLetter: (token) => rpc("read_shared_letter", { p_token: token }),
  deleteLetter: (id) => rpc("delete_letter", { p_id: id }),
};

export const api = BACKEND_READY ? serverApi : demoApi;

// 성공하면 카카오 연결까지 끊었는지 돌려줘요.
export const deleteMyAccount = async () => (await rpc("delete_my_account")).kakao_unlinked;

const MESSAGES = {
  LOGIN_REQUIRED: "로그인이 풀렸어요. 다시 로그인해 주세요.",
  BAD_DATE: "여는 때는 지금 이후부터 6개월 안에서 고를 수 있어요.",
  BAD_BODY: "편지는 1자부터 3,000자까지 쓸 수 있어요.",
  BAD_EMAIL: "이메일 주소를 다시 확인해 주세요.",
  DAILY_LIMIT: "하루에 10통까지 보낼 수 있어요. 내일 또 써 주세요.",
  NOT_FOUND: "편지를 찾을 수 없어요.",
};
export const isLoginError = (err) => String(err?.message).includes("LOGIN_REQUIRED") || err?.status === 401;
export function errorMessage(err) {
  const key = Object.keys(MESSAGES).find((k) => String(err?.message).includes(k));
  return MESSAGES[key] ?? "서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.";
}

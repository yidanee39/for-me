import { STORAGE_PREFIX, readLocal, writeLocal } from "./storage.js";

// ─────────────────────────────────────────────────────────────
// 서버(Supabase) 연결 스위치
//
// 지금은 꺼져 있어요. 주소와 공개 키는 .env에 있고, DB와 카카오 로그인 설정이 끝나면 true로 바꿔요.
// 꺼져 있으면 체험 모드예요: 편지는 이 브라우저에만 저장하고 로그인도 메일도 없어요.
// ─────────────────────────────────────────────────────────────
export const BACKEND_READY = false;

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const AUTH_STORAGE_KEY = STORAGE_PREFIX + "auth";

// 로그인 유지: 체크하면 localStorage, 아니면 sessionStorage(탭을 닫으면 로그아웃)에 세션을 저장해요.
export const getRememberMe = () => readLocal("remember-me") !== false;
export const setRememberMe = (on) => writeLocal("remember-me", !!on);

const each = (fn) => {
  for (const name of ["localStorage", "sessionStorage"]) {
    try {
      const value = fn(globalThis[name]);
      if (value != null) return value;
    } catch {
      /* blocked */
    }
  }
  return null;
};

// 카카오가 준 토큰은 브라우저에 저장하지 않아요. '나에게 보내기'를 연결할 때 한 번 꺼내 쓰고 버려요.
let kakaoToken = null;
export function takeKakaoToken() {
  const token = kakaoToken;
  kakaoToken = null;
  return token;
}
function withoutKakaoToken(value) {
  try {
    const { provider_token: _access, provider_refresh_token: refresh, ...session } = JSON.parse(value);
    if (refresh) kakaoToken = refresh;
    return JSON.stringify(session);
  } catch {
    return value;
  }
}

const authStorage = {
  getItem: (key) => each((s) => s.getItem(key)),
  setItem(key, raw) {
    const value = key === AUTH_STORAGE_KEY ? withoutKakaoToken(raw) : raw;
    each((s) => {
      const keep = getRememberMe() ? globalThis.localStorage : globalThis.sessionStorage;
      if (s === keep) s.setItem(key, value);
      else s.removeItem(key);
    });
  },
  removeItem: (key) => void each((s) => void s.removeItem(key)),
};

// 기기에 세션이 남아 있는지만 확인해요(서버 요청 없음). 카카오에서 막 돌아왔을 때(?code=)도 진행 중으로 봐요.
export function hasStoredSession() {
  if (authStorage.getItem(AUTH_STORAGE_KEY) !== null) return true;
  const q = new URLSearchParams(location.search);
  return q.has("code") || q.has("error");
}

let clientPromise = null;

// 처음 필요할 때 한 번만 라이브러리를 불러와요. 꺼져 있으면 null이에요.
export function getSupabase() {
  if (!BACKEND_READY) return Promise.resolve(null);
  clientPromise ??= import("@supabase/supabase-js")
    .then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: { storageKey: AUTH_STORAGE_KEY, storage: authStorage, flowType: "pkce" },
      })
    )
    .catch((err) => {
      clientPromise = null;
      throw err;
    });
  return clientPromise;
}

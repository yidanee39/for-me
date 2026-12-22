import { STORAGE_PREFIX, readLocal, writeLocal } from "./storage.js";

// ─────────────────────────────────────────────────────────────
// 서버(Supabase) 연결 스위치
//
// 지금은 꺼져 있어요. .env에 주소와 공개 키를 넣고 true로 바꾸면 켜져요.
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

const authStorage = {
  getItem: (key) => each((s) => s.getItem(key)),
  setItem(key, value) {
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

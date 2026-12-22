import { useEffect, useState } from "react";
import { BACKEND_READY, getSupabase, hasStoredSession, setRememberMe } from "./supabase.js";
import { writeSession } from "./storage.js";

// 로그인 상태. checking: 세션을 확인하는 중. error: 카카오 로그인에 실패하고 돌아온 이유
// 체험 모드에서는 로그인 없이 다 쓸 수 있게 늘 로그인한 것으로 봐요.
export function useAuth() {
  const [user, setUser] = useState(() => (BACKEND_READY ? null : { id: "demo" }));
  const [checking, setChecking] = useState(() => BACKEND_READY && hasStoredSession());
  const [error, setError] = useState("");

  useEffect(() => {
    if (!BACKEND_READY) return undefined;
    let alive = true;
    let unsubscribe = () => {};
    const params = new URLSearchParams(`${location.search}&${location.hash.slice(1)}`);
    if (params.get("error")) {
      setError("로그인하지 못했어요. 다시 시도해 주세요.");
      history.replaceState(history.state, "", location.pathname);
    }
    if (!checking) return undefined;
    getSupabase()
      .then(async (sb) => {
        const { data } = await sb.auth.getSession();
        if (!alive) return;
        setUser(data.session?.user ?? null);
        const { data: sub } = sb.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
        unsubscribe = () => sub.subscription.unsubscribe();
      })
      .catch(() => alive && setError("서버에 연결하지 못했어요. 잠시 뒤 새로고침해 주세요."))
      .finally(() => alive && setChecking(false));
    return () => {
      alive = false;
      unsubscribe();
    };
    // 처음 한 번만 확인해요. 로그인은 카카오에 다녀오며 새로고침되니 이걸로 충분해요.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { user, checking, error };
}

// 카카오 로그인. 지금 화면으로 돌아와요. talk: '나에게 보내기' 동의도 함께 받아요.
export async function signInWithKakao(remember, { talk = false } = {}) {
  setRememberMe(remember);
  writeSession("talk", talk || null);
  const sb = await getSupabase();
  const { error } = await sb.auth.signInWithOAuth({
    provider: "kakao",
    options: {
      redirectTo: location.origin + location.pathname,
      // Supabase는 닉네임·사진·이메일 동의항목(scope)을 늘 붙여 보내요. "사용 안 함"인 항목은
      // KOE205 오류가 나서 필요한 것만 남기고 덮어써요. 비우면 회원번호만 받아요.
      queryParams: { scope: talk ? "talk_message" : "" },
    },
  });
  if (error) throw error;
}

// local: 탈퇴한 뒤처럼 서버에 계정이 없을 때, 이 기기의 세션만 지워요.
export async function signOut({ local = false } = {}) {
  const sb = await getSupabase();
  await sb?.auth.signOut({ scope: local ? "local" : "global" });
}

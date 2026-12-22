import { useEffect, useState } from "react";

// GitHub Pages 주소 앞부분 ("/for-me/")
export const BASE = import.meta.env.BASE_URL;

// /for-me/             → { name: "home" }
// /for-me/?s={토큰}    → { name: "shared", token } 공개한 편지. 링크 미리보기가 나오도록 실제로 있는 주소를 써요
// /for-me/?l={코드}    → { name: "code", code } 카톡 알림에서 오는, 봉투만 있는 화면(로그인 없이)
// /for-me/write        → { name: "write" }
// /for-me/box          → { name: "box" }
// /for-me/letter/{id}  → { name: "letter", id }
// 그 밖                → { name: "notfound" }
export function parseRoute(url) {
  const { pathname, searchParams } = new URL(url, "https://x");
  if (!pathname.startsWith(BASE)) return { name: "home" };
  const parts = pathname.slice(BASE.length).split("/").filter(Boolean);
  if (parts.length === 0 || parts[0] === "index.html") {
    const token = searchParams.get("s");
    const code = searchParams.get("l");
    if (code) return { name: "code", code };
    return token ? { name: "shared", token } : { name: "home" };
  }
  if (parts.length === 1 && (parts[0] === "write" || parts[0] === "box")) return { name: parts[0] };
  if (parts.length === 2 && parts[0] === "letter") return { name: "letter", id: parts[1] };
  return { name: "notfound" };
}

// 미리보기처럼 다른 주소에서 열렸으면 주소창은 그대로 두고 화면만 바꿔요.
const hosted = location.pathname.startsWith(BASE);
let current = hosted ? location.pathname + location.search : BASE;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(parseRoute(current)));

export function navigate(path, { replace = false } = {}) {
  current = path;
  if (hosted) history[replace ? "replaceState" : "pushState"](null, "", path);
  emit();
  window.scrollTo(0, 0);
}

addEventListener("popstate", () => {
  if (!hosted) return;
  current = location.pathname + location.search;
  emit();
});

export function useRoute() {
  const [route, setRoute] = useState(() => parseRoute(current));
  useEffect(() => {
    listeners.add(setRoute);
    return () => void listeners.delete(setRoute);
  }, []);
  return route;
}

// 새로고침 없이 이동하는 링크. to는 BASE 뒤에 붙는 주소예요.
export function Link({ to = "", children, ...rest }) {
  const href = BASE + to;
  return (
    <a
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(href);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

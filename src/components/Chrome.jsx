import { APP_NAME } from "../config.js";
import { Link } from "../lib/router.jsx";

export function Header({ back }) {
  return (
    <header className="top">
      <div className="wrap row">
        <Link className="brand">{APP_NAME}</Link>
        {back && <Link className="icon-btn" to={back === "home" ? "" : back} aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></Link>}
      </div>
    </header>
  );
}

export function TabBar({ route }) {
  const tab = (name) => ({ "aria-current": route.name === name ? "page" : undefined });
  return (
    <nav className="tabs" aria-label="메뉴">
      <Link {...tab("home")}><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" /></svg>홈</Link>
      <Link to="write" className="tab-write"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>편지 쓰기</Link>
      <Link to="box" {...tab("box")}><svg viewBox="0 0 24 24"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 8l8 6 8-6" /></svg>편지함</Link>
    </nav>
  );
}

// 안내 한 장짜리 화면
export function Message({ title, children, to = "", action }) {
  return (
    <main className="stage">
      <div className="wrap narrow">
        <h1>{title}</h1>
        {children}
        <Link className="btn" to={to}>{action}</Link>
      </div>
    </main>
  );
}

import { APP_NAME } from "../config.js";
import { Link } from "../lib/router.jsx";
import Sticker from "./Sticker.jsx";

export function Header({ back }) {
  return (
    <header className="top">
      <div className="wrap row">
        <Link className="brand">{APP_NAME}</Link>
        {!back && <Sticker id="heart" />}
        {back && <Link className="icon-btn" to={back === "home" ? "" : back} aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></Link>}
      </div>
    </header>
  );
}

export function TabBar({ route }) {
  const tab = (name) => ({ "aria-current": route.name === name ? "page" : undefined });
  return (
    <nav className="tabs" aria-label="메뉴">
      <Link {...tab("home")}><svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z" /></svg>홈</Link>
      <Link to="write" className="tab-write"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>편지 쓰기</Link>
      <Link to="box" {...tab("box")}><svg viewBox="0 0 24 24"><path d="M3 5h18v14H3zM3 6l9 7 9-7" /></svg>편지함</Link>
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

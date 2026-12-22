import { Header, Message, TabBar } from "./components/Chrome.jsx";
import { useAuth } from "./lib/auth.js";
import { useRoute } from "./lib/router.jsx";
import BoxPage from "./pages/BoxPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LetterPage from "./pages/LetterPage.jsx";
import WritePage from "./pages/WritePage.jsx";

export default function App() {
  const route = useRoute();
  const { user, checking, error } = useAuth();
  const wait = checking && ["box", "letter"].includes(route.name);

  return (
    <>
      {route.name !== "code" && <Header back={{ write: "home", letter: "box", shared: "home" }[route.name]} />}
      {wait ? <main className="stage"><p className="wrap">로그인 확인하는 중</p></main>
        : route.name === "home" ? <HomePage />
        : route.name === "write" ? <WritePage user={user} authError={error} />
        : route.name === "box" ? <BoxPage user={user} authError={error} />
        : route.name === "letter" ? <LetterPage key={route.id} id={route.id} user={user} />
        : route.name === "shared" ? <LetterPage key={route.token} token={route.token} />
        : route.name === "code" ? <LetterPage key={route.code} code={route.code} />
        : <Message title="없는 주소예요" action="홈으로 가기" />}
      {["home", "box"].includes(route.name) && <TabBar route={route} />}
    </>
  );
}

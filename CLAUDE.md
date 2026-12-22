# CLAUDE.md

**미래의 나에게**(이름 임시): 최대 6개월 뒤의 나에게 편지를 보내는 모바일 웹사이트. React 19 + Vite 8, GitHub Pages(`/for-me/`)에 배포.
사용자와는 한국어로 이야기해요. 구조와 규칙은 `yidanee39/kbo-calendar`(직관갈래)를 따라요.

## 명령어

```bash
npm install
npm run dev     # http://localhost:5173/for-me/
npm run build   # dist/
```

## 브랜치와 배포

- 작업은 `develop`에서 해요. Claude는 `develop`까지만 push해요.
- `main`에는 **사용자가 직접** GitHub PR(`develop` → `main`)로 머지해요. "Create a merge commit"으로 하고, `develop`은 지우지 않아요.
- PR마다 빌드를 검사하고, `main`에 머지되면 `.github/workflows/deploy.yml`이 Pages에 자동 배포해요.

## 커밋과 PR

- 제목은 `머리말: 무엇을 바꿨는지`. 한국어로, 50자 안팎, 마침표 없이. 머리말은 `feat` `fix` `design` `docs` `refactor` `chore`.
- 한 커밋에는 한 가지만 담아요. 부족할 때만 본문에 이유를 써요.
- DB 스크립트가 있으면 커밋 본문과 PR 내용에 `DB: 001_init.sql 실행 필요`처럼 적어요.
- 머지할 것이 생기면 PR의 제목과 내용을 코드 블록 두 개로 줘요.

## 규칙

- 저장소(localStorage, sessionStorage) 키는 반드시 `for-me:`로 시작해요(`src/lib/storage.js`). 같은 도메인의 다른 프로젝트와 겹치지 않게 하려는 거예요.
- 개인정보는 받지 않아요. 카카오에서는 회원번호만, 이메일은 본인이 적었을 때만, 카카오 토큰은 카톡 알림을 골랐을 때만 받고 알림을 다 보내면 지워요. 이 약속이 달라지는 변경은 화면 문구와 `docs/DESIGN.md` 4장을 같은 커밋에서 고쳐요.
- 날짜는 모두 한국 시간이에요(`src/lib/dates.js`). `toISOString()`으로 오늘 날짜를 구하지 않아요.
- 최대 기간(6개월)은 `src/config.js`의 `MAX_MONTHS`와 `seal_letter()` 두 곳에 있어요. 함께 고쳐요.
- 편지지·글씨체·봉투·스티커의 `id`는 DB에 저장되니 바꾸지 않아요(`src/lib/designs.js`).
- 실제 캐릭터, 아티스트 사진, 로고는 그림에 쓰지 않아요.

## 서버 연결

- `src/lib/supabase.js`의 `BACKEND_READY` 스위치 하나로 켜고 꺼요. **지금은 켜져 있어요.** 끄면 체험 모드예요. 프로젝트는 `hktktwkknbektidgeyzh`, 주소·공개 키는 `.env`에 있어요.
- 메일·카톡 알림은 `src/config.js`의 `NOTICE_READY`로 켜고 꺼요. **지금은 켜져 있어요.** 끄면 화면에서 '준비 중'으로 막아요.
- 비밀 키(Supabase secret 키, 카카오 어드민 키, Gmail 앱 비밀번호, CRON_SECRET, KAKAO_TOKEN_KEY)는 저장소·`.env`·대화에 넣지 않아요.
- DB는 `supabase/migrations/`의 번호순 SQL 파일이에요. 이미 실행한 파일은 고치지 않고 새 번호의 파일을 추가해요. 실행은 사용자가 해요.

## 설계

동작을 바꾸면 설계 문서도 같은 커밋에서 고쳐요.

@docs/DESIGN.md

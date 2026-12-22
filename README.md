# 미래의 나에게 (for-me)

최대 6개월 뒤의 나에게 편지를 보내는 모바일 웹사이트예요. React 19 + Vite 8로 만들었어요. 이름은 임시예요.

**https://yidanee39.github.io/for-me/**

## 할 수 있는 일

- 편지지, 글씨체, 봉투, 스티커를 골라 편지 꾸미기
- 달력에서 여는 날짜와 시간 고르기(최대 6개월 뒤). 그때까지는 나도 못 열어요
- 도착하면 봉투를 열어 읽고, 이미지로 저장하거나 X·스레드 등에 공유하기
- 도착 알림 고르기: 이메일, 카톡 '나에게 보내기'(폰 알림 없음), 캘린더에 추가

로그인은 카카오로 하고, 이름·이메일·프로필 사진은 받지 않아요. 메일·카톡 알림은 준비 중이에요.

## 문서

- [docs/DESIGN.md](docs/DESIGN.md): 설계. 화면, 테이블, 개인정보, 메일, 디자인
- [CLAUDE.md](CLAUDE.md): 작업 규칙. 브랜치, 커밋과 PR, 코드 규칙

## 실행

```bash
npm install
npm run dev      # http://localhost:5173/for-me/
npm run build    # dist/
```

## 서버 새로 만들 때

지금 서버는 이미 연결돼 있어요. 처음부터 다시 만들 때만 1~5번이 필요해요. 알림은 아직이라 아래 '도착 알림'을 따라 켜면 돼요.

직관갈래와 **다른** Supabase 프로젝트를 새로 만들어요. 표 이름이 겹쳐요.

1. Supabase 프로젝트를 만들고 SQL Editor에서 `001_init.sql`, `002_account.sql`, `004_notify.sql`을 순서대로 실행해요. (`005`는 아래 알림을 켤 때. `003`은 `005`로 바뀌어서 실행하지 않아도 돼요)
2. 카카오 개발자 사이트에서 앱을 만들고 카카오 로그인을 켜요. Redirect URI는 `https://<프로젝트 ID>.supabase.co/auth/v1/callback`, 동의항목은 '카카오톡 메시지 전송'만 "이용 중 동의"로, 나머지는 모두 "사용 안 함"으로 둬요. Web 플랫폼에 사이트 도메인 `https://yidanee39.github.io`를 등록해요(카톡 메시지의 버튼 링크에 필요).
3. Supabase `Authentication`의 Kakao에 REST API 키와 Client Secret을 넣고 **Allow users without an email**을 켜요. URL Configuration에 `https://yidanee39.github.io/for-me/**`와 `http://localhost:5173/for-me/**`를 넣어요.
4. 카카오 어드민 키를 Supabase `Vault`에 `kakao_admin_key`로 넣어요(탈퇴 때 연결 끊기).
5. `.env`에 프로젝트 주소와 publishable 키를 넣고, `src/lib/supabase.js`의 `BACKEND_READY`를 `true`로 바꿔요.

### 도착 알림 (메일, 카톡)

켜기 전에는 이메일이나 카톡을 골라도 알림이 가지 않아요. 캘린더는 이 설정 없이 돼요. 5번과 함께 하는 걸 추천해요.

1. 발송용 Gmail을 준비해 2단계 인증을 켜고 <https://myaccount.google.com/apppasswords>에서 앱 비밀번호를 만들어요.
2. 함수를 올려요.
   ```bash
   npx supabase login
   npx supabase link --project-ref <프로젝트 ID>
   npx supabase secrets set CRON_SECRET=<길고 무작위인 값> SMTP_USER=<Gmail 주소> \
     SMTP_PASS="<앱 비밀번호>" SITE_URL=https://yidanee39.github.io/for-me \
     KAKAO_REST_KEY=<REST API 키> KAKAO_CLIENT_SECRET=<Client Secret> KAKAO_TOKEN_KEY=<길고 무작위인 값>
   npx supabase functions deploy --use-api
   ```
3. `Vault`에 `project_url`(프로젝트 주소)과 `cron_secret`(위 `CRON_SECRET`과 같은 값)을 넣고 `005_hourly.sql`을 실행해요. 매시 정각에 보내요.
4. `KAKAO_TOKEN_KEY`는 나중에 바꾸지 않아요. 바꾸면 기다리던 카톡 알림을 보낼 수 없어요.
5. `src/config.js`의 `NOTICE_READY`를 `true`로 바꿔요.
6. 확인: 이메일이나 카톡을 골라 한 통 봉한 뒤 SQL Editor에서 날짜를 당기고 바로 한 번 보내요. 1분 안에 와요.
   ```sql
   update letters set open_at = now(), mail_next_at = now()
    where id = (select id from letters order by created_dt desc limit 1);
   -- 정각을 기다리지 않고 예약 작업을 바로 한 번 실행
   do $$ begin execute (select command from cron.job where jobname = 'deliver-letters'); end $$;
   -- 1분쯤 뒤 결과 보기
   select channel, mail_status, mail_attempts, mail_error from letters order by created_dt desc limit 5;
   ```

## 구조

```
src/
  App.jsx                 주소에 따라 화면 고르기
  config.js               이름, 최대 기간, 글자 수
  pages/                  HomePage, WritePage, BoxPage, LetterPage
  components/             Envelope, Paper, Sticker, Picker, Modal과 창들, Chrome(상단·아래 메뉴)
  lib/
    supabase.js, auth.js  서버 연결 스위치, 카카오 로그인
    api.js, demo.js       DB 호출 모음, 체험 모드
    designs.js            편지지·글씨체·봉투·스티커 목록
    letterImage.js        편지를 PNG로 그리기
    dates.js, draft.js, router.jsx, storage.js
supabase/migrations/      DB 스크립트 (번호순)
supabase/functions/       도착 알림 보내기, 카톡 연결
public/                   아이콘, 링크 미리보기 이미지
```

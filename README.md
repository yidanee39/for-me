# 미래의 나에게 (이름 미정)

개봉 날짜를 정해 편지를 맡기면 그날 이메일로 도착하는 디지털 타임캡슐.
React + Vite + TypeScript, Supabase(DB, 인증, 예약 작업, Edge Function), Gmail SMTP(메일), GitHub Pages(배포). 도메인을 살 필요가 없습니다.

## 바로 실행 (체험 모드)

```bash
npm install
npm run dev
```

`.env.local`이 없으면 체험 모드입니다. 편지는 브라우저에만 저장되고 메일은 가지 않습니다.

## 실제 서비스로 연결

아래에서 사이트 주소는 `https://yidanee39.github.io/for-me`입니다.

1. **Gmail** 발송용 계정을 하나 준비합니다(개인 계정과 따로 만드는 편이 안전합니다). 2단계 인증을 켜고 <https://myaccount.google.com/apppasswords>에서 앱 비밀번호 16자리를 만듭니다. 이 값은 저장소에 올리지 마세요.
2. **Supabase 프로젝트**를 만들고 DB와 함수를 올립니다.
   ```bash
   npx supabase login
   npx supabase link --project-ref 프로젝트ID
   npx supabase db push
   npx supabase secrets set CRON_SECRET=길고_무작위인_값 SMTP_USER=발송용@gmail.com \
     SMTP_PASS="앱비밀번호" SITE_URL=https://yidanee39.github.io/for-me
   npx supabase functions deploy deliver-letters
   ```
3. **인증 메일** Supabase 대시보드 > Authentication > Emails
   - SMTP Settings: host `smtp.gmail.com`, port `465`, user와 sender는 Gmail 주소, password는 앱 비밀번호. 켜지 않으면 프로젝트 팀원에게만 인증번호가 갑니다.
   - Templates: **Magic Link**와 **Confirm signup** 두 곳에 `supabase/templates/code.html` 내용을 붙여 넣습니다.
4. **예약 발송** `supabase/schedule.sql`의 두 값을 바꿔 SQL Editor에서 실행합니다. `cron_secret`은 `CRON_SECRET`과 같아야 합니다.
5. **GitHub Pages** `develop`의 내용을 `main`에 합치면 배포됩니다(무료 요금제는 공개 저장소만 Pages 사용 가능).
   - Settings > Pages > Source: **GitHub Actions**
   - Settings > Secrets and variables > Actions > **Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (둘 다 브라우저에 공개되는 값이라 괜찮습니다)
   - Actions 탭에서 Deploy를 다시 실행합니다.

### 무료로 쓸 때의 한계

- Gmail은 하루 500통까지입니다. 인증번호 메일도 여기에 포함됩니다.
- 무료 Supabase는 한 주 동안 활동이 적으면 멈추고, 멈추면 **편지도 배달되지 않습니다**. `keep-awake.yml`이 하루 네 번 DB를 불러 줄여 주지만 보장은 아닙니다. 경고 메일을 꼭 확인하고, 남의 편지를 맡기 시작하면 유료 요금제로 옮기세요.
- Google 계정 비밀번호를 바꾸면 앱 비밀번호가 사라지니 `SMTP_PASS`와 Supabase SMTP 설정을 새로 넣어야 합니다.
- 나중에 도메인이 생기면 `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`만 바꾸면 됩니다.

### 발송 확인

화면에서는 내일부터 고를 수 있으니, 시험할 때는 한 통 봉한 뒤 SQL Editor에서 날짜를 당기세요.

```sql
update letters set open_at = now(), next_attempt_at = now() where id = (select id from letters order by created_at desc limit 1);
-- 5분 안에 메일이 옵니다. 안 오면:
select status, attempts, last_error from letters order by created_at desc limit 5;
```

## 동작 방식

- **본인 이메일로만 발송**: 인증번호를 확인한 주소로만 보냅니다. 남에게 스팸을 보내는 데 쓰일 수 없습니다.
- **개봉일 전 잠금**: 표에 직접 접근할 수 없고, DB 함수가 개봉일 전에는 내용을 돌려주지 않습니다. 단, 암호화가 아니므로 Supabase 관리자는 볼 수 있습니다.
- **이메일 주소 삭제**: 발송에 성공하면 편지에서 주소를 지우고, 기다리는 편지가 더 없으면 로그인 계정도 지웁니다. 다른 편지가 기다리는 동안에는 그 편지를 보내기 위해 주소가 남습니다. 이후 편지는 메일 링크로만 열 수 있습니다.
  - DB 밖의 기록은 이 코드가 지우지 못합니다. 발송용 Gmail의 **보낸편지함**에는 받는 주소와 편지 내용이 남으니 직접 비워 주세요. Supabase 로그와 백업에도 일정 기간 남을 수 있습니다.
- **발송 실패**: 간격을 늘리며 6번까지 다시 시도하고, 끝내 실패하면 `status = 'failed'`로 남습니다.
- **메일 링크**를 가진 사람은 편지를 읽고 공개 링크를 켤 수 있습니다.

## 고치기 쉬운 곳

| 바꿀 것 | 파일 |
|---|---|
| 서비스 이름 | `src/config.ts`, `index.html`의 제목, `supabase/templates/code.html`, 함수 환경 변수 `MAIL_NAME` |
| 배달 시각 | `src/config.ts` |
| 편지지, 글씨체, 봉투, 우표 | `src/lib/designs.ts` (우표 그림은 `src/components/Envelope.tsx`) |
| 색 | `src/styles.css` 맨 위 |
| 도착 메일 | `supabase/functions/deliver-letters/index.ts` |

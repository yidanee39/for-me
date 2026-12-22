// 개봉일이 된 편지를 이메일로 보냅니다. pg_cron이 5분마다 호출합니다.
import { createClient } from 'npm:@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer@7'

const env = (name: string) => {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`환경 변수 ${name}이(가) 없습니다`)
  return value
}

interface Due {
  id: string; email: string; body: string; fromName: string; createdAt: string; token: string
}

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const korean = (iso: string) =>
  new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'Asia/Seoul' }).format(new Date(iso))

function mail(l: Due, siteUrl: string) {
  const link = `${siteUrl.replace(/\/$/, '')}/#l-${l.token}`
  const day = korean(l.createdAt)
  const sign = l.fromName ? `${day}, ${l.fromName}` : day
  return {
    subject: `${day}의 내가 보낸 편지가 도착했어요`,
    text: `${day}에 맡겨 둔 편지가 도착했습니다.\n봉투 열기: ${link}\n\n----\n\n${l.body}\n\n${sign}\n\n----\n이메일 주소는 이 메일을 보낸 직후 삭제됩니다. 편지를 다시 보려면 이 메일을 보관해 주세요.`,
    html: `<div style="background:#1d3fd1;padding:36px 14px;font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif">
<div style="max-width:520px;margin:0 auto">
<h1 style="color:#fff;font-size:25px;line-height:1.35;margin:0 0 20px">${day}에 맡겨 둔<br>편지가 도착했습니다</h1>
<a href="${link}" style="display:inline-block;background:#ffd24a;color:#17235c;font-weight:700;font-size:16px;text-decoration:none;padding:14px 24px;border-radius:6px">봉투 열기</a>
<div style="background:#fff;color:#1b2a6b;margin-top:28px;padding:30px 24px;font-size:16px;line-height:1.9">
<div style="white-space:pre-wrap;word-break:break-word">${escape(l.body)}</div>
<p style="text-align:right;margin:28px 0 0">${escape(sign)}</p></div>
<p style="color:#dbe2ff;font-size:13px;line-height:1.6;margin-top:18px">링크를 가진 사람은 편지를 읽을 수 있으니 이 메일을 전달할 때 주의하세요.<br>이메일 주소는 이 메일을 보낸 직후 삭제됩니다. 편지를 다시 보려면 이 메일을 보관해 주세요.</p>
</div></div>`,
  }
}

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== env('CRON_SECRET')) return new Response('Forbidden', { status: 403 })

  const keys = Deno.env.get('SUPABASE_SECRET_KEYS')
  const key = (keys && JSON.parse(keys).default) || env('SUPABASE_SERVICE_ROLE_KEY')
  const db = createClient(env('SUPABASE_URL'), key, { auth: { persistSession: false } })
  const siteUrl = env('SITE_URL')
  const user = env('SMTP_USER')
  const from = { name: Deno.env.get('MAIL_NAME') ?? '미래의 나에게', address: Deno.env.get('MAIL_FROM') ?? user }
  // Supabase 함수에서는 25, 587 포트가 막혀 있어 465를 씁니다.
  const port = Number(Deno.env.get('SMTP_PORT') ?? 465)
  const smtp = nodemailer.createTransport({
    host: Deno.env.get('SMTP_HOST') ?? 'smtp.gmail.com', port, secure: port === 465,
    auth: { user, pass: env('SMTP_PASS').replaceAll(' ', '') },
    connectionTimeout: 10_000, socketTimeout: 15_000,
  })

  const { data, error } = await db.rpc('claim_due_letters', { p_limit: 15 })
  if (error) return Response.json({ error: error.message }, { status: 500 })

  let sent = 0
  let failed = 0
  for (const letter of data as Due[]) {
    let problem: string | null = null
    try {
      await smtp.sendMail({
        from, to: letter.email, ...mail(letter, siteUrl),
        messageId: `<letter-${letter.id}@${user.split('@')[1]}>`, // 재시도해도 같은 메일로 식별되게
      })
    } catch (e) {
      problem = String(e)
    }
    const done = await db.rpc('finish_letter', { p_id: letter.id, p_error: problem })
    if (done.error) console.error('상태 저장 실패', letter.id, done.error.message)
    if (problem) { failed++; console.error('발송 실패', letter.id, problem) } else sent++
    await new Promise((r) => setTimeout(r, 300)) // 한꺼번에 몰아 보내지 않게
  }
  return Response.json({ sent, failed })
})

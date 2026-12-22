// 개봉일이 된 편지의 도착 알림을 메일로 보내요. pg_cron이 5분마다 불러요.
// 메일에는 편지 내용도 보낸 이름도 넣지 않아요. 남의 주소를 적어도 괴롭히는 데 쓸 수 없게 하려는 거예요.
import { createClient } from 'npm:@supabase/supabase-js@2'
import nodemailer from 'npm:nodemailer@7'

const env = (name: string) => {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`환경 변수 ${name}이(가) 없어요`)
  return value
}

const subject = '예전의 내가 보낸 편지가 도착했어요'

const text = (link: string) =>
  `맡겨 둔 편지가 오늘 도착했어요.\n편지함 열기: ${link}\n\n` +
  '카카오로 로그인하면 열 수 있어요.\n이메일 주소는 이 메일을 보낸 직후 삭제돼요. 직접 신청한 적이 없다면 이 메일은 무시해 주세요.'

const html = (link: string) => `<div style="background:#c9b8ff;padding:36px 14px;font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif">
<div style="max-width:440px;margin:0 auto;background:#fff;border-radius:28px;padding:34px 26px;color:#24143f;text-align:center">
<h1 style="font-size:25px;line-height:1.35;margin:0 0 10px">편지 왔어요!</h1>
<p style="font-size:16px;line-height:1.6;margin:0 0 24px">예전의 내가 맡겨 둔 편지가 오늘 도착했어요.</p>
<a href="${link}" style="display:inline-block;background:#24143f;color:#dcff50;font-weight:700;font-size:16px;text-decoration:none;padding:15px 28px;border-radius:99px">편지함 열기</a>
<p style="font-size:13px;line-height:1.6;color:#6d6385;margin:26px 0 0">카카오로 로그인하면 열 수 있어요.<br>이메일 주소는 이 메일을 보낸 직후 삭제돼요.<br>직접 신청한 적이 없다면 이 메일은 무시해 주세요.</p>
</div></div>`

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== env('CRON_SECRET')) return new Response('Forbidden', { status: 403 })

  const keys = Deno.env.get('SUPABASE_SECRET_KEYS')
  const key = (keys && JSON.parse(keys).default) || env('SUPABASE_SERVICE_ROLE_KEY')
  const db = createClient(env('SUPABASE_URL'), key, { auth: { persistSession: false } })
  const link = `${env('SITE_URL').replace(/\/$/, '')}/box`
  const user = env('SMTP_USER')
  // Supabase 함수에서는 25, 587 포트가 막혀 있어 465를 써요.
  const port = Number(Deno.env.get('SMTP_PORT') ?? 465)
  const smtp = nodemailer.createTransport({
    host: Deno.env.get('SMTP_HOST') ?? 'smtp.gmail.com', port, secure: port === 465,
    auth: { user, pass: env('SMTP_PASS').replaceAll(' ', '') },
    connectionTimeout: 10_000, socketTimeout: 15_000,
  })

  const { data, error } = await db.rpc('claim_due_mails', { p_limit: 15 })
  if (error) return Response.json({ error: error.message }, { status: 500 })

  let sent = 0
  let failed = 0
  for (const mail of data as { id: string; email: string }[]) {
    let problem: string | null = null
    try {
      await smtp.sendMail({
        from: { name: Deno.env.get('MAIL_NAME') ?? '미래의 나에게', address: Deno.env.get('MAIL_FROM') ?? user },
        to: mail.email, subject, text: text(link), html: html(link),
        messageId: `<letter-${mail.id}@${user.split('@')[1]}>`, // 다시 보내도 같은 메일로 보이게
      })
    } catch (e) {
      problem = e instanceof Error ? e.message : String(e)
    }
    const done = await db.rpc('finish_mail', { p_id: mail.id, p_error: problem })
    if (done.error) console.error('상태 저장 실패', mail.id, done.error.message)
    if (problem) { failed++; console.error('메일 실패', mail.id) } else sent++
    await new Promise((r) => setTimeout(r, 300))
  }
  return Response.json({ sent, failed })
})

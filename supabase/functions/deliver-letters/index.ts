// 개봉할 때가 된 편지의 도착 알림을 메일이나 카톡으로 보내요. pg_cron이 매시 정각에 불러요.
// 알림에는 편지 내용도 보낸 이름도 넣지 않아요. 남의 주소를 적어도 괴롭히는 데 쓸 수 없게 하려는 거예요.
import nodemailer from 'npm:nodemailer@7'
import { adminDb, boxLink, env } from '../_shared/common.ts'
import { decrypt, encrypt, KakaoGone, refreshTokens, sendToMe } from '../_shared/kakao.ts'

interface Notice { id: string; userId: string; channel: 'email' | 'kakao'; email: string | null; tokenEnc: string | null }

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

  const db = adminDb()
  const link = boxLink()

  let smtp: nodemailer.Transporter | null = null
  async function sendMail(to: string, id: string) {
    const user = env('SMTP_USER')
    // Supabase 함수에서는 25, 587 포트가 막혀 있어 465를 써요.
    const port = Number(Deno.env.get('SMTP_PORT') ?? 465)
    smtp ??= nodemailer.createTransport({
      host: Deno.env.get('SMTP_HOST') ?? 'smtp.gmail.com', port, secure: port === 465,
      auth: { user, pass: env('SMTP_PASS').replaceAll(' ', '') },
      connectionTimeout: 10_000, socketTimeout: 15_000,
    })
    await smtp.sendMail({
      from: { name: Deno.env.get('MAIL_NAME') ?? '미래의 나에게', address: Deno.env.get('MAIL_FROM') ?? user },
      to, subject, text: text(link), html: html(link),
      messageId: `<letter-${id}@${user.split('@')[1]}>`, // 다시 보내도 같은 메일로 보이게
    })
  }

  // 토큰을 써서 액세스 토큰을 받고, 새 리프레시 토큰이 함께 왔으면 바꿔 저장해요.
  async function kakaoAccess(userId: string, tokenEnc: string) {
    const tokens = await refreshTokens(await decrypt(tokenEnc))
    if (tokens.refresh) {
      const saved = await db.rpc('finish_kakao_renewal', { p_user: userId, p_token_enc: await encrypt(tokens.refresh) })
      if (saved.error) throw new Error(saved.error.message)
    }
    return tokens.access
  }

  // 한 시간에 한 번만 불리니 남은 알림이 없어질 때까지 보내요. 함수 실행 한도(150초) 전에 멈추고 나머지는 다음 정각에 보내요.
  const stopAt = Date.now() + 100_000
  let sent = 0
  let failed = 0
  // 같은 사람의 편지가 여러 통이면 토큰을 한 번만 써요.
  const access = new Map<string, Promise<string>>()
  while (Date.now() < stopAt) {
    const { data, error } = await db.rpc('claim_due_notices', { p_limit: 10 })
    if (error) return Response.json({ error: error.message, sent, failed }, { status: 500 })
    if (!data.length) break
    for (const n of data as Notice[]) await deliver(n)
  }

  async function deliver(n: Notice) {
    let problem: string | null = null
    let fatal = false
    try {
      if (n.channel === 'email') await sendMail(n.email!, n.id)
      else {
        if (!n.tokenEnc) throw new KakaoGone('no kakao link')
        if (!access.has(n.userId)) access.set(n.userId, kakaoAccess(n.userId, n.tokenEnc))
        await sendToMe(await access.get(n.userId)!, '편지 왔어요! 예전의 내가 맡겨 둔 편지가 지금 도착했어요.', link)
      }
    } catch (e) {
      problem = e instanceof Error ? e.message : String(e)
      fatal = e instanceof KakaoGone
    }
    const done = await db.rpc('finish_notice', { p_id: n.id, p_error: problem, p_fatal: fatal })
    if (done.error) console.error('상태 저장 실패', n.id, done.error.message)
    if (fatal) await db.rpc('drop_kakao_link', { p_user: n.userId })
    if (problem) { failed++; console.error('알림 실패', n.channel, n.id) } else sent++
    await new Promise((r) => setTimeout(r, 200))
  }

  // 두 달이 지나면 못 쓰는 카카오 토큰을 미리 새로 받아 둬요.
  let renewed = 0
  const renewals = await db.rpc('claim_kakao_renewals', { p_limit: 20 })
  if (renewals.error) console.error('토큰 갱신 목록 실패', renewals.error.message)
  for (const r of (renewals.data ?? []) as { userId: string; tokenEnc: string }[]) {
    try {
      await kakaoAccess(r.userId, r.tokenEnc)
      renewed++
    } catch (e) {
      if (e instanceof KakaoGone) await db.rpc('drop_kakao_link', { p_user: r.userId })
      console.error('토큰 갱신 실패', e instanceof Error ? e.message : e)
    }
  }
  return Response.json({ sent, failed, renewed })
})

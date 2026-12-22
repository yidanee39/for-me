// 개봉할 때가 된 편지의 도착 알림을 카톡 '나에게 보내기'로 보내요. pg_cron이 매시 정각에 불러요.
// 알림에는 쓴 날짜만 넣고 편지 내용과 보낸 이름은 넣지 않아요.
import { adminDb, env, letterLink } from '../_shared/common.ts'
import { decrypt, encrypt, KakaoGone, refreshTokens, sendToMe } from '../_shared/kakao.ts'

interface Notice { id: string; userId: string; tokenEnc: string | null; writtenOn?: string; code?: string }

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== env('CRON_SECRET')) return new Response('Forbidden', { status: 403 })

  const db = adminDb()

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
      if (!n.tokenEnc) throw new KakaoGone('no kakao link')
      if (!access.has(n.userId)) access.set(n.userId, kakaoAccess(n.userId, n.tokenEnc))
      await sendToMe(await access.get(n.userId)!, `편지 왔어요!\n${n.writtenOn ?? '예전'}에 쓴 편지가 도착했어요.`, letterLink(n.code))
    } catch (e) {
      problem = e instanceof Error ? e.message : String(e)
      fatal = e instanceof KakaoGone
    }
    const done = await db.rpc('finish_notice', { p_id: n.id, p_error: problem, p_fatal: fatal })
    if (done.error) console.error('상태 저장 실패', n.id, done.error.message)
    if (fatal) await db.rpc('drop_kakao_link', { p_user: n.userId })
    if (problem) { failed++; console.error('알림 실패', n.id) } else sent++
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

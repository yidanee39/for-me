// 카톡 '나에게 보내기' 연결. 로그인한 사람의 카카오 토큰을 확인하고 암호화해서 저장해요.
import { adminDb } from '../_shared/common.ts'
import { canSendMessage, encrypt, KakaoGone, refreshTokens } from '../_shared/kakao.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const reply = (body: object, status = 200) => Response.json(body, { status, headers: cors })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const db = adminDb()
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '')
  const { data, error } = await db.auth.getUser(jwt)
  if (error || !data.user) return reply({ result: 'LOGIN_REQUIRED' }, 401)

  try {
    const { refreshToken } = await req.json()
    if (typeof refreshToken !== 'string' || !refreshToken) return reply({ result: 'NO_CONSENT' })
    const tokens = await refreshTokens(refreshToken)
    if (!(await canSendMessage(tokens.access))) return reply({ result: 'NO_CONSENT' })
    const saved = await db.rpc('save_kakao_link', {
      p_user: data.user.id, p_token_enc: await encrypt(tokens.refresh ?? refreshToken),
    })
    if (saved.error) throw new Error(saved.error.message)
    return reply({ result: 'OK' })
  } catch (e) {
    if (e instanceof KakaoGone) return reply({ result: 'NO_CONSENT' })
    console.error('카톡 연결 실패', e instanceof Error ? e.message : e)
    return reply({ result: 'ERROR' }, 502)
  }
})

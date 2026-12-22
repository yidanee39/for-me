// 카카오 토큰 암호화와 카카오 API. 토큰은 로그에 남기지 않아요.
import { env } from './common.ts'

// 다시 해도 안 되는 실패: 토큰 만료, 사용자가 연결을 끊음, 메시지 동의를 거둠
export class KakaoGone extends Error {}

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes))
const unb64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

async function cryptoKey() {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env('KAKAO_TOKEN_KEY')))
  return crypto.subtle.importKey('raw', hash, 'AES-GCM', false, ['encrypt', 'decrypt'])
}
export async function encrypt(text: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cryptoKey(), new TextEncoder().encode(text))
  return `${b64(iv)}.${b64(new Uint8Array(data))}`
}
export async function decrypt(text: string) {
  const [iv, data] = text.split('.').map(unb64)
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await cryptoKey(), data))
}

// 리프레시 토큰으로 액세스 토큰을 받아요. 만료가 한 달 안쪽이면 새 리프레시 토큰(refresh)도 함께 와요.
export async function refreshTokens(refreshToken: string): Promise<{ access: string; refresh?: string }> {
  const res = await fetch('https://kauth.kakao.com/oauth/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'refresh_token', client_id: env('KAKAO_REST_KEY'),
      client_secret: env('KAKAO_CLIENT_SECRET'), refresh_token: refreshToken,
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (res.ok) return { access: data.access_token, refresh: data.refresh_token }
  if (data.error === 'invalid_grant') throw new KakaoGone('kakao token expired')
  throw new Error(`kakao token ${res.status} ${data.error_code ?? ''}`)
}

export async function canSendMessage(access: string) {
  const res = await fetch('https://kapi.kakao.com/v2/user/scopes', { headers: { Authorization: `Bearer ${access}` } })
  if (!res.ok) throw new Error(`kakao scopes ${res.status}`)
  const { scopes = [] } = await res.json()
  return scopes.some((s: { id: string; agreed: boolean }) => s.id === 'talk_message' && s.agreed)
}

// 나와의 채팅으로 보내요. 카카오 정책상 폰 알림은 울리지 않아요.
export async function sendToMe(access: string, text: string, link: string) {
  const res = await fetch('https://kapi.kakao.com/v2/api/talk/memo/default/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${access}` },
    body: new URLSearchParams({
      template_object: JSON.stringify({
        object_type: 'text', text, link: { web_url: link, mobile_web_url: link }, button_title: '편지함 열기',
      }),
    }),
  })
  if (res.ok) return
  const data = await res.json().catch(() => ({}))
  // -402: 동의하지 않음, -101: 앱과 연결되지 않음
  if (data.code === -402 || data.code === -101) throw new KakaoGone(`kakao send ${data.code}`)
  throw new Error(`kakao send ${res.status} ${data.code ?? ''}`)
}

import { createClient } from '@supabase/supabase-js'
import type { Draft, Letter } from '../types'
import { dayToOpenAt } from './dates'
import { demoApi } from './demo'

export interface Api {
  demo: boolean
  email(): Promise<string | null>
  sendCode(email: string): Promise<void>
  verifyCode(email: string, code: string): Promise<void>
  signOut(): Promise<void>
  seal(draft: Draft): Promise<Letter>
  list(): Promise<Letter[]>
  open(key: string): Promise<Letter | null>
  share(key: string, on: boolean): Promise<string | null>
  readShared(token: string): Promise<Letter | null>
  remove(id: string): Promise<void>
  /** 체험 모드에서만: 개봉일을 지금으로 당깁니다. */
  skipWait?(id: string): Promise<void>
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

function supabaseApi(url: string, key: string): Api {
  const db = createClient(url, key, { auth: { detectSessionInUrl: false } })

  async function rpc<T>(name: string, args?: object): Promise<T> {
    const { data, error } = await db.rpc(name, args)
    if (error) throw error
    return data as T
  }
  return {
    demo: false,
    async email() {
      const { data } = await db.auth.getSession()
      if (!data.session) return null
      // 마지막 편지가 발송되면 계정이 지워지므로, 남아 있는 로그인이 유효한지 서버에 확인합니다.
      const { data: who, error } = await db.auth.getUser()
      if (!error) return who.user.email ?? null
      if (error.status !== 401 && error.status !== 403) throw error
      await db.auth.signOut({ scope: 'local' })
      return null
    },
    async sendCode(email) {
      const { error } = await db.auth.signInWithOtp({ email })
      if (error) throw error
    },
    async verifyCode(email, token) {
      const { error } = await db.auth.verifyOtp({ email, token, type: 'email' })
      if (error) throw error
    },
    async signOut() {
      await db.auth.signOut({ scope: 'local' })
    },
    seal: (d) =>
      rpc('seal_letter', {
        p_body: d.body, p_from_name: d.fromName, p_open_at: dayToOpenAt(d.openOn).toISOString(),
        p_paper: d.paper, p_font: d.font, p_envelope: d.envelope, p_stamp: d.stamp,
      }),
    list: () => rpc('list_letters'),
    open: (k) => rpc('open_letter', { p_key: k }),
    share: (k, on) => rpc('share_letter', { p_key: k, p_on: on }),
    readShared: (t) => rpc('read_shared_letter', { p_token: t }),
    async remove(id) {
      await rpc('delete_letter', { p_id: id })
    },
  }
}

export const api: Api = url && key ? supabaseApi(url, key) : demoApi()

/** 오류를 사용자가 다음에 할 일이 보이는 문장으로 바꿉니다. */
export function message(e: unknown): string {
  const { code = '', message: m = '' } = (e ?? {}) as { code?: string; message?: string }
  if (m.includes('AUTH_REQUIRED')) return '로그인이 풀렸어요. 이메일 인증을 다시 해 주세요.'
  if (m.includes('BAD_DATE')) return '받을 날짜는 내일부터 30년 뒤까지 고를 수 있어요.'
  if (m.includes('BAD_BODY')) return '편지는 1자 이상 3,000자 이하로 써 주세요.'
  if (m.includes('DAILY_LIMIT')) return '하루에 20통까지 보낼 수 있어요. 내일 다시 보내 주세요.'
  if (code === 'otp_expired') return '인증번호가 틀렸거나 시간이 지났어요. 새 번호를 받아 주세요.'
  if (code.includes('rate_limit')) return '요청이 많아요. 1분 뒤에 다시 시도해 주세요.'
  if (code === 'email_address_not_authorized') return '아직 이 주소로는 메일을 보낼 수 없어요. (관리자: Supabase에 SMTP를 설정하세요)'
  if (code === 'email_address_invalid') return '이메일 주소를 다시 확인해 주세요.'
  return '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.'
}

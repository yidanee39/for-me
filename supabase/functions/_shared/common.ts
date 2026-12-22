import { createClient } from 'npm:@supabase/supabase-js@2'

export const env = (name: string) => {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`환경 변수 ${name}이(가) 없어요`)
  return value
}

// 모든 권한이 있는 DB 연결. Edge Function 안에서만 써요.
export function adminDb() {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS')
  const key = (keys && JSON.parse(keys).default) || env('SUPABASE_SERVICE_ROLE_KEY')
  return createClient(env('SUPABASE_URL'), key, { auth: { persistSession: false } })
}

// 편지 봉투만 있는 화면. 코드가 없으면(009 실행 전) 편지함으로 가요.
export const letterLink = (code?: string) => `${env('SITE_URL').replace(/\/$/, '')}/${code ? `?l=${code.replaceAll('-', '')}` : 'box'}`

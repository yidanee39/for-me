import { DELIVERY_HOUR } from '../config'

const pad = (n: number) => String(n).padStart(2, '0')

/** 로컬 날짜를 YYYY-MM-DD로 (toISOString은 UTC라 한국에서 하루가 밀립니다) */
export const toDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export function addYears(years: number, from = new Date()) {
  const d = new Date(from)
  const month = d.getMonth()
  d.setFullYear(d.getFullYear() + years)
  if (d.getMonth() !== month) d.setDate(0) // 2월 29일 → 28일
  return toDay(d)
}

export function tomorrow() {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return toDay(d)
}

/** 고른 날의 배달 시각 */
export function dayToOpenAt(day: string) {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d, DELIVERY_HOUR)
}

/** 날짜 중간에서 줄이 바뀌지 않도록 붙임 공백(\u00a0)을 씁니다. */
export function korean(iso: string | Date) {
  const d = new Date(iso)
  return `${d.getFullYear()}년\u00a0${d.getMonth() + 1}월\u00a0${d.getDate()}일`
}

export function dotted(iso: string | Date) {
  const d = new Date(iso)
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`
}

export const isOpenable = (openAt: string) => new Date(openAt).getTime() <= Date.now()

export function dDay(openAt: string) {
  const a = new Date(openAt)
  const b = new Date()
  const days = Math.round(
    (Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 864e5,
  )
  return days <= 0 ? '오늘' : `${days.toLocaleString('ko-KR')}일 뒤`
}

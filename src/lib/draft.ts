import type { Draft } from '../types'
import { addYears, tomorrow } from './dates'

const KEY = 'letter-draft-v1'
const empty = (): Draft => ({
  body: '', fromName: '', openOn: addYears(1), paper: 'lined', font: 'batang', envelope: 'airmail', stamp: 'sun',
})

/** 쓰던 편지는 이 브라우저에 남겨 두어 새로고침해도 사라지지 않습니다. */
export function loadDraft(): Draft {
  try {
    const d = { ...empty(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
    return d.openOn < tomorrow() ? { ...d, openOn: addYears(1) } : d
  } catch {
    return empty()
  }
}
export function saveDraft(d: Draft) {
  try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* 저장소를 못 쓰는 브라우저 */ }
}
export function clearDraft() {
  try { localStorage.removeItem(KEY) } catch { /* 위와 같음 */ }
}

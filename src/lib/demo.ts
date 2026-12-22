import type { Letter } from '../types'
import type { Api } from './api'
import { addYears, dayToOpenAt, isOpenable } from './dates'

/** Supabase 없이 화면을 써 볼 수 있는 체험용 저장소. 이 브라우저에만 저장됩니다. */
const KEY = 'letters-demo-v1'

function seed(): Letter[] {
  const base = { openedAt: null, shareToken: null }
  return [
    {
      ...base, id: 'sample-arrived', fromName: '작년의 나', paper: 'sea', font: 'pen', envelope: 'red', stamp: 'boat',
      createdAt: dayToOpenAt(addYears(-1)).toISOString(), openAt: new Date(Date.now() - 6e4).toISOString(),
      body: '안녕, 일 년 뒤의 나.\n\n지금 창밖에는 눈이 오고 있어. 오늘은 이사 온 집에서 맞는 첫 번째 일요일이고, 아직 상자를 반도 못 풀었어.\n\n그쪽은 어때? 바다 보러 가자던 약속은 지켰는지 궁금하다. 아직이라면 이번 주말에 다녀와.\n\n조금 느려도 괜찮으니까, 밥 잘 챙겨 먹고 잘 지내.',
    },
    {
      ...base, id: 'sample-sealed', fromName: '', paper: 'night', font: 'gaegu', envelope: 'navy', stamp: 'moon',
      createdAt: new Date().toISOString(), openAt: dayToOpenAt(addYears(3)).toISOString(),
      body: '3년 뒤의 나에게.\n\n그때도 밤하늘을 자주 올려다보고 있으면 좋겠어.',
    },
  ]
}

let memory: Letter[] | null = null
function load(): Letter[] {
  if (memory) return memory
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return (memory = JSON.parse(raw))
  } catch { /* 저장소를 못 쓰면 메모리로 동작 */ }
  return (memory = seed())
}
function save(next: Letter[]) {
  memory = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* 위와 같음 */ }
}
const patch = (id: string, change: Partial<Letter>) => save(load().map((l) => (l.id === id ? { ...l, ...change } : l)))
const hide = (l: Letter): Letter => (isOpenable(l.openAt) ? l : { ...l, body: null })

export function demoApi(): Api {
  return {
    demo: true,
    email: async () => 'demo',
    sendCode: async () => {},
    verifyCode: async () => {},
    signOut: async () => {},
    async seal({ openOn, ...d }) {
      const letter: Letter = {
        ...d, id: `demo-${Date.now().toString(36)}`, createdAt: new Date().toISOString(),
        openAt: dayToOpenAt(openOn).toISOString(), openedAt: null, shareToken: null,
      }
      save([...load(), letter])
      return hide(letter)
    },
    list: async () => load().map((l) => ({ ...l, body: null })).sort((a, b) => a.openAt.localeCompare(b.openAt)),
    async open(key) {
      const l = load().find((x) => x.id === key)
      if (!l) return null
      if (isOpenable(l.openAt) && !l.openedAt) patch(l.id, { openedAt: new Date().toISOString() })
      return hide(load().find((x) => x.id === key)!)
    },
    async share(key, on) {
      const token = on ? key : null
      patch(key, { shareToken: token })
      return token
    },
    readShared: async (token) => load().find((l) => l.shareToken === token) ?? null,
    remove: async (id) => save(load().filter((l) => l.id !== id)),
    skipWait: async (id) => patch(id, { openAt: new Date().toISOString() }),
  }
}

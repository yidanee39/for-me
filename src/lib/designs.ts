/** 편지지, 글씨체, 봉투, 우표 목록. 항목을 추가하면 고르는 화면에 바로 나타납니다. */

export const LINE = 34 // 편지지 줄 간격(px)
export const PAD_TOP = 64
export const PAD_X = 34
export const PAD_BOTTOM = 92

export interface Paper {
  id: string
  name: string
  ink: string
  /** 화면 배경과 저장용 이미지가 같은 그림을 쓰도록 크기를 받아 SVG를 만듭니다. */
  draw: (w: number, h: number) => string
}

const repeat = (n: number, f: (i: number) => string) => Array.from({ length: Math.max(0, n) }, (_, i) => f(i)).join('')
/** 매번 같은 위치가 나오는 의사 난수 */
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}

const flower = (x: number, y: number, r: number, c: string) =>
  `<g transform="translate(${x} ${y})">${repeat(5, (i) => `<ellipse cy="${-r * 0.62}" rx="${r * 0.4}" ry="${r * 0.6}" fill="${c}" transform="rotate(${i * 72})"/>`)}<circle r="${r * 0.2}" fill="#ffd24a"/></g>`

export const PAPERS: Paper[] = [
  {
    id: 'lined', name: '줄 편지지', ink: '#1b2a6b',
    draw: (w, h) =>
      `<rect width="${w}" height="${h}" fill="#fff"/><path d="M0 ${PAD_TOP - 14}H${w}" stroke="#e5372c" stroke-width="1.5"/>` +
      repeat(Math.floor((h - PAD_TOP - 24) / LINE), (i) => `<path d="M0 ${PAD_TOP + LINE * (i + 1) - 4}H${w}" stroke="#b9c6f2"/>`),
  },
  {
    id: 'grid', name: '모눈종이', ink: '#1d3b3a',
    draw: (w, h) =>
      `<rect width="${w}" height="${h}" fill="#fbfffd"/><g stroke="#bfe3d6">` +
      repeat(Math.ceil(w / 17), (i) => `<path d="M${i * 17 + 8.5} 0V${h}"/>`) +
      repeat(Math.ceil(h / 17), (i) => `<path d="M0 ${i * 17 + 9.5}H${w}"/>`) + '</g>',
  },
  {
    id: 'airmail', name: '항공 편지', ink: '#17235c',
    draw: (w, h) =>
      `<defs><pattern id="a" width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="skewX(-30)"><rect width="56" height="56" fill="#fff"/><rect width="16" height="56" fill="#e5372c"/><rect x="28" width="16" height="56" fill="#1d3fd1"/></pattern></defs><rect width="${w}" height="${h}" fill="url(#a)"/><rect x="11" y="11" width="${w - 22}" height="${h - 22}" fill="#fff"/>`,
  },
  {
    id: 'night', name: '밤하늘', ink: '#fdf6d8',
    draw: (w, h) =>
      `<rect width="${w}" height="${h}" fill="#141d52"/>` +
      repeat(Math.round((w * h) / 5200), (i) => `<circle cx="${(rnd(i) * w).toFixed(1)}" cy="${(rnd(i + 500) * h).toFixed(1)}" r="${(0.5 + rnd(i + 900)).toFixed(1)}" fill="#ffe9a3" opacity="${(0.25 + rnd(i + 77) * 0.4).toFixed(2)}"/>`) +
      `<circle cx="${w - 48}" cy="40" r="19" fill="#ffd24a"/><circle cx="${w - 56}" cy="35" r="17" fill="#141d52"/>` +
      `<path d="M0 ${h}V${h - 34}Q${w * 0.25} ${h - 74} ${w * 0.55} ${h - 34}T${w} ${h - 46}V${h}Z" fill="#0c1339"/>`,
  },
  {
    id: 'blossom', name: '벚꽃', ink: '#6b1e3d',
    draw: (w, h) =>
      `<rect width="${w}" height="${h}" fill="#fff0f4"/><path d="M${w} 22Q${w - 60} 20 ${w - 118} 44" fill="none" stroke="#8a5a55" stroke-width="3"/>` +
      flower(w - 30, 22, 20, '#ff9fbc') + flower(w - 72, 24, 15, '#ffc0d2') + flower(w - 112, 42, 12, '#ff9fbc') +
      `<path d="M0 ${h - 18}Q70 ${h - 20} 128 ${h - 48}" fill="none" stroke="#8a5a55" stroke-width="3"/>` +
      flower(28, h - 22, 20, '#ffc0d2') + flower(76, h - 30, 15, '#ff9fbc') + flower(124, h - 46, 11, '#ffc0d2'),
  },
  {
    id: 'sea', name: '바닷가', ink: '#0d3f5c',
    draw: (w, h) =>
      `<rect width="${w}" height="${h}" fill="#eefaff"/><circle cx="${w - 52}" cy="38" r="18" fill="#ff8a5c"/>` +
      ['#a9e0f0', '#5fbfdf', '#2389b8'].map((c, i) => {
        const y = h - 62 + i * 18
        let d = `M0 ${h}V${y}`
        for (let x = 0; x < w; x += 60) d += `q15 -11 30 0t30 0`
        return `<path d="${d}V${h}Z" fill="${c}"/>`
      }).join(''),
  },
]

export const paperSvg = (id: string, w: number, h: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${find(PAPERS, id).draw(w, h)}</svg>`
export const svgUrl = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`

export const FONTS = [
  { id: 'batang', name: '바탕', family: 'Gowun Batang', size: 17 },
  { id: 'dodum', name: '돋움', family: 'Gowun Dodum', size: 17 },
  { id: 'pen', name: '펜글씨', family: 'Nanum Pen Script', size: 25 },
  { id: 'gaegu', name: '연필', family: 'Gaegu', size: 21 },
]

export interface EnvelopeStyle {
  id: string
  name: string
  base: string
  flap: string
  ink: string
  seal: string
  /** 앞면 테두리 */
  edge?: 'airmail'
}

export const ENVELOPES: EnvelopeStyle[] = [
  { id: 'airmail', name: '항공', base: '#ffffff', flap: '#e9edfb', ink: '#17235c', seal: '#e5372c', edge: 'airmail' },
  { id: 'kraft', name: '크라프트', base: '#d3a468', flap: '#c08f52', ink: '#3f260c', seal: '#8f1d1d' },
  { id: 'red', name: '우체통', base: '#e5372c', flap: '#c4271d', ink: '#ffffff', seal: '#ffd24a' },
  { id: 'sky', name: '하늘', base: '#9bd4f5', flap: '#7bc0e8', ink: '#0c3553', seal: '#ffffff' },
  { id: 'pink', name: '분홍', base: '#ffb9cb', flap: '#f79fb6', ink: '#5e1733', seal: '#e5372c' },
  { id: 'navy', name: '한밤', base: '#141d52', flap: '#0c1339', ink: '#fdf6d8', seal: '#ffd24a' },
]

export const STAMPS = [
  { id: 'sun', name: '해', bg: '#ffd24a' },
  { id: 'boat', name: '배', bg: '#7bc9ec' },
  { id: 'moon', name: '달', bg: '#2b3a8f' },
  { id: 'tree', name: '나무', bg: '#bfe39a' },
  { id: 'house', name: '집', bg: '#ffb9a3' },
]

/** 모르는 id가 와도 첫 번째 디자인으로 보여 줍니다. */
export const find = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id) ?? list[0]

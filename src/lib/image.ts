import type { Letter } from '../types'
import { APP_NAME } from '../config'
import { dotted, korean } from './dates'
import { ENVELOPES, find, FONTS, LINE, PAD_BOTTOM, PAD_TOP, PAD_X, PAPERS, paperSvg, svgUrl } from './designs'

const PAPER_W = 400
const MARGIN = 28
const FOOT = 44

/** 화면의 줄바꿈처럼: 한글은 글자 단위, 영어와 숫자는 단어 단위 */
export function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = []
  const graphemes = (s: string) =>
    'Segmenter' in Intl ? [...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment) : [...s]
  for (const para of text.replace(/\r/g, '').split('\n')) {
    let line = ''
    const push = (piece: string) => {
      if (line && ctx.measureText(line + piece).width > max && piece.trim()) {
        lines.push(line.trimEnd())
        line = ''
      }
      line += piece
    }
    for (const word of para.match(/[\x21-\x7e]+|[^\x21-\x7e]+/g) ?? []) {
      if (/^[\x21-\x7e]/.test(word) && ctx.measureText(word).width <= max) push(word)
      else graphemes(word).forEach(push)
    }
    lines.push(line.trimEnd())
  }
  return lines
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('image'))
    img.src = src
  })
}

/** 편지를 PNG로 그립니다. */
export async function letterImage(letter: Letter): Promise<Blob> {
  const font = find(FONTS, letter.font)
  const paper = find(PAPERS, letter.paper)
  const env = find(ENVELOPES, letter.envelope)
  const css = `${font.size}px "${font.family}", "Apple SD Gothic Neo", sans-serif`
  const footCss = '600 12px "IBM Plex Sans KR", sans-serif'
  const body = letter.body ?? ''
  const sign = [korean(letter.createdAt), letter.fromName].filter(Boolean).join(', ')
  const foot = `${dotted(letter.createdAt)}에 쓰고 ${dotted(letter.openAt)}에 받은 편지`
  await Promise.all([document.fonts.load(css, body + sign), document.fonts.load(footCss, foot + APP_NAME)]).catch(() => {})

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  ctx.font = css
  const lines = wrap(ctx, body, PAPER_W - PAD_X * 2)
  const paperH = Math.max(500, PAD_TOP + (lines.length + 2) * LINE + PAD_BOTTOM)
  const w = PAPER_W + MARGIN * 2
  const h = MARGIN + paperH + FOOT
  // 아이폰의 캔버스 넓이 한도(약 1,600만 픽셀)를 넘지 않게
  const scale = Math.min(1080 / w, Math.sqrt(16e6 / (w * h)))
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  ctx.scale(scale, scale)

  ctx.fillStyle = env.id === 'airmail' ? '#1d3fd1' : env.base
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(await loadImage(svgUrl(paperSvg(letter.paper, PAPER_W, paperH))), MARGIN, MARGIN, PAPER_W, paperH)

  ctx.font = css
  ctx.fillStyle = paper.ink
  ctx.textBaseline = 'alphabetic'
  const baseline = (i: number) => MARGIN + PAD_TOP + LINE * (i + 1) - 11
  lines.forEach((line, i) => ctx.fillText(line, MARGIN + PAD_X, baseline(i)))
  ctx.textAlign = 'right'
  ctx.fillText(sign, MARGIN + PAPER_W - PAD_X, baseline(lines.length + 1))

  ctx.font = footCss
  ctx.fillStyle = env.id === 'airmail' ? '#fff' : env.ink
  ctx.textBaseline = 'middle'
  ctx.fillText(APP_NAME, w - MARGIN, h - FOOT / 2)
  ctx.textAlign = 'left'
  ctx.fillText(foot, MARGIN, h - FOOT / 2)

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/png'))
}

type Host = { use(name: 'downloads'): Promise<{ save(f: { filename: string; data: Blob }): Promise<unknown> } | null> }

export async function saveImage(file: File) {
  // claude.ai 미리보기 안에서는 전용 저장 기능을 씁니다. 일반 배포에서는 지나갑니다.
  const host = (window as unknown as { claude?: Host }).claude
  if (host?.use) {
    const downloads = await host.use('downloads')
    if (!downloads) throw new Error('no downloads')
    await downloads.save({ filename: file.name, data: file })
    return
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1e4)
}

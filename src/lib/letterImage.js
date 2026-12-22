import { APP_NAME } from "../config.js";
import { dotted, korean } from "./dates.js";
import { ENVELOPES, FONTS, LINE, PAD_BOTTOM, PAD_TOP, PAD_X, PAPERS, find, paperSvg, svgUrl } from "./designs.js";
import { INK } from "./pixels.js";

const PAPER_W = 400;
const MARGIN = 26;
const FOOT = 48;
const BRAND_FONT = '700 16px Galmuri11';
const FOOT_FONT = '600 12px "Pretendard Variable", sans-serif';

// 화면의 줄바꿈처럼: 한글은 글자 단위, 영어와 숫자는 단어 단위
export function wrap(ctx, text, max) {
  const lines = [];
  const chars = (s) =>
    "Segmenter" in Intl ? [...new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(s)].map((x) => x.segment) : [...s];
  for (const para of text.replace(/\r/g, "").split("\n")) {
    let line = "";
    const push = (piece) => {
      if (line && piece.trim() && ctx.measureText(line + piece).width > max) {
        lines.push(line.trimEnd());
        line = "";
      }
      line += piece;
    };
    for (const word of para.match(/[\x21-\x7e]+|[^\x21-\x7e]+/g) ?? []) {
      if (/^[\x21-\x7e]/.test(word) && ctx.measureText(word).width <= max) push(word);
      else chars(word).forEach(push);
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = src;
  });

// 편지를 PNG로 그려요. 기기 안에서만 만들고 서버로 보내지 않아요.
export async function letterImage(letter) {
  const font = find(FONTS, letter.font);
  const env = find(ENVELOPES, letter.envelope);
  const css = `${font.weight} ${font.size}px "${font.family}", "Apple SD Gothic Neo", sans-serif`;
  const body = letter.body ?? "";
  const sign = [korean(letter.createdAt), letter.fromName].filter(Boolean).join(", ");
  const foot = `${dotted(letter.createdAt)} 봉인 / ${dotted(letter.openAt)} 개봉`;
  await Promise.all([
    document.fonts.load(css, body + sign),
    document.fonts.load(BRAND_FONT, APP_NAME),
    document.fonts.load(FOOT_FONT, foot),
  ]).catch(() => {});

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  ctx.font = css;
  const lines = wrap(ctx, body, PAPER_W - PAD_X * 2);
  const paperH = Math.max(500, PAD_TOP + (lines.length + 2) * LINE + PAD_BOTTOM);
  const w = PAPER_W + MARGIN * 2;
  const h = MARGIN + paperH + FOOT;
  // 아이폰의 캔버스 넓이 한도(약 1,600만 픽셀)를 넘지 않게
  const scale = Math.min(1080 / w, Math.sqrt(16e6 / (w * h)));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.scale(scale, scale);

  ctx.fillStyle = env.base;
  ctx.fillRect(0, 0, w, h);
  const paper = await loadImage(svgUrl(paperSvg(letter.paper, PAPER_W, paperH)));
  // 화면(styles.css의 --pop)과 같은 도트 테두리와 그림자
  ctx.fillStyle = INK;
  for (const [x, y] of [[-4, 0], [4, 0], [0, -4], [0, 4], [4, 8], [8, 4]]) ctx.fillRect(MARGIN + x, MARGIN + y, PAPER_W, paperH);
  ctx.drawImage(paper, MARGIN, MARGIN, PAPER_W, paperH);

  ctx.font = css;
  ctx.fillStyle = find(PAPERS, letter.paper).ink;
  const baseline = (i) => MARGIN + PAD_TOP + LINE * (i + 1) - 11;
  lines.forEach((line, i) => ctx.fillText(line, MARGIN + PAD_X, baseline(i)));
  ctx.textAlign = "right";
  ctx.fillText(sign, MARGIN + PAPER_W - PAD_X, baseline(lines.length + 1));

  ctx.fillStyle = env.ink;
  ctx.textBaseline = "middle";
  ctx.font = FOOT_FONT;
  ctx.fillText(foot, w - MARGIN, h - FOOT / 2);
  ctx.textAlign = "left";
  ctx.font = BRAND_FONT;
  ctx.fillText(APP_NAME, MARGIN, h - FOOT / 2);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/png"));
}

export async function saveFile(file) {
  // claude.ai 미리보기에서는 전용 저장 기능을 써요. 실제 사이트에서는 지나가요.
  if (window.claude?.use) {
    const downloads = await window.claude.use("downloads");
    if (!downloads) throw new Error("no downloads");
    await downloads.save({ filename: file.name, data: file });
    return;
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
}

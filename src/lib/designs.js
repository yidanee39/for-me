// 편지지, 글씨체, 봉투, 스티커 목록. 항목을 더하면 고르는 화면에 바로 나타나요.
// id는 DB에 저장되니 바꾸지 않아요(영어 소문자 20자까지). 없앤 id의 편지는 첫 번째 디자인으로 보여요.

import { INK, spritePaths } from "./pixels.js";

export const LINE = 34; // 줄 간격(px)
export const PAD_TOP = 74;
export const PAD_X = 38;
export const PAD_BOTTOM = 84;

const repeat = (n, f) => Array.from({ length: Math.max(0, n) }, (_, i) => f(i)).join("");
// 매번 같은 자리가 나오는 난수
const rnd = (i) => {
  const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};
const at = (id, x, y, u) => `<g transform="translate(${Math.round(x)} ${Math.round(y)}) scale(${u})">${spritePaths(id).map((p) => `<path fill="${p.fill}" d="${p.d}"/>`).join("")}</g>`;
const px = (x, y, w, h, fill) => `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" fill="${fill}"/>`;
const spark = (x, y, u, fill) => px(x, y - 2 * u, u, 5 * u, fill) + px(x - 2 * u, y, 5 * u, u, fill) + px(x - u, y - u, 3 * u, 3 * u, fill);
const snap = (v, u = 4) => Math.round(v / u) * u;
// 작은 하트 하나 (7×6칸)
const tiny = (x, y, u, fill) => px(x + u, y, 2 * u, u, fill) + px(x + 4 * u, y, 2 * u, u, fill) + px(x, y + u, 7 * u, 2 * u, fill) + px(x + u, y + 3 * u, 5 * u, u, fill) + px(x + 2 * u, y + 4 * u, 3 * u, u, fill) + px(x + 3 * u, y + 5 * u, u, u, fill);

// 초승달 (13×13칸)
const moon = (x, y, u) =>
  repeat(13, (j) => {
    const on = Array.from({ length: 13 }, (_, i) => (i - 6) ** 2 + (j - 6) ** 2 <= 39 && (i - 3.4) ** 2 + (j - 4) ** 2 > 27);
    return on.map((v, i) => (v && !on[i - 1] ? px(x + i * u, y + j * u, u * (on.slice(i).indexOf(false) + 1 ? on.slice(i).indexOf(false) : 13 - i), u, "#dcff50") : "")).join("");
  });

// draw(w, h): 화면 배경과 저장용 이미지가 같은 그림을 쓰도록 크기를 받아 SVG를 만들어요. 바깥 테두리는 화면(CSS)과 이미지에서 따로 그려요.
export const PAPERS = [
  {
    id: "window", name: "새 창", ink: INK,
    draw: (w, h) =>
      px(0, 0, w, h, "#fff") + px(0, 0, w, 36, "#ff8cc6") + px(0, 36, w, 4, INK) +
      ["#dcff50", "#ffe14a", "#fff"].map((c, i) => px(w - 82 + i * 24, 10, 16, 16, INK) + px(w - 80 + i * 24, 12, 12, 12, c)).join("") +
      px(14, 14, 60, 4, INK) + px(14, 22, 36, 4, INK) + at("heart", w - 56, h - 52, 3),
  },
  {
    id: "checker", name: "체커", ink: INK,
    draw: (w, h) =>
      `<defs><pattern id="c" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#fff"/><path d="M0 0h16v16H0zM16 16h16v16H16z" fill="#b69cff"/></pattern></defs>` +
      `<rect width="${w}" height="${h}" fill="url(#c)"/>` + px(16, 28, w - 32, h - 56, INK) + px(20, 32, w - 40, h - 64, "#fff") + at("star", w - 58, 12, 3),
  },
  {
    id: "hearts", name: "하트", ink: "#7a0b45",
    draw: (w, h) => {
      const cols = Math.ceil(w / 56);
      return px(0, 0, w, h, "#ffd3e8") + repeat(cols * Math.ceil(h / 48), (i) => {
        const row = Math.floor(i / cols);
        return tiny((i % cols) * 56 + (row % 2 ? 36 : 8), row * 48 + 12, 3, "#ffbddb");
      });
    },
  },
  {
    id: "aurora", name: "오로라", ink: "#35206b",
    draw: (w, h) => {
      const bands = ["#ffd0ea", "#f0d4f4", "#e2d8ff", "#d5e4ff", "#c8f1ff"];
      const step = snap(h / bands.length);
      // 색이 바뀌는 곳은 점을 번갈아 찍어 섞어요.
      return `<defs>${bands.map((c, i) => `<pattern id="b${i}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0h4v4H0zM4 4h4v4H4z" fill="${c}"/></pattern>`).join("")}</defs>` +
        bands.map((c, i) => px(0, i * step, w, i === bands.length - 1 ? h - i * step : step, c)).join("") +
        bands.slice(1).map((_, i) => `<rect y="${(i + 1) * step - 16}" width="${w}" height="16" fill="url(#b${i + 1})"/>`).join("") +
        repeat(Math.round((w * h) / 14000), (i) => spark(snap(rnd(i) * w), snap(rnd(i + 300) * h), 2, "#fff"));
    },
  },
  {
    id: "grid", name: "모눈", ink: INK,
    draw: (w, h) =>
      px(0, 0, w, h, "#fff") + repeat(Math.ceil(w / 17), (i) => px(i * 17 + 8, 0, 1, h, "#d3ecfb")) + repeat(Math.ceil(h / 17), (i) => px(0, i * 17 + 8, w, 1, "#d3ecfb")) +
      px(w / 2 - 52, 8, 104, 28, "#dcff50") + repeat(6, (i) => px(w / 2 - 44 + i * 16, 8, 8, 28, "#cbee3c")) + at("heart", 16, h - 52, 3) + at("flower", 62, h - 42, 2),
  },
  {
    id: "night", name: "새벽 감성", ink: "#fff3b8",
    draw: (w, h) =>
      px(0, 0, w, h, "#2b1b63") +
      repeat(Math.round((w * h) / 4500), (i) => px(snap(rnd(i) * w), snap(rnd(i + 500) * h), 2, 2, i % 4 ? "#6a54b8" : "#ff8cc6")) +
      moon(w - 72, 16, 4) + spark(34, 34, 3, "#ff8cc6") + spark(w - 36, h - 34, 3, "#ff8cc6"),
  },
];

export const paperSvg = (id, w, h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${find(PAPERS, id).draw(w, h)}</svg>`;
export const svgUrl = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

export const FONTS = [
  { id: "pixel", name: "픽셀", family: "Galmuri11", size: 16, weight: 400 },
  { id: "basic", name: "또박또박", family: "Pretendard Variable", size: 17, weight: 500 },
  { id: "melody", name: "말랑", family: "Hi Melody", size: 23, weight: 400 },
  { id: "pen", name: "손글씨", family: "Nanum Pen Script", size: 25, weight: 400 },
];

// deco: 앞면 무늬
export const ENVELOPES = [
  { id: "pink", name: "핫핑크", base: "#ff7fbe", deep: "#ff62ac", ink: "#24143f", deco: "dot" },
  { id: "lime", name: "라임", base: "#dcff50", deep: "#bfe62c", ink: "#24143f", deco: "check" },
  { id: "sky", name: "소다", base: "#8fdcff", deep: "#62c6f2", ink: "#12304d", deco: "wave" },
  { id: "white", name: "우유", base: "#ffffff", deep: "#e9e2ff", ink: "#24143f", deco: "check" },
  { id: "lilac", name: "라일락", base: "#b69cff", deep: "#9f80f7", ink: "#24143f", deco: "wave" },
  { id: "night", name: "새벽", base: "#2b1b63", deep: "#3d2a86", ink: "#dcff50", deco: "dot" },
];

export const STICKERS = [
  { id: "heart", name: "하트" },
  { id: "smile", name: "스마일" },
  { id: "star", name: "별" },
  { id: "cherry", name: "체리" },
  { id: "ribbon", name: "리본" },
  { id: "flower", name: "꽃" },
];

export const find = (list, id) => list.find((x) => x.id === id) ?? list[0];

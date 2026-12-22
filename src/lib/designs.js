// 편지지, 글씨체, 봉투, 스티커 목록. 항목을 더하면 고르는 화면에 바로 나타나요.
// id는 DB에 저장되니 바꾸지 않아요(영어 소문자 20자까지). 없앤 id의 편지는 첫 번째 디자인으로 보여요.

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
const HEART = "M0 9C-12 0-11-10-4-10-1-10 0-7 0-6 0-7 1-10 4-10 11-10 12 0 0 9Z";
const SPARK = "M0-12Q2-2 12 0 2 2 0 12-2 2-12 0-2-2 0-12Z";
const at = (d, x, y, s, fill, more = "") => `<path d="${d}" transform="translate(${x} ${y}) scale(${s})" fill="${fill}" ${more}/>`;

// draw(w, h): 화면 배경과 저장용 이미지가 같은 그림을 쓰도록 크기를 받아 SVG를 만들어요.
export const PAPERS = [
  {
    id: "window", name: "새 창", ink: "#24143f",
    draw: (w, h) =>
      `<rect width="${w}" height="${h}" fill="#ff8cc6"/><circle cx="24" cy="21" r="6" fill="#dcff50"/><circle cx="43" cy="21" r="6" fill="#fff"/><circle cx="62" cy="21" r="6" fill="#8fdcff"/>` +
      `<rect x="84" y="13" width="${w - 102}" height="16" rx="8" fill="#fff" opacity=".55"/><rect x="8" y="42" width="${w - 16}" height="${h - 50}" rx="14" fill="#fff"/>` +
      at(HEART, w - 34, h - 34, 1.3, "#ff8cc6"),
  },
  {
    id: "checker", name: "체커", ink: "#24143f",
    draw: (w, h) =>
      `<defs><pattern id="c" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#fff"/><path d="M0 0h14v14H0zM14 14h14v14H14z" fill="#b69cff"/></pattern></defs>` +
      `<rect width="${w}" height="${h}" fill="url(#c)"/><rect x="18" y="28" width="${w - 36}" height="${h - 56}" rx="22" fill="#fff"/>` +
      at(SPARK, w - 34, 34, 1.7, "#dcff50", 'stroke="#24143f" stroke-width="1.2" stroke-linejoin="round"'),
  },
  {
    id: "hearts", name: "하트", ink: "#7a0b45",
    draw: (w, h) =>
      `<rect width="${w}" height="${h}" fill="#ffd3e8"/>` +
      repeat(Math.ceil(w / 52) * Math.ceil(h / 46), (i) => {
        const cols = Math.ceil(w / 52);
        const row = Math.floor(i / cols);
        return at(HEART, (i % cols) * 52 + (row % 2 ? 38 : 12), row * 46 + 20, 0.72, "#ffb6d8");
      }),
  },
  {
    id: "aurora", name: "오로라", ink: "#35206b",
    draw: (w, h) =>
      `<defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#ffd0ea"/><stop offset=".5" stop-color="#e2d8ff"/><stop offset="1" stop-color="#c8f1ff"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/>` +
      repeat(Math.round((w * h) / 9000), (i) => at(SPARK, (rnd(i) * w).toFixed(1), (rnd(i + 300) * h).toFixed(1), (0.3 + rnd(i + 80) * 0.55).toFixed(2), "#fff", 'opacity=".85"')),
  },
  {
    id: "grid", name: "모눈", ink: "#24143f",
    draw: (w, h) =>
      `<rect width="${w}" height="${h}" fill="#fff"/><g stroke="#d9f0ff" stroke-width="1.5">` +
      repeat(Math.ceil(w / 17), (i) => `<path d="M${i * 17 + 8} 0V${h}"/>`) + repeat(Math.ceil(h / 17), (i) => `<path d="M0 ${i * 17 + 8}H${w}"/>`) +
      `</g><path d="M${w / 2 - 54} 8l108 -5v26l-108 5z" fill="#dcff50" opacity=".9"/>` + at(HEART, 32, h - 32, 1.5, "#ff4f9e") + at(HEART, 56, h - 24, 0.9, "#8fdcff"),
  },
  {
    id: "night", name: "새벽 감성", ink: "#fff3b8",
    draw: (w, h) =>
      `<rect width="${w}" height="${h}" fill="#2b1b63"/>` +
      repeat(Math.round((w * h) / 6500), (i) => `<circle cx="${(rnd(i) * w).toFixed(1)}" cy="${(rnd(i + 500) * h).toFixed(1)}" r="${(0.8 + rnd(i + 900)).toFixed(1)}" fill="#fff" opacity=".4"/>`) +
      `<circle cx="${w - 50}" cy="42" r="21" fill="#dcff50"/><circle cx="${w - 60}" cy="35" r="18" fill="#2b1b63"/>` +
      at(SPARK, 34, 36, 1, "#ff8cc6") + at(SPARK, w - 40, h - 34, 1.2, "#ff8cc6"),
  },
];

export const paperSvg = (id, w, h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${find(PAPERS, id).draw(w, h)}</svg>`;
export const svgUrl = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

export const FONTS = [
  { id: "basic", name: "기본", family: "Pretendard Variable", size: 17, weight: 500 },
  { id: "melody", name: "말랑", family: "Hi Melody", size: 23, weight: 400 },
  { id: "pen", name: "손글씨", family: "Nanum Pen Script", size: 25, weight: 400 },
  { id: "pixel", name: "픽셀", family: "Galmuri11", size: 16, weight: 400 },
];

// deco: 앞면 무늬
export const ENVELOPES = [
  { id: "pink", name: "핫핑크", base: "#ff6fb3", deep: "#f04c98", ink: "#ffffff", deco: "dot" },
  { id: "lime", name: "라임", base: "#dcff50", deep: "#bfe62c", ink: "#24143f", deco: "check" },
  { id: "sky", name: "소다", base: "#8fdcff", deep: "#62c6f2", ink: "#12304d", deco: "wave" },
  { id: "white", name: "우유", base: "#ffffff", deep: "#e9e2ff", ink: "#24143f", deco: "check" },
  { id: "lilac", name: "라일락", base: "#a78bfa", deep: "#8a69ec", ink: "#ffffff", deco: "wave" },
  { id: "night", name: "새벽", base: "#2b1b63", deep: "#1d1148", ink: "#dcff50", deco: "dot" },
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

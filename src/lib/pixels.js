// 도트 그림. 글자 한 칸이 점 하나이고, 색은 colors에서 찾아요(없는 글자는 투명).
export const INK = "#24143f";
const HOT = "#f0338a";
const HOT_D = "#b81766";
const YELLOW = "#ffe14a";

export const SPRITES = {
  heart: {
    colors: { k: INK, h: HOT, w: "#fff", d: HOT_D },
    rows: ["..kkk...kkk..", ".khhhk.khhhk.", "khwwhhkhhhhhk", "khwhhhhhhhhhk", "khhhhhhhhhhhk", "khhhhhhhhhhdk", ".khhhhhhhhdk.", "..khhhhhhdk..", "...khhhhdk...", "....khhdk....", ".....kdk.....", "......k......"],
  },
  smile: {
    colors: { k: INK, y: YELLOW, p: "#ff8cc6", w: "#fff" },
    rows: ["....kkkkk....", "..kkyyyyykk..", ".kywyyyyyyyk.", ".kwyyyyyyyyk.", "kyyykyyykyyyk", "kyyykyyykyyyk", "kyyyyyyyyyyyk", "kypyyyyyyypyk", "kyykyyyyykyyk", ".kyykkkkkyyk.", ".kyyyyyyyyyk.", "..kkyyyyykk..", "....kkkkk...."],
  },
  star: {
    colors: { k: INK, y: "#dcff50", p: "#ff8cc6" },
    rows: ["......k......", ".....kyk.....", ".....kyk.....", "....kyyyk....", "kkkkkyyykkkkk", "kyyyyyyyyyyyk", ".kyyyyyyyyyk.", "..kykyyykyk..", "..kpyykyypk..", ".kyyyyyyyyyk.", ".kyyykkkyyyk.", "kyykk...kkyyk", "kkk.......kkk"],
  },
  cherry: {
    colors: { k: INK, h: HOT, w: "#fff", d: HOT_D, g: "#4fc46a" },
    rows: ["......kkk...", ".....kggk...", "....kgkk....", "...kgkgk....", "..kgk.kgk...", ".kkk...kkk..", "khhhk.khhhk.", "khwhhkhwhhhk", "khhhhkhhhhhk", "khhhdkhhhhdk", ".kkkk.kkkkk."],
  },
  ribbon: {
    colors: { k: INK, p: "#ff8cc6", w: "#fff", d: "#e85fa4", h: HOT },
    rows: [".kkk.....kkk.", "kpppkk.kkpppk", "kpwpppkpppwpk", "kppppkhkppppk", "kppdkhhhkdppk", "kppppkhkppppk", "kpppkkkkkpppk", ".kkkppkppkkk.", "...kppkppk...", "..kppk.kppk..", "..kkk...kkk.."],
  },
  flower: {
    colors: { k: INK, b: "#8fdcff", y: YELLOW },
    rows: ["....kkkkk....", "...kbbbbbk...", ".kkkbbbbbkkk.", "kbbbkbbbkbbbk", "kbbbbkkkbbbbk", "kbbbkyyykbbbk", ".kkkkyyykkkk.", "kbbbkyyykbbbk", "kbbbbkkkbbbbk", "kbbbkbbbkbbbk", ".kkkbbbbbkkk.", "...kbbbbbk...", "....kkkkk...."],
  },
};

// 색마다 path 하나로 모아요. 같은 색이 이어지면 한 줄로 그려요.
export function spritePaths(id) {
  const { rows, colors } = SPRITES[id] ?? SPRITES.heart;
  const d = {};
  rows.forEach((row, y) => {
    for (const m of row.matchAll(/([^.])\1*/g)) {
      const fill = colors[m[1]];
      d[fill] = `${d[fill] ?? ""}M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`;
    }
  });
  return Object.entries(d).map(([fill, path]) => ({ fill, d: path }));
}
export const spriteSize = (id) => {
  const { rows } = SPRITES[id] ?? SPRITES.heart;
  return { w: rows[0].length, h: rows.length };
};

// 아래로 뾰족한 계단 모양 삼각형(봉투 덮개). 위쪽 폭이 w, 높이가 h이고 u는 점 크기예요.
export function stairs(w, h, u = 4) {
  const n = Math.round(h / u);
  const inset = (i) => Math.round(((i / n) * (w / 2 - u)) / u) * u;
  let left = "";
  let right = "";
  for (let i = 0; i < n; i++) {
    right += `H${w - inset(i)}V${(i + 1) * u}`;
    left = `V${i * u}${i ? `H${inset(i - 1)}` : ""}${left}`;
  }
  return `M0 0${right}H${inset(n - 1)}${left}Z`;
}

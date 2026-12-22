// 흰 테두리가 있는 스티커. base는 바깥 모양(흰 테두리의 기준), art는 그 위의 그림이에요.
const petals = Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3;
  return `M${32 + Math.cos(a) * 14} ${32 + Math.sin(a) * 14}m-11 0a11 11 0 1 0 22 0a11 11 0 1 0-22 0`;
}).join("");

const ART = {
  heart: {
    base: "M32 56C8 40 5 27 9 18c4-10 17-12 23-1 6-11 19-9 23 1 4 9 1 22-23 38z", fill: "#ff3f94",
    art: <path d="M17 23c1-5 4-7 8-7" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />,
  },
  smile: {
    base: "M32 7a25 25 0 1 0 0 50a25 25 0 1 0 0-50z", fill: "#ffe243",
    art: <><ellipse cx="24" cy="27" rx="3" ry="5" fill="#24143f" /><ellipse cx="40" cy="27" rx="3" ry="5" fill="#24143f" /><path d="M19 37q13 15 26 0" stroke="#24143f" strokeWidth="3.4" strokeLinecap="round" fill="none" /></>,
  },
  star: {
    base: "M32 6l8 16 17 3-12 13 2 18-15-8-15 8 2-18L7 25l17-3z", fill: "#dcff50",
    art: <><circle cx="26" cy="32" r="2.4" fill="#24143f" /><circle cx="38" cy="32" r="2.4" fill="#24143f" /><path d="M29 37q3 3 6 0" stroke="#24143f" strokeWidth="2.4" strokeLinecap="round" fill="none" /><circle cx="21" cy="37" r="2.6" fill="#ff8cc6" /><circle cx="43" cy="37" r="2.6" fill="#ff8cc6" /></>,
  },
  cherry: {
    base: "M10 44a11 11 0 1 0 22 0a11 11 0 1 0-22 0zM33 40a11 11 0 1 0 22 0a11 11 0 1 0-22 0z", fill: "#f0285f",
    art: <><path d="M21 34Q24 18 39 10 38 22 44 30" stroke="#3d9142" strokeWidth="3.4" strokeLinecap="round" fill="none" /><path d="M39 10q12-6 17 4-11 7-17-4z" fill="#5fbf54" /><path d="M16 41q1-4 4-4M39 37q1-4 4-4" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" fill="none" /></>,
  },
  ribbon: {
    base: "M32 26C24 10 6 10 6 20v16c0 10 14 8 22 0l-9 19 8 1 5-13 5 13 8-1-9-19c8 8 22 10 22 0V20C58 10 40 10 32 26z", fill: "#ff8cc6",
    art: <><path d="M12 24q7 1 13 6M52 24q-7 1-13 6" stroke="#e0408d" strokeWidth="2.6" strokeLinecap="round" fill="none" /><rect x="26" y="24" width="12" height="14" rx="5" fill="#ff4f9e" /></>,
  },
  flower: {
    base: petals, fill: "#8fdcff",
    art: <><circle cx="32" cy="32" r="10" fill="#ffe243" /><circle cx="29" cy="31" r="1.5" fill="#24143f" /><circle cx="35" cy="31" r="1.5" fill="#24143f" /><path d="M30 35q2 2 4 0" stroke="#24143f" strokeWidth="1.6" strokeLinecap="round" fill="none" /></>,
  },
};

// SVG 안에 넣는 스티커 (64×64)
export function StickerArt({ id }) {
  const s = ART[id] ?? ART.heart;
  return (
    <g strokeLinejoin="round">
      <path d={s.base} transform="translate(0 2.5)" fill="#24143f" stroke="#24143f" strokeWidth="8" opacity=".16" />
      <path d={s.base} fill="#fff" stroke="#fff" strokeWidth="8" />
      {id === "cherry" && <path d="M21 34Q24 18 39 10 38 22 44 30M39 10q12-6 17 4-11 7-17-4z" fill="#fff" stroke="#fff" strokeWidth="10" strokeLinecap="round" />}
      <path d={s.base} fill={s.fill} />
      {s.art}
    </g>
  );
}

export default function Sticker({ id, className = "", style }) {
  return <svg className={`sticker ${className}`} style={style} viewBox="-2 -2 68 70" aria-hidden="true"><StickerArt id={id} /></svg>;
}

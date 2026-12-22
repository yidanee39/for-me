import { spritePaths, spriteSize } from "../lib/pixels.js";

// SVG 안에 넣는 스티커. 점 하나가 1칸이고 가운데가 (0, 0)이에요.
export function StickerArt({ id }) {
  const { w, h } = spriteSize(id);
  return <g transform={`translate(${-w / 2} ${-h / 2})`} shapeRendering="crispEdges">{spritePaths(id).map((p) => <path key={p.fill} fill={p.fill} d={p.d} />)}</g>;
}

export default function Sticker({ id, className = "", style }) {
  return <svg className={`sticker ${className}`} style={style} viewBox="-6.5 -6.5 13 13" aria-hidden="true"><StickerArt id={id} /></svg>;
}

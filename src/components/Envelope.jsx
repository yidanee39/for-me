import { useId } from "react";
import { dotted, monthName } from "../lib/dates.js";
import { ENVELOPES, find } from "../lib/designs.js";
import { INK, stairs } from "../lib/pixels.js";
import Sticker, { StickerArt } from "./Sticker.jsx";

const FONT = { fontFamily: "Galmuri11, monospace", fontWeight: 700 };
const FLAP = stairs(352, 124);
// 네 귀퉁이가 한 칸씩 파인 도트 테두리
const FRAME = "M4 0H356V4H360V228H356V232H4V228H0V4H4Z";

// 덮개 무늬
function Deco({ id, kind, color }) {
  const d = { dot: "M4 4h4v4H4zM12 12h4v4h-4z", check: "M0 0h8v8H0zM8 8h8v8H8z", wave: "M0 8h4v4H0zM4 4h4v4H4zM8 8h4v4H8zM12 12h4v4h-4z" }[kind];
  return <pattern id={id} width="16" height="16" patternUnits="userSpaceOnUse"><path fill={color} d={d} /></pattern>;
}

// 봉투. stamped면 스티커가 붙는 움직임을 보여 줘요.
export function EnvelopeFront({ envelope, sticker, createdAt, openAt, stamped = false }) {
  const e = find(ENVELOPES, envelope);
  const id = useId().replace(/[^a-z0-9]/gi, "");
  return (
    <svg className="envelope" viewBox="0 0 360 232" shapeRendering="crispEdges" role="img" aria-label={`${monthName(openAt)}의 나에게 보내는 봉투, ${dotted(openAt)}에 열려요`}>
      <defs><Deco id={id} kind={e.deco} color={e.deep} /></defs>
      <path d={FRAME} fill={INK} />
      <path d="M4 4h352v224H4z" fill={e.base} />
      <path d="M4 220h352v8H4z" fill={e.deep} />
      <g transform="translate(4 4)">
        <path d={FLAP} transform="translate(0 4)" fill={INK} />
        <path d={FLAP} fill={e.base} />
        <path d={FLAP} fill={`url(#${id})`} />
      </g>
      <g transform="translate(180 112) scale(6)"><g className={stamped ? "stamping" : undefined}><StickerArt id={sticker} /></g></g>
      <g fill={e.ink} style={FONT}>
        <text x="20" y="168" fontSize="15">From. {monthName(createdAt)}의 나</text>
        <text x="20" y="206" fontSize="30">{monthName(openAt)}의 나</text>
      </g>
      <path d="M238 180h104v32H238z" fill={INK} />
      <text x="290" y="201" textAnchor="middle" fontSize="14" fill="#fff" style={FONT}>{dotted(openAt)}</text>
    </svg>
  );
}

// 여는 화면의 봉투. open이 되면 스티커가 떨어지고 덮개가 열리며 편지가 올라와요.
export function EnvelopeBack({ envelope, sticker, open }) {
  const e = find(ENVELOPES, envelope);
  return (
    <div className={open ? "back is-open" : "back"} style={{ "--deep": e.deep }} aria-hidden="true">
      <div className="back-inside" />
      <div className="back-letter"><i /><i /><i /></div>
      <svg className="back-pocket" viewBox="0 0 360 232" preserveAspectRatio="none" shapeRendering="crispEdges">
        <path fillRule="evenodd" d={`M0 0H360V232H0Z${stairs(360, 128)}`} fill={INK} />
        <path fillRule="evenodd" d={`M4 0H356V228H4ZM0 0${stairs(360, 132).slice(4)}`} fill={e.base} />
        <path d="M4 220h352v8H4z" fill={e.deep} />
      </svg>
      <div className="back-flap"><svg viewBox="0 0 360 146" preserveAspectRatio="none" shapeRendering="crispEdges"><path d={stairs(360, 144)} fill={INK} /><path d={stairs(344, 132)} transform="translate(8 4)" fill={e.deep} /></svg></div>
      <Sticker id={sticker} className="back-seal" />
      <div className="burst">{["heart", "star", "flower", "smile", "ribbon", "cherry"].map((s, i) => <Sticker key={s} id={s} style={{ "--i": i }} />)}</div>
    </div>
  );
}

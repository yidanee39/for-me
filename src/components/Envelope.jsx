import { useId } from "react";
import { dotted, monthName } from "../lib/dates.js";
import { ENVELOPES, find } from "../lib/designs.js";
import Sticker, { StickerArt } from "./Sticker.jsx";

// 앞면 아래쪽 띠 무늬
function Deco({ id, kind, color }) {
  if (kind === "dot") return <pattern id={id} width="22" height="22" patternUnits="userSpaceOnUse"><g fill={color}><circle cx="6" cy="6" r="3.4" /><circle cx="17" cy="17" r="3.4" /></g></pattern>;
  if (kind === "check") return <pattern id={id} width="22" height="22" patternUnits="userSpaceOnUse"><path fill={color} d="M0 0h11v11H0zM11 11h11v11H11z" /></pattern>;
  return <pattern id={id} width="28" height="15" patternUnits="userSpaceOnUse"><path fill="none" stroke={color} strokeWidth="4.5" d="M-7 11q7-8 14 0t14 0 14 0" /></pattern>;
}

// 봉투 앞면. stamped면 스티커가 붙는 움직임을 보여 줘요.
export function EnvelopeFront({ envelope, sticker, createdAt, openAt, stamped = false }) {
  const e = find(ENVELOPES, envelope);
  const id = useId().replace(/[^a-z0-9]/gi, "");
  return (
    <svg className="envelope" viewBox="0 0 360 232" role="img" aria-label={`${monthName(openAt)}의 나에게 보내는 봉투, ${dotted(openAt)}에 열려요`}>
      <defs>
        <Deco id={id} kind={e.deco} color={e.deep} />
        <clipPath id={`${id}c`}><rect width="360" height="232" rx="30" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width="360" height="232" fill={e.base} />
        <rect y="188" width="360" height="44" fill={`url(#${id})`} />
      </g>
      <g fill={e.ink} fontFamily="'Bagel Fat One', sans-serif">
        <text x="26" y="52" fontSize="19">From. {monthName(createdAt)}의 나</text>
        <text x="26" y="124" fontSize="22">To.</text>
        <text x="25" y="166" fontSize="43">{monthName(openAt)}의 나</text>
      </g>
      <g transform="translate(252 16) rotate(10 42 42) scale(1.32)"><g className={stamped ? "stamping" : undefined}><StickerArt id={sticker} /></g></g>
      <g transform="translate(232 133)">
        <rect width="106" height="32" rx="16" fill="#24143f" />
        <text x="53" y="21" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" fontFamily="'Pretendard Variable', sans-serif">{dotted(openAt)}</text>
      </g>
    </svg>
  );
}

// 봉투 뒷면. open이 되면 스티커가 떨어지고 덮개가 열리며 편지가 올라와요.
export function EnvelopeBack({ envelope, sticker, open }) {
  const e = find(ENVELOPES, envelope);
  return (
    <div className={open ? "back is-open" : "back"} style={{ "--base": e.base, "--deep": e.deep }} aria-hidden="true">
      <div className="back-inside" />
      <div className="back-letter"><i /><i /><i /></div>
      <svg className="back-pocket" viewBox="0 0 360 232" preserveAspectRatio="none">
        <path d="M0 22Q0 8 14 18L162 126Q180 139 198 126L346 18Q360 8 360 22V202Q360 232 330 232H30Q0 232 0 202Z" fill={e.base} />
      </svg>
      <div className="back-flap"><svg viewBox="0 0 360 146" preserveAspectRatio="none"><path d="M30 0H330Q360 0 350 20L202 136Q180 152 158 136L10 20Q0 0 30 0Z" fill={e.deep} /></svg></div>
      <Sticker id={sticker} className="back-seal" />
      <div className="burst">{["heart", "star", "flower", "smile", "ribbon", "cherry"].map((s, i) => <Sticker key={s} id={s} style={{ "--i": i }} />)}</div>
    </div>
  );
}

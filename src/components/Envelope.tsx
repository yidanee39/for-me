import type { CSSProperties } from 'react'
import { ENVELOPES, find, STAMPS } from '../lib/designs'
import { dotted } from '../lib/dates'

export function StampArt({ id }: { id: string }) {
  switch (id) {
    case 'boat':
      return <><path d="M0 40q8-5 16 0t16 0 16 0v16H0z" fill="#1d3fd1" /><path d="M11 34h26l-5 8H16z" fill="#e5372c" /><path d="M23 31V11L12 31zM26 31V15l10 16z" fill="#fff" /></>
    case 'moon':
      return <><circle cx="24" cy="26" r="13" fill="#ffd24a" /><circle cx="30" cy="22" r="11" fill="#2b3a8f" /><circle cx="36" cy="38" r="1.6" fill="#fff" /><circle cx="37" cy="14" r="1.6" fill="#fff" /><circle cx="10" cy="11" r="1.6" fill="#fff" /></>
    case 'tree':
      return <><path d="M0 46q24-9 48 0v10H0z" fill="#5d9e3b" /><path d="M22 28h4v18h-4z" fill="#7a4b22" /><circle cx="24" cy="21" r="12" fill="#2f7a34" /><circle cx="20" cy="18" r="2" fill="#e5372c" /><circle cx="29" cy="23" r="2" fill="#e5372c" /></>
    case 'house':
      return <><path d="M0 46h48v10H0z" fill="#5d9e3b" /><path d="M11 26h26v20H11z" fill="#fff" /><path d="M7 28l17-15 17 15z" fill="#e5372c" /><path d="M21 34h7v12h-7z" fill="#1d3fd1" /></>
    default:
      return <><circle cx="24" cy="26" r="9" fill="#e5372c" />{Array.from({ length: 10 }, (_, i) => <path key={i} d="M24 13V7" stroke="#e5372c" strokeWidth="3" strokeLinecap="round" transform={`rotate(${i * 36} 24 26)`} />)}</>
  }
}

export function Stamp({ id }: { id: string }) {
  const s = find(STAMPS, id)
  return (
    <>
      <rect x="-6" y="-5" width="61" height="69" rx="2" fill="#17235c" opacity=".16" />
      <rect x="-4" y="-4" width="56" height="64" fill="#fff" stroke="#fff" strokeWidth="4" strokeDasharray="4 4" strokeLinecap="round" />
      <rect width="48" height="56" fill={s.bg} />
      <StampArt id={s.id} />
    </>
  )
}

interface FrontProps {
  envelope: string
  stamp: string
  createdAt: string | Date
  openAt: string | Date
  postmark?: boolean
  animate?: boolean
}

/** 봉투 앞면 */
export function EnvelopeFront({ envelope, stamp, createdAt, openAt, postmark = true, animate }: FrontProps) {
  const e = find(ENVELOPES, envelope)
  const year = new Date(openAt).getFullYear()
  const markInk = e.id === 'navy' || e.id === 'red' ? '#fff' : '#17235c'
  return (
    <svg className="envelope" viewBox="0 0 360 226" role="img" aria-label={`${year}년의 나에게 보내는 봉투`}>
      <defs>
        <pattern id="airmail-edge" width="44" height="226" patternUnits="userSpaceOnUse" patternTransform="skewX(-28)">
          <rect width="44" height="226" fill="#fff" /><rect width="13" height="226" fill="#e5372c" /><rect x="22" width="13" height="226" fill="#1d3fd1" />
        </pattern>
      </defs>
      <rect width="360" height="226" rx="5" fill={e.edge ? 'url(#airmail-edge)' : e.base} />
      {e.edge && <rect x="10" y="10" width="340" height="206" fill={e.base} />}
      <g fill={e.ink} fontFamily="'IBM Plex Sans KR', sans-serif" fontSize="12.5">
        <text x="28" y="42">보내는 사람</text>
        <text x="28" y="63" fontSize="16" fontWeight="600">{new Date(createdAt).getFullYear()}년의 나</text>
        <text x="332" y="150" textAnchor="end">받는 사람</text>
        <text x="332" y="184" textAnchor="end" fontSize="27" fontWeight="700" fontFamily="Hahmlet, serif">{year}년의 나에게</text>
      </g>
      <g transform="translate(282 30)"><Stamp id={stamp} /></g>
      {postmark && (
        <g className={animate ? 'postmark stamping' : 'postmark'} fill="none" stroke={markInk} strokeWidth="1.8">
          <circle cx="248" cy="70" r="33" /><circle cx="248" cy="70" r="27.5" strokeWidth="1" />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M282 ${58 + i * 9}q9-6 18 0t18 0 18 0`} />)}
          <g fill={markInk} stroke="none" textAnchor="middle" fontFamily="'IBM Plex Sans KR', sans-serif" fontWeight="600">
            <text x="248" y="61" fontSize="9">미래 우체국</text>
            <text x="248" y="75" fontSize="9.5">{dotted(openAt)}</text>
            <text x="248" y="88" fontSize="9">배달</text>
          </g>
        </g>
      )}
    </svg>
  )
}

/** 봉투 뒷면. open이 되면 덮개가 열리고 편지가 올라옵니다. */
export function EnvelopeBack({ envelope, open }: { envelope: string; open: boolean }) {
  const e = find(ENVELOPES, envelope)
  return (
    <div className={open ? 'back is-open' : 'back'} style={{ '--base': e.base, '--flap': e.flap, '--seal': e.seal } as CSSProperties} aria-hidden="true">
      <div className="back-inside" />
      <div className="back-letter"><i /><i /><i /></div>
      <svg className="back-pocket" viewBox="0 0 360 226" preserveAspectRatio="none">
        <path d="M0 0L180 128 360 0V226H0Z" fill={e.base} />
        <path d="M0 226L158 106M360 226L202 106" stroke={e.flap} strokeWidth="2" />
      </svg>
      <div className="back-flap"><svg viewBox="0 0 360 140" preserveAspectRatio="none"><path d="M0 0H360L190 134Q180 141 170 134Z" fill={e.flap} /></svg></div>
      <div className="back-seal"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill={e.seal} /><circle cx="32" cy="32" r="21" fill="none" stroke={e.flap} strokeWidth="2" /><path d="M20 26h24v15H20zM20 27l12 9 12-9" fill="none" stroke={e.flap} strokeWidth="2.4" /></svg></div>
    </div>
  )
}

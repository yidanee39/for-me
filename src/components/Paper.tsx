import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { find, FONTS, LINE, PAD_BOTTOM, PAD_TOP, PAD_X, PAPERS, paperSvg, svgUrl } from '../lib/designs'

/** 내용 길이에 맞춰 늘어나는 편지지 */
export function Paper({ paper, font, children }: { paper: string; font: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 400, h: 500 })
  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => setSize({ w: el.offsetWidth, h: el.offsetHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const f = find(FONTS, font)
  return (
    <div
      ref={ref}
      className="paper"
      style={{
        backgroundImage: `url("${svgUrl(paperSvg(paper, size.w, size.h))}")`,
        color: find(PAPERS, paper).ink,
        padding: `${PAD_TOP}px ${PAD_X}px ${PAD_BOTTOM}px`,
        font: `${f.size}px/${LINE}px "${f.family}", "Apple SD Gothic Neo", sans-serif`,
      }}
    >
      {children}
    </div>
  )
}

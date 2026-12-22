import { useLayoutEffect, useRef, useState } from "react";
import { FONTS, LINE, PAD_BOTTOM, PAD_TOP, PAD_X, PAPERS, find, paperSvg, svgUrl } from "../lib/designs.js";

// 내용 길이에 맞춰 늘어나는 편지지
export default function Paper({ paper, font, children }) {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 400, h: 500 });
  useLayoutEffect(() => {
    const el = ref.current;
    const measure = () => setSize({ w: el.offsetWidth, h: el.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const f = find(FONTS, font);
  return (
    <div
      ref={ref}
      className="paper"
      style={{
        backgroundImage: `url("${svgUrl(paperSvg(paper, size.w, size.h))}")`,
        color: find(PAPERS, paper).ink,
        padding: `${PAD_TOP}px ${PAD_X}px ${PAD_BOTTOM}px`,
        font: `${f.weight} ${f.size}px/${LINE}px "${f.family}", "Apple SD Gothic Neo", sans-serif`,
      }}
    >
      {children}
    </div>
  );
}

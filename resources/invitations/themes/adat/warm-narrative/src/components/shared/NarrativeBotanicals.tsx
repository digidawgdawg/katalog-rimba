import type { CSSProperties } from "react";

const LOCAL = process.env.NEXT_PUBLIC_RENDERER_BASE ?? "";

/** Local translucent sakura at the page edges; the center stays clear for copy. */
export default function NarrativeBotanicals({ end = false, startOrder = 0 }: { end?: boolean; startOrder?: number }) {
  const timing = (order: number): CSSProperties => ({ ["--warm-delay" as string]: `${order * 70}ms` });
  return <div aria-hidden="true">
    <div className="warm-botanical warm-botanical-left" data-warm-layer={startOrder} data-warm-reveal="ornament-left" style={timing(startOrder)}><span className="warm-botanical-breeze" data-warm-ambient="true"><img src={`${LOCAL}/images/motion/sakura-branch.svg`} alt="" loading="lazy" decoding="async" /></span></div>
    <div className="warm-botanical warm-botanical-right" data-warm-layer={startOrder + 1} data-warm-reveal="ornament-right" style={{ ...timing(startOrder + 1), ...(end ? { bottom: "8svh" } : {}) }}><span className="warm-botanical-breeze" data-warm-ambient="true"><img src={`${LOCAL}/images/motion/sakura-branch.svg`} alt="" loading="lazy" decoding="async" style={{ transform: "scaleX(-1)" }} /></span></div>
    {!end && <div className="warm-seam-botanical" data-warm-layer={startOrder + 2} data-warm-reveal="rise" style={timing(startOrder + 2)}><img src={`${LOCAL}/images/motion/sakura-seam.svg`} alt="" loading="lazy" decoding="async" /></div>}
  </div>;
}

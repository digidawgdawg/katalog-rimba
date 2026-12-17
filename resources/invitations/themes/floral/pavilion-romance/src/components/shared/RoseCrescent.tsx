import type { CSSProperties } from "react";
import { hideBrokenImage } from "@/lib/image-fallback";

/**
 * Rose crescent cradling the couple's names and portrait. Rendered from the
 * theme's own painted rose set, so it shares their watercolour hand. It stays
 * still: a cradle that slides or swings in reads as falling, not blooming.
 */
export default function RoseCrescent({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <img
      className={`pavilion-rose-crescent ${className}`}
      src={`${process.env.NEXT_PUBLIC_RENDERER_BASE ?? ""}/images/painted/rose-crescent.webp`}
      alt=""
      aria-hidden="true"
      width="1600"
      height="594"
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={hideBrokenImage}
      style={style}
    />
  );
}

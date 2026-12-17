import type { CSSProperties } from "react";
import { themeAsset } from "@/lib/assets";
import { hideBrokenImage } from "@/lib/image-fallback";

/**
 * One painted watercolour piece from the Pavilion rose-garden set (ivory,
 * dusty rose, burgundy, sage). Section framing uses these whole paintings
 * rather than fans of single stems: the stems read as a repeated picket row
 * and their blue/lavender blooms sat outside this theme's palette.
 */
export default function PaintedBotanical({ file, className = "", style, sway = 0 }: {
  file: string;
  className?: string;
  style?: CSSProperties;
  /** Index used to desynchronise the breeze between neighbouring pieces. */
  sway?: number;
}) {
  return (
    <span className={`pavilion-painted ${className}`} aria-hidden="true" style={style}>
      <img
        className="pavilion-painted-art"
        src={themeAsset(file)}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={hideBrokenImage}
        style={{ "--stem-duration": `${12 + sway * 1.9}s`, "--stem-phase": `${-sway * 2.7}s` } as CSSProperties}
      />
    </span>
  );
}

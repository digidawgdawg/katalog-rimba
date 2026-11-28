"use client";

import type { CSSProperties } from "react";
import { asset } from "@/lib/assets";
import { hideBrokenImage } from "@/lib/image-fallback";

const FLOWERS = ["delphinium", "cosmos", "sweetpea", "ranunculus"] as const;

/** Each stem owns its breeze; its wrapper owns the once-only scene entrance. */
export default function BloomStems({ arrangement = "corner", corner, style, className = "" }: {
  arrangement?: "corner" | "crown" | "meadow";
  corner?: "tl" | "tr" | "bl" | "br";
  style?: CSSProperties;
  className?: string;
}) {
  return <div aria-hidden="true" className={`sb-bloom-stems sb-bloom-${arrangement} ${className}`} style={style}>
    <div className="sb-bloom-depth" data-scene-parallax={arrangement === "crown" ? "arch" : "corner"}>
    <div className="sb-bloom-entrance" data-scene-decor={arrangement === "crown" ? "arch" : corner ?? "bottom"}>
      {FLOWERS.map(flower => <span key={flower} className={`sb-stem sb-stem-${flower}`}>
        <img src={asset(`refresh/soft-${flower}-v2.webp`)} width="540" height="810" alt="" loading="lazy" decoding="async" draggable={false} onError={hideBrokenImage} className="ambient-anim" />
      </span>)}
    </div>
    </div>
  </div>;
}

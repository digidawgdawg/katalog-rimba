import type { CSSProperties } from "react";
import { asset } from "../lib/presentation.mjs";

const stems = ["fern", "orchid", "magnolia", "calla", "hellebore"];

export default function BotanicalSpray({ variant = "corner", className = "", compact = false }: { variant?: "canopy" | "corner"; className?: string; compact?: boolean }) {
  return <span className={`eb-botanical eb-botanical-${variant} ${className}`} aria-hidden="true">
    {(compact ? stems.slice(0, 3) : stems).map((stem, index) => <span className={`eb-stem-slot eb-stem-${stem}`} key={stem} data-emerald-stem={stem}>
      <img src={asset(`images/refresh-v2/${stem}.webp`)} width={440} height={660} alt="" loading="lazy" decoding="async" style={{ "--eb-stem-duration": `${12 + index * 2}s`, "--eb-stem-phase": `${index * -2.3}s` } as CSSProperties} />
    </span>)}
  </span>;
}

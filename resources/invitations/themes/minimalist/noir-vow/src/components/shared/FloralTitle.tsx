"use client";
import type { CSSProperties, ReactNode } from "react";

/** Shared title API retained for the existing sections; Noir uses plain editorial type. */
export default function FloralTitle({ children, as: Tag = "h2", style }: {
  children: ReactNode; as?: "h2" | "p"; serif?: boolean; size?: string; glow?: boolean; flowerSize?: string; style?: CSSProperties;
}) {
  return <Tag className="noir-title" style={style}>{children}</Tag>;
}

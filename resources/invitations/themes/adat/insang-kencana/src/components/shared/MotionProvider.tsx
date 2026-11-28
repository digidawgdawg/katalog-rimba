"use client";
import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

export default function MotionProvider({children, animation}: {children: ReactNode; animation?: boolean | null}) {
  return <MotionConfig reducedMotion={animation === true ? "never" : animation === false ? "always" : "user"}>{children}</MotionConfig>;
}

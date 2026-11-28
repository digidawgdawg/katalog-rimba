"use client";
import { useDecorationsAllowed } from "../../../../../../_shared/lib/useDecorationsAllowed";
import { createContext, useContext, type ReactNode } from "react";
import { MotionConfig, useReducedMotion } from "framer-motion";

const ReducedMotionContext = createContext(false);
export function useThemeReducedMotion(): boolean { const reduced=useContext(ReducedMotionContext);const decorations=useDecorationsAllowed();return reduced||!decorations; }
export default function MotionProvider({children, animation}: {children: ReactNode; animation?: boolean | null}) {
  const deviceReduced = useReducedMotion();
  const reduced = animation === false || (animation !== true && Boolean(deviceReduced));
  return <ReducedMotionContext.Provider value={reduced}><MotionConfig reducedMotion={animation === true ? "never" : animation === false ? "always" : "user"}>{children}</MotionConfig></ReducedMotionContext.Provider>;
}

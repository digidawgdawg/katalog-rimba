import {useEffect, useRef, useState} from "react";
import {installMelayuMotion, motionLevel, type MotionChoice} from "./motion-controller";

export function useMelayuMotion({mode, allowed, rich, sectionKey}: {mode: string; allowed: boolean; rich: boolean; sectionKey: string}) {
  const root = useRef<HTMLElement>(null);
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [choice, setChoice] = useState<MotionChoice>(null);
  const level = motionLevel(mode, allowed, reduced, choice);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => { setReduced(media.matches); setChoice(null); };
    update(); media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => { if (!allowed || mode !== "catalog") setChoice(null); }, [allowed, mode]);
  useEffect(() => {
    if (!root.current) return;
    return installMelayuMotion(root.current, {level, rich});
  }, [level, rich, sectionKey]);
  return {root, level, canToggle: mode === "catalog" && allowed, toggle: () => setChoice(level === "full" ? "reduced" : "full")};
}

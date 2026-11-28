"use client";

import { LazyMotion, MotionConfig, domAnimation, useReducedMotion } from "framer-motion";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { motionPreference } from "@/lib/motion-preference";

const InvitationAnimations = createContext(true);

export function useInvitationAnimations() {
  return useContext(InvitationAnimations);
}

/**
 * LazyMotion memuat hanya fitur animasi DOM (~17 KB) alih-alih runtime
 * framer-motion penuh (~34 KB+). Seluruh komponen memakai `m` (di-alias
 * sebagai `motion` di tiap file) yang mengambil fiturnya dari provider ini —
 * pastikan semua elemen motion dirender di dalam wrapper ini, karena `m`
 * tidak beranimasi tanpa konteks LazyMotion.
 */
export default function MotionProvider({ children, animation = null }: { children: ReactNode; animation?: boolean | null }) {
  const reduced = useReducedMotion();
  const preference = motionPreference(animation, reduced);

  useEffect(() => {
    const root = document.documentElement;
    const previous = root.getAttribute("data-invitation-motion");
    root.setAttribute("data-invitation-motion", preference.attribute);
    return () => {
      if (previous === null) root.removeAttribute("data-invitation-motion");
      else root.setAttribute("data-invitation-motion", previous);
    };
  }, [preference.attribute]);

  return (
    <MotionConfig reducedMotion={preference.mode}>
      <InvitationAnimations.Provider value={preference.enabled}>
        <LazyMotion features={domAnimation}>{children}</LazyMotion>
      </InvitationAnimations.Provider>
    </MotionConfig>
  );
}

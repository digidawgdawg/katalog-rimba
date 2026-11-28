"use client";

import { useContext } from "react";
import { MotionConfigContext, useReducedMotion } from "framer-motion";
import { useDecorationsAllowed } from "./useDecorationsAllowed";

export function useInvitationReducedMotion(): boolean {
  const { reducedMotion } = useContext(MotionConfigContext);
  const devicePreference = useReducedMotion();
  return reducedMotion === "never" ? false : reducedMotion === "always" ? true : Boolean(devicePreference);
}

export function useDecorativeReducedMotion(): boolean {
  const reduced = useInvitationReducedMotion();
  const allowed = useDecorationsAllowed();
  return reduced || !allowed;
}

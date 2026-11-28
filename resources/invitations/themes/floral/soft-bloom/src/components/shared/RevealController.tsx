"use client";

import { useEffect, useRef } from "react";
import { useInvitationReducedMotion } from "../../../../../../_shared/lib/useInvitationReducedMotion";
import { installSceneMotion } from "@/lib/scene-motion-runtime";

export default function RevealController({ initiallyOpen = true, sceneKey = "" }: { initiallyOpen?: boolean; sceneKey?: string }) {
  const reduce = useInvitationReducedMotion();
  const seen = useRef(new WeakSet<Element>());
  useEffect(() => installSceneMotion({ reduce, initiallyOpen, seen: seen.current }), [reduce, initiallyOpen, sceneKey]);
  return null;
}

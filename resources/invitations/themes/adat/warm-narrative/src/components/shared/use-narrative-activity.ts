"use client";

import { useEffect, useState } from "react";

/** Freeze scroll work while the opening owns the screen or the tab is hidden. */
export function useNarrativeActivity(): boolean {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const update = () => setActive(!document.hidden && document.documentElement.getAttribute("data-rimba-opening") !== "closed");
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-rimba-opening"] });
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return active;
}

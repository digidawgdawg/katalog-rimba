"use client";

import { useEffect, useState } from "react";

/** The trusted renderer configuration controls decoration rights independently of entrances. */
export function useDecorationsAllowed(): boolean {
  const read = () => typeof document === "undefined" || document.documentElement.dataset.rimbaDecorations !== "off";
  const [allowed, setAllowed] = useState(read);
  useEffect(() => {
    const update = () => setAllowed(read());
    const observer = typeof MutationObserver === "undefined" ? null : new MutationObserver(update);
    observer?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-rimba-decorations"] });
    update();
    return () => observer?.disconnect();
  }, []);
  return allowed;
}

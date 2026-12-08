"use client";

import { useEffect, useState } from "react";

/**
 * True sesudah tamu menekan "Buka Undangan" (atau bila undangan tak punya
 * sampul sama sekali). Selama sampul Laravel masih menutup layar, adegan kelir
 * menahan gerak masuknya — dulu gunungan sudah "menancap" diam-diam di balik
 * sampul, sehingga saat sampul memudar layar pembuka tampak beku.
 */
export function useOpeningReady(): boolean {
  const read = () => typeof document === "undefined" || document.documentElement.dataset.rimbaOpening !== "closed";
  const [ready, setReady] = useState(read);
  useEffect(() => {
    const update = () => setReady(read());
    const observer = typeof MutationObserver === "undefined" ? null : new MutationObserver(update);
    observer?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-rimba-opening"] });
    update();
    return () => observer?.disconnect();
  }, []);
  return ready;
}

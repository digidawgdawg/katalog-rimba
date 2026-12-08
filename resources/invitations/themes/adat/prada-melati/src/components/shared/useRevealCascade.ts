"use client";

import { useEffect, type RefObject } from "react";

/** Jeda antar-blok yang terbuka bersamaan, dan batas jumlah langkahnya. */
const STEP_MS = 110;
const MAX_STEPS = 5;

/**
 * useSectionEntrance membuka semua blok yang terlihat dalam satu frame, jadi
 * tanpa ini judul, salam, dan foto muncul serentak. Hook ini memberi tiap blok
 * dalam satu gelombang urutan `--pm-cascade` (0, 110, 220ms …) sesuai urutan
 * dokumen, sehingga isi section mengalir dari atas ke bawah seperti pertunjukan
 * yang dibuka satu per satu. Delay dibatasi agar durasi + delay tetap di bawah
 * batas 1500ms kategori adat milik MasterMotionFrame.
 */
export function useRevealCascade(root: RefObject<HTMLElement | null>, prefix = "prada") {
  useEffect(() => {
    const node = root.current;
    if (!node || typeof MutationObserver === "undefined") return;
    const attribute = `data-${prefix}-state`;
    const observer = new MutationObserver((records) => {
      const wave: HTMLElement[] = [];
      for (const record of records) {
        const element = record.target as HTMLElement;
        if (element.getAttribute(attribute) === "shown" && record.oldValue !== "shown" && !wave.includes(element)) wave.push(element);
      }
      wave.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      wave.forEach((element, index) => element.style.setProperty("--pm-cascade", `${Math.min(index, MAX_STEPS) * STEP_MS}ms`));
    });
    observer.observe(node, { subtree: true, attributes: true, attributeOldValue: true, attributeFilter: [attribute] });
    return () => observer.disconnect();
  }, [root, prefix]);
}

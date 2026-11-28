"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ParallaxContext } from "./parallax-context";
import { useInvitationAnimations } from "./MotionProvider";
import { attachNarrativeMotion } from "@/lib/narrative-motion";
import FailureReport from "./FailureReport";

/**
 * Client wrapper around the main scroll container. Owns the scroll ref and
 * exposes it through ParallaxContext for petals and media. One controller
 * handles section entrances, asset visibility and visible scroll depth.
 */
export default function SnapContainer({ children, supportWhatsapp }: { children: ReactNode; supportWhatsapp?: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const reported = useRef(new Set<string>());
  const [failure, setFailure] = useState<{ section: string; video: boolean } | null>(null);
  const animated = useInvitationAnimations();
  useLayoutEffect(() => {
    if (scrollRef.current) { return attachNarrativeMotion(scrollRef.current, animated); }
  }, [animated]);

  return (
    <ParallaxContext.Provider value={scrollRef}>
      <div ref={scrollRef} className="snap-container" onErrorCapture={event => {
        const media = event.target as HTMLElement;
        // Decorative art has its own fallback. Report failed photos and playable media.
        if (media.tagName !== "VIDEO" && !(media.tagName === "IMG" && media.getAttribute("alt"))) return;
        const section = media.closest("section[id]")?.id ?? "undangan";
        const key = `${section}:${media.tagName}`;
        if (reported.current.has(key)) return;
        reported.current.add(key);
        setFailure({ section, video: media.tagName === "VIDEO" });
      }}>
        {children}
        {failure && <aside className="warm-media-failure" aria-label="Kendala media">
          <p role="alert">{failure.video ? "Video gagal dimuat." : "Sebagian foto gagal dimuat."} Informasi undangan tetap dapat dibaca. Periksa koneksi lalu muat ulang untuk mencoba lagi.</p>
          <FailureReport key={`${failure.section}:${failure.video}`} section={failure.section} kind="media" whatsapp={supportWhatsapp} />
          <button type="button" className="warm-failure-dismiss" onClick={() => setFailure(null)}>Tutup pemberitahuan</button>
        </aside>}
      </div>
    </ParallaxContext.Provider>
  );
}

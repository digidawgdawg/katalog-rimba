"use client";
import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { SlideScrollContext } from "../../../../../../_shared/components/SlideshowEngine";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import { invitationPhoto } from "@/lib/invitation-media";
import { hideBrokenImage } from "@/lib/image-fallback";
import { KencanaBand, KencanaCorners, KencanaPendant } from "@/components/shared/KencanaArt";
import { installKencanaMotion } from "@/lib/kencana-motion";

export function KencanaMotion({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reader = useContext(SlideScrollContext);
  useEffect(() => {
    const node = ref.current;
    if (node) return installKencanaMotion(node, reader?.current ?? null);
  }, [reader]);
  return <div className="ik-composition" ref={ref}>{children}</div>;
}

export function KencanaHeading({ children, eyebrow }: { children: ReactNode; eyebrow: string }) {
  return <header className="ik-heading" data-kencana-reveal="heading">
    <KencanaPendant />
    <p className="ik-eyebrow">{eyebrow}</p><h2>{children}</h2>
    <KencanaBand />
  </header>;
}
export function kencanaPhoto(value: string | undefined) {
  const source = value?.trim() ?? "";
  if (!source) return "";
  if (/^(?:\/|[a-z][a-z\d+.-]*:)/i.test(source)) return safeUrl(source, true);
  return safeUrl(invitationPhoto(source), true);
}
export function KencanaPhoto({ src, alt, initial }: { src?: string; alt: string; initial?: string }) {
  const source = kencanaPhoto(src);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  if (!initial && (!source || failedSource === source)) return null;
  return <div className="ik-photo-frame"><div className="ik-photo-well">
    {initial && <span className="ik-photo-initial" aria-hidden="true">{initial}</span>}
    {source && <img key={source} src={source} alt={alt} loading="lazy" decoding="async" onError={event => { hideBrokenImage(event); setFailedSource(source); }} />}
  </div><KencanaCorners /></div>;
}

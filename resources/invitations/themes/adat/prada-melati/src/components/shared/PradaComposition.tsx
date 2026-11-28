"use client";

import { useState, type ReactNode } from "react";
import KelirScene from "./KelirScene";
import SceneContent from "./SceneContent";
import { kelirFor } from "./sceneKelir";
import { asset, hideOnError } from "@/lib/assets";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";

export function PradaPanel({ id, children }: { id: string; children: ReactNode }) {
  const preset = kelirFor(id === "video" ? "gallery" : id);
  return <section id={id} className={`snap-section pm-section pm-${id}`}>
    <KelirScene preset={{ ...preset, actor: undefined, actorCorners: false, flank: undefined, pojokSkipTop: true, safeTopSvh: 0 }} kain="KainBadan">
      <SceneContent align="top" maxWidth={380}><div className="pm-composition">{children}</div></SceneContent>
    </KelirScene>
  </section>;
}

export function PradaHeading({ title, eyebrow }: { title: string; eyebrow: string }) {
  return <header className="pm-heading" data-prada-reveal="heading">
    <img src={asset("CeplokTruntum")} alt="" aria-hidden="true" className="pm-heading-flower" onError={hideOnError} />
    <p className="pm-eyebrow">{eyebrow}</p>
    <h2>{title}</h2>
  </header>;
}

export function PradaPhoto({ src, alt }: { src: string; alt: string }) {
  const source = safeUrl(src, true);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  if (!source || failedSource === source) return null;
  return <div className="pm-photo-frame">
    <div className="pm-photo-window"><img key={source} src={source} alt={alt} loading="lazy" decoding="async" onError={() => setFailedSource(source)} /></div>
    <img className="pm-frame-sprig" src={asset("MelatiSprig")} alt="" aria-hidden="true" loading="lazy" onError={hideOnError} />
    <span className="pm-frame-corner" aria-hidden="true" />
  </div>;
}

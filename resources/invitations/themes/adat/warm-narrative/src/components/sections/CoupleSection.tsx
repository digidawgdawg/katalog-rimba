"use client";

import { useState } from "react";
import ParallaxScene from "@/components/shared/ParallaxScene";
import { sceneFrame } from "@/components/shared/sceneFrame";
import type { InvitationConfig, PersonConfig } from "@/lib/config-types";
import { imageSource } from "@/lib/image-source";
import { instagramProfile } from "@/lib/instagram-profile";
import { ASSET_BASE as BASE, hideOnError } from "@/lib/assets";

function Portrait({ person }: { person: PersonConfig }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const src = imageSource(person.photo);
  const name = person.fullName || person.name;

  return <div className="warm-portrait">
    <div className="warm-portrait-window">
      {src && src !== failedSource
        ? <img src={src} alt={name} loading="lazy" decoding="async" onError={() => setFailedSource(src)} />
        : <span className="font-display" role="img" aria-label={"Foto " + person.name + " belum tersedia"}>{person.name.trim().slice(0, 1)}</span>}
    </div>
    <img className="warm-portrait-frame" src={BASE + "/PhotoFramePortrait.webp"} alt="" aria-hidden="true" loading="lazy" decoding="async" onError={hideOnError} />
  </div>;
}

export default function CoupleSection({ couple }: { couple: InvitationConfig["couple"] }) {

  return <section id="couple" className="snap-section warm-couple" aria-labelledby="couple-title">
    <ParallaxScene layers={sceneFrame({ base: BASE, bg: BASE + "/CoupleBg.webp", variant: 1, density: "light", base_clusters: false, topFrame: false, seam: "overhang" })} />
    <div className="paper-overlay" />
    <div className="warm-section-content">
      <h2 data-warm-reveal="rise" id="couple-title" className="font-display warm-section-title">Kedua Mempelai</h2>
      {[couple.groom, couple.bride].map((person, index) => {
        const instagram = instagramProfile(person.instagram);
        return <article key={index} className="warm-person" aria-label={index === 0 ? "Mempelai Pria" : "Mempelai Wanita"}>
          {index === 1 && <span className="font-display warm-couple-and" aria-hidden="true">&amp;</span>}
          <div data-warm-reveal={index === 0 ? "portrait-left" : "portrait-right"} className="warm-person-portrait"><Portrait person={person} /></div>
          <p data-warm-reveal="rise" data-warm-step="1" className="font-label warm-person-role">{index === 0 ? "Mempelai Pria" : "Mempelai Wanita"}</p>
          <h3 data-warm-reveal="rise" data-warm-step="2" className="font-display">{person.fullName || person.name}</h3>
          {person.parents && <p data-warm-reveal="rise" data-warm-step="2" className="font-body warm-person-parents">{person.parents}</p>}
          {instagram && <a className="font-label warm-instagram" href={instagram.href} target="_blank" rel="noopener noreferrer">{instagram.label}</a>}
        </article>;
      })}
      {couple.quote && <blockquote className="font-display warm-couple-quote">{couple.quote}</blockquote>}
    </div>
  </section>;
}

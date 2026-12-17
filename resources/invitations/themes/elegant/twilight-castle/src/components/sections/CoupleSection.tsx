"use client";

import { useState } from "react";
import { instagramProfile } from "@/lib/instagram-profile";
import { safeRoyalPhoto } from "@/lib/royal-photo";
import TwilightTitle from "@/components/shared/TwilightTitle";
import RoyalCrest from "@/components/shared/RoyalCrest";
import SectionCastleDecor from "@/components/shared/SectionCastleDecor";
import Stardust from "@/components/shared/Stardust";
import SceneBackground from "@/components/shared/SceneBackground";
import type { InvitationConfig, PersonConfig } from "@/lib/config-types";

function PortraitPhoto({ src, name }: { src?: string; name: string }) {
  const [failed, setFailed] = useState(false);
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0] || "").join("").toLocaleUpperCase();
  if (!src || failed) {
    return <span className="twilight-royal-initials" role="img" aria-label={`Inisial ${name}`}>{initials || "—"}</span>;
  }
  return <img src={src} alt={name} loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}

function Person({ person, side }: { person: PersonConfig; side: "groom" | "bride" }) {
  const profile = instagramProfile(person.instagram);
  const photo = safeRoyalPhoto(person.photo);
  const name = person.fullName || person.name;
  return <article className="twilight-royal-person" data-side={side}>
    <div className="twilight-royal-portrait" data-twilight-reveal="portrait">
      <div className="twilight-royal-portrait-inner"><PortraitPhoto key={photo || "initials"} src={photo} name={name} /></div>
      <span className="twilight-royal-frame-pin" aria-hidden="true" />
    </div>
    <div className="twilight-royal-identity" data-twilight-reveal="copy" data-twilight-step="1">
      <h3>{name}</h3>
      {person.parents && <p>{person.parents}</p>}
      {profile && <a className="twilight-royal-instagram" href={profile.href} target="_blank" rel="noopener noreferrer">{profile.label}</a>}
    </div>
  </article>;
}

export default function CoupleSection({ couple }: { couple: InvitationConfig["couple"] }) {
  return <section id="couple" className="snap-section flow-section reveal-scope twilight-royal-scene twilight-royal-couple">
    <SceneBackground file="DuniaIstana.webp" scrim={0.58} edgeFade />
    <Stardust count={20} />
    <SectionCastleDecor />
    <div className="twilight-royal-content">
      <header className="twilight-royal-heading" data-twilight-reveal="heading"><RoyalCrest /><TwilightTitle>Mempelai</TwilightTitle></header>
      <div className="twilight-royal-pair">
        <Person person={couple.groom} side="groom" />
        <span className="twilight-royal-ampersand" aria-hidden="true">&amp;</span>
        <Person person={couple.bride} side="bride" />
      </div>
      {couple.quote && <blockquote className="twilight-royal-quote" data-twilight-reveal="copy">{couple.quote}</blockquote>}
    </div>
  </section>;
}

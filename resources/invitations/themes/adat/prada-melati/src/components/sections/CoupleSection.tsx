"use client";
import { AtSign } from "lucide-react";
import { instagramProfile } from "@/lib/instagram-profile";
import { asset, hideOnError } from "@/lib/assets";
import GebyokCard from "@/components/shared/GebyokCard";
import { PradaHeading, PradaPanel } from "@/components/shared/PradaComposition";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig, PersonConfig } from "@/lib/config-types";

function Person({ person, label }: { person: PersonConfig; label: string }) {
  const profile = instagramProfile(person.instagram);
  return <article className="pm-person">
    <div className="pm-portrait" data-prada-reveal="portrait">
      <GebyokCard className="pm-portrait-card" variant="none" photo={safeUrl(person.photo, true)} alt={person.name} aspectRatio="4 / 5" corners />
      <img className="pm-portrait-sprig" src={asset("MelatiSprig")} alt="" aria-hidden="true" loading="lazy" onError={hideOnError} />
    </div>
    <div className="pm-person-copy" data-prada-reveal="copy">
      <p className="pm-eyebrow">{label}</p>
      <h3>{person.fullName || person.name}</h3>
      <p className="pm-parents">{person.parents}</p>
      {profile && <a className="pm-instagram" href={profile.href} target="_blank" rel="noopener noreferrer"><AtSign size={14} aria-hidden="true" />{profile.label.replace(/^@/, "")}</a>}
    </div>
  </article>;
}

export default function CoupleSection({ couple }: { couple: InvitationConfig["couple"] }) {
  return <PradaPanel id="couple">
    <PradaHeading eyebrow="Dalam ikatan cinta" title="Kedua Mempelai" />
    <p className="pm-intro" data-prada-reveal="copy">Dua insan, satu kisah baru yang dimulai.</p>
    <div className="pm-couple-pair">
      <Person person={couple.groom} label="Mempelai pria" />
      <div className="pm-ampersand" aria-hidden="true" data-prada-reveal="heading"><span>&amp;</span></div>
      <Person person={couple.bride} label="Mempelai wanita" />
    </div>
    {couple.quote && <blockquote className="pm-couple-quote" data-prada-reveal="copy">{couple.quote}</blockquote>}
  </PradaPanel>;
}

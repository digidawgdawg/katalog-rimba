"use client";
import { rhythmVars } from "@/lib/rhythm";
import { hideBrokenImage } from "@/lib/image-fallback";
import { instagramProfile } from "@/lib/instagram-profile";
import { safeUrl } from "../../../../../../_shared/lib/invitation-presentation.mjs";
import type { InvitationConfig, PersonConfig } from "@/lib/config-types";

function Person({ person }: { person: PersonConfig }) {
  const instagram = instagramProfile(person.instagram), photo = safeUrl(person.photo, true);
  return <article className="noir-person">
    <div className="noir-person-photo" data-noir-reveal="portrait">
      <span aria-hidden="true">{(person.name || person.fullName).slice(0, 1)}</span>
      {photo && <img key={photo} src={photo} alt={person.fullName || person.name} loading="lazy" decoding="async" onError={hideBrokenImage} />}
    </div>
    <div className="noir-person-copy" data-noir-reveal="rise" data-noir-step="1"><h3>{person.fullName || person.name}</h3><p>{person.parents}</p>
      {instagram && <a href={instagram.href} target="_blank" rel="noopener noreferrer">{instagram.label}</a>}
    </div>
  </article>;
}

export default function CoupleSection({ couple }: { couple: InvitationConfig["couple"] }) {
  return <section style={rhythmVars("couple")} id="couple" className="snap-section flow-section reveal-scope noir-people">
    <div className="section-shell"><h2 data-noir-reveal="rise" className="noir-title">Mempelai</h2><Person person={couple.groom} /><Person person={couple.bride} />
      {couple.quote && <blockquote className="noir-quote" data-noir-reveal="rise"><p>{couple.quote}</p></blockquote>}
    </div>
  </section>;
}

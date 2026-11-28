"use client";
import { instagramProfile } from "@/lib/instagram-profile";
import { KencanaHeading, KencanaMotion, KencanaPhoto } from "@/components/shared/KencanaComposition";
import { rhythmVars } from "@/lib/rhythm";
import type { InvitationConfig, PersonConfig } from "@/lib/config-types";
function Person({ person, role }: { person: PersonConfig; role: string }) {
  const profile = instagramProfile(person.instagram);
  return <article className="ik-person">
    <div className="ik-person-portrait" data-kencana-reveal="portrait">
      <KencanaPhoto src={person.photo} alt={`Potret ${person.fullName || person.name}`} initial={person.name[0]} />
      <p className="ik-portrait-caption">{person.name}</p>
    </div>
    <div className="ik-person-copy" data-kencana-reveal="copy">
      <p className="ik-eyebrow">{role}</p><h3>{person.fullName || person.name}</h3><p className="ik-parents">{person.parents}</p>
      {profile && <a className="ik-instagram" href={profile.href} target="_blank" rel="noopener noreferrer">{profile.label}<span aria-hidden="true"> &nearr;</span></a>}
    </div>
  </article>;
}
export default function CoupleSection({ couple }: { couple: InvitationConfig["couple"] }) {
  return <section id="couple" className="snap-section flow-section ik-section ik-couple" style={rhythmVars("couple")}>
    <div className="section-shell"><KencanaMotion>
      <KencanaHeading eyebrow="Dua hati, satu janji">Mempelai</KencanaHeading>
      <div className="ik-couple-pair"><Person person={couple.groom} role="Mempelai pria" />
        <span className="ik-couple-ampersand" aria-hidden="true" data-kencana-reveal="heading">&amp;</span>
        <Person person={couple.bride} role="Mempelai wanita" /></div>
      {couple.quote && <blockquote className="ik-couple-quote" data-kencana-reveal="copy">{couple.quote}</blockquote>}
    </KencanaMotion></div>
  </section>;
}

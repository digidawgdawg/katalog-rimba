import type { InvitationConfig, Locale } from "../../lib/config-types";
import { formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Flowers, WaxSeal } from "../Stationery";
import CinematicBackdrop from "../CinematicBackdrop";

export function Envelope({ names, initials, compact = false }: { names?: string; initials: string; compact?: boolean }) {
  return <div className={`mb-envelope ${compact ? "mb-envelope-small" : ""}`} aria-hidden="true"><div className="mb-envelope-inside"><Flowers/></div><div className="mb-letter"><span>{names || "RSVP"}</span><i/></div><div className="mb-envelope-back"/><div className="mb-envelope-front"/><div className="mb-envelope-flap"/><WaxSeal initials={initials}/><Flowers placement="bottom"/></div>;
}

export default function CoverSection({ couple, weddingDate, title, guest, locale = "id", master = false }: { couple: InvitationConfig["couple"]; weddingDate: string; title?: string; guest?: string; locale?: Locale; master?: boolean }) {
  const t = getCopy(locale);
  return <div className="mb-cover mb-cinema">{master&&<CinematicBackdrop poster={couple.bride.photo||couple.groom.photo} paused/>}<div className="mb-cover-names" data-mb-reveal="cover"><h1><span>{couple.bride.name}</span><span>&amp; {couple.groom.name}</span></h1><p>{title || t.invitation}</p><time>{formatDate(weddingDate,locale)}</time></div><div className="mb-cover-guest" data-mb-reveal="type"><p>{t.guest}</p><strong>{guest || t.guestDefault}</strong></div><p className="mb-scroll-cue">{t.scroll}<span aria-hidden="true">↓</span></p></div>;
}

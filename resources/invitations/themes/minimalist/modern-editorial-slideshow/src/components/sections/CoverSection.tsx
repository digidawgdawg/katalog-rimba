import type { InvitationConfig, Locale } from "../../lib/config-types";
import { copy, formatDate } from "../../lib/presentation.mjs";
import { Botanical, Seal } from "../Stationery";

export default function CoverSection({ couple, weddingDate, title, guest, locale = "id" }: { couple: InvitationConfig["couple"]; weddingDate: string; title?: string; guest?: string; locale?: Locale; master?: boolean }) {
  const t = copy[locale];
  const initials = `${couple.bride.name.slice(0, 1)}${couple.groom.name.slice(0, 1)}`;
  return <div className="editorial-cover">
    <div className="cover-introduction"><p className="editorial-label">{title || t.invitation}</p><p className="cover-date">{formatDate(weddingDate, locale)}</p></div>
    <div className="editorial-envelope" aria-hidden="true"><div className="envelope-lining"><Botanical/></div><div className="envelope-flap"/><div className="envelope-pocket"/><Seal initials={initials}/></div>
    <div className="editorial-nameplate"><Botanical className="nameplate-sprig"/><h1><span>{couple.bride.name}</span><em>&</em><span>{couple.groom.name}</span></h1><p>{t.saveDate}</p></div>
    <div className="cover-guest"><p>{t.guest}</p><strong>{guest || t.guestDefault}</strong></div>
  </div>;
}

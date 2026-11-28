import type { InvitationConfig, Locale } from "../../lib/config-types";
import { agendaItems } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SectionHeading } from "../Ornaments";

export default function AgendaSection({ config, locale }: { config: InvitationConfig; locale: Locale }) {
  const t = getCopy(locale);
  const items = agendaItems(config.rundown).filter(item => item.title.trim());
  const inviting = config.turutMengundang.filter(person => person.name.trim());
  if (!items.length && !inviting.length) return null;

  return <div className="fv-section-inner fv-agenda">
    <SectionHeading title={items.length ? t.rundown : t.inviting}/>
    {items.length > 0 && <ol>{items.map((item, index) => <li key={index}>
      <span className="fv-agenda-marker" aria-hidden="true"/>
      <div className="fv-agenda-entry">{item.time && <time>{item.time}</time>}<p>{item.title}</p></div>
    </li>)}</ol>}
    {inviting.length > 0 && <div className={`fv-inviting${items.length ? "" : " fv-inviting-only"}`}>
      {items.length > 0 && <h3>{t.inviting}</h3>}
      {inviting.map((person, index) => <p key={index}>{person.name}{person.note && <small>{person.note}</small>}</p>)}
    </div>}
  </div>;
}

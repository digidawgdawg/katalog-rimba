import type { InvitationConfig, Locale } from "../../lib/config-types";
import { agendaItems } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SectionHeading } from "../Ornaments";

export default function AgendaSection({ config, locale }: { config: InvitationConfig; locale: Locale }) {
  const t = getCopy(locale);
  const items = agendaItems(config.rundown).filter(item => item.title.trim());
  const inviting = config.turutMengundang.filter(person => person.name.trim());
  if (!items.length && !inviting.length) return null;

  return <div className="eb-section-inner eb-agenda">
    <SectionHeading title={items.length ? t.rundown : t.inviting}/>
    {items.length > 0 && <ol>{items.map((item, index) => <li key={index}>
      <span className="eb-agenda-marker" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      <div>{item.time && <time>{item.time}</time>}<p>{item.title}</p></div>
    </li>)}</ol>}
    {inviting.length > 0 && <div className={`eb-inviting${items.length ? "" : " eb-inviting-only"}`}>
      {items.length > 0 && <h3>{t.inviting}</h3>}
      {inviting.map((person, index) => <p key={index}>{person.name}{person.note && <small>{person.note}</small>}</p>)}
    </div>}
  </div>;
}

import type { InvitationConfig, Locale } from "../../lib/config-types";
import { agendaItems } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SectionHeading } from "../Ornaments";
import {useRundownDraw} from "../../lib/useRundownDraw";

export default function AgendaSection({ config, locale, animated=true }: { config: InvitationConfig; locale: Locale; animated?:boolean }) {
  const t = getCopy(locale);
  const items = agendaItems(config.rundown).filter(item => item.title.trim());
  const inviting = config.turutMengundang.filter(person => person.name.trim());
  const timeline=useRundownDraw(animated,config.rundown);
  if (!items.length && !inviting.length) return null;

  return <div className="bv-section-inner bv-agenda">
    <SectionHeading title={items.length ? t.rundown : t.inviting}/>
    {items.length > 0 && <div ref={timeline} className="bv-agenda-timeline" data-elegant-skip><svg className="bv-agenda-rail" viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1 0V100" pathLength="1" fill="none" stroke="currentColor" strokeWidth="1"/></svg><ol>{items.map((item, index) => <li key={index}>
      <span className="bv-agenda-connector" aria-hidden="true"/>
      <span className="bv-agenda-marker" aria-hidden="true"/>
      <div>{item.time && <time>{item.time}</time>}<p>{item.title}</p></div>
    </li>)}</ol></div>}
    {inviting.length > 0 && <div className={`bv-inviting${items.length ? "" : " bv-inviting-only"}`}>
      {items.length > 0 && <h3>{t.inviting}</h3>}
      {inviting.map((person, index) => <p key={index}>{person.name}{person.note && <small>{person.note}</small>}</p>)}
    </div>}
  </div>;
}

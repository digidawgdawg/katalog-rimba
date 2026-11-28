import type { InvitationConfig, Locale } from "../../lib/config-types";
import { agendaItems } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SectionHeading } from "../Ornaments";
import { useTimelineDraw, type TimelineDrawOptions } from "../../../../../../_shared/lib/useTimelineDraw";

const drawing:TimelineDrawOptions={prefix:"sp",reader:".sp-scroll",shell:".sp-master",dot:".sp-agenda-marker",branch:".sp-agenda-branch"};

export default function AgendaSection({ config, locale, animated=true }: { config: InvitationConfig; locale: Locale; animated?:boolean }) {
  const t = getCopy(locale);
  const items = agendaItems(config.rundown).filter(item => item.title.trim());
  const inviting = config.turutMengundang.filter(person => person.name.trim());
  const track=useTimelineDraw(animated,config.rundown,drawing);
  if (!items.length && !inviting.length) return null;

  return <div className="sp-section-inner sp-agenda">
    <SectionHeading title={items.length ? t.rundown : t.inviting}/>
    {items.length > 0 && <div className="sp-agenda-track" ref={track}><svg className="sp-agenda-line" viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1 0V100" pathLength="1" fill="none" stroke="currentColor" strokeWidth="1"/></svg><ol>{items.map((item, index) => <li key={index}>
      <i className="sp-agenda-marker" aria-hidden="true"/><i className="sp-agenda-branch" aria-hidden="true"/>
      <div>{item.time && <time>{item.time}</time>}<p>{item.title}</p></div>
    </li>)}</ol></div>}
    {inviting.length > 0 && <div className={`sp-inviting${items.length ? "" : " sp-inviting-only"}`}>
      {items.length > 0 && <h3>{t.inviting}</h3>}
      {inviting.map((person, index) => <p key={index}>{person.name}{person.note && <small>{person.note}</small>}</p>)}
    </div>}
  </div>;
}

import type { InvitationConfig, Locale } from "../../lib/config-types";
import { agendaItems, formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { SectionHeading } from "../Ornaments";

export default function AgendaSection({ config, locale }: { config: InvitationConfig; locale: Locale }) {
  const t = getCopy(locale);
  const sessions = (['akad','resepsi'] as const).map(id=>({id,event:config.events[id],items:agendaItems({akad:config.rundown[id],resepsi:[]}).filter(item=>item.title.trim())})).filter(session=>session.items.length);
  const hasItems = sessions.length>0;
  const inviting = config.turutMengundang.filter(person => person.name.trim());
  if (!hasItems && !inviting.length) return null;

  return <div className="jg-section-inner jg-agenda">
    <SectionHeading title={hasItems ? t.rundown : t.inviting}/>
    {hasItems && <div className="jg-ceremony-program" data-jg-motion-skip>{sessions.map(({id,event,items})=>{
      const date=formatDate(event.startISO,locale);
      return <section className="jg-ceremony-session" key={id}><header data-jg-reveal="heading"><h3>{event.title||t[id]}</h3>{date&&<p>{date}</p>}</header><ol className="jg-ceremony-list">{items.map((item,index)=><li key={index} data-jg-reveal="copy"><div className="jg-ceremony-time">{item.time&&<time>{item.time}</time>}</div><span className="jg-agenda-marker" aria-hidden="true"/><p>{item.title}</p></li>)}</ol></section>;
    })}</div>}
    {inviting.length > 0 && <div className={`jg-inviting${hasItems ? "" : " jg-inviting-only"}`}>
      {hasItems && <h3>{t.inviting}</h3>}
      {inviting.map((person, index) => <p key={index}>{person.name}{person.note && <small>{person.note}</small>}</p>)}
    </div>}
  </div>;
}

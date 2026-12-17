import type { InvitationConfig, Locale } from "../../lib/config-types";
import { agendaItems, formatDate } from "../../lib/presentation.mjs";
import { getCopy } from "../../lib/i18n";
import { Icon, SectionHeading } from "../Ornaments";

export default function AgendaSection({ config, locale }: { config: InvitationConfig; locale: Locale }) {
  const t = getCopy(locale);
  const sessions = (['akad','resepsi'] as const).map(id=>({id,event:config.events[id],items:agendaItems({akad:config.rundown[id],resepsi:[]}).filter(item=>item.title.trim())})).filter(session=>session.items.length);
  const hasItems = sessions.length>0;
  const inviting = config.turutMengundang.filter(person => person.name.trim());
  if (!hasItems && !inviting.length) return null;

  return <div className="ar-section-inner ar-agenda">
    <SectionHeading title={hasItems ? t.rundown : t.inviting}/>
    {hasItems && <div className="ar-ceremony-program" data-ar-motion-skip>{sessions.map(({id,event,items})=>{
      const date=formatDate(event.startISO,locale);
      return <section className="ar-ceremony-session" key={id}><header data-ar-reveal="zoom-in"><Icon kind="clock" className="ar-ceremony-icon"/><h3>{event.title||t[id]}</h3>{date&&<p>{date}</p>}</header><ol className="ar-ceremony-list">{items.map((item,index)=><li key={index} data-ar-reveal="fade-up"><div className="ar-ceremony-time">{item.time&&<time>{item.time}</time>}</div><span className="ar-agenda-marker" aria-hidden="true"/><p>{item.title}</p></li>)}</ol></section>;
    })}</div>}
    {inviting.length > 0 && <div className={`ar-inviting${hasItems ? "" : " ar-inviting-only"}`}>
      {hasItems && <h3>{t.inviting}</h3>}
      {inviting.map((person, index) => <p key={index}>{person.name}{person.note && <small>{person.note}</small>}</p>)}
    </div>}
  </div>;
}

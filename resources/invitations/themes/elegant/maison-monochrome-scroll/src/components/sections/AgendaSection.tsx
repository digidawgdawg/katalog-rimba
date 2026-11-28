import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {formatDate} from '../../lib/presentation.mjs';
import {Heading} from '../Stationery';

export default function AgendaSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  const sessions=(['akad','resepsi'] as const).map(id=>({id,event:config.events[id],items:config.rundown[id].filter(item=>item.title.trim())})).filter(session=>session.items.length);
  return <div className="mm-sheet mm-rundown"><Heading>{t.rundown}</Heading>
    <div className="mm-program">{sessions.map(({id,event,items})=>{
      const date=formatDate(event.startISO,locale);
      return <section className="mm-itinerary mm-program-session" data-program-session={id} key={id}>
        <header className="mm-program-header" data-mm-reveal="type"><h3>{event.title||t[id]}</h3>{date&&<p><time dateTime={event.startISO}>{date}</time></p>}</header>
        <ol className="mm-program-list">{items.map((item,index)=><li className="mm-program-row" data-has-time={Boolean(item.time.trim())} data-mm-reveal="type" key={index}>
          {item.time.trim()&&<time className="mm-program-time">{item.time}</time>}<p className="mm-program-title">{item.title}</p>
        </li>)}</ol>
      </section>;
    })}</div>
  </div>;
}

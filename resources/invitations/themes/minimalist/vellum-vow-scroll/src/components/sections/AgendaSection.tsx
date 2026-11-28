import type {InvitationConfig,Locale} from '../../lib/config-types';
import {agendaItems,formatDate} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {useTimelineDraw,type TimelineDrawOptions} from '../../../../../../_shared/lib/useTimelineDraw';
import {SectionHeading} from '../Ornaments';

const options:TimelineDrawOptions={prefix:'vv',reader:'.vv-scroll',shell:'.vv-master',dot:'.vv-agenda-marker',branch:'.vv-agenda-connector'};

function Program({title,date,items,locale,animated}:{title:string;date:string;items:{time:string;title:string}[];locale:Locale;animated:boolean}){
  const timeline=useTimelineDraw(animated,items,options);
  return <section className="vv-program" data-elegant-skip><header className="vv-program-heading"><h3>{title}</h3>{date&&<time dateTime={date}>{formatDate(date,locale)}</time>}</header>
    <div ref={timeline} className="vv-program-track"><svg className="vv-program-line" viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1 0V100" pathLength="1" fill="none" stroke="currentColor" strokeWidth="1"/></svg>
      <ol>{items.map((item,index)=><li key={index}><span className="vv-agenda-marker" aria-hidden="true"/><span className="vv-agenda-connector" aria-hidden="true"/><div className="vv-agenda-entry">{item.time&&<time>{item.time}</time>}<p>{item.title}</p></div></li>)}</ol>
    </div>
  </section>;
}

export default function AgendaSection({config,locale,animated=true}:{config:InvitationConfig;locale:Locale;animated?:boolean}){
  const t=getCopy(locale),groups=(['akad','resepsi'] as const).map(group=>({group,items:agendaItems({akad:config.rundown[group],resepsi:[]}).filter(item=>item.title.trim())})).filter(group=>group.items.length);
  const inviting=config.turutMengundang.filter(person=>person.name.trim());
  if(!groups.length&&!inviting.length)return null;
  return <div className="vv-section-inner vv-agenda"><SectionHeading title={groups.length?t.rundown:t.inviting}/>
    {groups.map(({group,items})=><Program key={group} title={config.events[group].title||t[group]} date={config.events[group].startISO} items={items} locale={locale} animated={animated}/>)}
    {inviting.length>0&&<div className={`vv-inviting${groups.length?'':' vv-inviting-only'}`}>{groups.length>0&&<h3>{t.inviting}</h3>}{inviting.map((person,index)=><p key={index}>{person.name}{person.note&&<small>{person.note}</small>}</p>)}</div>}
  </div>;
}

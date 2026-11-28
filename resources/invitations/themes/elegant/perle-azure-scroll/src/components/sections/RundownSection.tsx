import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {formatDate} from '../../lib/presentation.mjs';
import {useTimelineDraw,type TimelineDrawOptions} from '../../../../../../_shared/lib/useTimelineDraw';
import {Heading,PearlDivider} from '../Stationery';

const options:TimelineDrawOptions={prefix:'pa',reader:'[data-scroll-reader]',shell:'.pa-master',dot:'.pa-program-dot',branch:'.pa-program-branch'};

function Program({title,date,items,locale,animated}:{title:string;date:string;items:InvitationConfig['rundown']['akad'];locale:Locale;animated:boolean}){
  const timeline=useTimelineDraw(animated,items,options);
  return <section className="pa-itinerary"><header className="pa-program-heading" data-pa-reveal="type"><h3>{title}</h3>{date&&<time dateTime={date}>{formatDate(date,locale)}</time>}</header>
    <div ref={timeline} className="pa-program-track"><svg className="pa-program-line" viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1 0V100" pathLength="1" fill="none" stroke="currentColor" strokeWidth="1"/></svg>
      <ol className="pa-timeline">{items.map((item,index)=><li key={index}><i className="pa-program-dot" aria-hidden="true"/><i className="pa-program-branch" aria-hidden="true"/>{item.time&&<time>{item.time}</time>}<span className="pa-program-copy">{item.title}</span></li>)}</ol>
    </div>
  </section>;
}

export default function RundownSection({config,locale,animated=true}:{config:InvitationConfig;locale:Locale;animated?:boolean}){
  const t=getCopy(locale);
  return <div className="pa-sheet pa-rundown"><Heading>{t.rundown}</Heading>{(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<Program key={group} title={config.events[group].title||t[group]} date={config.events[group].startISO} items={config.rundown[group]} locale={locale} animated={animated}/>)}<PearlDivider/></div>;
}

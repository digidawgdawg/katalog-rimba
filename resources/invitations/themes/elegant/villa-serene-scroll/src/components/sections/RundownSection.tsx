import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {useTimelineDraw,type TimelineDrawOptions} from '../../../../../../_shared/lib/useTimelineDraw';
import {Heading} from '../Stationery';
import VillaArt from '../VillaArt';

const options:TimelineDrawOptions={prefix:'vs',reader:'[data-scroll-reader]',shell:'.vs-master',dot:'.vs-program-dot',branch:'.vs-program-branch'};

function Program({title,items,animated}:{title:string;items:InvitationConfig['rundown']['akad'];animated:boolean}){
  const timeline=useTimelineDraw(animated,items,options);
  return <section className="vs-itinerary"><h3 data-vs-reveal="type">{title}</h3><div ref={timeline} className="vs-program-track">
    <svg className="vs-program-line" viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1 0V100" pathLength="1" fill="none" stroke="currentColor" strokeWidth="1"/></svg>
    <ol className="vs-timeline">{items.map((item,index)=><li key={index}>
      {item.time&&<time>{item.time}</time>}<i className="vs-program-dot" aria-hidden="true"/><i className="vs-program-branch" aria-hidden="true"/><span className="vs-program-copy">{item.title}</span>
    </li>)}</ol>
  </div></section>;
}

export default function RundownSection({config,locale,animated=true}:{config:InvitationConfig;locale:Locale;animated?:boolean}){
  const t=getCopy(locale);
  return <div className="vs-sheet vs-rundown"><Heading>{t.rundown}</Heading>
    {(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<Program key={group} title={config.events[group].title||t[group]} items={config.rundown[group]} animated={animated}/>)}
    {config.entitlements.customStyle&&<VillaArt kind="villa" className="vs-program-cameo"/>}
  </div>;
}

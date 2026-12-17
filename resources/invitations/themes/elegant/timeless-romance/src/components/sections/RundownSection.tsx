import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Script,aos} from '../Stationery';

/**
 * The reference's burgundy rundown: a script title, each ceremony named in capitals, its first moment
 * set in a gilt cartouche and the rest listed as "time | moment"; the section tears off into the dark.
 */
export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="tr-sec tr-rundown"><Script>{t.rundown}</Script>
    {(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<section className="tr-itinerary" key={group}>
      <h3 className="tr-caps" {...aos('fade-up',1200,300)}>{config.events[group].title||t[group]}</h3>
      <ol {...aos('fade-up',1200,500)}>{config.rundown[group].map((item,index)=><li key={index} className={index===0?'tr-cartouche':undefined}>
        {item.time&&<time>{item.time}</time>}{item.time&&<span aria-hidden="true">|</span>}<span>{item.title}</span>
      </li>)}</ol>
    </section>)}
  </div>;
}

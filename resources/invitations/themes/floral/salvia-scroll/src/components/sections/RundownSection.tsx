import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Heading,reveal} from '../Stationery';

/**
 * The day as the reference sets it: each ceremony named in serif, its moments on a dashed rail with
 * filled sage stops, the time on the left and the moment on the right. No card, just the page.
 */
export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="sv-sec sv-rundown" data-sv-group>
    <Heading>{t.rundown}</Heading>
    <div className="sv-rundown-card" {...reveal('rise')}>
      {(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<section className="sv-itinerary" key={group}>
        <h3 className="sv-heading">{config.events[group].title||t[group]}</h3>
        <ol>{config.rundown[group].map((item,index)=><li key={index}><time>{item.time}</time><span>{item.title}</span></li>)}</ol>
      </section>)}
    </div>
  </div>;
}

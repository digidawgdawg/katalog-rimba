import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Heading,reveal} from '../Botanica';

/**
 * The day as a timeline: each ceremony named under the title, its moments on a dashed maroon rail
 * with solid stops, the time on the left and the moment on the right.
 */
export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="pb-sec pb-rundown" data-pb-group>
    <Heading>{t.rundown}</Heading>
    {(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<section className="pb-itinerary" key={group} {...reveal('rise')}>
      <h3>{config.events[group].title||t[group]}</h3>
      <ol>{config.rundown[group].map((item,index)=><li key={index}><time>{item.time}</time><span>{item.title}</span></li>)}</ol>
    </section>)}
  </div>;
}

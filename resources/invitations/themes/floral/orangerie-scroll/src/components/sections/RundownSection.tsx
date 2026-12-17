import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Script,reveal} from '../Stationery';

/**
 * The day on a cream card: each ceremony named in script, its moments on a dashed rail with hollow
 * olive stops, the time on the left and the moment on the right.
 */
export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="or-sec or-rundown" data-or-group>
    <Script>{t.rundown}</Script>
    <div className="or-rundown-card" {...reveal('rise')}>
      {(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<section className="or-itinerary" key={group}>
        <h3 className="or-script">{config.events[group].title||t[group]}</h3>
        <ol>{config.rundown[group].map((item,index)=><li key={index}><time>{item.time}</time><span>{item.title}</span></li>)}</ol>
      </section>)}
    </div>
  </div>;
}

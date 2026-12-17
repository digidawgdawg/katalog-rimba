import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Plant,Script,aos} from '../Stationery';

/**
 * The reference's rundown: a cream card with an arched top, each ceremony named in script and its
 * moments on a dotted time rail; a bouquet, a peony and a tall stem gather at its corner.
 */
export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="fg-sec fg-rundown"><Script motion={aos('fade-up',1200,500)}>{t.rundown}</Script>
    <div className="fg-rundown-card" {...aos('fade-up',1200,500)}>
      <div className="fg-rundown-corner" aria-hidden="true">
        <Plant name="fg-stem-foxglove" className="fg-rundown-stem" sway={4} motion={aos('zoom-in-up',2000,800)}/>
        <Plant name="fg-bouquet-left" className="fg-rundown-bouquet" sway={5} origin="20% 100%" motion={aos('zoom-in-up',1200,600)}/>
        <Plant name="fg-peony" className="fg-rundown-peony" sway={6} motion={aos('zoom-in',1200,600)}/>
      </div>
      {(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<section className="fg-itinerary" key={group}>
        <h3 className="fg-script">{config.events[group].title||t[group]}</h3>
        <ol>{config.rundown[group].map((item,index)=><li key={index}><time>{item.time}</time><span>{item.title}</span></li>)}</ol>
      </section>)}
    </div>
  </div>;
}

import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Plant,Script,Swan,adorn,reveal} from '../Stationery';

/**
 * The celebration in a gilt double-ruled frame: each ceremony named in script and its moments on a
 * dotted rail. Peonies lean in from both sides and a pair of swans rests at the frame's foot.
 */
export default function RundownSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale);
  return <div className="cf-sec cf-rundown" data-tone="cream" data-cf-group>
    <Script>{t.rundown}</Script>
    <div className="cf-rundown-frame" {...reveal('bloom')}>
      {(['akad','resepsi'] as const).map(group=>config.rundown[group].length>0&&<section className="cf-itinerary" key={group}>
        <h3 className="cf-script">{config.events[group].title||t[group]}</h3>
        <ol>{config.rundown[group].map((item,index)=><li key={index}><time>{item.time}</time><span>{item.title}</span></li>)}</ol>
      </section>)}
    </div>
    <Plant name="cf-peony-cluster" className="cf-rundown-peony cf-rundown-peony-left" lean="left" origin="0% 100%" motion={adorn('left')}/>
    <Plant name="cf-peony" className="cf-rundown-peony cf-rundown-peony-right" lean="right" beat={1} origin="100% 100%" motion={adorn('right')}/>
    <div className="cf-rundown-pond" aria-hidden="true">
      <Swan pose={2} className="cf-rundown-swan cf-rundown-swan-left" motion={adorn('left')}/>
      <Swan pose={1} className="cf-rundown-swan cf-rundown-swan-right" motion={adorn('right')}/>
    </div>
  </div>;
}

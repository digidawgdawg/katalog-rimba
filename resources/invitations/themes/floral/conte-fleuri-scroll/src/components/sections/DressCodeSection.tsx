import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Icon,Plant,Script,adorn,reveal} from '../Stationery';

/** Attire in two leafy panels (ladies, gentlemen), the guidance, then the wedding colours as round swatches. */
export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  return <div className="cf-sec cf-dresscode" data-tone="sage" data-cf-group>
    <Script>{t.dresscode}</Script>
    <div className="cf-attire" aria-hidden="true">
      <span className="cf-attire-panel" {...reveal('bloom')}><Icon name="gown"/><small>{t.ladies}</small></span>
      <span className="cf-attire-panel" {...reveal('bloom')}><Icon name="suit"/><small>{t.gentlemen}</small></span>
    </div>
    <div className="cf-dress" {...reveal('rise')}>
      {config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}
      <p>{config.dressCode.description||t.dressIntro}</p>
    </div>
    {colors.length>0&&<div className="cf-swatches" role="group" aria-label={t.palette} {...reveal('rise')}>
      {colors.map((color,index)=><div key={color.hex+color.name+index} data-dress-swatch="true" className="cf-swatch-item"><span className="cf-swatch" style={{'--cf-swatch':color.hex} as CSSProperties} aria-hidden="true"/><small>{color.name}</small></div>)}
    </div>}
    {config.dressCode.avoid.length>0&&<aside className="cf-attire-avoid" {...reveal('rise')}><h4>{t.avoid}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
    <Plant name="cf-garland-wild" className="cf-dress-bed" lean="soft" motion={adorn('rise')}/>
  </div>;
}

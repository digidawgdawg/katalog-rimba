import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {FlowerBed,Script,aos} from '../Stationery';

/** The reference's dress code: attire notes, then the wedding colours as round swatches; flowers grow beneath. */
export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  return <div className="fg-sec fg-dresscode">
    <Script motion={aos('fade-up',1000)}>{t.dresscode}</Script>
    <div className="fg-dress" {...aos('fade-up',1000)}>
      {config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}
      {config.dressCode.description&&<p>{config.dressCode.description}</p>}
    </div>
    {colors.length>0&&<div className="fg-swatches" role="group" aria-label={t.palette} {...aos('fade-up',1000)}>
      {colors.map((color,index)=><div key={color.hex+color.name+index} data-dress-swatch="true" className="fg-swatch-item"><span className="fg-swatch" style={{'--fg-swatch':color.hex} as CSSProperties} aria-hidden="true"/><small>{color.name}</small></div>)}
    </div>}
    {config.dressCode.avoid.length>0&&<aside className="fg-attire-avoid" {...aos('fade-up',1000)}><h4>{t.avoid}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
    <FlowerBed garland="fg-garland-blossom"/>
  </div>;
}

import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Divider,Script,aos} from '../Stationery';

/** Attire notes and gold-ringed colour references; the swatches are static references, not choices. */
export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  return <div className="tr-sec tr-dresscode">
    <Script>{t.dresscode}</Script>
    <div className="tr-dress" {...aos('fade-up',1000)}>
      {config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}
      {config.dressCode.description&&<p>{config.dressCode.description}</p>}
    </div>
    {colors.length>0&&<div className="tr-swatches" role="group" aria-label={t.palette} {...aos('fade-up',1000,200)}>
      {colors.map((color,index)=><div key={color.hex+color.name+index} data-dress-swatch="true" className="tr-swatch-item"><span className="tr-swatch" style={{'--tr-swatch':color.hex} as CSSProperties} aria-hidden="true"/><small>{color.name}</small></div>)}
    </div>}
    {config.dressCode.avoid.length>0&&<aside className="tr-attire-avoid" {...aos('fade-up',1000,300)}><h4>{t.avoid}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
    <Divider/>
  </div>;
}

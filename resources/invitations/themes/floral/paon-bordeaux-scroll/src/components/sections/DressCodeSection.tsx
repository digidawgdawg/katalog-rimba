import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {CapsuleBouquet,Heading,Icon,reveal} from '../Botanica';

/**
 * Attire closes the maroon event capsule: a white medallion with the line drawing for each guest,
 * the wedding colours as round swatches beneath it, then the guidance. The bouquet gathers under
 * the capsule's rounded foot.
 */
export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  const swatches=(label:string)=>colors.length>0&&<div className="pb-swatches" role="group" aria-label={`${t.palette}: ${label}`}>
    {colors.map((color,index)=><div key={color.hex+color.name+index} data-dress-swatch="true" className="pb-swatch-item"><span className="pb-swatch" style={{'--pb-swatch':color.hex} as CSSProperties} aria-hidden="true"/><small>{color.name}</small></div>)}
  </div>;
  return <div className="pb-sec pb-capsule-sec pb-dresscode">
    <div className="pb-capsule" data-pb-group>
      <Heading>{t.dresscode}</Heading>
      {config.dressCode.theme&&<p className="pb-dress-theme" {...reveal('rise')}>{config.dressCode.theme}</p>}
      {([['gentlemen','suit'],['ladies','gown']] as const).map(([group,icon])=><div className="pb-attire" key={group} {...reveal('rise')}>
        <p className="pb-attire-label">{t[group]}</p>
        <span className="pb-medallion" aria-hidden="true"><Icon name={icon}/></span>
        {swatches(t[group])}
      </div>)}
      <p className="pb-dress-note" {...reveal('rise')}>{config.dressCode.description||t.dressIntro}</p>
      {config.dressCode.avoid.length>0&&<aside className="pb-attire-avoid" {...reveal('rise')}><h3>{t.avoid}</h3>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
    </div>
    <div data-pb-group><CapsuleBouquet/></div>
  </div>;
}

import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Heading,Icon,reveal} from '../Stationery';

/**
 * Attire as two sage-ruled white cards that alternate sides (ladies on the right, gentlemen on the left),
 * each beside the wedding colours as round swatches, then the guidance and what to avoid.
 */
export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  const swatches=(label:string)=>colors.length>0&&<div className="sv-swatches" role="group" aria-label={`${t.palette}: ${label}`}>
    {colors.map((color,index)=><div key={color.hex+color.name+index} data-dress-swatch="true" className="sv-swatch-item"><span className="sv-swatch" style={{'--sv-swatch':color.hex} as CSSProperties} aria-hidden="true"/><small>{color.name}</small></div>)}
  </div>;
  return <div className="sv-sec sv-dresscode" data-sv-group>
    <Heading>{t.dresscode}</Heading>
    {config.dressCode.theme&&<p className="sv-dress-theme" {...reveal('rise')}>{config.dressCode.theme}</p>}
    <div className="sv-attire sv-attire-ladies" {...reveal('right')}>
      <div className="sv-attire-side"><p className="sv-attire-label">{t.ladies}</p>{swatches(t.ladies)}</div>
      <span className="sv-attire-card" aria-hidden="true"><Icon name="gown"/></span>
    </div>
    <div className="sv-attire sv-attire-gentlemen" {...reveal('left')}>
      <span className="sv-attire-card" aria-hidden="true"><Icon name="suit"/></span>
      <div className="sv-attire-side"><p className="sv-attire-label">{t.gentlemen}</p>{colors.length>0&&<div className="sv-swatches" aria-hidden="true">{colors.map((color,index)=><span key={color.hex+index} className="sv-swatch" style={{'--sv-swatch':color.hex} as CSSProperties}/>)}</div>}</div>
    </div>
    <p className="sv-dress-note" {...reveal('rise')}>{config.dressCode.description||t.dressIntro}</p>
    {config.dressCode.avoid.length>0&&<aside className="sv-attire-avoid" {...reveal('rise')}><h4>{t.avoid}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
  </div>;
}

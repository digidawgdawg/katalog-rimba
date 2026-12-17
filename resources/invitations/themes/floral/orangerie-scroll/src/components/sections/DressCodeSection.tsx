import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Icon,Script,reveal} from '../Stationery';

/**
 * Attire as two olive-ruled cards that alternate sides (ladies on the right, gentlemen on the left),
 * each beside the wedding colours as round swatches, then the guidance and what to avoid.
 */
export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  const swatches=(label:string)=>colors.length>0&&<div className="or-swatches" role="group" aria-label={`${t.palette}: ${label}`}>
    {colors.map((color,index)=><div key={color.hex+color.name+index} data-dress-swatch="true" className="or-swatch-item"><span className="or-swatch" style={{'--or-swatch':color.hex} as CSSProperties} aria-hidden="true"/><small>{color.name}</small></div>)}
  </div>;
  return <div className="or-sec or-dresscode" data-or-group>
    <Script>{t.dresscode}</Script>
    {config.dressCode.theme&&<p className="or-dress-theme" {...reveal('rise')}>{config.dressCode.theme}</p>}
    <div className="or-attire or-attire-ladies" {...reveal('right')}>
      <div className="or-attire-side"><p className="or-attire-label">{t.ladies}</p>{swatches(t.ladies)}</div>
      <span className="or-attire-card" aria-hidden="true"><Icon name="gown"/></span>
    </div>
    <div className="or-attire or-attire-gentlemen" {...reveal('left')}>
      <span className="or-attire-card" aria-hidden="true"><Icon name="suit"/></span>
      <div className="or-attire-side"><p className="or-attire-label">{t.gentlemen}</p>{colors.length>0&&<div className="or-swatches" aria-hidden="true">{colors.map((color,index)=><span key={color.hex+index} className="or-swatch" style={{'--or-swatch':color.hex} as CSSProperties}/>)}</div>}</div>
    </div>
    <p className="or-dress-note" {...reveal('rise')}>{config.dressCode.description||t.dressIntro}</p>
    {config.dressCode.avoid.length>0&&<aside className="or-attire-avoid" {...reveal('rise')}><h4>{t.avoid}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
  </div>;
}

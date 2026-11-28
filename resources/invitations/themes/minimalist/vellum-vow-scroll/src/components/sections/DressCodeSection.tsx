import {useState,type CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {LaceArt,SectionHeading} from '../Ornaments';

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState('');
  const colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex));
  const key=(color:{hex:string;name:string})=>color.hex+'|'+color.name;
  return <div className="vv-section-inner vv-dresscode"><SectionHeading title={t.dresscode}/>
    {(config.dressCode.theme||config.dressCode.description)&&<div className="vv-attire-note"><LaceArt className="vv-attire-lace"/>
      {config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}
      {config.dressCode.description&&<p>{config.dressCode.description}</p>}
    </div>}
    {colors.length>0&&<div className="vv-attire-palette"><p>{locale==='id'?'Nuansa pilihan':'The attire palette'}</p><div className="vv-swatches" role="group" aria-label={t.chooseColor}>
      {colors.map((color,index)=><button type="button" key={key(color)+index} aria-pressed={selected===key(color)} onClick={()=>setSelected(key(color))}>
        <span className="vv-cloth" style={{'--vv-cloth':color.hex} as CSSProperties} aria-hidden="true"><i/><i/></span>
        <small><span>{color.name}</span><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="1.5"/></svg></small>
      </button>)}
    </div></div>}
    {config.dressCode.avoid.length>0&&<aside className="vv-attire-avoid"><h4>{locale==='id'?'Mohon hindari':'Please avoid'}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
  </div>;
}

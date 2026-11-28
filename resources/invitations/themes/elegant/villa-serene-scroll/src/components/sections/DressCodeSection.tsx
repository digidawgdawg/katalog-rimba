import {useState,type CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Heading} from '../Stationery';
import VillaArt from '../VillaArt';

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState(''),premium=config.entitlements.customStyle;
  const colors=config.dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  const key=(color:{name:string;hex:string})=>color.hex+'|'+color.name,choice=colors.find(color=>key(color)===selected);
  return <div className="vs-sheet vs-dresscode">
    {premium&&<VillaArt kind="olive" className="vs-attire-olive"/>}
    <Heading>{t.dresscode}</Heading>
    <div className="vs-attire-note" data-vs-reveal="type">
      {premium&&<VillaArt kind="ribbon" className="vs-attire-ribbon"/>}
      {config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}
      {config.dressCode.description&&<p>{config.dressCode.description}</p>}
    </div>
    {colors.length>0&&<div className="vs-attire-palette" data-vs-reveal="type"><p>{locale==='id'?'Palet busana':'The attire palette'}</p><div className="vs-swatches" role="group" aria-label={locale==='id'?'Pilih warna busana':'Choose an attire colour'}>
      {colors.map((color,index)=><button key={key(color)+index} type="button" aria-pressed={selected===key(color)} onClick={()=>setSelected(key(color))}>
        <span className="vs-cloth" style={{'--vs-cloth':color.hex} as CSSProperties} aria-hidden="true"><i/><i/></span>
        <small><span>{color.name}</span><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="1.5"/></svg></small>
      </button>)}
    </div></div>}
    {config.dressCode.avoid.length>0&&<aside className="vs-attire-avoid" data-vs-reveal="type"><h4>{t.avoid}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
  </div>;
}

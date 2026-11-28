import {useState,type CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Botanical,Heading,PearlDivider} from '../Stationery';

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState(''),colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex));
  const key=(color:{name:string;hex:string})=>color.hex+'|'+color.name,choice=colors.find(color=>key(color)===selected);
  return <div className="pa-sheet pa-dresscode"><Botanical position="bottom"/><Heading>{t.dresscode}</Heading>
    {(config.dressCode.theme||config.dressCode.description)&&<div className="pa-attire-note" data-pa-reveal="type"><PearlDivider/>{config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}{config.dressCode.description&&<p>{config.dressCode.description}</p>}</div>}
    {colors.length>0&&<div className="pa-attire-palette" data-pa-reveal="type"><p>{locale==='id'?'Palet busana':'The attire palette'}</p><div className="pa-swatches" role="group" aria-label={locale==='id'?'Pilih warna busana':'Choose an attire colour'}>
      {colors.map((color,index)=><button type="button" key={key(color)+index} aria-pressed={selected===key(color)} onClick={()=>setSelected(key(color))}>
        <span className="pa-cloth" style={{'--pa-cloth':color.hex} as CSSProperties} aria-hidden="true"><i/><i/></span>
        <small><span>{color.name}</span><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="1.5"/></svg></small>
      </button>)}
    </div></div>}
    {config.dressCode.avoid.length>0&&<aside className="pa-attire-avoid" data-pa-reveal="type"><h4>{t.avoid}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note}</p>)}</aside>}
  </div>;
}

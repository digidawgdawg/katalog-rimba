import type {CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {SectionHeading,Ribbon} from '../Ornaments';
export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
 const dress=config.dressCode;
 return <div className="cr-section-inner cr-dresscode"><SectionHeading title={locale==='id'?'Warna untuk hari bahagia':'Colours for our day'}/><Ribbon/>{dress.theme&&<h3>{dress.theme}</h3>}{dress.description&&<p>{dress.description}</p>}<ul className="cr-pantone-palette" aria-label={locale==='id'?'Referensi warna busana':'Attire colour reference'}>{dress.colors.map((color,index)=><li key={index} data-dress-swatch><span className="cr-pantone-ink" style={{'--cr-swatch':/^#[a-f\d]{6}$/i.test(color.hex)?color.hex:'#D8D2C8'} as CSSProperties} aria-hidden="true"/><span>{color.name}</span></li>)}</ul>{dress.avoid.length>0&&<div className="cr-attire-avoid"><h4>{locale==='id'?'Mohon hindari':'Please avoid'}</h4>{dress.avoid.map((note,index)=><p key={index}>{note}</p>)}</div>}</div>;
}

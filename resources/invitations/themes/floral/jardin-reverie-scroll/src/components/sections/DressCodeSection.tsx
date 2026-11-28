import {useState,type CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Heading} from '../Stationery';

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),en=locale==='en',dress=config.dressCode,[selected,setSelected]=useState('');
  const validHex=(value:string)=>/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(value);
  const colors=dress.colors.filter(color=>color.name.trim()||validHex(color.hex)).map((color,index)=>({...color,key:index+':'+color.hex+':'+color.name,label:color.name.trim()||(en?'Colour ':'Warna ')+(index+1)}));
  const active=colors.find(color=>color.key===selected&&validHex(color.hex)),avoid=dress.avoid.filter(value=>value.trim());
  return <div className="jr-sheet jr-dresscode">
    <Heading>{t.dresscode}</Heading>
    {(dress.theme.trim()||dress.description.trim())&&<div className="jr-dress-intro">{dress.theme.trim()&&<h3 data-jr-reveal="heading">{dress.theme}</h3>}{dress.description.trim()&&<p data-jr-reveal="type">{dress.description}</p>}</div>}
    {colors.length>0&&<ul className="jr-swatches" aria-label={en?'Dress code colours':'Warna busana'}>{colors.map((color,index)=>{
      const valid=validHex(color.hex),sample=<><span className="jr-fabric" data-jr-reveal="fabric" data-color-available={valid} style={{...(valid?{'--jr-swatch':color.hex}:{}),'--jr-stagger':(index%4)*70+'ms'} as CSSProperties} aria-hidden="true"/><span className="jr-color-name">{color.label}</span></>;
      return <li key={color.key}>{valid?<button className="jr-color-option" type="button" aria-label={(en?'Choose colour: ':'Pilih warna: ')+color.label} aria-pressed={active?.key===color.key} onClick={()=>setSelected(color.key)}>{sample}<span className="jr-color-check" aria-hidden="true">{active?.key===color.key?'✓':''}</span></button>:<div className="jr-color-unavailable">{sample}<small>{en?'Colour reference unavailable':'Referensi warna belum tersedia'}</small></div>}</li>;
    })}</ul>}
    {active&&<p className="jr-feedback" role="status">{en?'Selected colour: ':'Warna dipilih: '}{active.label}</p>}
    {avoid.length>0&&<div className="jr-dress-avoid"><h3>{t.avoid}</h3><p>{avoid.join(', ')}</p></div>}
  </div>;
}

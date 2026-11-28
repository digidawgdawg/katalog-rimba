import {useState,type CSSProperties} from 'react';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Heading} from '../Stationery';
import GardenFlower from '../GardenFlower';

export default function DressCodeSection({dressCode,locale}:{dressCode:InvitationConfig['dressCode'];locale:Locale}){
  const t=getCopy(locale),en=locale==='en';
  const colors=dressCode.colors.filter(color=>/^#[\da-f]{6}$/i.test(color.hex));
  const [chosen,setChosen]=useState('');
  const selected=colors.find((color,index)=>`${color.hex}:${color.name}:${index}`===chosen);
  return <div className="bj-sheet bj-dresscode bj-garden-dress">
    <Heading>{t.dresscode}</Heading>
    <div className="bj-palette-paper">
      <GardenFlower kind="bouquet" className="bj-palette-bouquet"/>
      <div className="bj-palette-intro" data-bj-reveal="type"><p className="bj-palette-label">{en?'A garden palette':'Palet taman kita'}</p>{dressCode.theme&&<h3>{dressCode.theme}</h3>}{dressCode.description&&<p>{dressCode.description}</p>}</div>
      {colors.length>0&&<><ul className="bj-palette-list" aria-label={en?'Suggested attire colors':'Pilihan warna busana'}>{colors.map((color,index)=>{
        const key=`${color.hex}:${color.name}:${index}`,label=color.name||(en?'Colour ':'Warna ')+(index+1);
        return <li key={key}><button type="button" aria-pressed={chosen===key} onClick={()=>setChosen(key)}><span className="bj-fabric" style={{'--fabric-color':color.hex} as CSSProperties} aria-hidden="true"><i/><b/></span><span className="bj-fabric-name">{label}</span></button></li>;
      })}</ul><p className="bj-palette-feedback" role="status" aria-live="polite">{selected?`${en?'Your inspiration':'Inspirasi pilihan Anda'}: ${selected.name||selected.hex}`:(en?'Choose a shade for your outfit inspiration.':'Pilih warna untuk inspirasi busana Anda.')}</p></>}
      {dressCode.avoid.length>0&&<p className="bj-palette-note"><span>{t.avoid}</span>{dressCode.avoid.join(', ')}</p>}
      <GardenFlower kind="sprig" className="bj-palette-sprig"/>
    </div>
  </div>;
}

import {useState,type CSSProperties} from "react";
import type {InvitationConfig,Locale} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import {Bloom,Flourish} from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),en=locale==="en",[selected,setSelected]=useState("");
  const dress=config.dressCode,validHex=(value:string)=>/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(value);
  const colors=dress.colors.filter(color=>color.name.trim()||validHex(color.hex)).map((color,index)=>({...color,key:String(index)+":"+color.hex+":"+color.name,label:color.name||(en?"Colour ":"Warna ")+(index+1)}));
  const active=colors.find(color=>color.key===selected&&validHex(color.hex)),avoid=dress.avoid.filter(value=>value.trim());
  return <div className="av-section-inner av-dresscode">
    <h2>{t.dresscode}</h2><Flourish/>
    {(dress.theme||dress.description)&&<div className="av-dress-intro">{dress.theme&&<h3>{dress.theme}</h3>}{dress.description&&<p>{dress.description}</p>}</div>}
    {colors.length>0&&<ul className="av-swatches" aria-label={t.chooseColor}>{colors.map(color=>{
      const valid=validHex(color.hex);
      const sample=<><span className="av-fabric" data-color-available={valid} style={valid?{"--av-swatch":color.hex} as CSSProperties:undefined} aria-hidden="true"/><span className="av-color-name">{color.label}</span></>;
      return <li key={color.key}>{valid?<button type="button" className="av-color-option" aria-label={t.chooseColor+": "+color.label} aria-pressed={active?.key===color.key} onClick={()=>setSelected(color.key)}>{sample}<span className="av-color-check" aria-hidden="true">{active?.key===color.key?"✓":""}</span></button>:<div className="av-color-unavailable">{sample}<small>{en?"Colour reference unavailable":"Referensi warna belum tersedia"}</small></div>}</li>;
    })}</ul>}
    {active&&<p className="av-feedback" role="status">{t.colorSelected}: {active.label}</p>}
    {avoid.length>0&&<div className="av-dress-avoid"><h3>{en?"Please avoid":"Mohon hindari"}</h3><p>{avoid.join(", ")}</p></div>}
    <Bloom className="av-dress-bloom"/>
  </div>;
}

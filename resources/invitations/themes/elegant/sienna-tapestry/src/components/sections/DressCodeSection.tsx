import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Embroidery } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),en=locale==="en",[selected,setSelected]=useState("");
  const dress=config.dressCode,validHex=(value:string)=>/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(value);
  const colors=dress.colors.filter(color=>color.name.trim()||validHex(color.hex)).map((color,index)=>({...color,key:`${color.hex}:${color.name}:${index}`,label:color.name||(en?`Colour ${index+1}`:`Warna ${index+1}`)}));
  const selectedColor=colors.find(color=>color.key===selected&&validHex(color.hex)),avoid=dress.avoid.filter(value=>value.trim());
  return <div className="st-section-inner st-dresscode">
    <h2>{t.dresscode}</h2><Embroidery className="st-dress-flourish"/>
    <div className="st-dress-intro">{dress.theme&&<h3>{dress.theme}</h3>}{dress.description&&<p>{dress.description}</p>}</div>
    {colors.length>0&&<ul className="st-swatches" aria-label={t.chooseColor}>{colors.map(color=>{
      const valid=validHex(color.hex);
      const sample=<><span className="st-fabric" data-color-available={valid} style={valid?{"--st-swatch":color.hex} as CSSProperties:undefined} aria-hidden="true"/><span className="st-color-name">{color.label}</span></>;
      return <li key={color.key}>{valid?<button type="button" className="st-color-option" aria-pressed={selectedColor?.key===color.key} aria-label={`${t.chooseColor}: ${color.label}`} onClick={()=>setSelected(color.key)}>{sample}<span className="st-color-check" aria-hidden="true">{selectedColor?.key===color.key?"✓":""}</span></button>:<div className="st-color-unavailable">{sample}<small>{en?"Colour reference unavailable":"Referensi warna belum tersedia"}</small></div>}</li>;
    })}</ul>}
    {selectedColor&&<p role="status" className="st-feedback">{t.colorSelected}: {selectedColor.label}</p>}
    {avoid.length>0&&<div className="st-dress-avoid"><h3>{en?"Please avoid":"Mohon hindari"}</h3><p>{avoid.join(", ")}</p></div>}
  </div>;
}

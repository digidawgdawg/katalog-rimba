import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Bloom, Flourish } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const colors=config.dressCode.colors.filter(color=>color.name.trim()||color.hex.trim()),avoid=config.dressCode.avoid.filter(item=>item.trim());
  const theme=config.dressCode.theme.trim(),chosen=selected?colors.find(color=>color.hex.trim()===selected):undefined;
  return <div className="ov-section-inner ov-dresscode">
    {theme&&<p className="ov-dresscode-label" data-ol-reveal="type">{t.dresscode}</p>}
    <h2 data-ol-reveal="type">{theme||t.dresscode}</h2><Flourish/>
    {config.dressCode.description.trim()&&<p className="ov-dresscode-description" data-ol-reveal="type">{config.dressCode.description}</p>}
    {colors.length>0&&<div className="ov-dresscode-palette"><p className="ov-dresscode-label" data-ol-reveal="type">{t.chooseColor}</p>
      <div className="ov-swatches" role="group" aria-label={t.chooseColor}>{colors.map((color,index)=>{
        const hex=color.hex.trim(),valid=/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(hex);
        return <button key={index} type="button" disabled={!valid} aria-pressed={valid&&selected===hex} onClick={()=>setSelected(hex)} data-ol-reveal="swatch" data-ol-step={index%4}>
          <span className="ov-swatch-fabric" aria-hidden="true" style={valid?{"--ov-swatch":hex} as CSSProperties:undefined}/>
          <span className="ov-swatch-name">{color.name.trim()||`${locale==="en"?"Color":"Warna"} ${index+1}`}</span>
          {!valid&&<span className="ov-swatch-unavailable">{locale==="en"?"Color unavailable":"Warna belum tersedia"}</span>}
        </button>;
      })}</div>
    </div>}
    {chosen&&<p role="status" className="ov-feedback">{t.colorSelected}: {chosen.name.trim()||`${locale==="en"?"Color":"Warna"} ${colors.indexOf(chosen)+1}`}</p>}
    {avoid.length>0&&<div className="ov-dresscode-avoid" data-ol-reveal="type"><p className="ov-dresscode-label">{locale==="en"?"Please avoid":"Mohon hindari"}</p><ul>{avoid.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}
    <Bloom/>
  </div>;
}

import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Bloom, Flourish } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const colors=config.dressCode.colors.filter(color=>color.name.trim()||color.hex.trim()),avoid=config.dressCode.avoid.filter(item=>item.trim());
  const theme=config.dressCode.theme.trim(),chosen=selected?colors.find(color=>color.hex.trim()===selected):undefined;
  return <div className="iv-section-inner iv-dresscode">
    {theme&&<p className="iv-dresscode-label" data-ib-reveal="type">{t.dresscode}</p>}
    <h2 data-ib-reveal="type">{theme||t.dresscode}</h2><Flourish/>
    {config.dressCode.description.trim()&&<p className="iv-dresscode-description" data-ib-reveal="type">{config.dressCode.description}</p>}
    {colors.length>0&&<div className="iv-dresscode-palette"><p className="iv-dresscode-label" data-ib-reveal="type">{t.chooseColor}</p>
      <div className="iv-swatches" role="group" aria-label={t.chooseColor}>{colors.map((color,index)=>{
        const hex=color.hex.trim(),valid=/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(hex);
        return <button key={index} type="button" disabled={!valid} aria-pressed={valid&&selected===hex} onClick={()=>setSelected(hex)} data-ib-reveal="swatch" data-ib-step={index%4}>
          <span className="iv-swatch-fabric" aria-hidden="true" style={valid?{"--iv-swatch":hex} as CSSProperties:undefined}/>
          <span className="iv-swatch-name">{color.name.trim()||`${locale==="en"?"Color":"Warna"} ${index+1}`}</span>
          {!valid&&<span className="iv-swatch-unavailable">{locale==="en"?"Color unavailable":"Warna belum tersedia"}</span>}
        </button>;
      })}</div>
    </div>}
    {chosen&&<p role="status" className="iv-feedback">{t.colorSelected}: {chosen.name.trim()||`${locale==="en"?"Color":"Warna"} ${colors.indexOf(chosen)+1}`}</p>}
    {avoid.length>0&&<div className="iv-dresscode-avoid" data-ib-reveal="type"><p className="iv-dresscode-label">{locale==="en"?"Please avoid":"Mohon hindari"}</p><ul>{avoid.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}
    <Bloom/>
  </div>;
}

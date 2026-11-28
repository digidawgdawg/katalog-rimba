import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const dress=config.dressCode,colors=dress.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex)),avoid=dress.avoid.filter(item=>item.trim());
  if(!dress.theme.trim()&&!dress.description.trim()&&!colors.length&&!avoid.length)return null;
  const choice=colors.find(color=>color.hex===selected);
  return <div className="lv-section-inner lv-dresscode">
    <h2>{t.dresscode}</h2>
    <div className="lv-attire-copy">
      {dress.theme&&<h3 className="lv-attire-theme">{dress.theme}</h3>}
      {dress.description&&<p>{dress.description}</p>}
    </div>
    {colors.length>0&&<div className="lv-fabric-palette" role="group" aria-label={t.chooseColor}>
      {colors.map((color,index)=><button key={`${color.hex}-${index}`} type="button" className="lv-fabric-option" aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)}>
        <span className="lv-fabric-sample" style={{"--linen-swatch":color.hex} as CSSProperties} aria-hidden="true"><span className="lv-fabric-stitch"/></span>
        <span className="lv-fabric-name">{color.name||t.chooseColor}<svg className="lv-fabric-check" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="m3 8 3 3 7-7"/></svg></span>
        <small className="lv-fabric-code">{color.hex.toUpperCase()}</small>
      </button>)}
    </div>}
    {colors.length>0&&<p className="lv-attire-selection" role="status">{choice?`${t.colorSelected}: ${choice.name||choice.hex}`:locale==="id"?"Sentuh warna sebagai inspirasi busana Anda.":"Choose a color for your outfit inspiration."}</p>}
    {avoid.length>0&&<div className="lv-attire-avoid"><p>{locale==="id"?"Mohon hindari":"Please avoid"}</p><ul>{avoid.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}
  </div>;
}

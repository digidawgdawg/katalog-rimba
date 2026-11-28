import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Flourish } from "../Ornaments";
import BotanicalArt from "../BotanicalArt";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex)),picked=colors.find(color=>color.hex===selected);
  return <div className="ca-section-inner ca-dresscode"><h2>{t.dresscode}</h2><Flourish/>
    <div className="ca-attire-sheet"><p className="ca-attire-label">{locale==="id"?"Palet untuk merayakan bersama":"A palette to celebrate together"}</p>
      {config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}
      {config.dressCode.description&&<p>{config.dressCode.description}</p>}
      {colors.length>0&&<><div className="ca-swatches" role="group" aria-label={t.chooseColor} style={{"--ca-swatch-columns":Math.min(colors.length,4)} as CSSProperties}>{colors.map(color=><button key={color.hex+color.name} type="button" aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)}><span className="ca-silk-swatch" style={{backgroundColor:color.hex}} aria-hidden="true"><i>✓</i></span><small>{color.name}</small></button>)}</div><p role="status" aria-live="polite" className="ca-attire-status">{picked?`${t.colorSelected}: ${picked.name}`:locale==="id"?"Sentuh warna untuk inspirasi busana.":"Tap a color for your outfit inspiration."}</p></>}
      {config.dressCode.avoid.length>0&&<div className="ca-attire-avoid"><strong>{locale==="en"?"Please avoid":"Mohon hindari"}</strong><p>{config.dressCode.avoid.join(", ")}</p></div>}
      <BotanicalArt className="ca-attire-flower"/>
    </div>
  </div>;
}

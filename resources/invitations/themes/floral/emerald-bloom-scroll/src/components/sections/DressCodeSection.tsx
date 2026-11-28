import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Flourish } from "../Ornaments";
import BotanicalSpray from "../BotanicalSpray";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex));
  const selectedColor=colors.find(color=>color.hex===selected);
  return <div className="eb-section-inner eb-dresscode">
    <p className="eb-eyebrow">{locale==="id"?"Sentuhan untuk hari istimewa":"A touch for our special day"}</p>
    <h2>{t.dresscode}</h2><Flourish/>
    <div className="eb-atelier-card">
      <div className="eb-atelier-heading"><span className="eb-atelier-number" aria-hidden="true">EB</span><p>{locale==="id"?"Panduan busana tamu":"Guest attire guide"}</p></div>
      {config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}
      {config.dressCode.description&&<p className="eb-atelier-description">{config.dressCode.description}</p>}
      {colors.length>0&&<>
        <div className="eb-atelier-palette" role="group" aria-label={t.chooseColor} style={{"--eb-swatch-columns":Math.min(colors.length,4)} as CSSProperties}>
          {colors.map((color,index)=><button key={color.hex+color.name} type="button" aria-pressed={selected===color.hex} onClick={()=>setSelected(color.hex)}>
            <span className="eb-fabric" style={{backgroundColor:color.hex}} aria-hidden="true"><span>{String(index+1).padStart(2,"0")}</span><i>✓</i></span>
            <span className="eb-fabric-name">{color.name}</span>
          </button>)}
        </div>
        <p role="status" aria-live="polite" className="eb-atelier-selection">{selectedColor?`${t.colorSelected}: ${selectedColor.name}`:locale==="id"?"Sentuh warna untuk memilih inspirasi busana.":"Tap a color to choose your outfit inspiration."}</p>
      </>}
      {config.dressCode.avoid.length>0&&<div className="eb-atelier-avoid"><span>{locale==="id"?"Mohon hindari":"Please avoid"}</span><p>{config.dressCode.avoid.join(", ")}</p></div>}
      <span className="eb-atelier-flower" data-elegant-skip><BotanicalSpray/></span>
    </div>
  </div>;
}

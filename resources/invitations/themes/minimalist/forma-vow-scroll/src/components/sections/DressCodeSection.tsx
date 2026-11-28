import {useState,type CSSProperties} from "react";
import type {InvitationConfig,Locale} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import {accentInk} from "../../lib/presentation.mjs";
import {Flourish} from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const dress=config.dressCode,colors=dress.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex)).map((color,index)=>({...color,key:`${color.hex}:${color.name}:${index}`}));
  const active=colors.find(color=>color.key===selected),avoid=dress.avoid.filter(value=>value.trim());
  if(!dress.theme.trim()&&!dress.description.trim()&&!colors.length&&!avoid.length)return null;
  return <div className="fv-section-inner fv-dresscode">
    <h2>{t.dresscode}</h2><Flourish/>
    <div className="fv-attire-paper" data-elegant-skip="true">
      {dress.theme&&<h3 className="fv-attire-theme">{dress.theme}</h3>}
      {dress.description&&<p className="fv-attire-description">{dress.description}</p>}
      {colors.length>0&&<div className="fv-swatches fv-attire-palette" role="group" aria-label={t.chooseColor} style={{"--fv-palette-columns":colors.length===4?2:Math.min(3,colors.length)} as CSSProperties}>
        {colors.map((color,index)=><button key={color.key} className="fv-attire-option" type="button" aria-pressed={selected===color.key} onClick={()=>setSelected(color.key)}>
          <span className="fv-attire-color" aria-hidden="true" style={{backgroundColor:color.hex,color:accentInk(color.hex)}}>
            <svg className="fv-attire-folds" viewBox="0 0 100 140" fill="none"><path d="M22-6C8 35 57 57 32 146M57-6C35 35 91 78 66 146M84-6C61 46 112 95 94 146" stroke="currentColor" strokeOpacity=".12" strokeWidth=".8"/></svg>
            <span className="fv-attire-check"><svg width="15" height="15" viewBox="0 0 18 18" fill="none"><path d="m4 9 3 3 7-7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
          </span><small>{color.name||(locale==="id"?`Warna ${index+1}`:`Color ${index+1}`)}</small>
        </button>)}
      </div>}
      {active&&<p role="status" className="fv-feedback fv-attire-selection">{t.colorSelected}: {active.name}</p>}
      {avoid.length>0&&<aside className="fv-attire-avoid"><p>{locale==="en"?"Please avoid":"Mohon hindari"}</p><p>{avoid.join(", ")}</p></aside>}
    </div>
  </div>;
}

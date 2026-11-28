import { useState, type CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Bloom, Flourish } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex));
  const key=(color:{hex:string;name:string})=>color.hex+"|"+color.name;
  const choice=colors.find(color=>key(color)===selected);
  return <div className="sg-section-inner sg-dresscode">
    <p className="sg-attire-kicker">{locale==="en"?"Dressed for a beautiful day":"Selaras dalam perayaan"}</p>
    <h2>{t.dresscode}</h2><Flourish/>
    <div className="sg-attire-intro">
      <Bloom className="sg-attire-sprig"/>
      {config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}
      {config.dressCode.description&&<p>{config.dressCode.description}</p>}
    </div>
    {colors.length>0&&<div className="sg-attire-palette">
      <p className="sg-attire-label">{locale==="en"?"A palette to celebrate in":"Palet untuk hari bahagia"}</p>
      <div className="sg-swatches" role="group" aria-label={t.chooseColor}>
        {colors.map((color,index)=><button key={key(color)+index} type="button" aria-pressed={selected===key(color)} onClick={()=>setSelected(key(color))}>
          <span className="sg-fabric-sample" style={{"--sg-fabric-color":color.hex} as CSSProperties} aria-hidden="true"><i/></span>
          <small><span>{color.name}</span><svg className="sg-swatch-check" viewBox="0 0 20 20" aria-hidden="true" fill="none"><path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></small>
        </button>)}
      </div>
    </div>}
    <p role="status" className="sg-feedback sg-attire-feedback" data-elegant-skip>{choice?t.colorSelected+": "+choice.name:""}</p>
    {config.dressCode.avoid.length>0&&<aside className="sg-attire-avoid"><p className="sg-attire-label">{locale==="en"?"Please avoid":"Mohon hindari"}</p><p>{config.dressCode.avoid.join(", ")}</p></aside>}
  </div>;
}

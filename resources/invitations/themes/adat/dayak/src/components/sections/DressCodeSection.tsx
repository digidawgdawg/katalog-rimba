import {useState,type CSSProperties} from "react";
import type {InvitationConfig,Locale} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import {Art,SceneEdges,SectionHeading} from "../Ornaments";
import {BeadPendant,WeaveBand} from "../DayakCraft";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState(""),colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex));
  const key=(color:{hex:string;name:string})=>color.hex+"|"+color.name,choice=colors.find(color=>key(color)===selected);
  return <section className="dy-section dy-dresscode">
    <SceneEdges/><SectionHeading>{t.dresscode}</SectionHeading>
    <div className="dy-attire-note" data-dy-reveal="copy"><BeadPendant className="dy-attire-beads"/>{config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}{config.dressCode.description&&<p>{config.dressCode.description}</p>}</div>
    {colors.length>0&&<div className="dy-attire-palette" data-dy-reveal="copy"><p className="dy-eyebrow">{locale==="id"?"Palet busana":"The attire palette"}</p><div className="dy-swatches" role="group" aria-label={t.chooseColor}>
      {colors.map((color,index)=><button type="button" key={key(color)+index} aria-pressed={selected===key(color)} onClick={()=>setSelected(key(color))}>
        <span className="dy-cloth" style={{"--dy-cloth":color.hex} as CSSProperties} aria-hidden="true"><WeaveBand/></span>
        <small><span>{color.name}</span><svg className="dy-color-check" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="1.5"/></svg></small>
      </button>)}
    </div></div>}
    {config.dressCode.avoid.length>0&&<aside className="dy-attire-avoid" data-dy-reveal="copy"><p className="dy-eyebrow">{locale==="id"?"Mohon hindari":"Please avoid"}</p><p>{config.dressCode.avoid.join(", ")}</p></aside>}
    <Art file="dayak-bouquet.webp" className="dy-dresscode-bouquet"/>
  </section>;
}

import {useState,type CSSProperties} from "react";
import type {InvitationConfig,Locale} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import {Flourish} from "../Ornaments";
import {RoseStem} from "../RoseraieArt";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex));
  const key=(color:{hex:string;name:string})=>color.hex+"|"+color.name,choice=colors.find(color=>key(color)===selected);
  return <div className="rs-section-inner rs-dresscode rs-attire">
    <p className="rs-eyebrow">{locale==="en"?"The garden dress edit":"Berbusana dalam harmoni"}</p><h2>{t.dresscode}</h2><Flourish/>
    <div className="rs-attire-note"><RoseStem kind="sweetpea" className="rs-attire-flower"/>
      {config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}
      {config.dressCode.description&&<p>{config.dressCode.description}</p>}
    </div>
    {colors.length>0&&<div className="rs-attire-palette"><p className="rs-eyebrow">{locale==="en"?"Choose your shade":"Palet pilihan Anda"}</p>
      <div className="rs-swatches" role="group" aria-label={t.chooseColor}>{colors.map((color,index)=><button type="button" key={key(color)+index} aria-pressed={selected===key(color)} onClick={()=>setSelected(key(color))}>
        <span className="rs-cloth" style={{"--rs-cloth":color.hex} as CSSProperties} aria-hidden="true"><i/></span>
        <small>{color.name}<svg className="rs-color-check" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="1.5"/></svg></small>
      </button>)}</div>
    </div>}
    {config.dressCode.avoid.length>0&&<aside className="rs-attire-avoid"><p className="rs-eyebrow">{locale==="en"?"Please avoid":"Mohon hindari"}</p><p>{config.dressCode.avoid.join(", ")}</p></aside>}
  </div>;
}

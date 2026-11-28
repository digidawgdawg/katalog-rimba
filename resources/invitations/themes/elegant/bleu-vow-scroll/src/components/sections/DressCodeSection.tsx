import {useState,type CSSProperties} from "react";
import type {InvitationConfig,Locale} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import {Bloom,SectionHeading} from "../Ornaments";
import WarisanArt from "../WarisanArt";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}){
  const t=getCopy(locale),[selected,setSelected]=useState("");
  const colors=config.dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex));
  const colorKey=(color:{hex:string;name:string})=>color.hex+"|"+color.name;
  const choice=colors.find(color=>colorKey(color)===selected);
  return <div className="bv-section-inner bv-dresscode">
    <SectionHeading title={t.dresscode}/>
    {(config.dressCode.theme||config.dressCode.description)&&<div className="bv-attire-note">
      {config.entitlements.customStyle&&<WarisanArt kind="ribbon" className="bv-attire-ribbon"/>}
      {config.dressCode.theme&&<h3>{config.dressCode.theme}</h3>}
      {config.dressCode.description&&<p>{config.dressCode.description}</p>}
    </div>}
    {colors.length>0&&<div className="bv-attire-palette"><p>{locale==="id"?"Nuansa pilihan":"The colour palette"}</p>
      <div className="bv-swatches" role="group" aria-label={t.chooseColor}>
        {colors.map((color,index)=><button key={colorKey(color)+index} type="button" aria-pressed={selected===colorKey(color)} onClick={()=>setSelected(colorKey(color))}>
          <span className="bv-cloth" style={{"--bv-cloth":color.hex} as CSSProperties} aria-hidden="true"><i/><i/></span>
          <small><span>{color.name}</span><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="1.5"/></svg></small>
        </button>)}
      </div>
    </div>}
    {config.dressCode.avoid.length>0&&<aside className="bv-attire-avoid"><h4>{locale==="id"?"Mohon hindari":"Please avoid"}</h4>{config.dressCode.avoid.map((note,index)=><p key={index}>{note.replace(/^(?:mohon\s+hindari|please\s+avoid)\s*:?\s*/i,"")}</p>)}</aside>}
    {!config.entitlements.customStyle&&<Bloom/>}
  </div>;
}

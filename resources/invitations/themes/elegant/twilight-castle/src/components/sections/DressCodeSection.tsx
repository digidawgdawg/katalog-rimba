"use client";
import TwilightTitle from "@/components/shared/TwilightTitle";
import RoyalCrest from "@/components/shared/RoyalCrest";
import SceneBackground from "@/components/shared/SceneBackground";
import Stardust from "@/components/shared/Stardust";
import type {InvitationConfig} from "@/lib/config-types";
export default function DressCodeSection({dressCode}:{dressCode:InvitationConfig["dressCode"]}){
 const colors=dressCode.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex));
 return <section id="dresscode" className="snap-section flow-section twilight-royal-scene twilight-royal-dress">
  <SceneBackground scrim={.56} edgeFade/><Stardust count={12}/>
  <div className="twilight-royal-content"><header className="twilight-royal-heading" data-twilight-reveal="heading"><RoyalCrest/><TwilightTitle>Dress Code</TwilightTitle></header>
   <div className="twilight-dress-invitation"><p className="twilight-dress-theme" data-twilight-reveal="copy">{dressCode.theme}</p>{dressCode.description&&<p className="twilight-dress-description" data-twilight-reveal="copy" data-twilight-step="1">{dressCode.description}</p>}
   {colors.length>0&&<ul className="twilight-fabric-palette" aria-label="Warna busana">{colors.map((color,index)=><li key={color.hex+color.name}><span className="twilight-fabric-swatch" style={{backgroundColor:color.hex}} aria-hidden="true" data-twilight-reveal="swatch" data-twilight-step={String(Math.min(index,2))}/><span>{color.name}</span></li>)}</ul>}
   {dressCode.avoid.length>0&&<div className="twilight-dress-etiquette"><h3 data-twilight-reveal="copy">Catatan busana</h3><p data-twilight-reveal="copy" data-twilight-step="1">Mohon hindari {dressCode.avoid.filter(Boolean).join(", ")}.</p></div>}
   </div>
  </div>
 </section>;
}

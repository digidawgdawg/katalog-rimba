import type { CSSProperties } from "react";
import type { InvitationConfig, Locale } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import { Art, LineIcon, Peonies, SeigaihaFan, SectionTitle, motionProps } from "../Ornaments";

export default function DressCodeSection({config,locale}:{config:InvitationConfig;locale:Locale}) {
  const t=getCopy(locale),dress=config.dressCode;
  const colors=dress.colors.filter(color=>/^#[a-f\d]{6}$/i.test(color.hex)),avoid=dress.avoid.filter(item=>item.trim());
  if(!dress.theme.trim()&&!dress.description.trim()&&!colors.length&&!avoid.length)return null;
  return <div className="eh-dress">
    {/* Reference "Dresscode": card zoom-in 1300/700, fan zoom-in 2500/1100, flowers zoom-in 2500/1100, title and list fade-up 1000;
        the room closes on mountains and landscape zoom-out-up 3000/1200. */}
    <div className="eh-dress-card" {...motionProps({reveal:"zoom-in",duration:1300,delay:700})}>
      <SeigaihaFan className="eh-dress-fan" reveal="zoom-in" duration={2500} delay={1100}/>
      <SectionTitle title={t.dressTitle} lead={dress.description||t.dressIntro} reveal="fade-up"/>
      <div className="eh-dress-icons" aria-hidden="true" {...motionProps({reveal:"zoom-in",duration:1300,delay:700})}><LineIcon kind="suit"/><LineIcon kind="dress"/></div>
      <Peonies className="eh-dress-peonies" reveal="zoom-in" duration={2500} delay={1100} gap={0} sway={4}/>
    </div>
    {dress.theme&&<h3 {...motionProps({reveal:"fade-up",duration:1000})}>{dress.theme}</h3>}
    {colors.length>0&&<ul className="eh-swatches" {...motionProps({reveal:"fade-up",duration:1000})}>{colors.map((color,index)=><li key={`${color.hex}-${index}`} data-dress-swatch><span style={{"--swatch":color.hex} as CSSProperties} aria-hidden="true"/>{color.name||color.hex.toUpperCase()}</li>)}</ul>}
    <Art name="ink-mountains" className="eh-dress-mountains" reveal="zoom-out-up" duration={3000} delay={1200}/>
    {avoid.length>0&&<div className="eh-avoid"><h4>{t.avoid}</h4><ul>{avoid.map((item,index)=><li key={index}>{item}</li>)}</ul></div>}
  </div>;
}

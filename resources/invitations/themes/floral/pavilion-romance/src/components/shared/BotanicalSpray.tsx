import type { CSSProperties } from "react";
import PaintedBotanical from "./PaintedBotanical";

export const botanicalAsset = (file: string) => `${process.env.NEXT_PUBLIC_RENDERER_BASE ?? ""}/images/refresh-v2/${file}.webp`;
export const flowers = ["eucalyptus", "delphinium", "rose-ivory", "sweet-pea", "rose-blush"] as const;
/** Ground band rooted in a section's bottom edge: the painted rose meadow, not a picket row of seven identical stems. */
export function BotanicalBand({style}:{style?:CSSProperties}) { return <span className="pavilion-botanical-band" aria-hidden="true" style={{...style,animation:undefined}}><PaintedBotanical file="MeadowBloomBand.webp" className="pavilion-band-art"/></span>; }
export function FlowerStem({flower="rose-ivory",index=0,className="",style}:{flower?:typeof flowers[number];index?:number;className?:string;style?:CSSProperties}) {
  return <span className={`pavilion-stem ${className}`} data-stem={flower} style={{"--stem-duration":`${11+index*1.7}s`,"--stem-phase":`${-index*2.3}s`,...style} as CSSProperties}><img className="pavilion-stem-art" src={botanicalAsset(flower)} alt="" aria-hidden="true" width="440" height="660" loading="lazy" decoding="async" onError={e=>{e.currentTarget.hidden=true;}}/></span>;
}
export default function BotanicalSpray({className="",style,compact=false}:{className?:string;style?:CSSProperties;compact?:boolean}) {
  return <span className={`pavilion-botanical-spray ${className}`} data-pavilion-bouquet aria-hidden="true" style={{...style,animation:undefined}}>{(compact?[flowers[0],flowers[2],flowers[4]]:flowers).map((flower,index)=><FlowerStem key={flower} flower={flower} index={index}/>)}</span>;
}

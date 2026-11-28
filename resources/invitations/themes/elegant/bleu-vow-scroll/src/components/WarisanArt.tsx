import {asset} from "../lib/presentation.mjs";

type Kind="magnolia"|"ribbon"|"swallow";
const sizes:Record<Kind,[number,number]>={magnolia:[480,613],ribbon:[275,500],swallow:[348,300]};

export default function WarisanArt({kind,className=""}:{kind:Kind;className?:string}){
  const [width,height]=sizes[kind];
  return <span className={`bv-warisan-art bv-warisan-${kind} ${className}`} aria-hidden="true"><img src={asset(`images/bleu-${kind}-v2.webp`)} width={width} height={height} alt="" loading="lazy" decoding="async" draggable={false}/></span>;
}

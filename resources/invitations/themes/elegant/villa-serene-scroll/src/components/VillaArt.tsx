import {asset} from '../lib/presentation.mjs';

type Kind='olive'|'ribbon'|'villa';
const sizes:Record<Kind,[number,number]>={olive:[480,733],ribbon:[280,500],villa:[640,453]};
export default function VillaArt({kind,className='',eager=false}:{kind:Kind;className?:string;eager?:boolean}){
  const [width,height]=sizes[kind];
  return <span className={`vs-warisan-art vs-art-${kind} ${className}`} aria-hidden="true"><img src={asset(`villa-${kind}-v2`)} width={width} height={height} alt="" loading={eager?'eager':'lazy'} decoding="async" draggable={false}/></span>;
}

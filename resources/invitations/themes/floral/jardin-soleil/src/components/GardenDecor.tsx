import type {CSSProperties} from 'react';
import {asset} from '../lib/presentation.mjs';

export function GardenEdges({side='right'}:{side?:'left'|'right'}){
  return <div className={`jl-garden-edge jl-garden-edge-${side}`} aria-hidden="true"><span data-jardin-ambient="flowers"><img src={asset('images/garden-v2/garden-corner.webp')} width={667} height={1000} alt="" loading="lazy" decoding="async"/></span></div>;
}

export function FallingPetals(){
  return <div className="jl-petal-viewport" aria-hidden="true"><div className="jl-falling-petals" data-jardin-ambient="petals">{[8,26,47,71,89].map((position,index)=><span key={position} className="jl-petal-flight" style={{left:`${position}%`,'--jl-fall-duration':`${23+index*3}s`,'--jl-fall-delay':`${index*-6.7}s`,'--jl-petal-drift':`${index%2?-32:26}px`} as CSSProperties}><img src={asset(`images/garden-v2/petal-${index%2?'butter':'coral'}.webp`)} width={160} height={107} alt="" decoding="async"/></span>)}</div></div>;
}

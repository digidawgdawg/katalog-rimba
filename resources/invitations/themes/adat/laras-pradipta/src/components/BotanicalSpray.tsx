import type {CSSProperties} from 'react';
import {asset} from '../lib/presentation.mjs';

export default function BotanicalSpray({className=''}:{className?:string}){
  return <div className={`lp-botanical-spray ${className}`} data-lp-ambient aria-hidden="true">
    {['janur','jasmine','champaca','dahlia'].map((flower,index)=><span className={`lp-stem-slot lp-stem-${flower}`} key={flower} data-lp-stem={flower}>
      <img src={asset(`images/refresh-v2/${flower}.webp`)} width={440} height={660} alt="" loading="lazy" decoding="async" style={{'--lp-stem-duration':`${12+index*3}s`,'--lp-stem-phase':`${index*-2.3}s`} as CSSProperties}/>
    </span>)}
  </div>;
}

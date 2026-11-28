import type {ReactNode} from 'react';
import {asset} from '../lib/presentation.mjs';

export default function HeritageMediaFrame({children,kind='photo'}:{children:ReactNode;kind?:'photo'|'film'}){
  return <div className={`lp-media-frame lp-media-frame-${kind}`} data-lp-media-frame={kind} data-lp-reveal="photo">
    <div className="lp-media-window">{children}</div>
    <span className="lp-frame-carvings" aria-hidden="true">{['top-left','top-right','bottom-right','bottom-left'].map(corner=><img className={`lp-carved-corner lp-carved-corner-${corner}`} src={asset('images/refresh-v2/corner.webp')} width={384} height={384} alt="" loading="lazy" decoding="async" key={corner}/>)}</span>
  </div>;
}

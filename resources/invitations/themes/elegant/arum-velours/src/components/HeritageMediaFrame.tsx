import type {ReactNode} from 'react';
import { art } from './Ornaments';

/** Portrait photos sit on an ivory mount ruled in gold, tilted by the gallery; film and the
 *  gallery's lead photograph sit in the gold landscape frame. */
export default function HeritageMediaFrame({children,kind='photo',landscape=kind==='film'}:{children:ReactNode;kind?:'photo'|'film';landscape?:boolean}){
  return <div className={`ar-media-frame ar-media-frame-${kind} ${landscape?'ar-media-frame-landscape':''}`} data-ar-media-frame={kind} data-ar-reveal={kind==='film'?'zoom-out':'zoom-in'}>
    <div className="ar-media-window">{children}</div>
    {landscape&&<img className="ar-landscape-frame" src={art('frame-landscape.webp')} alt="" aria-hidden="true" width="960" height="640" loading="lazy" decoding="async"/>}
  </div>;
}

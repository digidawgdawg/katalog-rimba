import type {InvitationConfig,Locale} from '../../lib/config-types';
import {safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {FrameWreath,Ornament,Portrait,reveal} from '../Botanica';

/**
 * The cover's staged entrance, after the reference: the eyebrow drifts down and the names open
 * (150–200ms), the framed photograph rises (500ms), then the wreath settles from 800ms.
 */
export const COVER_STAGES={eyebrow:150,names:200,hashtag:150,frame:500,wreath:800} as const;

/**
 * The first page under the lifted opening: the couple's photograph in a capsule inside the painted
 * songket frame, wreathed in protea, dahlias and olive leaves, then the title, names and hashtag.
 */
export default function CoverSection({couple,title,locale='id',heroSrc}:{couple:InvitationConfig['couple'];title?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true);
  return <div className="pb-cover" data-has-photo={!!hero}>
    <div className="pb-cover-stage">
      <div className="pb-frame-stage" {...reveal('zoom-up',COVER_STAGES.frame)}>
        <Portrait shape="capsule" src={hero} alt={`${couple.bride.name} & ${couple.groom.name}`} fallback={couple.bride.name.slice(0,1)} priority/>
        <Ornament name="pb-frame" className="pb-frame" eager/>
      </div>
      <FrameWreath start={COVER_STAGES.wreath}/>
    </div>
    <p className="pb-eyebrow" {...reveal('fall',COVER_STAGES.eyebrow)}>{title||t.cover}</p>
    <h1 className="pb-heading pb-names" {...reveal('zoom',COVER_STAGES.names)}><span>{couple.bride.name}</span> <span className="pb-amp">&amp;</span> <span>{couple.groom.name}</span></h1>
    {couple.hashtag&&<p className="pb-hashtag" {...reveal('rise',COVER_STAGES.hashtag)}>{couple.hashtag}</p>}
  </div>;
}

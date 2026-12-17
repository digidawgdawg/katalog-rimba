import type {InvitationConfig,Locale} from '../../lib/config-types';
import {formatDate,safeUrl} from '../../lib/presentation.mjs';
import {getCopy} from '../../lib/i18n';
import {Butterfly,Ornament,OvalPhoto,Plant,Ribbon,aos} from '../Stationery';

/**
 * The page waiting under the top cover, after the reference's cover: the misty garden settles
 * (zoom-out 2300/500), faded trees, cypress and blossoming trees rise at each side (1400–2500ms), the
 * mauve oval arrives with flowers gathering round it (800–1050ms) and two butterflies drop in; the title
 * and names zoom in last (2500/1800), then the date and hashtag.
 */
export default function CoverSection({couple,weddingDate,title,guest='',locale='id',heroSrc}:{couple:InvitationConfig['couple'];weddingDate:string;title?:string;guest?:string;locale?:Locale;heroSrc?:string}){
  const t=getCopy(locale),hero=safeUrl(heroSrc,true);
  return <div className="fg-cover" data-has-photo={!!hero}>
    <span className="fg-cover-mist" {...aos('zoom-out',2300,500)}/>
    <Ornament name="fg-tree-faded" className="fg-cover-faded fg-cover-faded-left" eager motion={aos('fade-up',3000,2500)}/>
    <Ornament name="fg-tree-faded" className="fg-cover-faded fg-cover-faded-right" eager motion={aos('fade-up',3000,2500)}/>
    <Plant name="fg-tree-cypress" className="fg-cover-cypress fg-cover-cypress-left" eager sway={6} motion={aos('fade-up',2800,1600)}/>
    <Plant name="fg-tree-saplings" className="fg-cover-cypress fg-cover-cypress-right" eager sway={5} motion={aos('fade-up',2800,1600)}/>
    <Plant name="fg-tree-blossom" className="fg-cover-blossom fg-cover-blossom-left" eager sway={7} motion={aos('fade-up',2600,1400)}/>
    <Plant name="fg-tree-blossom" className="fg-cover-blossom fg-cover-blossom-right" eager sway={7} motion={aos('fade-up',2600,1400)}/>
    <div className="fg-cover-copy fg-cover-head">
      <p className="fg-eyebrow" {...aos('fade-down',2500,1800)}>{title||t.cover}</p>
      <h1 className="fg-script fg-names" {...aos('zoom-in',2500,1800)}><span>{couple.bride.name}</span><span className="fg-amp">&amp;</span><span>{couple.groom.name}</span></h1>
    </div>
    <div className="fg-cover-stage">
      <Ornament name="fg-garland-blossom" className="fg-cover-crown" eager motion={aos('fade-down',2200,850)}/>
      <OvalPhoto tone="mauve" src={hero} alt={`${couple.bride.name} & ${couple.groom.name}`} fallback={couple.bride.name.slice(0,1)} priority motion={aos('zoom-out',1600,300)}/>
      <Plant name="fg-stem-iris" className="fg-cover-stem fg-cover-stem-left" eager sway={4} origin="70% 100%" motion={aos('zoom-in-up',2300,900)}/>
      <Plant name="fg-stem-cosmos" className="fg-cover-stem fg-cover-stem-right" eager sway={4} origin="30% 100%" motion={aos('zoom-in-up',2300,900)}/>
      <Plant name="fg-bouquet-left" className="fg-cover-bouquet fg-cover-bouquet-left" eager sway={4} origin="20% 100%" motion={aos('zoom-in-up',2700,1050)}/>
      <Plant name="fg-bouquet-right" className="fg-cover-bouquet fg-cover-bouquet-right" eager sway={4} origin="80% 100%" motion={aos('zoom-in-up',2500,1000)}/>
      <Plant name="fg-peony" className="fg-cover-peony" eager sway={7} motion={aos('zoom-in',2000,800)}/>
      <Butterfly tone="pink" className="fg-cover-butterfly-1" motion={aos('fade-down',1200,1850)}/>
      <Butterfly tone="lilac" className="fg-cover-butterfly-2" motion={aos('fade-down',1200,750)}/>
    </div>
    <div className="fg-cover-copy fg-cover-foot">
      <p className="fg-date" {...aos('fade-up',2500,1800)}>{formatDate(weddingDate,locale)}</p>
      {guest&&<p className="fg-guest" {...aos('fade-up',2500,1900)}><small>{t.for}</small><strong>{guest}</strong></p>}
      {couple.hashtag&&<p className="fg-hashtag" {...aos('fade-down',2500,1800)}>{couple.hashtag}</p>}
    </div>
    <Ribbon className="fg-cover-ribbon" motion={aos('fade-up',2000,1200)}/>
  </div>;
}

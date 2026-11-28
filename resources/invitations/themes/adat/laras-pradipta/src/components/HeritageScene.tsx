import {asset} from '../lib/presentation.mjs';
import BotanicalSpray from './BotanicalSpray';

export default function HeritageScene({className='',eager=false}:{className?:string;eager?:boolean}){
  return <div className={`lp-heritage-scene ${className}`} aria-hidden="true">
    <img className="lp-scene-garden" src={asset('images/refresh-v2/garden.webp')} width={1024} height={1536} alt="" loading={eager?'eager':'lazy'} fetchPriority={eager?'high':undefined} decoding="async"/>
    <img className="lp-scene-joglo" src={asset('images/refresh-v2/joglo.webp')} width={1000} height={667} alt="" loading={eager?'eager':'lazy'} decoding="async"/>
    {['left','right'].map(side=><img className={`lp-scene-gunungan lp-scene-gunungan-${side}`} src={asset('images/refresh-v2/gunungan.webp')} width={500} height={750} alt="" loading="lazy" decoding="async" key={side}/>)}
    <BotanicalSpray className="lp-scene-blooms lp-scene-blooms-left"/><BotanicalSpray className="lp-scene-blooms lp-scene-blooms-right"/>
  </div>;
}

import {asset} from '../lib/presentation.mjs';

const flowers={garland:{width:1200,height:777},bouquet:{width:650,height:877},sprig:{width:450,height:693},swag:{width:900,height:391}};

export default function GardenFlower({kind,className=''}:{kind:keyof typeof flowers;className?:string}){
  return <span className={`bj-garden-flower bj-garden-${kind} ${className}`} data-bj-flower aria-hidden="true"><img src={asset(`refresh/bleuet-${kind}-v2`)} {...flowers[kind]} alt="" loading="lazy" decoding="async"/></span>;
}

import type {CSSProperties} from 'react';

export const jardinAsset=(name:string)=>'/assets/renderers/jardin-reverie-scroll/images/'+name;

const flowers={
  foliage:'jardin-foliage-v2.webp',climbing:'jardin-climbing-rose-v3.webp',
  hanging:'jardin-hanging-blossom-v3.webp',peony:'jardin-peony-v3.webp',delphinium:'jardin-delphinium-v3.webp',
};
const compositions={vine:['foliage','climbing'],canopy:['hanging'],meadow:['peony','delphinium'],portrait:['climbing','peony'],sprig:['delphinium'],rose:['climbing']} as const;
const motion={
  foliage:{layer:10,depth:.35,sway:14200},hanging:{layer:15,depth:.5,sway:16800},
  climbing:{layer:20,depth:.75,sway:18600},delphinium:{layer:30,depth:1.05,sway:15100},
  peony:{layer:40,depth:1.3,sway:21300},
} as const;
type Butterfly=false|true|'gold'|'profile';
export function GardenEdges({side='left',composition='vine',butterfly=false}:{side?:'left'|'right';composition?:keyof typeof compositions;butterfly?:Butterfly}){
  const wing=butterfly==='gold'?'jardin-butterfly-gold-wing-v3.webp':'jardin-butterfly-wing-v2.webp';
  return <span className={'jr-garden-edge jr-garden-edge-'+side+' jr-garden-'+composition} data-jr-garden="true" aria-hidden="true">
    <span className="jr-garden-depth">
    {compositions[composition].map((name,index)=><span key={name} className={'jr-ornament jr-ornament-'+name} data-jr-layer={motion[name].layer} style={{'--jr-layer-order':index,'--jr-sway-time':motion[name].sway+(side==='right'?1700:0)+'ms',zIndex:motion[name].layer} as CSSProperties}>
      <span className="jr-asset-depth" data-jr-garden-depth={motion[name].depth}><span className="jr-ornament-entrance"><span className="jr-ornament-sway"><img src={jardinAsset(flowers[name])} width={name==='peony'?760:600} height={name==='peony'?507:900} alt="" loading="lazy" decoding="async"/></span></span></span>
    </span>)}
    {butterfly&&<span className={'jr-butterfly'+(butterfly==='profile'?' jr-butterfly-perched':'')+(butterfly==='gold'?' jr-butterfly-gold':'')} data-jr-layer="50" style={{'--jr-layer-order':compositions[composition].length,'--jr-flight-time':side==='right'?'17700ms':'16000ms',zIndex:50} as CSSProperties}><span className="jr-ornament-entrance"><span className="jr-butterfly-flight"><span className="jr-butterfly-shape">
      {butterfly==='profile'?<img className="jr-butterfly-profile" src={jardinAsset('jardin-butterfly-side-v3.webp')} width="420" height="420" alt="" loading="lazy" decoding="async"/>:<>
        <span className="jr-butterfly-wing jr-butterfly-wing-left"><img src={jardinAsset(wing)} width="420" height="420" alt="" loading="lazy" decoding="async"/></span>
        <span className="jr-butterfly-wing jr-butterfly-wing-right"><img src={jardinAsset(wing)} width="420" height="420" alt="" loading="lazy" decoding="async"/></span>
        <img className="jr-butterfly-body" src={jardinAsset('jardin-butterfly-body-v2.webp')} width="240" height="480" alt="" loading="lazy" decoding="async"/>
      </>}
    </span></span></span></span>}
    </span>
  </span>;
}

export function SectionGarden({id}:{id:string}){
  if(id==='greeting')return <GardenEdges composition="canopy" side="right"/>;
  if(id==='akad')return <GardenEdges composition="rose" side="right"/>;
  if(id==='resepsi')return <GardenEdges composition="sprig"/>;
  if(id==='dresscode')return <GardenEdges composition="meadow" side="right"/>;
  if(id==='rundown')return <GardenEdges composition="sprig"/>;
  if(id==='gift')return <GardenEdges composition="rose" side="right"/>;
  if(id==='closing')return <><GardenEdges composition="canopy"/><GardenEdges composition="meadow" side="right" butterfly="gold"/></>;
  return null;
}

export function GardenPetals(){
  return <div className="jr-petals" aria-hidden="true">{Array.from({length:9},(_,i)=><span key={i} style={{'--petal-left':`${(i*31+7)%100}%`,'--petal-delay':`${-i*1.8}s`,'--petal-time':`${14+i%4*2}s`,'--petal-drift':`${i%2?-38:42}px`,'--petal-size':`${12+i%3*4}px`} as CSSProperties}><img src={jardinAsset('jardin-petal-v1.webp')} width="40" height="40" alt=""/></span>)}</div>;
}

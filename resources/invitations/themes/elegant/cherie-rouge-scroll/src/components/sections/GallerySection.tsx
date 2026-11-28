import {useEffect,useRef} from 'react';
import PhotoLightbox from '../../../../../../_shared/components/PhotoLightbox';
import type {Locale,Photo} from '../../lib/config-types';
import {SectionHeading} from '../Ornaments';

export default function GallerySection({photos,locale}:{photos:Photo[];locale:Locale}){
 const en=locale==='en',pointer=useRef(false);
 useEffect(()=>{
  const release=()=>{pointer.current=false;};
  window.addEventListener('pointerup',release,true);window.addEventListener('pointercancel',release,true);window.addEventListener('blur',release);
  return()=>{window.removeEventListener('pointerup',release,true);window.removeEventListener('pointercancel',release,true);window.removeEventListener('blur',release);};
 },[]);
 return <div className="cr-gallery"><SectionHeading title={en?'The moments we keep':'Kenangan yang kami simpan'}/><PhotoLightbox photos={photos} locale={locale} prefix="cr" showNavigation={false} renderGallery={({photos:items,openPhoto,isOpen})=><div className="cr-film" data-gallery-open={isOpen?'true':'false'}>
  {[0,1].map(row=>{
   const indices=items.map((_,index)=>index).filter(index=>index%2===row);
   if(!indices.length)return null;
   const still=indices.length===1;
   return <div className={'cr-film-window cr-film-row-'+row} key={row} data-still={still?'true':'false'} onPointerDownCapture={()=>{pointer.current=true;}} onPointerUpCapture={()=>{pointer.current=false;}} onPointerCancel={()=>{pointer.current=false;}} onFocusCapture={event=>{
    const button=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-cr-original]');
    if(!button||pointer.current)return;
    const window=event.currentTarget;
    // Keyboard and restored focus enter a stable native scroller; no original remains offscreen in a translated loop.
    window.dataset.manual='true';
    window.scrollTo({left:button.offsetLeft-(window.clientWidth-button.clientWidth)/2,behavior:'instant'});
   }}><div className="cr-film-strip"><div className="cr-film-set">{indices.map((index,position)=><button key={index} type="button" className={(position+row)%3===1?'cr-film-wide':'cr-film-portrait'} data-cr-original={index} aria-label={(en?'Enlarge photo ':'Perbesar foto ')+(index+1)} onClick={event=>openPhoto(index,event.currentTarget)}><img src={items[index].src} alt={items[index].alt} draggable={false} loading="lazy" decoding="async"/></button>)}</div>{!still&&<div className="cr-film-set" aria-hidden="true">{indices.map((index,position)=><button key={index} type="button" tabIndex={-1} aria-hidden="true" className={(position+row)%3===1?'cr-film-wide':'cr-film-portrait'} onClick={event=>openPhoto(index,event.currentTarget.closest('.cr-film')?.querySelector<HTMLButtonElement>('[data-cr-original="'+index+'"]')||event.currentTarget)}><img src={items[index].src} alt="" draggable={false} loading="lazy" decoding="async"/></button>)}</div>}</div></div>;
  })}
  <p className="cr-gallery-hint">{en?'Tap a photograph to see it in full.':'Sentuh foto untuk melihatnya utuh.'}</p>
 </div>}/></div>;
}

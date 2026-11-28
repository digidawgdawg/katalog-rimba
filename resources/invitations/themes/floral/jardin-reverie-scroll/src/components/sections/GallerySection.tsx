import {useRef,useState} from 'react';
import PhotoLightbox,{type GalleryTrackProps} from '../../../../../../_shared/components/PhotoLightbox';
import type {Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {safeUrl} from '../../lib/presentation.mjs';
import {Heading} from '../Stationery';
import {GardenEdges} from '../GardenDecor';

type AlbumPhoto={src:string;alt:string};

function AlbumImage({photo,index,openPhoto,locale}:{photo:AlbumPhoto;index:number;openPhoto:GalleryTrackProps['openPhoto'];locale:Locale}) {
  const [failed,setFailed]=useState(''),src=safeUrl(photo.src,true),en=locale==='en';
  if(!src||failed===src)return <div className="jr-album-error" role="status">
    <p>{en?'This photo could not be loaded.':'Foto ini belum dapat dimuat.'}</p>
    <button type="button" className="jr-text-button" onClick={event=>{event.currentTarget.closest<HTMLUListElement>('.jr-album-track')?.focus({preventScroll:true});setFailed('');}}>{en?'Try again':'Coba lagi'}</button>
  </div>;
  return <button type="button" className="jr-album-zoom" data-photo={index} tabIndex={-1} aria-label={(en?'Enlarge photo ':'Perbesar foto ')+(index+1)} onClick={event=>openPhoto(index,event.currentTarget)}>
    <img src={src} alt={photo.alt||getCopy(locale).photo+' '+(index+1)} data-jr-reveal="album" draggable={false} loading="lazy" decoding="async" onError={()=>setFailed(src)}/>
  </button>;
}

export function PhotoAlbum({photos,openPhoto,locale}:{photos:AlbumPhoto[];openPhoto:GalleryTrackProps['openPhoto'];locale:Locale}) {
  const track=useRef<HTMLUListElement>(null);
  const drag=useRef<{x:number;y:number;left:number;pointer:number}|null>(null),dragged=useRef(false);
  const position=useRef(0),[current,setCurrent]=useState(0);
  const en=locale==='en',multiple=photos.length>1;
  if(!photos.length)return null;

  function release() {
    const node=track.current,start=drag.current;
    drag.current=null;
    node?.removeAttribute('data-album-dragging');
    if(start&&node?.hasPointerCapture(start.pointer))node.releasePointerCapture(start.pointer);
  }

  function nearestPhoto() {
    const node=track.current;
    if(!node)return 0;
    const first=node.children[0] as HTMLElement|undefined,second=node.children[1] as HTMLElement|undefined;
    if(!first||!second)return 0;
    const step=second.offsetLeft-first.offsetLeft;
    return Math.max(0,Math.min(photos.length-1,Math.round((node.scrollLeft+node.clientWidth/2-first.offsetLeft-first.clientWidth/2)/(step||1))));
  }

  function announce(index:number) {
    if(position.current!==index){position.current=index;setCurrent(index);}
  }

  function move(key:string,target:EventTarget) {
    const node=track.current;
    if(!node)return;
    const current=nearestPhoto();
    const index=key==='Home'?0:key==='End'?photos.length-1:Math.max(0,Math.min(photos.length-1,current+(key==='ArrowRight'?1:-1)));
    const next=node.children[index] as HTMLElement|undefined;
    if(!next)return;
    if(target!==node)(next.querySelector<HTMLButtonElement>('[data-photo],.jr-album-error button')||node).focus({preventScroll:true});
    // Keyboard travel settles immediately, so repeated keys and Enter always address the same print.
    node.scrollTo({left:next.offsetLeft-(node.clientWidth-next.clientWidth)/2,behavior:'instant'});
    announce(index);
  }

  return <div className="jr-album-book" data-single={!multiple}>
    <div className="jr-album-garden" aria-hidden="true">
      <GardenEdges composition="portrait"/>
      <GardenEdges composition="canopy" side="right" butterfly="gold"/>
    </div>
    <p id="jr-album-guide" className="jr-album-assistive">{multiple?(en?'Use the left and right arrow keys to browse photos, Home and End for the first and last photo, and Enter to enlarge.':'Gunakan panah kiri dan kanan untuk berpindah foto, Home dan End untuk foto pertama dan terakhir, lalu Enter untuk memperbesar.'):(en?'Press Enter to enlarge the photograph.':'Tekan Enter untuk memperbesar foto.')}</p>
    <p id="jr-album-position" className="jr-album-assistive" role="status" aria-live="polite" aria-atomic="true">{en?'Photo':'Foto'} {Math.min(current+1,photos.length)} {en?'of':'dari'} {photos.length}</p>
    <ul className="jr-album-track" ref={track} tabIndex={0} aria-describedby="jr-album-guide jr-album-position" aria-label={en?'Photo album':'Album foto kenangan'} onScroll={()=>announce(nearestPhoto())} onKeyDown={event=>{
      if((event.key==='Enter'||event.key===' ')&&event.target===event.currentTarget) {
        const index=nearestPhoto(),button=track.current?.children[index]?.querySelector<HTMLButtonElement>('[data-photo]');
        if(button){event.preventDefault();event.stopPropagation();openPhoto(index,button);}
        return;
      }
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();event.stopPropagation();move(event.key,event.target);
    }} onPointerDown={event=>{
      dragged.current=false;
      if(event.pointerType==='mouse'&&event.isPrimary&&event.button===0)drag.current={x:event.clientX,y:event.clientY,left:event.currentTarget.scrollLeft,pointer:event.pointerId};
    }} onPointerMove={event=>{
      const start=drag.current;
      if(!start)return;
      if(event.buttons===0){release();return;}
      const dx=event.clientX-start.x,dy=event.clientY-start.y;
      if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)) {
        dragged.current=true;
        event.currentTarget.setAttribute('data-album-dragging','true');
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.scrollLeft=start.left-dx;
        event.preventDefault();
      }
    }} onPointerUp={release} onPointerCancel={()=>{release();dragged.current=false;}} onLostPointerCapture={release} onClickCapture={event=>{
      if(dragged.current){event.preventDefault();event.stopPropagation();dragged.current=false;}
    }}>
      {photos.map((photo,index)=><li className="jr-album-print" key={photo.src+':'+index}>
        <AlbumImage photo={photo} index={index} openPhoto={openPhoto} locale={locale}/>
      </li>)}
    </ul>
    <p className="jr-album-hint">{multiple?(en?'Swipe to explore. Tap to enlarge.':'Geser untuk melihat. Sentuh untuk memperbesar.'):(en?'Tap the photo to see it in full.':'Sentuh foto untuk melihat utuh.')}</p>
  </div>;
}

export default function GallerySection({photos,locale}:{photos:AlbumPhoto[];locale:Locale}) {
  return <div className="jr-sheet jr-gallery">
    <Heading>{getCopy(locale).gallery}</Heading>
    <PhotoLightbox photos={photos} locale={locale} prefix="jr" showNavigation={false} renderGallery={({photos:items,openPhoto})=><PhotoAlbum photos={items} openPhoto={openPhoto} locale={locale}/>}/>
  </div>;
}

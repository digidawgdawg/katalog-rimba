import { useEffect, useRef, useState } from "react";
import type { Locale, Photo as PhotoData } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import PhotoLightbox, { type GalleryTrackProps } from "../../../../../../_shared/components/PhotoLightbox";

function PhotoRows({photos,openPhoto,isOpen,locale}:{locale:Locale}&GalleryTrackProps) {
  const root=useRef<HTMLDivElement>(null);
  const [running,setRunning]=useState(false);
  const en=locale==="en",split=Math.ceil(photos.length/2);
  const rows=[photos.slice(0,split),photos.slice(split)];
  useEffect(()=>{
    const node=root.current;if(!node)return;
    let visible=false;
    const update=()=>setRunning(visible&&!document.hidden&&document.documentElement.dataset.rimbaAmbient!=="off");
    const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??false;update();},{root:node.closest("[data-scroll-reader]")}):null;
    if(observer)observer.observe(node);else{visible=true;update();}
    document.addEventListener("visibilitychange",update);document.addEventListener("rimba-ambient-change",update);
    return()=>{observer?.disconnect();document.removeEventListener("visibilitychange",update);document.removeEventListener("rimba-ambient-change",update);};
  },[]);
  return <div ref={root} className="rs-photo-album" data-running={running&&!isOpen?"true":"false"}>
    <div className="rs-photo-rows" onFocusCapture={event=>{if(event.target instanceof HTMLElement)event.target.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});}}>{rows.map((row,rowIndex)=>row.length>0&&<div key={rowIndex} className="rs-photo-row" data-photo-row={rowIndex} role="group" aria-label={en?`Photo row ${rowIndex+1}`:`Baris foto ${rowIndex+1}`}>
      <div className="rs-photo-rail">{[0,1].map(copy=><div className="rs-photo-group" key={copy} aria-hidden={copy===1?true:undefined}>
        {Array.from({length:Math.max(4,row.length)},(_,tile)=>{
          const index=tile%row.length,photo=row[index],photoIndex=(rowIndex===0?0:split)+index,original=copy===0&&tile<row.length;
          const wide=rowIndex===0?tile%4===0||tile%4===3:tile%4===1||tile%4===2;
          return <button type="button" className={`rs-gallery-photo ${wide?"rs-photo-wide":"rs-photo-portrait"}`} key={tile} data-gallery-original={original?"true":undefined} data-photo-index={photoIndex} aria-hidden={!original?true:undefined} tabIndex={original?0:-1} aria-label={`${en?"Enlarge photo":"Perbesar foto"} ${photoIndex+1}`} onMouseDown={event=>{if(!original)event.preventDefault();}} onClick={event=>openPhoto(photoIndex,root.current?.querySelector<HTMLButtonElement>(`[data-gallery-original][data-photo-index="${photoIndex}"]`)??event.currentTarget)}><img src={photo.src} alt={original?photo.alt:""} loading={tile<4?"eager":"lazy"} decoding="async" draggable={false}/></button>;
        })}
      </div>)}</div>
    </div>)}</div>
    <div className="rs-album-caption"><p>{en?"A little of us, a lifetime of memories.":"Sepotong kisah, kenangan selamanya."}</p></div>
    <p className="rs-gallery-instruction">{en?"Tap a photograph to see it closer.":"Ketuk foto untuk melihat lebih dekat."}</p>
  </div>;
}

export default function GallerySection({photos,locale}:{photos:PhotoData[];locale:Locale}) {
  const t=getCopy(locale);
  return <div className="rs-section-inner rs-gallery"><h2>{t.gallery}</h2><PhotoLightbox photos={photos} locale={locale} prefix="rs" renderGallery={props=><PhotoRows {...props} locale={locale}/>}/></div>;
}

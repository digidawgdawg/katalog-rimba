import {useRef,useState} from 'react';
import PhotoLightbox,{type GalleryTrackProps} from '../../../../../../_shared/components/PhotoLightbox';
import type {Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Heading} from '../Stationery';
import Photo from '../Photo';

type AlbumPhoto={src:string;alt:string};

export function PhotoAlbum({photos,openPhoto,locale}:{photos:AlbumPhoto[];openPhoto:GalleryTrackProps['openPhoto'];locale:Locale}){
  const [selected,setSelected]=useState(''),track=useRef<HTMLDivElement>(null),en=locale==='en',t=getCopy(locale);
  const current=Math.max(0,photos.findIndex((photo,index)=>index+':'+photo.src===selected)),photo=photos[current],multiple=photos.length>1;
  if(!photo)return null;
  function choose(index:number,keyboard=false){
    const next=((index%photos.length)+photos.length)%photos.length;
    setSelected(next+':'+photos[next].src);
    const button=track.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next];
    if(keyboard)button?.focus({preventScroll:true});
    button?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  return <div className="co-album-book">
    <div className="co-album-feature" id="co-album-feature" role={multiple?'tabpanel':undefined} aria-labelledby={multiple?'co-album-thumb-'+current:undefined}>
      <button type="button" className="co-album-zoom" data-photo={multiple?undefined:0} aria-label={(en?'Enlarge photo ':'Perbesar foto ')+(current+1)} onClick={event=>openPhoto(current,event.currentTarget)}>
        <Photo src={photo.src} alt={photo.alt||t.photo+' '+(current+1)} motion="album"/>
      </button>
    </div>
    {multiple&&<>
      <div className="co-album-meta">
        {photos.length>4&&<button className="co-album-nav-button" type="button" aria-label={en?'Previous photo':'Foto sebelumnya'} onClick={()=>choose(current-1)}>←</button>}
        <p role="status" aria-live="polite" aria-atomic="true">{current+1} / {photos.length}</p>
        {photos.length>4&&<button className="co-album-nav-button" type="button" aria-label={en?'Next photo':'Foto berikutnya'} onClick={()=>choose(current+1)}>→</button>}
      </div>
      <div className="co-album-grid" ref={track} role="tablist" aria-label={en?'Choose a photograph':'Pilih foto'}>
        {photos.map((item,index)=><button type="button" role="tab" className="co-album-photo" id={'co-album-thumb-'+index} key={item.src+index} data-photo={index} aria-controls="co-album-feature" aria-selected={index===current} tabIndex={index===current?0:-1} aria-label={(en?'Show photo ':'Lihat foto ')+(index+1)+(item.alt?': '+item.alt:'')} onClick={()=>choose(index)} onKeyDown={event=>{
          const target=event.key==='ArrowRight'?current+1:event.key==='ArrowLeft'?current-1:event.key==='Home'?0:event.key==='End'?photos.length-1:null;
          if(target!==null){event.preventDefault();event.stopPropagation();choose(target,true);}
        }}><Photo src={item.src} alt=""/></button>)}
      </div>
    </>}
  </div>;
}

export default function GallerySection({photos,locale}:{photos:AlbumPhoto[];locale:Locale}){
  const t=getCopy(locale),en=locale==='en';
  return <div className="co-sheet co-gallery">
    <Heading>{t.gallery}</Heading>
    <PhotoLightbox photos={photos} locale={locale} prefix="co" renderGallery={({photos:items,openPhoto})=><>
      <p className="co-album-note">{en?'Choose a thumbnail. Tap the main photo to enlarge it.':'Pilih thumbnail. Ketuk foto utama untuk memperbesar.'}</p>
      <PhotoAlbum photos={items} openPhoto={openPhoto} locale={locale}/>
    </>}/>
  </div>;
}

import PhotoLightbox from '../../../../../../_shared/components/PhotoLightbox';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Crest,Heading} from '../Stationery';
import Photo from '../Photo';
export default function GallerySection({photos,locale}:{photos:InvitationConfig['gallery'];locale:Locale}){
 const t=getCopy(locale),en=locale==='en';
 return <div className="ps-sheet ps-gallery"><Heading>{t.gallery}</Heading><Crest className="ps-album-seal"/>
  <PhotoLightbox photos={photos} locale={locale} prefix="ps" showNavigation={false} renderGallery={({photos:items,openPhoto})=><><div className="ps-album" role="group" aria-label={t.gallery}>{items.map((photo,index)=><button key={photo.src+index} type="button" className="ps-album-photo" data-photo={index} data-ps-reveal="photo" aria-label={`${en?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}><span className="ps-album-window"><Photo src={photo.src} alt={photo.alt||`${en?'Photo':'Foto'} ${index+1}`}/></span></button>)}</div><p className="ps-album-hint">{en?'Tap a photograph to see it closer.':'Ketuk foto untuk melihatnya lebih dekat.'}</p></>}/>
 </div>;
}

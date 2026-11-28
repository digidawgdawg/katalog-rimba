import PhotoLightbox from '../../../../../../_shared/components/PhotoLightbox';
import type {InvitationConfig,Locale} from '../../lib/config-types';
import {getCopy} from '../../lib/i18n';
import {Heading} from '../Stationery';
import GardenFlower from '../GardenFlower';
import Photo from '../Photo';

export default function GallerySection({photos,locale}:{photos:InvitationConfig['gallery'];locale:Locale}){
  const en=locale==='en';
  return <div className="bj-sheet bj-gallery bj-garden-album">
    <div className="bj-album-heading"><GardenFlower kind="swag"/><Heading kicker={en?'Pages of our story':'Lembar kisah kita'}>{getCopy(locale).gallery}</Heading></div>
    <PhotoLightbox photos={photos} locale={locale} prefix="bj" showNavigation={false} renderGallery={({photos:items,openPhoto})=><div className="bj-album-paper"><div className="bj-album-grid">{items.map((photo,index)=><button type="button" key={`${photo.src}-${index}`} className={`bj-album-photo${index%5===0?' bj-album-wide':''}`} data-photo={index} data-bj-reveal="photo" aria-label={`${en?'Enlarge photo':'Perbesar foto'} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}><Photo src={photo.src} alt={photo.alt||`${en?'Photo':'Foto'} ${index+1}`}/><span className="bj-album-number" aria-hidden="true">{String(index+1).padStart(2,'0')}</span></button>)}</div><GardenFlower kind="sprig" className="bj-album-sprig"/></div>}/>
  </div>;
}

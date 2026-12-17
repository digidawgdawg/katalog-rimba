import type { Locale, Photo as GalleryPhoto } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import { SectionHeading } from "../Ornaments";
import HeritageMediaFrame from "../HeritageMediaFrame";
import Photo from "../Photo";
export default function GallerySection({photos,locale}:{photos:GalleryPhoto[];locale:Locale}) {
 return <div className="jg-section-inner jg-gallery"><SectionHeading title={getCopy(locale).gallery}/><PhotoLightbox photos={photos} locale={locale} prefix="jg" renderGallery={({photos,openPhoto})=><div className="jg-gallery-grid">{photos.map((photo,index)=><button key={index} type="button" data-gallery-original="true" data-photo-index={index} className="jg-gallery-photo" aria-label={`${locale==="id"?"Perbesar foto":"Enlarge photo"} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}><HeritageMediaFrame><Photo src={photo.src} alt={photo.alt}/></HeritageMediaFrame></button>)}</div>}/><p className="jg-gallery-hint">{locale==="id"?"Ketuk foto untuk melihat lebih dekat.":"Tap a photograph to see it closer."}</p></div>;
}

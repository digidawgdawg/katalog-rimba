import type { Locale, Photo } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import { FramedPhoto, SectionHeading } from "../Ornaments";
export default function GallerySection({photos,locale}:{photos:Photo[];locale:Locale}) {
 return <div className="sk-section-inner sk-gallery"><SectionHeading title={getCopy(locale).gallery}/><PhotoLightbox photos={photos} locale={locale} prefix="sk" renderGallery={({photos,openPhoto})=><div className="sk-gallery-grid">{photos.map((photo,index)=><button key={index} type="button" data-gallery-original="true" data-photo-index={index} className="sk-gallery-photo" aria-label={`${locale==="id"?"Perbesar foto":"Enlarge photo"} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}><FramedPhoto src={photo.src} alt={photo.alt}/></button>)}</div>}/><p className="sk-gallery-hint">{locale==="id"?"Ketuk foto untuk melihat lebih dekat.":"Tap a photograph to see it closer."}</p></div>;
}

import type { Locale, Photo as GalleryPhoto } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import HeritageMediaFrame from "../HeritageMediaFrame";
import Photo from "../Photo";
import { SectionHeading } from "../Ornaments";

/** A loose collage of tilted polaroids, as if scattered across laid paper. */
export default function GallerySection({photos,locale}:{photos:GalleryPhoto[];locale:Locale}) {
 return <div className="ar-section-inner ar-gallery"><SectionHeading kicker={locale==="id"?"Potret kami":"Portrait of us"} title={getCopy(locale).gallery}/><PhotoLightbox photos={photos} locale={locale} prefix="ar" renderGallery={({photos,openPhoto})=><div className="ar-gallery-grid">{photos.map((photo,index)=><button key={index} type="button" data-gallery-original="true" data-photo-index={index} className="ar-gallery-photo" aria-label={`${locale==="id"?"Perbesar foto":"Enlarge photo"} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}><HeritageMediaFrame landscape={index===0}><Photo src={photo.src} alt={photo.alt}/></HeritageMediaFrame></button>)}</div>}/><p className="ar-gallery-hint">{locale==="id"?"Ketuk foto untuk melihat lebih dekat.":"Tap a photograph to see it closer."}</p></div>;
}

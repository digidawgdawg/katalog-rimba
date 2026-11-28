import type {Locale,Photo as PhotoData} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import ElegantPhotoRows from "../../../../../../_shared/components/ElegantPhotoRows";
export default function GallerySection({photos,locale}:{photos:PhotoData[];locale:Locale}){const t=getCopy(locale);return <div className="sg-section-inner sg-gallery"><h2>{t.gallery}</h2><PhotoLightbox photos={photos} locale={locale} prefix="sg" renderGallery={props=><ElegantPhotoRows {...props} prefix="sg" locale={locale}/>}/></div>;}

import type {Locale,Photo as PhotoData} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import ElegantPhotoRows from "../../../../../../_shared/components/ElegantPhotoRows";
export default function GallerySection({photos,locale}:{photos:PhotoData[];locale:Locale}){const t=getCopy(locale);return <div className="ov-section-inner ov-gallery"><h2 data-ol-reveal="type">{t.gallery}</h2><PhotoLightbox photos={photos} locale={locale} prefix="ov" renderGallery={props=><div className="ov-gallery-album" data-ol-reveal="album"><ElegantPhotoRows {...props} prefix="ov" locale={locale}/></div>}/></div>;}

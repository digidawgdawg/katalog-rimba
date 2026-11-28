import type {Locale,Photo as PhotoData} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import { MinimalistGallerySurface } from "../../../../../../_shared/components/MinimalistGallery";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
export default function GallerySection({photos,locale}:{photos:PhotoData[];locale:Locale}){const t=getCopy(locale);return <div className="iv-section-inner iv-gallery"><h2 data-ib-reveal="type">{t.gallery}</h2><PhotoLightbox photos={photos} locale={locale} prefix="iv" renderGallery={surface=><div className="iv-gallery-album" data-ib-reveal="album"><MinimalistGallerySurface {...surface} locale={locale}/></div>}/></div>;}

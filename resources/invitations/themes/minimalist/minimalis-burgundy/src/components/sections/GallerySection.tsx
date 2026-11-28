import type { Locale, Photo as PhotoData } from "../../lib/config-types";
import { Heading } from "../Stationery";
import { getCopy } from "../../lib/i18n";
import { MinimalistGallerySurface } from "../../../../../../_shared/components/MinimalistGallery";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";

export default function GallerySection({photos,locale}:{photos:PhotoData[];locale:Locale}) {
  const t=getCopy(locale);
  return <div className="mb-slide-content mb-gallery"><Heading>{t.gallery}</Heading><PhotoLightbox photos={photos} locale={locale} prefix="mb" renderGallery={surface=><div className="mb-gallery-album" data-mb-reveal="album"><MinimalistGallerySurface {...surface} locale={locale}/></div>}/></div>;
}

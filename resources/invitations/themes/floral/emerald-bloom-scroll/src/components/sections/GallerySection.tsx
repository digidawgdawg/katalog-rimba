import type {Locale,Photo as PhotoData} from "../../lib/config-types";
import {getCopy} from "../../lib/i18n";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import { SectionHeading } from "../Ornaments";
import GalleryAlbum from "../GalleryAlbum";
export default function GallerySection({photos,locale}:{photos:PhotoData[];locale:Locale}) {
  const t=getCopy(locale);
  return <div className="eb-section-inner eb-gallery"><SectionHeading title={t.gallery}/><PhotoLightbox photos={photos} locale={locale} prefix="eb" renderGallery={props=><GalleryAlbum {...props} locale={locale}/>}/><p className="eb-gallery-hint">{locale==="id"?"Ketuk foto untuk melihat lebih dekat.":"Tap a photograph to see it closer."}</p></div>;
}

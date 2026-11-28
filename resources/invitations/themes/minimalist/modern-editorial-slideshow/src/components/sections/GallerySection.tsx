import type {GalleryPhoto,Locale} from "../../lib/config-types";
import {copy} from "../../lib/presentation.mjs";
import {SectionHeading} from "../Stationery";
import MinimalistGallery from "../../../../../../_shared/components/MinimalistGallery";
export default function GallerySection({photos,locale}:{photos:GalleryPhoto[];locale:Locale}){const t=copy[locale];return <div className="editorial-content gallery-content"><SectionHeading label={t.gallery} title={locale==="en"?"The little things, remembered.":"Hal kecil, kenangan selamanya."}/><MinimalistGallery photos={photos} locale={locale} prefix="editorial"/></div>;}

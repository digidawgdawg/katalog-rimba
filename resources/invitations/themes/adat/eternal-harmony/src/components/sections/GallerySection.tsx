import type { Locale, Photo as PhotoData } from "../../lib/config-types";
import { getCopy } from "../../lib/i18n";
import PhotoLightbox from "../../../../../../_shared/components/PhotoLightbox";
import { DoubleHappiness, LatticeCorners, SectionTitle, motionProps } from "../Ornaments";

/** Repeating rhythm: one wide 16:10 photo, two 3:4 portraits, then a wide photo again. */
const shapeOf=(index:number,total:number)=>{const step=index%3;return step===0||(step===1&&index===total-1)?"wide":"portrait";};

export default function GallerySection({photos,locale,limit}:{photos:PhotoData[];locale:Locale;limit:number|null}) {
  const t=getCopy(locale),items=limit?photos.slice(0,limit):photos;
  return <div className="eh-gallery">
    {/* Reference "Captured Moments": medallion fade-up 1000/800, title zoom-out 1000, slider fade-left 1200, frame ornament zoom-out 2500/300. */}
    <span className="eh-medallion" aria-hidden="true" {...motionProps({reveal:"fade-up",duration:1000,delay:800})}><DoubleHappiness/></span>
    <SectionTitle title={t.gallery} lead={t.galleryTitle} reveal="zoom-out"/>
    <div className="eh-gallery-stage" {...motionProps({reveal:"fade-left",duration:1200})}><LatticeCorners className="eh-gallery-corners" reveal="zoom-out" duration={2500} delay={300}/>
      <PhotoLightbox photos={items} locale={locale} prefix="eh" renderGallery={({photos:list,openPhoto})=><div className="eh-gallery-grid">
        {list.map((photo,index)=><button type="button" key={`${photo.src}-${index}`} className="eh-gallery-tile" data-shape={shapeOf(index,list.length)} aria-label={`${t.enlarge} ${index+1}`} onClick={event=>openPhoto(index,event.currentTarget)}>
          <img src={photo.src} alt={photo.alt||`${t.photo} ${index+1}`} loading="lazy" decoding="async" draggable={false}/>
        </button>)}
      </div>}/>
    </div>
  </div>;
}

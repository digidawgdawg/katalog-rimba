import type {InvitationConfig,Locale} from '../../lib/config-types';
import {SectionHeading,FramedPhoto,Ribbon} from '../Ornaments';
export default function LoveStorySection({chapters,locale}:{chapters:InvitationConfig['loveStory'];locale:Locale}){
 return <div className="cr-section-inner cr-story"><SectionHeading title={locale==='id'?'Kisah yang kami simpan':'The story we keep'}/><div className="cr-story-chapters">{chapters.map((chapter,index)=><article key={index}><div className="cr-story-photo"><FramedPhoto src={chapter.image} alt={chapter.chapter}/>{index===0&&<Ribbon/>}</div><div className="cr-story-copy">{chapter.year&&<time>{chapter.year}</time>}<h3>{chapter.chapter}</h3><p>{chapter.description}</p></div></article>)}</div></div>;
}

import type {InvitationConfig,Mode,ResponseData} from '../lib/config-types';
import {getCopy} from '../lib/i18n';
import {HeartLine,SectionHeading} from './Ornaments';
import Cover from './sections/CoverSection';
import Couple from './sections/CoupleSection';
import Story from './sections/LoveStorySection';
import Event from './sections/EventSection';
import Dress from './sections/DressCodeSection';
import Gallery from './sections/GallerySection';
import Closing from './sections/ClosingSection';
import Agenda from './sections/AgendaSection';
import RSVP from './sections/RSVPSection';
import Gift from './sections/GiftSection';
import Video from './sections/VideoSection';
import Countdown from './sections/Countdown';

export default function RenderSection({id,config,mode,guest,videoUrl,submitResponse}:{id:string;config:InvitationConfig;mode:Mode;guest:string;videoUrl?:string|null;submitResponse:(data:ResponseData)=>Promise<void>}){
 const locale=config.locale,t=getCopy(locale),en=locale==='en';
 if(id==='cover')return <Cover couple={config.couple} weddingDate={config.weddingDate} title={config.coverTitle} heroSrc={config.sectionPhotos?.cover?.[0]?.src} brideSrc={config.sectionPhotos?.cover_bride?.[0]?.src} groomSrc={config.sectionPhotos?.cover_groom?.[0]?.src} guest={guest} locale={locale} mode={mode}/>;
 if(id==='greeting')return <div className="cr-section-inner cr-greeting"><HeartLine/><SectionHeading title={config.greeting.heading||t.greeting}/><p className="cr-prose">{config.greeting.text}</p>{config.couple.quote&&<blockquote>{config.couple.quote}</blockquote>}<Countdown date={config.weddingDate} locale={locale}/></div>;
 if(id==='couple')return <Couple couple={config.couple} locale={locale}/>;
 if(id==='lovestory')return <Story chapters={config.loveStory} locale={locale}/>;
 if(id==='akad'||id==='resepsi')return <Event config={config} id={id} locale={locale}/>;
 if(id==='extras')return <Agenda config={config} locale={locale} animated={true}/>;
 if(id==='dresscode')return <Dress config={config} locale={locale}/>;
 if(id==='gallery')return <Gallery photos={config.gallery} locale={locale}/>;
 if(id==='video')return <Video src={config.entitlements.video?videoUrl:null} poster={config.gallery[0]?.src} locale={locale} mode={mode}/>;
 if(id==='gift')return <Gift config={config} locale={locale} mode={mode}/>;
 if(id==='rsvp')return <RSVP locale={locale} mode={mode} guest={guest} deadline={config.entitlements.customStyle?config.rsvpDeadline:''} submitResponse={submitResponse}/>;
 if(id==='closing')return <Closing config={config} locale={locale}/>;
 if(id==='guestinfo')return <div className="cr-section-inner cr-guest-info"><SectionHeading title={t.guestinfo}/>{config.entitlements.customStyle&&[['transport',en?'Getting there':'Transportasi'],['accommodation',en?'Where to stay':'Penginapan'],['note',en?'A little note':'Catatan untuk tamu']].map(([key,title])=>config.guestInfo[key as keyof typeof config.guestInfo]&&<article key={key}><h3>{title}</h3><p>{config.guestInfo[key as keyof typeof config.guestInfo]}</p></article>)}{config.couple.hashtag&&<p className="cr-hashtag">{config.couple.hashtag}</p>}</div>;
 return null;
}

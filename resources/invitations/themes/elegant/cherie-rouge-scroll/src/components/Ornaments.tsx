import {useAudio} from './AudioProvider';
import {asset} from '../lib/presentation.mjs';
import Photo from './Photo';

export function SectionHeading({title}:{title:string}){return <header className="cr-section-heading"><h2>{title}</h2></header>;}
export function HeartLine({className=''}:{className?:string}){return <svg className={'cr-heart-line '+className} viewBox="0 0 160 76" fill="none" aria-hidden="true"><path d="M5 57c24 12 43 13 65-1C109 32 115 6 97 7 76 8 76 30 80 37 91 12 65-6 56 12 45 37 91 66 154 53" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/></svg>;}
export function Flourish(){return <HeartLine/>;}
export function Ribbon({className=''}:{className?:string}){return <span className={'cr-ribbon '+className} aria-hidden="true"><span className="cr-ribbon-motion"><img src={asset('images/rouge-ribbon-v1.webp')} alt="" width="480" height="720" loading="lazy" decoding="async"/></span></span>;}
export function Record({className=''}:{className?:string}){const audio=useAudio();return <span className={'cr-record '+className} aria-hidden="true"><span className="cr-record-spindle" data-playing={audio?.playing?'true':'false'}><img src={asset('images/rouge-vinyl-v1.webp')} alt="" width="640" height="640" decoding="async"/></span></span>;}
export function FramedPhoto({src,alt,eager=false}:{src:string;alt:string;eager?:boolean}){return <div className="cr-framed-photo"><Photo src={src} alt={alt} eager={eager}/></div>;}
export function LineIcon({kind='heart'}:{kind?:string}){return <svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">{kind==='gift'?<path d="M4 13h24v6H4zM7 19v10h18V19M16 13v16M16 13C2 11 8 1 13 7l3 6Zm0 0C30 11 24 1 19 7l-3 6Z"/>:<path d="M16 27S3 19 3 10c0-8 11-9 13-1 2-8 13-7 13 1 0 9-13 17-13 17Z"/>}</svg>;}

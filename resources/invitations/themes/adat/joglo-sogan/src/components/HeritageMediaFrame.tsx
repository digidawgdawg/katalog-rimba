import type {ReactNode} from 'react';

/** Photos and film sit behind a thick sogan-wood arch with a fine cream inner line. */
export default function HeritageMediaFrame({children,kind='photo'}:{children:ReactNode;kind?:'photo'|'film'}){
  return <div className={`jg-media-frame jg-media-frame-${kind}`} data-jg-media-frame={kind} data-jg-reveal="photo">
    <div className="jg-media-window">{children}</div>
  </div>;
}

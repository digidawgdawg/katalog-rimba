import {asset} from '../lib/presentation.mjs';

/** Independently painted layers keep the birds and foliage moving at their own pace. */
export default function SwanScene(){
  return <div className="sr-scene" data-motion-authored data-swan-scene aria-hidden="true">
    <img className="sr-scene-lake" src={asset('refresh/swan-lake-v2')} width="1024" height="1536" alt="" fetchPriority="high" decoding="async"/>
    <span className="sr-scene-haze"/>
    <span className="sr-scene-bough"><img src={asset('refresh/olive-crown-v2')} width="900" height="540" alt="" decoding="async"/></span>
    <span className="sr-scene-bird sr-scene-bird-left"><span className="sr-scene-ripple"/><img src={asset('refresh/swan-left-v2')} width="600" height="340" alt="" decoding="async"/></span>
    <span className="sr-scene-bird sr-scene-bird-right"><span className="sr-scene-ripple"/><img src={asset('refresh/swan-right-v2')} width="600" height="318" alt="" decoding="async"/></span>
    <span className="sr-scene-lilies"><img src={asset('refresh/lilies-v2')} width="900" height="576" alt="" decoding="async"/></span>
  </div>;
}

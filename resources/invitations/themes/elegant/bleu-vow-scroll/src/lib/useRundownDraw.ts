import {useTimelineDraw,mountTimelineDraw,type TimelineDrawOptions} from "../../../../../_shared/lib/useTimelineDraw";

const options:TimelineDrawOptions={prefix:"bv",reader:".bv-scroll",shell:".bv-master",dot:".bv-agenda-marker",branch:".bv-agenda-connector"};
export function useRundownDraw(enabled:boolean,revision:unknown){return useTimelineDraw(enabled,revision,options);}
export function mountRundownDraw(timeline:HTMLElement,enabled:boolean,host:Window & typeof globalThis=window){return mountTimelineDraw(timeline,enabled,options,host);}

import {useEffect,type RefObject} from 'react';
import {observeClairMotion} from './section-motion.mjs';

export function useClairMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useEffect(()=>{if(!root.current)return;return observeClairMotion(root.current,{enabled});},[root,enabled,signature]);
}

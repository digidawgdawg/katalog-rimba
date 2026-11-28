import {useEffect,useRef,type RefObject} from 'react';
import {createJardinMotionHistory,observeJardinMotion} from './section-motion.mjs';
import {observeGardenJourney} from './cover-motion.mjs';

export function useJardinMotion(root:RefObject<HTMLElement|null>,enabled:boolean,decorations:boolean,signature:string){
  const history=useRef(createJardinMotionHistory());
  const sections=useRef<ReturnType<typeof observeJardinMotion>|null>(null);
  useEffect(()=>{
    const shell=root.current;if(!shell)return;
    const stopSections=observeJardinMotion(shell,{enabled,decorations,history:history.current});
    sections.current=stopSections;
    return()=>{stopSections();sections.current=null;};
  },[root,signature]);
  useEffect(()=>{sections.current?.update({enabled,decorations});},[enabled,decorations]);
  useEffect(()=>{
    const shell=root.current;if(!shell)return;
    const stopJourney=observeGardenJourney(shell,{enabled,decorations});
    return stopJourney;
  },[root,enabled,decorations,signature]);
}

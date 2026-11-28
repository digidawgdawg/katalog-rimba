import type {RefObject} from 'react';
import {useSectionEntrance} from '../../../../../_shared/lib/useSectionEntrance';

export function usePintoMotion(root:RefObject<HTMLElement|null>,enabled:boolean,signature:string){
  useSectionEntrance(root,enabled,signature,'ps');
}

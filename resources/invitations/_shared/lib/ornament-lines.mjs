export function curvedPath(data) {
    if (typeof data !== 'string') return false;
    if (/[CQAST]/i.test(data)) return true;
    let x=0,y=0,startX=0,startY=0,direction=null;
    const segment=(nextX,nextY)=>{const dx=nextX-x,dy=nextY-y;x=nextX;y=nextY;if(!dx&&!dy)return false;if(direction&&Math.abs(direction[0]*dy-direction[1]*dx)>.0001)return true;direction=[dx,dy];return false;};
    for (const match of data.matchAll(/([MLHVZ])([^MLHVZ]*)/gi)) {
        const command=match[1],relative=command===command.toLowerCase(),values=(match[2].match(/[-+]?(?:\d*\.?\d+)(?:e[-+]?\d+)?/gi)??[]).map(Number);
        if(command.toUpperCase()==='Z'){if(segment(startX,startY))return true;continue;}
        for(let i=0;i<values.length;){const kind=command.toUpperCase();let nextX=x,nextY=y;
            if(kind==='H')nextX=(relative?x:0)+values[i++];
            else if(kind==='V')nextY=(relative?y:0)+values[i++];
            else{nextX=(relative?x:0)+values[i++];nextY=(relative?y:0)+values[i++];}
            if(kind==='M'&&i===2){x=startX=nextX;y=startY=nextY;direction=null;}else if(segment(nextX,nextY))return true;
        }
    }
    return false;
}
export const pathParts = data => typeof data === 'string' ? data.match(/(?:M|^m)[^M]*/g) ?? [data] : [];

/** Keep the label's reveal from clipping the independent rules on either side. */
export function ruleHostProps(props, {createElement}) {
    if (!/(?:^|\s)(?:dot-divider|pm-ampersand|ml-ampersand)(?:\s|$)/.test(props.className ?? '') || !['string','number'].includes(typeof props.children)) return props;
    return {...props,children:createElement('span',{'data-motion-asset':'true'},props.children)};
}

/** A white normalized trace reveals the original stroke without changing its dash pattern. */
export function ornamentalSvgProps(props, id, {createElement, cloneElement, isValidElement}) {
    const box = String(props.viewBox ?? '').trim().split(/[ ,]+/).map(Number);
    if (props.role === 'img' || props['aria-hidden'] === false || props['aria-hidden'] === 'false') return props;
    const smallIcon = box.length === 4 && Math.max(box[2], box[3]) <= 32 && Math.min(box[2], box[3]) > 2;
    if (smallIcon) return props;
    const masks = [];
    const ownedMasks = new Set();
    const shapes = new Set(['path','line','polyline','polygon','rect','circle','ellipse']);
    const paintOf = (value, paint) => ({...paint, ...Object.fromEntries(['stroke','fill','strokeWidth','strokeDashoffset'].flatMap(key => {
        const entry = value.props.style?.[key] ?? value.props[key];
        return entry === undefined ? [] : [[key,entry]];
    }))});
    function collect(value, mask = null) {
        if (Array.isArray(value)) {value.forEach(child => collect(child, mask));return;}
        if (!isValidElement(value)) return;
        if (value.type === 'mask') mask = value.props.id;
        if (mask && shapes.has(value.type) && value.props.stroke && value.props.stroke !== 'none' && value.props.fill === 'none') ownedMasks.add(mask);
        collect(value.props.children, mask);
    }
    collect(props.children);
    const keyed = values => values.map((value,index) => isValidElement(value) && value.key === null ? cloneElement(value,{key:'rimba-ink-child-'+index}) : value);
    const traceProps = (width = 2) => ({fill:'none',stroke:'#fff',strokeWidth:width,strokeLinecap:'butt',strokeLinejoin:'round',pathLength:1,'data-motion-draw-trace':'true',style:{fill:'none',stroke:'#fff',strokeOpacity:1,opacity:1,strokeDasharray:'1',strokeDashoffset:'0'}});
    function walk(value, paint, inMask = false) {
        if (Array.isArray(value)) return keyed(value.map(item => walk(item, paint, inMask)));
        if (!isValidElement(value)) return value;
        const own = paintOf(value, paint);
        if (['clipPath','pattern','marker'].includes(value.type)) return value;
        if (value.type === 'mask') return ownedMasks.has(value.props.id) ? cloneElement(value, {}, walk(value.props.children, own, true)) : value;
        if (value.type === 'defs' || !shapes.has(value.type)) return cloneElement(value, {}, walk(value.props.children, own, inMask));
        const thinPath = value.type === 'path' && typeof value.props.d === 'string' && !curvedPath(value.props.d);
        if ((own.fill !== 'none' && value.type !== 'line' && !thinPath) || own.stroke === 'none') return value;
        if (inMask) return cloneElement(value, traceProps(own.strokeWidth));
        const original = {'data-motion-drawn-shape':'true',style:{...value.props.style,'--rimba-line-offset':own.strokeDashoffset ?? 0}};
        const ownMask = /^url\(#([^)]*)\)$/.exec(value.props.mask ?? '');
        if (ownMask && ownedMasks.has(ownMask[1])) return cloneElement(value, original);
        const parts = value.type === 'path' ? value.props.id ? [value.props.d] : pathParts(value.props.d) : [null];
        return parts.map((data, index) => {
            const maskId = 'rimba-ink-'+id.replace(/[^\w-]/g,'')+'-'+masks.length;
            const geometry = Object.fromEntries(['x','y','x1','x2','y1','y2','cx','cy','r','rx','ry','width','height','points'].filter(key => value.props[key] !== undefined).map(key => [key,value.props[key]]));
            if (data !== null) geometry.d = data;
            const trace = createElement(value.type, {...geometry,...traceProps(own.strokeWidth)});
            masks.push(createElement('mask', {id:maskId,key:maskId,maskUnits:'userSpaceOnUse',x:'-50%',y:'-50%',width:'200%',height:'200%'}, trace));
            const artwork = cloneElement(value, {...original,key:maskId,...(data === null ? {} : {d:data})});
            return value.props.mask ? createElement('g',{key:maskId,mask:'url(#'+maskId+')'},artwork) : cloneElement(artwork,{mask:'url(#'+maskId+')'});
        });
    }
    const children = walk(props.children, {fill:props.fill ?? props.style?.fill ?? 'black',stroke:props.stroke ?? props.style?.stroke,strokeWidth:props.strokeWidth ?? props.style?.strokeWidth,strokeDashoffset:props.strokeDashoffset ?? props.style?.strokeDashoffset});
    return masks.length ? {...props, 'data-motion-line-art':'true', children:keyed([createElement('defs', {key:'rimba-line-masks'}, masks), children])} : {...props, children};
}

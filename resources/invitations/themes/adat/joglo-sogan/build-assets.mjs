import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

/**
 * Vintage Jawa artwork for Joglo Sogan, authored as vectors and rasterised to WebP:
 * a carved gebyok gateway the opening passes through, a sepia tree mass that frames
 * every scene from the side, and a ceplok batik lattice used as a translucent veil.
 * Everything is drawn from code with a seeded generator, so a rebuild is byte-stable.
 */
const theme=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(theme,'../../../../..');
const sharp=createRequire(path.join(root,'resources/js/build/package.json'))('sharp');
const output=path.join(theme,'public/images/sogan');

function random(seed){
  let state=seed>>>0;
  return ()=>{state=(state+0x6D2B79F5)>>>0;let value=state;value=Math.imul(value^(value>>>15),value|1);value^=value+Math.imul(value^(value>>>7),value|61);return((value^(value>>>14))>>>0)/4294967296;};
}
const fixed=value=>Number(value.toFixed(1));

/** One acanthus scroll in a 120×70 box: a curling stem, two leaves and a bud, in gold relief. */
const scroll=`<g id="scroll">
  <path d="M6 60 C 22 22 64 8 88 26 C 104 38 98 60 80 60 C 66 60 64 44 76 42" fill="none" stroke="url(#gold)" stroke-width="5" stroke-linecap="round"/>
  <path d="M34 34 C 36 14 56 4 70 8 C 58 14 48 22 34 34 Z" fill="url(#gold)"/>
  <path d="M52 50 C 62 66 82 70 94 64 C 80 60 68 56 52 50 Z" fill="url(#gold)"/>
  <path d="M20 46 C 10 34 12 20 20 14 C 22 26 24 36 20 46 Z" fill="url(#gold)"/>
  <circle cx="77" cy="44" r="4" fill="#F4DDA6"/>
</g>`;

/** A narrow vine panel for the pillars: a stem with paired leaves and rosettes every 120px. */
function pillarVine(x,top,bottom){
  const parts=[`<path d="M${x} ${top} V ${bottom}" stroke="url(#gold)" stroke-width="4"/>`];
  for(let y=top+40;y<bottom-30;y+=120){
    parts.push(`<path d="M${x} ${y} C ${x-34} ${y-10} ${x-44} ${y-40} ${x-30} ${y-58} C ${x-22} ${y-36} ${x-10} ${y-20} ${x} ${y} Z" fill="url(#gold)"/>`);
    parts.push(`<path d="M${x} ${y+40} C ${x+34} ${y+30} ${x+44} ${y} ${x+30} ${y-18} C ${x+22} ${y+4} ${x+10} ${y+20} ${x} ${y+40} Z" fill="url(#gold)"/>`);
    parts.push(`<g transform="translate(${x} ${y+86})">${[0,45,90,135].map(angle=>`<ellipse rx="7" ry="17" transform="rotate(${angle})" fill="url(#gold)"/>`).join('')}<circle r="7" fill="#F4DDA6"/></g>`);
  }
  return parts.join('');
}

/** Carved gebyok gateway, 1000×2000 (a phone's proportions): teak pillars and a scalloped crown around a transparent arch. */
function gapura(){
  const width=1000,height=2000;
  const opening=`M170 ${height} V 620 C 170 560 200 520 240 500 C 250 440 300 400 350 400 C 370 340 430 300 500 300 C 570 300 630 340 650 400 C 700 400 750 440 760 500 C 800 520 830 560 830 620 V ${height} Z`;
  const scrolls=[];
  for(const [x,y,s,r] of [[300,210,1.25,-8],[190,300,1.05,-24],[70,430,.95,-52],[400,150,1.05,4],[150,160,.9,-4],[40,250,.8,-30],[250,90,.75,10],[20,560,.7,-70],[96,350,.6,-40]]){
    scrolls.push(`<use href="#scroll" transform="translate(${x} ${y}) rotate(${r}) scale(${s})"/>`);
    scrolls.push(`<use href="#scroll" transform="translate(${width-x} ${y}) scale(-1 1) rotate(${r}) scale(${s})"/>`);
  }
  const rosette=(cx,cy,r)=>`<g transform="translate(${cx} ${cy})">${Array.from({length:8},(_,index)=>`<ellipse rx="${r*.36}" ry="${r}" transform="rotate(${index*22.5})" fill="none" stroke="url(#gold)" stroke-width="3"/>`).join('')}<circle r="${r*.38}" fill="url(#gold)"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6E472A"/><stop offset=".45" stop-color="#5A381F"/><stop offset="1" stop-color="#3E2617"/></linearGradient>
    <linearGradient id="pillar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3E2617"/><stop offset=".35" stop-color="#6A4428"/><stop offset=".7" stop-color="#583720"/><stop offset="1" stop-color="#3A2314"/></linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBCB8B"/><stop offset=".55" stop-color="#B98D4E"/><stop offset="1" stop-color="#8A6331"/></linearGradient>
    <filter id="relief" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.5"/><feOffset dx="2" dy="4" result="shade"/><feFlood flood-color="#1E0F06" flood-opacity=".55"/><feComposite in2="shade" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="cast" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="10"/><feOffset dy="12" result="blur"/><feFlood flood-color="#1E0F06" flood-opacity=".35"/><feComposite in2="blur" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    ${scroll}
  </defs>
  <g filter="url(#cast)">
    <path d="M0 0 H ${width} V ${height} H 0 Z ${opening}" fill="url(#wood)" fill-rule="evenodd"/>
    <rect x="0" y="560" width="170" height="${height-560}" fill="url(#pillar)"/>
    <rect x="830" y="560" width="170" height="${height-560}" fill="url(#pillar)"/>
  </g>
  <path d="${opening}" fill="none" stroke="url(#gold)" stroke-width="3" transform="translate(500 ${height}) scale(1.09 1.03) translate(-500 -${height})" opacity=".85"/>
  <path d="${opening}" fill="none" stroke="#2A170C" stroke-width="10" transform="translate(500 ${height}) scale(1.055 1.015) translate(-500 -${height})" opacity=".55"/>
  <path d="${opening}" fill="none" stroke="#2A170C" stroke-width="22"/>
  <path d="${opening}" fill="none" stroke="url(#gold)" stroke-width="6"/>
  <path d="M0 18 H ${width} M0 44 H ${width}" stroke="url(#gold)" stroke-width="4"/>
  <g fill="url(#gold)">${Array.from({length:25},(_,index)=>`<path d="M${20+index*40} 31 l10 -9 l10 9 l-10 9 Z"/>`).join('')}</g>
  <g filter="url(#relief)">
    ${scrolls.join('\n    ')}
    <g transform="translate(500 120)">
      <path d="M0 -70 C 30 -40 52 -6 46 30 C 40 62 18 78 0 90 C -18 78 -40 62 -46 30 C -52 -6 -30 -40 0 -70 Z" fill="url(#gold)"/>
      <path d="M0 -44 C 18 -24 30 2 26 26 C 22 46 10 58 0 64 C -10 58 -22 46 -26 26 C -30 2 -18 -24 0 -44 Z" fill="#4A2C1A"/>
      <path d="M0 -30 V 56 M0 -6 C 10 -14 16 -10 18 -2 M0 -6 C -10 -14 -16 -10 -18 -2 M0 18 C 12 10 18 14 20 22 M0 18 C -12 10 -18 14 -20 22" stroke="url(#gold)" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    </g>
    ${rosette(500,250,26)}
    <path d="M0 560 H 170 M830 560 H 1000" stroke="url(#gold)" stroke-width="6"/>
    <rect x="28" y="600" width="114" height="${height-640}" rx="6" fill="none" stroke="url(#gold)" stroke-width="5"/>
    <rect x="858" y="600" width="114" height="${height-640}" rx="6" fill="none" stroke="url(#gold)" stroke-width="5"/>
    ${pillarVine(85,640,height-70)}
    ${pillarVine(915,640,height-70)}
  </g>
  <g transform="translate(500 300)">
    <path d="M0 0 V 70" stroke="#8A6331" stroke-width="3"/>
    <path d="M-16 70 H 16 L 10 96 C 6 112 -6 112 -10 96 Z" fill="url(#gold)"/>
    <circle cy="118" r="5" fill="#EBCB8B"/>
  </g>
</svg>`;
}

/** Side tree mass, 640×1500: a trunk with branches and canopy clumps lit from above, with air between them. */
function pepohonan(){
  const width=640,height=1500,next=random(20261210),parts=[];
  const branches=[
    'M-40 1500 C 30 1250 64 1010 56 770 C 50 580 22 430 -24 290',
    'M56 900 Q 170 840 270 720','M58 700 Q 150 610 220 500','M40 520 Q 120 430 170 320','M60 1090 Q 190 1060 320 990','M30 390 Q 96 280 120 170','M150 860 q 30 -10 60 -60','M120 640 q 30 -6 50 -50',
  ];
  parts.push(`<g fill="none" stroke="#6F5A3E" stroke-linecap="round">${branches.map((d,index)=>`<path d="${d}" stroke-width="${index===0?40:index<6?13-index:5}"/>`).join('')}</g>`);
  /** [cx, cy, rx, ry]: back clumps first, so nearer foliage overlaps them. */
  const clumps=[[60,150,120,80],[170,250,96,62],[60,420,130,84],[250,470,92,58],[100,640,140,86],[270,700,104,62],[70,860,130,80],[300,960,100,60],[110,1080,150,86],[260,1230,110,66],[60,1300,140,90],[200,90,70,46],[180,380,74,48],[190,820,84,52],[170,1160,90,54]];
  clumps.forEach(([cx,cy,rx,ry],clumpIndex)=>{
    parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx*.92}" ry="${ry*.86}" fill="#B69C72" opacity=".42" filter="url(#soft)"/>`);
    const count=Math.round(rx*ry/22),leaves=[];
    for(let index=0;index<count;index++){
      const angle=next()*Math.PI*2,distance=Math.pow(next(),.42);
      const x=cx+Math.cos(angle)*distance*rx,y=cy+Math.sin(angle)*distance*ry;
      const height=(y-(cy-ry))/(ry*2);
      const tone=height<.28?(next()>.4?'#F4EBD6':'#E2D3B4'):height<.55?(next()>.5?'#D2BE98':'#C3AA80'):height<.8?(next()>.5?'#AE9268':'#9C8058'):'#86704C';
      leaves.push({y,svg:`<ellipse cx="${fixed(x)}" cy="${fixed(y)}" rx="${fixed(4+next()*5)}" ry="${fixed(2+next()*2)}" transform="rotate(${Math.round(-30+next()*120)} ${fixed(x)} ${fixed(y)})" fill="${tone}"/>`});
    }
    leaves.sort((a,b)=>b.y-a.y);
    parts.push(`<g data-clump="${clumpIndex}">${leaves.map(leaf=>leaf.svg).join('')}</g>`);
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter><linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="edge"><rect width="${width}" height="${height}" fill="url(#fade)"/></mask></defs>
  <g mask="url(#edge)">${parts.join('\n')}</g>
</svg>`;
}

/** Seamless 96px ceplok batik tile: kawung petals on a diagonal lattice, drawn as fine sepia line. */
const ceplok=()=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="192" height="192" fill="none" stroke="#8C6A33" stroke-width="1.1">
  <path d="M0 0 L96 96 M96 0 L0 96" stroke-opacity=".5"/>
  <g transform="translate(48 48)"><ellipse cx="0" cy="-15" rx="7" ry="12"/><ellipse cx="0" cy="15" rx="7" ry="12"/><ellipse cx="-15" cy="0" rx="12" ry="7"/><ellipse cx="15" cy="0" rx="12" ry="7"/><circle r="3"/></g>
  ${[[0,0],[96,0],[0,96],[96,96]].map(([x,y])=>`<g transform="translate(${x} ${y})"><path d="M0 -10 L10 0 L0 10 L-10 0 Z"/><circle r="2.5"/></g>`).join('')}
  <path d="M48 0 V 8 M48 88 V 96 M0 48 H 8 M88 48 H 96" stroke-opacity=".6"/>
</svg>
`;

/** Shared defs for the carved teak door: grained wood, recessed panels and carving in relief,
 *  in the painting's warm tan so the crisp door can take over from it without a jump in tone. */
const doorDefs=`<defs>
    <linearGradient id="teak" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#94693F"/><stop offset=".5" stop-color="#835A35"/><stop offset="1" stop-color="#6F4B2B"/></linearGradient>
    <linearGradient id="recess" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A3B21"/><stop offset="1" stop-color="#6A4627"/></linearGradient>
    <linearGradient id="carve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C79A62"/><stop offset=".6" stop-color="#AE824C"/><stop offset="1" stop-color="#93693A"/></linearGradient>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="2.2 .06" numOctaves="3" seed="11"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .11  0 0 0 0 .05  0 0 0 .7 -.05"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="emboss" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx=".22" dy=".32" stdDeviation=".14" flood-color="#2A1608" flood-opacity=".8"/><feDropShadow dx="-.1" dy="-.12" stdDeviation=".06" flood-color="#F2D7A2" flood-opacity=".5"/></filter>
    <filter id="sunk" x="-5%" y="-5%" width="110%" height="110%"><feFlood flood-color="#1E0F05" flood-opacity=".75"/><feComposite in2="SourceAlpha" operator="out"/><feGaussianBlur stdDeviation=".45"/><feOffset dx=".3" dy=".5" result="s"/><feComposite in2="SourceAlpha" operator="in"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode/></feMerge></filter>
  </defs>`;
let carvingId=0;
/** One curling vine from the stem out to one side: an S-curve ending in a spiral, two leaves and a berry. */
function vine(cx,yy,side,dx,dy,sw){
  const p=(a,b)=>`${fixed(cx+side*dx*a)} ${fixed(yy+dy*b)}`;
  return `<path d="M${p(0,.45)} C ${p(.25,-.5)} ${p(1.05,-.45)} ${p(.95,.2)} C ${p(.88,.62)} ${p(.52,.6)} ${p(.55,.24)} C ${p(.57,.05)} ${p(.74,.04)} ${p(.75,.2)}" stroke="url(#carve)" stroke-width="${sw}" fill="none" stroke-linecap="round"/>
  <path d="M${p(.32,-.08)} C ${p(.36,-.62)} ${p(.62,-.78)} ${p(.78,-.7)} C ${p(.62,-.5)} ${p(.5,-.26)} ${p(.32,-.08)} Z" fill="url(#carve)"/>
  <path d="M${p(.18,.3)} C ${p(.2,.78)} ${p(.42,.95)} ${p(.6,.92)} C ${p(.44,.72)} ${p(.32,.5)} ${p(.18,.3)} Z" fill="url(#carve)"/>
  <circle cx="${fixed(cx+side*dx*.9)}" cy="${fixed(yy-dy*.32)}" r="${fixed(sw*.9)}" fill="url(#carve)"/>`;
}
/** Symmetric lung-lungan carving set into a recessed field and clipped to it: a central stem,
 *  stacked pairs of curling vines, a rosette at the waist and a lotus bud above. A field wider
 *  than it is tall carries one horizontal pair instead. */
function carving(x,y,w,h,{arch=false}={}){
  const id=`field${carvingId++}`,cx=x+w/2,parts=[];
  const field=arch?`M${x} ${y+h} V ${fixed(y+w*.5)} A ${fixed(w/2)} ${fixed(w*.5)} 0 0 1 ${x+w} ${fixed(y+w*.5)} V ${y+h} Z`:`M${x} ${y} H ${x+w} V ${y+h} H ${x} Z`;
  const flat=h<w*.8,sw=fixed(Math.max(.28,Math.min(w,h*1.4)*.028));
  if(flat){
    const yy=y+h*.5;
    for(const side of [-1,1])parts.push(vine(cx,yy-h*.08,side,w*.44,h*.42,sw));
    const r=h*.2;parts.push(`<g transform="translate(${fixed(cx)} ${fixed(yy)})">${Array.from({length:8},(_,index)=>`<ellipse rx="${fixed(r*.34)}" ry="${fixed(r)}" transform="rotate(${index*22.5})" fill="url(#carve)"/>`).join('')}<circle r="${fixed(r*.42)}" fill="#D8AD6E"/></g>`);
  }else{
    const top=y+(arch?w*.32:h*.08),bottom=y+h*.95;
    parts.push(`<path d="M${cx} ${fixed(bottom)} V ${fixed(top)}" stroke="url(#carve)" stroke-width="${sw}" fill="none" stroke-linecap="round"/>`);
    const rows=Math.max(3,Math.round((bottom-top)/(w*.42)));
    for(let index=0;index<rows;index++){
      const yy=top+(bottom-top)*((index+.55)/rows),dy=(bottom-top)/rows*.62;
      for(const side of [-1,1])parts.push(vine(cx,yy,side,w*.46,dy,sw));
    }
    const my=top+(bottom-top)*.5,r=Math.min(w*.17,(bottom-top)*.08);
    parts.push(`<g transform="translate(${fixed(cx)} ${fixed(my)})">${Array.from({length:10},(_,index)=>`<ellipse rx="${fixed(r*.3)}" ry="${fixed(r)}" transform="rotate(${index*18})" fill="url(#carve)"/>`).join('')}<circle r="${fixed(r*.42)}" fill="#D8AD6E"/></g>`);
    const bw=Math.min(w*.11,(top-y+h*.05)*.4+w*.05);
    parts.push(`<path d="M${cx} ${fixed(top-bw*1.6)} C ${fixed(cx+bw)} ${fixed(top-bw*.6)} ${fixed(cx+bw*.7)} ${fixed(top+bw*.6)} ${cx} ${fixed(top+bw*.8)} C ${fixed(cx-bw*.7)} ${fixed(top+bw*.6)} ${fixed(cx-bw)} ${fixed(top-bw*.6)} ${cx} ${fixed(top-bw*1.6)} Z" fill="url(#carve)"/>`);
  }
  return `<clipPath id="${id}"><path d="${field}"/></clipPath><path d="${field}" fill="url(#recess)" filter="url(#sunk)"/><g clip-path="url(#${id})"><g filter="url(#emboss)">${parts.join('')}</g></g>`;
}
/** Panel box: grained stiles and rails with a small top carving, a tall field and a foot panel. */
function doorPanel(x,y,w,h,{arch=false}={}){
  const m=Math.max(2,w*.09);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#teak)"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000" filter="url(#grain)"/>
  <rect x="${fixed(x+.3)}" y="${fixed(y+.3)}" width="${fixed(w-.6)}" height="${fixed(h-.6)}" fill="none" stroke="#2E1A0C" stroke-width=".6"/>
  ${carving(fixed(x+m),fixed(y+m),fixed(w-m*2),fixed(h*.14))}
  ${carving(fixed(x+m),fixed(y+m*2+h*.14),fixed(w-m*2),fixed(h*.72-m*3.2),{arch})}
  ${carving(fixed(x+m),fixed(y+h*.86-m*.6),fixed(w-m*2),fixed(h*.14-m*.4))}`;
}
/** The joglo's carved doorway at 8× the painting (door units: 194×99, the painting's x 403–597,
 *  y 427–526): two fixed arched side panels and stiles, rails, and a transparent opening for the
 *  sliding leaves (x 44–150). */
const pintuBingkai=()=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 194 99" width="1552" height="792">${doorDefs}
  <path d="M0 0 H194 V99 H0 Z M44 4 V95 H150 V4 Z" fill="url(#teak)" fill-rule="evenodd"/><path d="M0 0 H194 V99 H0 Z M44 4 V95 H150 V4 Z" fill="#000" fill-rule="evenodd" filter="url(#grain)"/>
  ${doorPanel(3,5,32,89,{arch:true})}${doorPanel(159,5,32,89,{arch:true})}
  <path d="M43.5 4 V95 M150.5 4 V95" stroke="#24130A" stroke-width="1.2"/><path d="M0 4.3 H194 M0 94.7 H194" stroke="#2E1A0C" stroke-width=".7"/>
  <path d="M36.5 6 V93 M157.5 6 V93" stroke="#A97A43" stroke-width=".5" opacity=".6"/>
</svg>`;
/** One sliding leaf (53×91 door units at 8×); the right leaf is its mirror. */
const pintuDaun=()=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 53 91" width="424" height="728">${doorDefs}
  ${doorPanel(0,0,53,91)}
  <path d="M52.6 0 V91" stroke="#1C0D04" stroke-width=".8"/>
</svg>`;

const definitions=[
  {name:'gapura.webp',build:gapura,width:1000,height:2000,quality:86,description:'Gapura gebyok kayu sogan berukir sulur emas dengan lengkung bertingkat dan bukaan transparan; dilewati kamera saat undangan dibuka'},
  {name:'pepohonan.webp',build:pepohonan,width:640,height:1500,quality:74,description:'Rimbun pepohonan sepia dengan batang dan ribuan daun bertingkat; membingkai sisi kiri dan kanan setiap adegan'},
  {name:'pintu-bingkai.webp',build:pintuBingkai,width:1552,height:792,quality:88,description:'Bingkai pintu ukir jati joglo (8× resolusi pintu di lukisan pendopo) dengan panel samping melengkung dan bukaan transparan; tetap tajam saat kamera mendekat'},
  {name:'pintu-daun.webp',build:pintuDaun,width:424,height:728,quality:88,opaque:true,description:'Daun pintu geser ukir jati joglo; dicerminkan untuk daun kanan dan bergeser ke balik panel samping saat undangan dibuka'},
  {name:'ceplok.webp',build:ceplok,width:192,height:192,quality:90,description:'Ubin batik ceplok kawung bergaris sepia (seamless, 2×), dipakai sebagai tirai tipis di sampul dan latar'},
];
const manifestPath=path.join(theme,'assets.manifest.json');
const manifest=JSON.parse(await fs.readFile(manifestPath,'utf8'));
const record=(relative,data,dimensions,transparent,description)=>{
  const entry={path:relative,format:path.extname(relative).slice(1),dimensions,transparent,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex'),source:'Hand-authored vector artwork generated by build-assets.mjs, rasterised to WebP',licenseStatus:'original',description};
  const index=manifest.assets.findIndex(asset=>asset.path===relative);
  if(index===-1)manifest.assets.push(entry);else manifest.assets[index]=entry;
};
for(const item of definitions){
  const data=await sharp(Buffer.from(item.build())).webp({quality:item.quality,alphaQuality:90,effort:6}).toBuffer();
  const metadata=await sharp(data).metadata();
  if(metadata.width!==item.width||metadata.height!==item.height||(!item.opaque&&!metadata.hasAlpha))throw Error(`${item.name} rendered ${metadata.width}×${metadata.height} without the expected alpha`);
  await fs.writeFile(path.join(output,item.name),data);
  record(`public/images/sogan/${item.name}`,data,{width:item.width,height:item.height},!item.opaque,item.description);
  console.log(JSON.stringify({file:item.name,bytes:data.length}));
}
await fs.writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');

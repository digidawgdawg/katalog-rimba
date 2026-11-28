import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const theme=new URL('../resources/invitations/themes/elegant/swan-reverie-scroll/',import.meta.url);
const {visibleConfig,visibleSections,weddingWeek}=await import(new URL('src/lib/presentation.mjs',theme));
const sample=JSON.parse(fs.readFileSync(new URL('invitation.config.json',theme),'utf8'));
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const modules=new Map();
function load(file){
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
  function require(name){
    if(!name.startsWith('.'))return runtime(name);
    const base=path.resolve(path.dirname(file),name),target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if(!target)throw Error('Missing '+name);return load(target);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/swan-reverie-scroll'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

test('Swan Reverie exposes all fourteen Warisan sections, without capping the gallery',()=>{
  const content=structuredClone(sample);
  content.gallery=Array.from({length:53},(_,i)=>({src:`/photo-${i}.jpg`,alt:`Photo ${i}`}));
  assert.equal(visibleSections(content,'/video.webm').length,14);
  assert.equal(visibleConfig(content).gallery.length,53);
});

test('lower package rights cannot be enabled through section flags or media',()=>{
  const content=structuredClone(sample);
  Object.keys(content.entitlements).forEach(key=>content.entitlements[key]=false);
  content.entitlements.photos=15;
  const result=visibleConfig(content);
  assert.deepEqual(result.loveStory,[]);
  assert.deepEqual(result.rundown,{akad:[],resepsi:[]});
  assert.equal(result.giftShipping,null);
  const ids=visibleSections(content,'/video.webm');
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut']) assert.ok(!ids.includes(id));
});

test('missing media never receives demo photographs, audio, or video',()=>{
  const content=structuredClone(sample);
  content.gallery=[];content.music={src:'',file:''};
  content.couple.bride.photo='';content.couple.groom.photo='';
  assert.deepEqual(visibleConfig(content).gallery,[]);
  assert.equal(visibleConfig(content).music.src,'');
  assert.ok(!visibleSections(content,'').includes('video'));
});

test('section order and visibility remain editable and reject unknown sections',()=>{
  const content=structuredClone(sample);
  content.sections={order:['closing','unknown','cover','closing','gallery'],enabled:{closing:true,unknown:true,cover:true,gallery:false}};
  assert.deepEqual(visibleSections(content,'/video.webm'),['closing','cover']);
});

test('assets are local and original visual files ship with the master',()=>{
  for(const name of ['swan-lake-v1','swan-frame-v1','swan-gate-v1','swan-couple-v1','swan-bride-v1','swan-groom-v1']){
    assert.ok(fs.statSync(new URL(`public/images/${name}.webp`,theme)).size>1000);
  }
  assert.match(sample.music.src,/\/swan-reverie-scroll\/audio\//);
  assert.match(sample.demoVideo,/\/swan-reverie-scroll\/video\//);
});

test('all Warisan sections render in both languages with real interactions and no broken media sources',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`));
    assert.match(html,/data-scroll-reader/);assert.match(html,/data-gallery-navigation="gestures"/);
    assert.match(html,/<video[^>]*controls=""/);assert.match(html,/<form/);
    assert.match(html,/<input[^>]*type="radio"/);assert.match(html,/calendar\.google\.com/);
    assert.match(html,/instagram\.com\/alya.contoh/);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!swan-reverie-scroll)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|swan-couple-v1|swan-bride-v1|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered and lower-package sections cannot leak into the reader',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  assert.equal((render(c).match(/data-photo="/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

test('Swan Reverie keeps the invitation unobstructed without preview settings or floating play controls',()=>{
  for(const mode of ['catalog','private','public']){
    const html=render(structuredClone(sample),{mode});
    assert.doesNotMatch(html,/sr-preview-tools|sr-tools|sr-icon-button|Tampilan contoh|Preview appearance/);
    assert.match(html,/<video[^>]*controls=""/,'Video playback remains available in its own section');
    assert.match(html,/<audio[^>]*swan-notes\.wav/,'Music still follows the invitation opening gesture');
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
  }
});

test('the wedding week marks the Jakarta date across year boundaries and translates only date labels',()=>{
  const id=weddingWeek('2027-12-31T18:00:00Z','id'),en=weddingWeek('2027-12-31T18:00:00Z','en');
  assert.equal(id.days.length,7);
  assert.equal(id.days.find(day=>day.selected).iso,'2028-01-01');
  assert.equal(id.days.filter(day=>day.selected).length,1);
  assert.equal(id.days[0].iso,'2027-12-27');
  assert.match(id.month,/Januari 2028/i);assert.match(en.month,/January 2028/);
  assert.equal(weddingWeek(''),null);assert.equal(weddingWeek('not-a-date'),null);
});

test('Swan Reverie renders its lake painting, oval frame, dresscode and wedding-day marker',()=>{
  const html=render(structuredClone(sample));
  assert.match(html,/swan-lake-v1\.webp/);assert.match(html,/swan-frame-v1\.webp/);
  assert.match(html,/class="sr-winding-agenda"/);assert.match(html,/aria-current="date"/);
  assert.match(html,/sr-wedding-week/);assert.doesNotMatch(html,/cocoa-ribbon|linen-paper|<iframe/);
  assert.match(html,/Mohon konfirmasi sebelum/);assert.match(html,/<time dateTime="2027-11-14"|<time datetime="2027-11-14"/);
});

test('the calendar displays the entire Jakarta month with one marked date',()=>{
  const config=structuredClone(sample);config.weddingDate='2028-02-28T18:00:00Z';
  const html=render(config),calendar=html.match(/class="sr-wedding-week"[^>]*>(.*?)<\/ol>/s)?.[1];
  assert.ok(calendar);assert.equal((calendar.match(/<time /g)||[]).length,29);
  assert.equal((calendar.match(/aria-current="date"/g)||[]).length,1);
  assert.match(calendar,/dateTime="2028-02-29"|datetime="2028-02-29"/);
});

test('the hero uses five separate lake layers while keeping the customer portrait and names',()=>{
  const c=structuredClone(sample);c.couple.bride.name='Amara';c.couple.groom.name='Dimas';
  c.sectionPhotos={cover:[{src:'/customer/our-portrait.webp',alt:'Foto kami'}]};
  const html=render(c),cover=html.match(/data-slide-id="cover"[\s\S]*?(?=data-slide-id="greeting")/)?.[0];
  assert.ok(cover);assert.match(cover,/data-swan-scene="true" aria-hidden="true"/);
  for(const name of ['swan-lake-v2','swan-left-v2','swan-right-v2','olive-crown-v2','lilies-v2']){
    assert.ok(cover.includes(`images/refresh/${name}.webp`));
    assert.ok(fs.statSync(new URL(`public/images/refresh/${name}.webp`,theme)).size>1000);
  }
  assert.match(cover,/sr-cover-portrait[^]*?\/customer\/our-portrait.webp/);
  assert.match(cover,/Amara/);assert.match(cover,/Dimas/);
  assert.doesNotMatch(cover,/swan-gate-v1|swan-lake-v1|<span aria-hidden="true">\?/);
});

test('rundown draws its path and schedules dots without changing ordered customer events',()=>{
  const c=structuredClone(sample);
  c.rundown={akad:[{time:'08.00',title:'Kedatangan keluarga'},{time:'09.00',title:'Doa bersama <keluarga>'}],resepsi:[]};
  const html=render(c),rundown=html.match(/class="sr-sheet sr-rundown"[\s\S]*?(?=data-slide-id="turut")/)?.[0];
  assert.ok(rundown);assert.equal((rundown.match(/class="sr-agenda-line"/g)||[]).length,1);
  assert.match(rundown,/data-sr-reveal="timeline"/);
  assert.match(rundown,/<svg class="sr-agenda-line"[^>]*aria-hidden="true"/);
  assert.match(rundown,/<path[^>]*pathLength="1"/);
  const delays=[...rundown.matchAll(/--sr-dot-at:([\d.]+)ms/g)].map(match=>Number(match[1]));
  assert.equal(delays.length,2);assert.ok(delays[0]>0);assert.ok(delays[1]>delays[0]);
  assert.equal((rundown.match(/<li>/g)||[]).length,2);
  assert.ok(rundown.indexOf('08.00')<rundown.indexOf('09.00'));
  assert.match(rundown,/Doa bersama &lt;keluarga&gt;/);
  assert.doesNotMatch(rundown,/<ol[^>]*>\s*<span|Resepsi/);
  c.rundown.akad=[];
  assert.doesNotMatch(render(c),/sr-agenda-track|data-sr-reveal="timeline"/);
});

test('swan ornaments expose continuous outlines that can be drawn from tail to beak',()=>{
  const html=render(structuredClone(sample));
  const divider=html.match(/<svg class="sr-swans"[\s\S]*?<\/svg>/)?.[0];
  assert.ok(divider);assert.match(divider,/data-sr-reveal="draw"/);
  const paths=[...divider.matchAll(/<path[^>]*d="([^"]+)"[^>]*pathLength="1"/g)];
  assert.equal(paths.length,5);
  for(const path of paths)assert.equal((path[1].match(/M/g)||[]).length,1,'Every stroke has one continuous origin');
});

test('rundown marker timings follow path distance and adapt to wrapped rows',async()=>{
  const {rundownLine}=await import(new URL('src/lib/rundown-line.mjs',theme));
  for(const positions of [[13.5],[13.5,118.5,223.5],[13.5,245.5,390.5]]){
    const copy=[...positions],line=rundownLine(positions);
    assert.deepEqual(positions,copy);
    assert.equal(line.markers.length,positions.length);assert.ok(line.height>positions.at(-1));
    assert.match(line.path,/^M21 0/);assert.doesNotMatch(line.path,/NaN|Infinity/);
    line.markers.forEach((marker,index)=>{
      assert.equal(marker.y,positions[index]);assert.ok(marker.progress>0&&marker.progress<1);
      assert.equal(marker.delayMs,Math.round(marker.progress*line.durationMs));
      if(index)assert.ok(marker.delayMs>line.markers[index-1].delayMs);
    });
  }
  assert.deepEqual(rundownLine([]).markers,[]);
  const normal=rundownLine([13.5,118.5,223.5]),wrapped=rundownLine([13.5,245.5,390.5]);
  assert.notEqual(normal.path,wrapped.path);assert.notEqual(normal.markers[1].delayMs,wrapped.markers[1].delayMs);
});

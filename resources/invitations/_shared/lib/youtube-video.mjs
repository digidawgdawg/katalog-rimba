/** Allow a video ID, never caller-supplied embed attributes, query strings, or arbitrary frame hosts. */
export function youtubeVideoId(value){
  if(typeof value!=='string'||value.length>2048||/[\u0000-\u0020\\]/.test(value))return '';
  let url;try{url=new URL(value);}catch{return '';}
  if(url.protocol!=='https:'||url.username||url.password||(url.port&&url.port!=='443'))return '';
  const path=url.pathname.replace(/\/$/,''),host=url.hostname.toLowerCase();let id='';
  if(['youtu.be','www.youtu.be'].includes(host))id=path.slice(1);
  else if(['youtube.com','www.youtube.com','m.youtube.com','youtube-nocookie.com','www.youtube-nocookie.com'].includes(host)){
    if(path==='/watch'&&!host.includes('nocookie'))id=url.searchParams.get('v')||'';
    else id=/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})$/.exec(path)?.[1]||'';
  }
  return /^[A-Za-z0-9_-]{11}$/.test(id)?id:'';
}
export const youtubeWatchUrl=value=>{const id=youtubeVideoId(value);return id?`https://www.youtube.com/watch?v=${id}`:'';};
export const youtubeEmbedUrl=value=>{const id=youtubeVideoId(value);return id?`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&autoplay=1`:'';};

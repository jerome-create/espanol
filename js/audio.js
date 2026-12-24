// Plays our own MP3s. Many clips sit in one pack file; each pack is kept for offline use once reached.
let idx={},where={},mem=new Map,el,tok=0,urls=[];export let playing=false;
const CN='es-audio-1';
export function initAudio(a){idx=a;for(const p in a)for(const k in a[p])if(k!=='h')where[k]=p;el=new Audio;el.preload='auto'}
export const packOf=id=>where[id];
export async function getPack(p){if(mem.has(p))return mem.get(p);if(!idx[p])throw Error('no pack');const u=`audio/${p}.mp3?h=${idx[p].h||0}`;let r,c;
  try{c=await caches.open(CN);r=await c.match(u)}catch{}
  if(!r){r=await fetch(u);if(!r.ok)throw Error('audio '+r.status);if(c)try{await c.put(u,r.clone())}catch{}}
  const b=await r.arrayBuffer();mem.set(p,b);if(mem.size>14)mem.delete(mem.keys().next().value);return b}
// After an update: drop sound files that this version no longer uses.
export async function tidy(){try{const c=await caches.open(CN);for(const r of await c.keys()){const u=new URL(r.url),p=u.pathname.split('/').pop().replace('.mp3','');if(!idx[p]||String(idx[p].h||0)!==u.searchParams.get('h'))await c.delete(r)}}catch{}}
export async function kept(){try{return (await (await caches.open(CN)).keys()).length}catch{return -1}}
export async function reach(packs){for(const p of packs)if(idx[p]&&!mem.has(p))try{const u=`audio/${p}.mp3?h=${idx[p].h||0}`,c=await caches.open(CN);if(!await c.match(u)){const r=await fetch(u);if(r.ok)await c.put(u,r)}}catch{return}}
export async function clip(id){const p=where[id];if(!p)throw Error('no clip');const b=await getPack(p),[o,n]=idx[p][id];return new Blob([b.slice(o,o+n)],{type:'audio/mpeg'})}
// iPhone only lets a player start from a tap. The first tap plays 0 seconds of nothing on it, later sounds may then start by themselves.
let open=false;export function unlock(){if(open||!el)return;open=true;const n=new Uint8Array(44+400),d=new DataView(n.buffer);[[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']].forEach(([o,t])=>[...t].forEach((c,i)=>n[o+i]=c.charCodeAt(0)));d.setUint32(4,436,true);d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);d.setUint32(40,400,true);n.fill(128,44);el.src=URL.createObjectURL(new Blob([n],{type:'audio/wav'}));el.play().catch(e=>{if(e?.name==='NotAllowedError')open=false})}
// Never touch the player while it is still opening a clip: wait, muted, then pause. Changing it mid-load can jam a player.
let opening=null;function settle(){opening=new Promise(y=>{const f=()=>{clearTimeout(t);['canplay','error'].forEach(e=>el.removeEventListener(e,f));opening=null;if(el.muted)try{el.pause()}catch{}y()},t=setTimeout(f,1500);['canplay','error'].forEach(e=>el.addEventListener(e,f))})}
export function stop(){tok++;playing=false;try{if(opening)el.muted=true;else if(!el.paused)el.pause()}catch{}try{speechSynthesis.cancel()}catch{}}
// Several lines go into one sound, so a story keeps playing when the screen locks. on(i) tells which line is heard now.
const secs=n=>n/5000; // all our clips are 40 kbit/s
async function joined(ids){const parts=[],at=[];let t=0;const gap=where.gap?await clip('gap').catch(()=>null):null;for(const id of ids){const c=await clip(id);at.push(t);parts.push(c);t+=secs(c.size);if(gap){parts.push(gap);t+=secs(gap.size)}}return {b:new Blob(parts,{type:'audio/mpeg'}),at}}
export async function play(ids,rate=1,on,title){stop();const my=tok;playing=true;
  try{let b,at;if(Array.isArray(ids))({b,at}=await joined(ids));else b=ids instanceof Blob?ids:await clip(ids);await new Promise(r=>setTimeout(r,70));if(opening)await opening;if(my!==tok)return false;if(!el.paused)el.pause();el.muted=false; // fast taps must not pile up in the player
    const u=URL.createObjectURL(b);urls.push(u);if(urls.length>4)URL.revokeObjectURL(urls.shift());
    el.src=u;settle();el.playbackRate=el.defaultPlaybackRate=rate;el.preservesPitch=true;await el.play();
    if(title&&navigator.mediaSession&&self.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title,artist:'Español a diario'});
    let now=-1;await new Promise(y=>{const t=setInterval(()=>{if(on&&my===tok){let i=0;while(i<at.length-1&&el.currentTime>=at[i+1])i++;if(i!==now)on(now=i)}if(my!==tok||el.ended||el.error){clearInterval(t);y()}},60)});return my===tok}
  catch(e){if(my===tok&&e?.name!=='AbortError')dispatchEvent(new CustomEvent('noaudio',{detail:e?.name==='NotAllowedError'?'tap':navigator.onLine===false?'offline':'fail'}));return false}
  finally{if(my===tok)playing=false}}
export function phoneSay(t,rate=1){try{const u=new SpeechSynthesisUtterance(t);u.lang='es-ES';u.rate=rate*.9;const v=speechSynthesis.getVoices().find(v=>v.lang.replace('_','-')==='es-ES');if(v)u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u);return true}catch{return false}}

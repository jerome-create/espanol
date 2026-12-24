// Her online copy. The code sits only in her personal link (after the #). Everything is locked with it (AES)
// before it leaves the phone, so the database holds nothing anyone can read. No link, no online copy.
import {S,adopt,flush,upgrade,setChanged} from './store.js';
import {dayKey} from './engine.js';
const G=globalThis;
export const BASE=G.__cloud??'https://espagnol-32360-default-rtdb.europe-west1.firebasedatabase.app'; // address of the Firebase Realtime Database
export const CODE=/[#&]k=([\w-]{16,64})/;
const te=new TextEncoder,td=new TextDecoder;
const hkdf=async(c,use)=>crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:te.encode('espanol-a-diario'),info:te.encode('lock')},await crypto.subtle.importKey('raw',te.encode(c),'HKDF',false,['deriveKey']),{name:'AES-GCM',length:256},false,[use]);
export const idOf=async c=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode('ead-id:'+c)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const through=async(u8,s)=>new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(s)).arrayBuffer());
export async function pack(state,c){let b=te.encode(JSON.stringify(state)),z=0;if(G.CompressionStream){b=await through(b,new CompressionStream('gzip'));z=1}
  const iv=crypto.getRandomValues(new Uint8Array(12)),x=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await hkdf(c,'encrypt'),b)),o=new Uint8Array(13+x.length);o[0]=z;o.set(iv,1);o.set(x,13);
  let t='';for(let i=0;i<o.length;i+=32768)t+=String.fromCharCode(...o.subarray(i,i+32768));return btoa(t)}
export async function unpack(t,c){const o=Uint8Array.from(atob(t),x=>x.charCodeAt(0));let b=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:o.subarray(1,13)},await hkdf(c,'decrypt'),o.subarray(13)));
  if(o[0])b=await through(b,new DecompressionStream('gzip'));return upgrade(td.decode(b))}

/* Two phones, or Safari and the Home Screen, both went on without internet: keep the most from both. */
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const both=(o,n)=>{if(n===undefined)return o;if(o===undefined)return n;if(obj(o)&&obj(n)){const r={};for(const k of new Set([...Object.keys(o),...Object.keys(n)]))r[k]=both(o[k],n[k]);return r}
  if(Array.isArray(o)&&Array.isArray(n)){const seen=new Set;return [...o,...n].filter(x=>{const k=JSON.stringify(x);return !seen.has(k)&&seen.add(k)})}return n};
export const weight=s=>s.misc.welcomed||Object.keys(s.cards).length?2:s.misc.step>=1?1:0;
export function merge(a,b){const [o,n]=(a.meta.at||0)>(b.meta.at||0)?[b,a]:[a,b],r=structuredClone(both(o,n));   // n is the newer one
  const lead=weight(n)>=weight(o)?n:o;r.profile=structuredClone(lead.profile);r.settings=structuredClone(lead.settings);r.meta={...n.meta,made:Math.min(o.meta.made||Infinity,n.meta.made||Infinity)};
  if(!n.misc.talk)delete r.misc.talk;if(lead.misc.step!==undefined)r.misc.step=lead.misc.step;
  for(const k in r.cards){const x=o.cards[k],y=n.cards[k];if(x&&y)r.cards[k]={...((x.l||0)>(y.l||0)||(x.l||0)===(y.l||0)&&x.due>y.due?x:y)}}
  for(const d in r.days){const x=o.days[d],y=n.days[d];if(x&&y)for(const k in r.days[d])if(k!=='off'&&Number.isFinite(x[k])&&Number.isFinite(y[k]))r.days[d][k]=Math.max(x[k],y[k])}
  for(const id in r.flags)if(o.flags[id]?.m&&n.flags[id]?.m)r.flags[id].m=Math.max(o.flags[id].m,n.flags[id].m);
  const mine=new Map;for(const w of [...o.mine,...n.mine])mine.set(w.id,w);r.mine=[...mine.values()];for(const k in r.cards)if(k.startsWith('my-')&&!mine.has(k.split('|')[0]))delete r.cards[k];
  r.talks.sort((x,y)=>x.d<y.d?-1:x.d>y.d?1:0);return r}

/* what this phone knows: r = number of the online copy it last had, dirty = changed since, at = when it last matched */
let mem={},memCode='';const read=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},write=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}};
const L=()=>{try{return JSON.parse(read('ead-cloud',null))||mem}catch{return mem}},put=x=>{mem={...L(),...x};write('ead-cloud',JSON.stringify(mem))};
export const code=()=>G.location?.hash.match(CODE)?.[1]||read('ead-code',memCode)||'';
export const on=()=>!!(BASE&&code());
let err='';export const info=()=>({on:on(),at:L().at||0,r:L().r||0,dirty:!!L().dirty,err});
export const forget=()=>put({r:0,dirty:Date.now()});   // look at everything again and join it
export function useCode(c){memCode=c;write('ead-code',c);put({r:0,dirty:weight(S)?Date.now():0,at:0});try{history.replaceState(null,'','#k='+c)}catch{}document.querySelector('link[rel=manifest]')?.remove()}
export async function stopCloud(){const id=await idOf(code());for(const p of['p/','h/'])await call(p+id,{method:'DELETE'});memCode='';write('ead-code',null);write('ead-cloud',null);mem={};clearTimeout(timer);timer=0;try{history.replaceState(null,'',location.pathname+location.search)}catch{}}

let busy=()=>false,adopted=()=>{},told=()=>{};
async function call(path,o={}){const c=new AbortController,t=setTimeout(()=>c.abort(),25000);
  try{const r=await fetch(`${BASE}/${path}.json${o.method?'?print=silent':''}`,{cache:'no-store',signal:c.signal,...o,keepalive:!!o.body&&o.body.length<6e4});if(!r.ok)throw Object.assign(Error('http '+r.status),{status:r.status});return o.method?null:await r.json()}finally{clearTimeout(t)}}
// quick: she is closing the app, so save straight away. The rules refuse it if another phone saved in between.
async function once(again,quick){const c=code(),id=await idOf(c);await flush();const k=L();quick=quick&&k.dirty&&k.r&&weight(S);let r=quick?k.r:await call(`p/${id}/r`),got='same';
  if(!weight(S)&&L().r)put({r:0});   // the phone lost its own data: take the online copy
  if(r!==null&&r!==(L().r||0)){if(busy())return 'later';const p=await call(`p/${id}`);if(!p)return once(true);const theirs=await unpack(p.d,c);await flush();if(busy())return 'later';
    const fresh=L().dirty||!L().r,s=!fresh||weight(S)<weight(theirs)||!weight(S)?theirs:merge(S,theirs),joined=s!==theirs;await adopt(s);r=p.r;put({r,at:p.t,dirty:joined?Date.now():0});adopted();got=joined?'joined':'got'}
  if(!weight(S)||!(L().dirty||r===null))return got;
  const d0=L().dirty,at=Date.now(),body=pack(S,c),d=await body;
  try{await call('p/'+id,{method:'PUT',body:JSON.stringify({r:(r||0)+1,t:at,d})})}catch(e){if(e.status===401&&quick)return 'later';if(e.status===401&&!again)return once(true);throw e}
  put({r:(r||0)+1,at,dirty:L().dirty===d0?0:L().dirty,size:d.length});
  const day=dayKey();if(L().day!==day){await call(`h/${id}/${new Date(day+'T12:00Z').getUTCDay()}`,{method:'PUT',body:JSON.stringify({t:at,d})}).then(()=>put({day}),()=>{})}
  return got==='same'?'saved':got}
let run=null,more=false,timer=0;
const lock=f=>G.navigator?.locks?.request?navigator.locks.request('ead-cloud',f):f();
export function sync(quick){if(!on())return Promise.resolve('off');if(run){more=true;return run}clearTimeout(timer);timer=0;
  return run=lock(()=>once(false,quick)).then(x=>{err='';if(x==='later')soon(30000);return x},e=>{err=navigator.onLine===false||e.name==='TypeError'||e.name==='AbortError'?'offline':e.name==='OperationError'?'wrong link':e.message==='newer'?'newer':String(e.message||e).slice(0,60);if(L().dirty)soon(120000);return 'failed'}).finally(()=>{run=null;if(more){more=false;soon(3000)}told()})}
const soon=ms=>{if(!on())return;timer||=setTimeout(()=>{timer=0;sync()},ms)};
export function init(o){busy=o.busy;adopted=o.adopted;told=o.told;setChanged(()=>{put({dirty:Date.now()});soon(20000+(L().size||0)/4)});
  document.addEventListener('visibilitychange',()=>{if(on())sync(document.hidden)});addEventListener('online',()=>sync())}

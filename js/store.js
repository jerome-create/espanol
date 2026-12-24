// All her data. One object in memory (S), written to IndexedDB in one transaction per change.
import {dayKey} from './engine.js';
export const DATA_V=2;
const KEYS=['meta','profile','settings','days','flags','mine','eps','lessons','gram','talks','misc'];
const blank=()=>({meta:{v:DATA_V,made:Date.now()},profile:{},settings:{},cards:{},days:{},flags:{},mine:[],eps:{},lessons:{},gram:{},talks:[],misc:{}});
export let S=blank();
export const status={ok:true,msg:'',mem:false,at:0,repaired:null};
let db,dirty=new Set,dirtyC=new Set,timer,chan,onOther=()=>{},onStatus=()=>{},busy=Promise.resolve();
export const setHooks=(a,b)=>{onOther=a;onStatus=b};
let changed=()=>{};export const setChanged=f=>{changed=f};
const rq=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const DB=self.__db||'espanol-a-diario';
// Steps that lift old data to the newest form. Never remove one.
const UP={1:s=>{s.gram??={};s.misc??={};if(typeof s.profile?.mins==='string')s.profile.mins=parseInt(s.profile.mins)||30;for(const k in s.cards||{})if(!k.includes('|')){s.cards[k+'|a']=s.cards[k];delete s.cards[k]}s.meta.v=2}};
export function upgrade(s){s=typeof s==='string'?JSON.parse(s):s;if(!s||typeof s!=='object'||!s.meta||!(s.meta.v>=1))throw Error('not a backup');if(s.meta.v>DATA_V)throw Error('newer');
  while(s.meta.v<DATA_V)UP[s.meta.v](s);const b=blank();for(const k in b){if(s[k]==null||typeof s[k]!=='object'||Array.isArray(s[k])!==Array.isArray(b[k]))s[k]=b[k]}
  for(const k in s.cards){const c=s.cards[k];if(!c||!Number.isFinite(c.due)||!Number.isFinite(c.s)||!(c.st>=0))delete s.cards[k]}
  for(const k in s)if(!(k in b))delete s[k];return s}
async function open(){return new Promise((y,n)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('kv');d.createObjectStore('cards');d.createObjectStore('snaps')};r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close();y(r.result)};r.onerror=()=>n(r.error);r.onblocked=()=>n(Error('blocked'))})}
async function readAll(){const t=db.transaction(['kv','cards']),o={cards:{}},kv=t.objectStore('kv'),cs=t.objectStore('cards');
  const [k,v,ck,cv]=await Promise.all([rq(kv.getAllKeys()),rq(kv.getAll()),rq(cs.getAllKeys()),rq(cs.getAll())]);k.forEach((x,i)=>o[x]=v[i]);ck.forEach((x,i)=>o.cards[x]=cv[i]);return k.length?o:null}
export async function load(){
  try{db??=await open()}catch(e){status.mem=true;status.ok=false;status.msg='This browser does not let the app save. Open it from your Home Screen.';return S}
  let raw=null,bad=null;try{raw=await readAll()}catch(e){bad=e}
  if(raw){try{const was=raw.meta?.v;S=upgrade(raw);if(was!==DATA_V)await writeAll()}catch(e){if(e.message==='newer')throw e;bad=e}}
  if(bad){const s=await snaps();for(const x of s){try{S=upgrade(x.data);status.repaired=x.day;await writeAll();bad=null;break}catch{}}if(bad){S=blank();status.repaired='none'}}
  if(!chan&&self.BroadcastChannel){chan=new BroadcastChannel(DB);chan.onmessage=async()=>{if(dirty.size||dirtyC.size)await flush();try{const r=await readAll();if(r){S=upgrade(r);onOther()}}catch{}}}
  return S}
export function save(...keys){for(const k of keys)k.startsWith('card:')?dirtyC.add(k.slice(5)):dirty.add(k);clearTimeout(timer);timer=setTimeout(flush,0)}
export function flush(){return busy=busy.then(async()=>{
  if(!dirty.size&&!dirtyC.size)return;if(!db){dirty.clear();dirtyC.clear();S.meta.at=Date.now();return changed()}const a=[...dirty],c=[...dirtyC];dirty.clear();dirtyC.clear();S.meta.at=Date.now();
  try{await new Promise((y,n)=>{const t=db.transaction(['kv','cards'],'readwrite');t.oncomplete=y;t.onerror=t.onabort=()=>n(t.error||Error('save failed'));
      if(self.__failSave)throw Object.assign(Error('full'),{name:'QuotaExceededError'});
      if(!a.includes('meta'))a.push('meta');for(const k of a)t.objectStore('kv').put(S[k],k);for(const k of c)S.cards[k]?t.objectStore('cards').put(S.cards[k],k):t.objectStore('cards').delete(k)});
    const was=status.ok;status.ok=true;status.msg='';status.at=Date.now();chan?.postMessage(1);changed();if(!was)onStatus()}
  catch(e){a.forEach(k=>dirty.add(k));c.forEach(k=>dirtyC.add(k));status.ok=false;status.msg=e?.name==='QuotaExceededError'?'Not saved: the phone is full. Free some space, then tap Try again.':'Not saved yet. Tap Try again.';if(e?.name==='InvalidStateError'){try{db=await open()}catch{}}onStatus()}})}
async function writeAll(){await flush();await new Promise((y,n)=>{const t=db.transaction(['kv','cards'],'readwrite');t.oncomplete=y;t.onerror=t.onabort=()=>n(t.error);const kv=t.objectStore('kv'),cs=t.objectStore('cards');kv.clear();cs.clear();for(const k of KEYS)kv.put(S[k],k);for(const k in S.cards)cs.put(S.cards[k],k)});chan?.postMessage(1)}
export async function snaps(){if(!db)return [];const t=db.transaction('snaps').objectStore('snaps'),[k,v]=await Promise.all([rq(t.getAllKeys()),rq(t.getAll())]);return k.map((d,i)=>({day:d,data:v[i]})).reverse()}
export async function snapshot(){if(!db||!Object.keys(S.profile).length)return;try{const k=dayKey(),have=await snaps();if(have.some(x=>x.day===k))return;const t=db.transaction('snaps','readwrite'),o=t.objectStore('snaps');o.put(JSON.stringify(S),k);for(const x of have.slice(6))o.delete(x.day);await new Promise(y=>{t.oncomplete=y;t.onerror=t.onabort=y})}catch{}}
export const exportText=()=>JSON.stringify({app:'espanol-a-diario',saved:new Date().toISOString(),...S});
export function readBackup(text){const s=JSON.parse(text);delete s.app;delete s.saved;return upgrade(s)}
export async function replaceAll(s){if(db){const t=db.transaction('snaps','readwrite');t.objectStore('snaps').put(JSON.stringify(S),dayKey());await new Promise(y=>{t.oncomplete=t.onerror=t.onabort=y})}S=s;S.meta.at=Date.now();if(db)await writeAll();changed()}
// Take over a state that came from the online copy. S changes at once; the old one stays as today's copy.
export async function adopt(s){const old=JSON.stringify(S),was=Object.keys(S.profile).length;S=s;if(!db)return;if(was)try{const t=db.transaction('snaps','readwrite');t.objectStore('snaps').put(old,dayKey());await new Promise(y=>{t.oncomplete=t.onerror=t.onabort=y})}catch{}await writeAll()}
export async function wipe(){S=blank();if(db)await writeAll()}

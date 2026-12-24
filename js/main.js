// Start-up, taps, time counting, offline files.
import {S,load,save,flush,setHooks,snapshot,status} from './store.js';
import * as cloud from './cloud.js';
import * as E from './engine.js';
import * as U from './ui.js';
import {initAudio,reach,tidy,playing,packOf,stop,unlock} from './audio.js';
import './start.js';import {order,applyEdits} from './cards.js';import './listen.js';import './talkscreen.js';import {theme} from './more.js';
const {ACT,C,go,draw,toast}=U;
Object.assign(U.LANE,{review:'c',drill:'c',addword:'c',word:'c',words:'c',grammar:'c',story:'l',episode:'l',music:'l',ear:'l',sound:'l',numbers:'l',read:'l',solo:'t',fix:'t',replies:'t',situation:'t',verbs:'t',lesson:'c',lreview:'c'});
const run=(el,ev)=>{const f=ACT[el.dataset.a];last=Date.now();if(!f)return;if(ev.type==='submit')ev.preventDefault();try{const r=f(el.dataset.x,el,ev);r?.catch?.(U.oops)}catch(e){U.oops(e)}};
let last=Date.now();
document.addEventListener('click',ev=>{unlock();const el=ev.target.closest('[data-a]');if(el&&!el.disabled&&!['FORM','INPUT'].includes(el.tagName))run(el,ev)});
document.addEventListener('submit',ev=>run(ev.target,ev));
document.addEventListener('input',ev=>{last=Date.now();if(ev.target.matches('input[data-a]:not([type=file])'))run(ev.target,ev)});
document.addEventListener('change',ev=>{if(ev.target.matches('input[type=file][data-a]'))run(ev.target,ev)});
document.addEventListener('keydown',ev=>{last=Date.now();if(ev.key==='Escape')U.closeSheet();if(U.V.n==='review'&&!ev.target.matches('input,textarea,button')){if(ev.key===' '){ev.preventDefault();ACT.flip()}if('1234'.includes(ev.key)&&U.V.st.ch)ACT.grade(+ev.key-1)}});
addEventListener('noaudio',ev=>toast(ev.detail==='tap'?'Tap play to hear it.':ev.detail==='offline'?'This sound is not on your phone yet. Go online once.':'The sound did not load. Try again.'));
addEventListener('error',ev=>{if(ev.message&&!/ResizeObserver/.test(ev.message))U.oops(ev.error||Error(ev.message))});
addEventListener('unhandledrejection',ev=>{ev.preventDefault();if(!/Context is stopped/.test(ev.reason?.message))U.oops(ev.reason)}); // that one only means: the page is closing
let day0=E.dayKey();
setInterval(()=>{const k=E.dayKey();if(k!==day0){day0=k;snapshot();if(!U.inSession())draw()}
  if(document.hidden)return;const l=U.LANE[U.V.n];if(l&&(playing||Date.now()-last<45000))U.addTime(l,5)},5000);
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else if(['today','talk'].includes(U.V.n))draw()});
addEventListener('reload-state',()=>{index();theme()});
matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change',theme);
function index(){C.byId=Object.fromEntries(C.core.words.map(w=>[w.id,w]));applyEdits()}
/* keep the sounds she is about to need on the phone */
let pf;ACT.prefetch=()=>{clearTimeout(pf);pf=setTimeout(()=>{if(navigator.onLine===false||!C.core)return;const p=new Set,o=order();for(const w of o.filter(w=>S.cards[w.id+'|a']))p.add(packOf(w.a));let n=0;for(const w of o)if(!S.cards[w.id+'|a']&&n++<40)p.add(packOf(w.a));for(const l of C.core.lessons.filter(l=>S.lessons[l.id]?.done).concat(C.core.lessons.filter(l=>!S.lessons[l.id]?.done).slice(0,2)))p.add(packOf(l.d[0][3]));const st=C.core.stories;for(const s of st.filter(s=>S.eps[s.id]?.n).concat(st.filter(s=>!S.eps[s.id]?.n).slice(0,3)))p.add(packOf(s.l[0][3]));['snd0','r0','num'].forEach(x=>p.add(x));reach([...p])},2500)};
function home(){const p=S.misc;if(!p.welcomed){if(!(p.step>=0&&p.step<13))p.step=-1;go('welcome',undefined,{root:true})}else if(!p.first5&&!Object.keys(S.cards).length)go('plan',undefined,{root:true});else go('today',undefined,{root:true})}
(async()=>{try{
  setHooks(()=>{index();theme();if(!U.inSession())draw()},()=>draw());
  cloud.init({busy:()=>U.inSession()||!!document.activeElement?.matches('input:not([type=file]),textarea'),adopted(){if(!C.core)return;index();theme();if(S.misc.welcomed&&['welcome','plan','addhome'].includes(U.V.n))return home();if(!U.inSession())draw()},told(){if(['backup','phone'].includes(U.V.n)&&!document.activeElement?.matches('input,textarea'))draw()}});
  const [core,au]=await Promise.all([U.json('data/core.json'),U.json('data/audio.json'),load()]);C.core=core;initAudio(au);index();theme();if(status.repaired)cloud.forget();await snapshot();
  self.__app={S:()=>S,U,E,flush,cloud};
  if(cloud.on()&&!cloud.weight(S)){U.$('#main').innerHTML='<p class="q c" style="padding-top:30vh">Looking for your progress…</p>';await Promise.race([cloud.sync(),new Promise(y=>setTimeout(y,9000))])}
  else setTimeout(cloud.sync,400);
  if(status.repaired)setTimeout(()=>toast(status.repaired==='none'?'The saved data was damaged and no copy was left.':'Repaired from the copy of '+status.repaired+'.'),500);
  home();
  document.documentElement.dataset.ready='1';try{navigator.storage?.persist?.()}catch{}
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  ACT.prefetch();setTimeout(tidy,9000);setTimeout(()=>U.need('more').catch(()=>{}),1500);setTimeout(()=>U.need('pods').catch(()=>{}),3000);
}catch(e){if(e?.message==='newer'){U.$('#main').innerHTML='<div class="st c" style="margin:auto 0"><h1>A newer version made this progress</h1><p>Close the app and open it again while online. Nothing is lost.</p></div>'}else{U.oops(e);U.$('#main').innerHTML='<div class="st c" style="margin:auto 0"><h1>Something went wrong</h1><p>Your progress is safe. Check the internet and open the app again.</p><button class="btn" onclick="location.reload()">Try again</button></div>'}}})();

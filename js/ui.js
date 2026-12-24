// Small helpers shared by all screens.
import {S,save,status,flush} from './store.js';
import * as E from './engine.js';
import {play,stop,phoneSay,playing} from './audio.js';
export const $=s=>document.querySelector(s);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const I={today:'<path d="M12 3v18"/><circle cx="12" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/>',cards:'<path d="M20 12 12 20 3 11V3h8z"/><circle cx="7.5" cy="7.5" r="1"/>',listen:'<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',talk:'<path d="M4 5h16v11H10l-5 4v-4H4z"/>',more:'<path d="M4 7h16M4 12h16M4 17h16"/>',back:'<path d="m15 5-7 7 7 7"/>',play:'<path d="M8 5v14l11-7z" fill="currentColor"/>',check:'<path d="m5 12 5 5 9-10"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>',down:'<path d="m6 9 6 6 6-6"/>',next:'<path d="m9 5 7 7-7 7"/>',undo:'<path d="M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 8h-3"/>',plus:'<path d="M12 5v14M5 12h14"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',person:'<circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 4-8 8-8s8 3 8 8"/>',share:'<path d="M12 15V3M8 6l4-3 4 3M6 11H5v10h14V11h-1"/>',edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>'};
export const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]||''}</svg>`;
export const at=(a,x)=>`data-a="${a}"${x!==undefined?` data-x="${esc(x)}"`:''}`;
export const btn=(t,a,x,c='')=>`<button class="btn ${c}" ${at(a,x)}>${t}</button>`;
export const lk=(t,a,x)=>`<button class="lk" ${at(a,x)}>${t}</button>`;
export const item=(t,sub,a,x,end='')=>`<button class="item" ${at(a,x)}><span class="g"><b>${t}</b>${sub?`<span class="q">${sub}</span>`:''}</span>${end||`<span class="q">${ic('next')}</span>`}</button>`;
export const pb=(id,big='')=>id?`<button class="pb ${big}" ${at('play',id)} aria-label="Play">${ic('play')}</button>`:'';
export const chip=(t,a,x,on)=>`<button class="chip" ${at(a,x)} aria-pressed="${!!on}">${t}</button>`;
export const seg=(a,cur,l)=>`<div class="seg">${l.map(([v,t])=>`<button ${at(a,v)} aria-pressed="${String(v)===String(cur)}">${t}</button>`).join('')}</div>`;
export const bar=p=>`<div class="bar"><i style="width:${Math.max(0,Math.min(100,p))}%"></i></div>`;
export const foot=h=>`<div class="foot">${h}</div>`;
export const C={core:null,more:null,pods:null}; // content
export const json=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return r.json()};
const wait={};export const need=n=>C[n]?Promise.resolve(C[n]):wait[n]??=json(`data/${n}.json`).then(d=>C[n]=d).finally(()=>delete wait[n]);
export const SCR={},ACT={}; // screens and actions, filled by the other files
export const LANE={}; // screen -> c, l or t: where its time counts
export let V={n:'today',st:{}},trail=[];const steps=[];
export const lastSteps=()=>steps.slice(-20);
export function go(n,arg,o={}){stop();if(!o.replace&&V.n!==n)trail.push(V);if(o.root)trail=[];V={n,arg,st:o.st||{}};steps.push(n);draw(true)}
export function back(){stop();if(V.n==='welcome'&&ACT.wBack){ACT.wBack();return}V.st.leave?.();V=trail.pop()||{n:'today',st:{}};steps.push('back:'+V.n);draw(true)}
export const inSession=()=>!!V.st.busy;
let ver=0;
export async function draw(top){const my=++ver,m=$('#main');try{
    const s=SCR[V.n];let h=s(V.st,V.arg);if(h?.then){if(top)m.innerHTML='<p class="q c">One moment</p>';h=await h;if(my!==ver)return}
    if(!h)return; const o=typeof h==='string'?{h}:h;const root=['today','cards','listen','talk','more'].includes(V.n);
    const T=$('#top');T.hidden=!!o.bare||root;m.className=T.hidden?'tp':'';T.className=root||o.bare?'':'b';T.innerHTML=(root?'':`<button class="ib" ${at('back')} aria-label="Back">${ic('back')}</button>`)+`<h2>${o.t||''}</h2>${o.r||''}`;
    const N=$('#nav');N.hidden=!root;N.innerHTML=root?[['today','Today'],['cards','Cards'],['listen','Listen'],['talk','Talk'],['more','More']].map(([k,t])=>`<button ${at('tab',k)} ${V.n===k?'aria-current="page"':''}>${ic(k)}${t}</button>`).join(''):'';
    m.innerHTML=(status.ok?'':`<div class="fb no row"><span class="g">${esc(status.msg)}</span>${status.mem?'':`<button class="btn a" ${at('retrySave')}>Try again</button>`}</div>`)+o.h;if(top)m.scrollTop=0;o.after?.(m)}
  catch(e){if(my===ver)oops(e)}}
export function oops(e){console.error(e);steps.push('error:'+String(e?.message||e).slice(0,120));if(S.misc)S.misc.err=String(e?.message||e).slice(0,200);$('#nav').hidden=true;$('#top').hidden=true;
  const off=navigator.onLine===false||/fetch|load/i.test(e?.message||'');
  $('#main').innerHTML=`<div class="st c" style="margin:auto 0"><h1>${off?'This part needs the internet once':'Something went wrong'}</h1><p>${off?'It is not on your phone yet. Open it again when you are online. ':''}Your progress is safe.</p>${btn('Back to Today','home')}${off?'':btn('Report a problem','go','report','s')}</div>`}
let tt;export function toast(t){$('#toast')?.remove();const d=document.createElement('div');d.id='toast';d.setAttribute('role','status');d.textContent=t;document.body.append(d);clearTimeout(tt);tt=setTimeout(()=>d.remove(),2600)}
export function sheet(h){closeSheet();const d=document.createElement('div');d.className='sheet';d.dataset.a='shut';d.innerHTML=`<div role="dialog" aria-modal="true">${h}</div>`;document.body.append(d);d.querySelector('button,input')?.focus({preventScroll:true})}
export const closeSheet=()=>$('.sheet')?.remove();
export const ask=(t,p,yes,a,x)=>sheet(`<h2>${t}</h2><p>${p}</p>${btn(yes,a,x)}${btn('Cancel','shut',undefined,'s')}`);
/* today's record */
export const today=()=>E.dayKey();
export function day(){const k=today();const d=S.days[k]??={c:0,l:0,t:0,x:0,n:0,r:0,ids:[],ok:0,ans:0,li:0,ti:0};d.off=new Date().getTimezoneOffset();return d}
export const pl=()=>E.plan({...S.profile,new:S.settings.new||S.profile.new});
export const goal=()=>E.sized(pl(),S.days[today()]?.size||'normal');
export const addTime=(lane,sec)=>{day()[lane]+=sec;save('days')};
export const rate=()=>+S.settings.speed||1;
export const sayIt=(w)=>w.a?play(w.a,rate()):phoneSay(w.es,rate());
export const rnd=(seed)=>{let s=[...String(seed)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)||1;return()=>(s=s*16807%2147483647)/2147483647};
export const shuffle=(a,r=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export const W=id=>C.byId[id]||S.mine.find(w=>w.id===id);
export const show=es=>{const m=/^(el|la|los|las|un|una) (.+)/.exec(es);return m?`<small class="q">${m[1]}</small> ${esc(m[2])}`:esc(es)};
export const gtag=w=>w.g?`<span class="tag ${w.g}">${w.es==='el agua'?'feminine, but el':w.g==='f'?'feminine':'masculine'}</span>`:'';
const dc={};export async function lookup(word){const w=word.toLowerCase(),k=w.normalize('NFD').replace(/[\u0300-\u036f]/g,'')[0];if(!/[a-z]/.test(k||''))return [];
  dc[k]??=json(`data/dict/${k}.json`).catch(()=>{delete dc[k];return null});const d=await dc[k];if(!d||d.f[w]===undefined)return [];return [].concat(d.f[w]).map(i=>d.l[i])}
export const hm=s=>{const m=Math.round(s/60);return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
export const plur=(n,w,p=w+'s')=>`${n} ${n===1?w:p}`;
Object.assign(ACT,{back,tab:k=>go(k,undefined,{root:true}),home(){go('today',undefined,{root:true})},go(x){const [n,...a]=x.split(':');closeSheet();go(n,a.join(':')||undefined)},shut(_,el,ev){if(ev.target.closest('.sheet>div')&&!ev.target.closest('[data-a=shut]:not(.sheet)'))return;closeSheet()},
  play:id=>play(id,rate()),pslow:id=>play(id,.7),async retrySave(){save('meta');await flush();draw()},phone:t=>phoneSay(t)});
/* ---------- quiz: one engine for every question type ----------
   item: {k:'c',q,sub,a(udio),o:[[text,why]...],r:index} | {k:'t',q,ok,a} | {k:'b',q,ok,a} tiles | {k:'s',q,back,a} say aloud */
export const choice=(q,right,wrong,x={})=>{const o=shuffle([[right,''],...wrong]);return {k:'c',q,o,r:o.findIndex(z=>z[0]===right),...x}};
export function quiz(items,end,o={}){V.st.q={items,i:0,good:0,end,miss:[],...o};V.st.busy=true}
import {check} from './check.js';
export function quizView(){const Q=V.st.q,x=Q?.items[Q.i];if(!x)return '';const d=Q.res;let h=`<div class="row"><span class="g">${bar(Q.i/Q.items.length*100)}</span><span class="q num">${Q.i+1}/${Q.items.length}</span></div>`;
  h+=`<div class="st">${x.big&&x.a?`<div class="row" style="justify-content:center;gap:16px">${pb(x.a,'big')}<button class="btn s a" ${at('pslow',x.a)}>Slower</button></div>`:''}${x.q?`<h2>${x.q}</h2>`:''}${x.sub?`<p class="q">${x.sub}</p>`:''}</div>`;
  if(x.k==='c')h+=`<div class="st">${x.o.map((o,i)=>`<button class="opt ${d?(i===x.r?'ok':i===d.i?'no':''):''}" ${at('qPick',i)} ${d?'disabled':''}>${o[0]==='–'?'nothing':esc(o[0])}</button>`).join('')}</div>`;
  if(x.k==='t')h+=`<form ${at('qType')} class="st"><input type="text" id="ans" aria-label="Your answer in Spanish" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="es" value="${esc(Q.val||'')}" ${d?'disabled':''}>${d||!Q.hint?'':`<p class="fb hm">${esc(Q.hint)}</p>`}</form>`;
  if(x.k==='b'){x.tiles??=shuffle([...x.ok[0].split(' ').map(w=>w.replace(/[¿?¡!.,]/g,'')),...(x.extra||[])]);Q.pick??=[];h+=`<div class="tiles slot">${Q.pick.map((t,i)=>`<button class="tile" ${at('qDrop',i)} ${d?'disabled':''}>${esc(x.tiles[t])}</button>`).join('')}</div><div class="tiles">${x.tiles.map((t,i)=>`<button class="tile" ${at('qTile',i)} ${d||Q.pick.includes(i)?'disabled':''}>${esc(t)}</button>`).join('')}</div>`}
  if(d){h+=`<div class="fb ${d.ok?'ok':'no'}"><b>${d.ok?'Right':'Not this time'}</b>${d.note?`<p>${esc(d.note)}</p>`:''}${x.full||x.ok?`<div class="row" style="margin-top:6px">${pb(x.a)}<p class="g"><b lang="es">${esc(x.full||d.best||x.ok[0])}</b></p></div>`:''}${x.after?`<p>${esc(x.after)}</p>`:''}</div>`}
  if(x.k==='s')h+=Q.open?`<div class="card"><div class="row">${pb(x.a)}<h2 class="g" lang="es">${esc(x.back)}</h2></div>${x.after?`<p class="q">${esc(x.after)}</p>`:''}</div>`+foot(`<div class="row">${btn('Again','qSelf',0,'s')}${btn('I said it','qSelf',1)}</div>`):`<p class="q">Say it aloud first.</p>`+foot(btn('Show the answer','qOpen'));
  else h+=foot(d?btn(Q.i+1<Q.items.length?'Next':'Finish','qNext'):x.k==='c'?'':btn('Check',x.k==='t'?'qType':'qTiles')+(x.k==='t'?'<button class="lk" style="justify-content:center" data-a="qGive">Show the answer</button>':''));
  return h}
const done=(ok,note,x={})=>{const Q=V.st.q,it=Q.items[Q.i];Q.res={ok,note,...x};if(ok)Q.good++;else Q.miss.push(it);Q.each?.(it,ok);draw();if(it.a&&!it.mute)play(it.a,rate())};
const nextQ=()=>{const Q=V.st.q;Q.i++;Q.res=Q.pick=Q.hint=Q.val=Q.tried=Q.open=null;if(Q.i>=Q.items.length){V.st.busy=false;V.st.q=null;Q.end(Q.good,Q.items.length,Q.miss);return}draw(true);qStart()};
export const qStart=()=>{const Q=V.st.q,x=Q?.items[Q.i];if(x?.big&&x.a)play(x.a,rate());if(x?.k==='t')$('#ans')?.focus({preventScroll:true})};
Object.assign(ACT,{qPick(i){const Q=V.st.q;if(!Q||Q.res)return;const x=Q.items[Q.i];i=+i;done(i===x.r,i===x.r?'':x.o[i][1],{i})},
  qType(){const Q=V.st.q;if(!Q||Q.res)return;const x=Q.items[Q.i],v=$('#ans').value,r=check(v,x.ok,{strict:S.settings.strict??S.profile.correct==='strictly'});Q.val=v;if(r.r==='empty')return toast(r.note);
    if((r.r==='retry')&&!Q.tried){Q.tried=1;Q.hint=r.hint;draw();$('#ans').focus();return}done(r.r==='ok'||r.r==='retry'&&Q.items[Q.i].soft,r.note,{best:r.best})},
  qGive(){const Q=V.st.q;if(Q&&!Q.res)done(false,'')},qTile(i){const Q=V.st.q;if(!Q||Q.res||Q.pick.includes(+i))return;Q.pick.push(+i);draw()},qDrop(i){const Q=V.st.q;if(!Q||Q.res)return;Q.pick.splice(+i,1);draw()},
  qTiles(){const Q=V.st.q;if(!Q||Q.res)return;const x=Q.items[Q.i];if(!Q.pick.length)return toast('Tap the words in order.');const r=check(Q.pick.map(i=>x.tiles[i]).join(' '),x.ok);done(r.r==='ok',r.r==='ok'?'':'The order or a word is different.',{best:r.best})},
  qNext(){if(V.st.q?.res)nextQ()},qOpen(){if(!V.st.q)return;V.st.q.open=1;draw();const x=V.st.q.items[V.st.q.i];if(x.a)play(x.a,rate())},qSelf(v){const Q=V.st.q;if(!Q)return;+v?Q.good++:Q.miss.push(Q.items[Q.i]);Q.each?.(Q.items[Q.i],!!+v);nextQ()}});
export const exItem=e=>e.t==='c'?choice(esc(e.q).replace('___','<span class="t">____</span>'),e.o[0][0],e.o.slice(1),{sub:esc(e.en),full:e.full,a:e.a}):{k:'t',q:esc(e.en),sub:'Write it in Spanish.',ok:e.ok,a:e.a};

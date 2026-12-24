// Pure logic: days, cards, plan. No screen code here, so tests can run it in Node.
import {fsrs,createEmptyCard,State,generatorParameters} from './vendor/ts-fsrs.js';
export {State};
export const DAY=864e5;
// A day runs from 04:00 to 04:00 in the phone's own time zone. off = getTimezoneOffset().
export const dayKey=(t=Date.now(),off=new Date(t).getTimezoneOffset())=>new Date(t-off*6e4-4*36e5).toISOString().slice(0,10);
export const addDays=(k,n)=>new Date(Date.parse(k+'T12:00:00Z')+n*DAY).toISOString().slice(0,10);
export const daysBetween=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/DAY);
export function dayEnd(t=Date.now()){const d=new Date(t);if(d.getHours()>=4)d.setDate(d.getDate()+1);d.setHours(4,0,0,0);return +d}
export const active=d=>!!d&&(d.pause||d.r>0||d.n>0||d.l>=30||d.t>=30||d.x>0);
// Streak: rest days from the plan and paused days don't break it. Flying east can skip a date: that is forgiven too.
export function streak(days,today,perWeek=7){
  let k=today,n=0,missed=[];
  if(active(days[addDays(today,1)]))k=addDays(today,1); // flew west: the clock went back a day
  if(!active(days[k]))k=addDays(k,-1);
  for(let i=0;i<4000;i++,k=addDays(k,-1)){
    const d=days[k];
    if(active(d)){if(!d.pause)n++;continue}
    const a=days[addDays(k,1)],b=days[addDays(k,-1)];
    if(active(a)&&active(b)&&b.off-a.off>=300)continue;
    missed=missed.filter(x=>daysBetween(k,x)<7);
    if(missed.length<7-perWeek){missed.push(k);continue}
    break}
  return n}

/* ---------- cards ---------- */
const mk={};
export const sched=(ret=.9)=>mk[ret]||(mk[ret]=fsrs(generatorParameters({request_retention:ret,enable_fuzz:true,enable_short_term:true,learning_steps:['1m','10m'],relearning_steps:['10m'],maximum_interval:3650})));
const pack=c=>({due:+c.due,s:+c.stability.toFixed(4),d:+c.difficulty.toFixed(4),e:c.elapsed_days,g:c.scheduled_days,k:c.learning_steps||0,n:c.reps,x:c.lapses,st:c.state,l:c.last_review?+c.last_review:0});
const unpack=c=>({due:new Date(c.due),stability:c.s,difficulty:c.d,elapsed_days:c.e,scheduled_days:c.g,learning_steps:c.k,reps:c.n,lapses:c.x,state:c.st,last_review:c.l?new Date(c.l):undefined});
export const newCard=(t=Date.now())=>pack(createEmptyCard(new Date(t)));
export function choices(card,now,ret){const c={...card,l:Math.min(card.l,now)};const r=sched(ret).repeat(unpack(c),new Date(now));return [1,2,3,4].map(i=>pack(r[i].card))}
export function gapText(ms){const m=ms/6e4;if(m<60)return Math.max(1,Math.round(m))+' min';if(m<1440)return Math.round(m/60)+' h';const d=m/1440;if(d<30.5)return Math.round(d)+(Math.round(d)===1?' day':' days');if(d<365)return (d/30.4).toFixed(1).replace('.0','')+' mo';return (d/365).toFixed(1).replace('.0','')+' y'}
export const DIRS='abcd';
const UNLOCK={b:3,c:7,d:14}; // gap in days of the first direction that opens the others
export function unlock(cards,id,now,only){const a=cards[id+'|a'],made=[];if(!a||only)return made;
  for(const d of 'bcd')if(a.st===2&&a.g>=UNLOCK[d]&&!cards[id+'|'+d]){cards[id+'|'+d]=newCard(now+DAY);made.push(id+'|'+d)}return made}

export const PACK_FOR={first:{'help customers':'shop','get through a job interview':'shop','talk about clothes':'clothes','talk about music':'music','go clubbing':'music','find a flat':'settling','handle paperwork':'settling','see a doctor':'settling','make phone calls':'settling','make friends':'friends','dating':'friends','order food and drinks':'friends'},
  why:{'working holiday':'settling','working in Spain':'shop','making friends':'friends','music and nights out':'music','someone special':'friends'},
  job:{'clothes shop':'shop','café or bar':'shop','hotel':'shop'},love:{clothes:'clothes',vintage:'clothes','R&B':'music','hip-hop':'music','UK garage':'music',clubs:'music'}};
export function packWeights(p={}){const w={clothes:0,shop:0,music:0,settling:0,friends:0},V={first:3,job:2,why:1,love:1};
  for(const q in V)for(const a of [].concat(p[q]||[])){const k=PACK_FOR[q][a];if(k)w[k]+=V[q]}return w}
// Basics first, then one pack word after every two basic words. The pack she cares about most comes up most.
export function wordOrder(words,p){
  const core=words.filter(w=>w.pk==='core'),W=packWeights(p),packs=Object.keys(W).map(k=>({k,w:W[k]+.5,c:0,l:words.filter(x=>x.pk===k)})),out=[];
  const pick=()=>{const L=packs.filter(x=>x.l.length);if(!L.length)return;for(const x of L)x.c+=x.w;const b=L.reduce((a,x)=>x.c>a.c?x:a);b.c-=L.reduce((a,x)=>a+x.w,0);return b.l.shift()};
  core.forEach((w,i)=>{out.push(w);if(i>=19&&i%2){const x=pick();if(x)out.push(x)}});
  for(let x;x=pick();)out.push(x);return out}

const idsOf=new WeakMap;
export function buildQueue({cards,flags={},day={},order,extra=[],now,end,newLimit,maxRev,skip}){
  const learn=[],later=[],rev=[],nw=[];let base=idsOf.get(order);if(!base)idsOf.set(order,base=new Set(order.map(w=>w.id)));const mine=new Set(extra.map(e=>e.id));
  for(const k in cards){const c=cards[k];if(c.due>=end||k===skip&&c.due>now)continue;const id=k.slice(0,-2);if(flags[id]?.off||!base.has(id)&&!mine.has(id))continue;
    if(c.st===1||c.st===3){if(c.due<=now)learn.push(k);else if(c.due<end)later.push(k)}
    else if(c.due<end)rev.push(k)}
  const by=(a,b)=>cards[a].due-cards[b].due;learn.sort(by);later.sort(by);rev.sort(by);
  const room=Math.max(0,maxRev-(day.r||0));const revs=rev.slice(0,room);
  const today=new Set(day.ids||[]);let left=Math.max(0,newLimit-(day.n||0));
  for(const w of [...extra.filter(w=>w.now),...order]){if(nw.length>=left)break;const d=w.only||'a';if(cards[w.id+'|'+d]||flags[w.id]?.off)continue;
    if((w.mix||[]).some(m=>today.has(m))||(w.nr||[]).some(m=>today.has(m)))continue;nw.push(w.id+'|'+d);today.add(w.id)}
  return {learn,later,rev:revs,nw,counts:[nw.length,learn.length+later.length,revs.length]}}
export function nextCard(q,done=0){
  if(q.learn.length)return q.learn[0];
  if(q.nw.length&&(!q.rev.length||done%4===3))return q.nw[0];
  return q.rev[0]||q.nw[0]||q.later[0]||null}

/* ---------- plan: answers -> minutes. One table. ---------- */
export const MINUTES=[15,30,45,60,90],NEWS=[5,10,15,20];
export const SPLIT={ // cards, listen, talk in %. Never under 20.
  balanced:[34,33,33],talking:[25,25,50],listening:[25,50,25],words:[50,25,25]};
export const SIZE={short:.5,normal:1,long:1.5};
export function plan(p={}){
  const total=MINUTES.includes(+p.mins)?+p.mins:30,sp=SPLIT[p.more]||SPLIT.balanced,days=Math.min(7,Math.max(1,+p.days||6));
  let c=Math.round(total*sp[0]/100),l=Math.round(total*sp[1]/100);const t=total-c-l;
  const nw=NEWS.includes(+p.new)?+p.new:10;
  return {total,c,l,t,days,new:nw,review:reviewMinutes(nw)}}
export const reviewMinutes=n=>Math.round(n*8*7/60); // about 8 answers a day for each daily new word, 7 seconds each
export const sized=(pl,size='normal')=>{const f=SIZE[size]||1,c=Math.max(3,Math.round(pl.c*f)),l=Math.max(3,Math.round(pl.l*f)),t=Math.max(3,Math.round(pl.t*f));return {c,l,t,total:c+l+t,new:Math.max(2,Math.round(pl.new*f))}};
export function wordsBy(pl,from,to,cap=1e9){const d=Math.max(0,daysBetween(from,to));return Math.min(cap,Math.round(d*pl.days/7*pl.new))}
export const MILES=[[4,'say who you are, where you are from and what you do'],[8,'order, shop and pay in a bar or a shop'],[12,'talk about your day and make plans'],[16,'say what you like and describe people'],[20,'tell what you did yesterday'],[24,'arrange a night out'],[28,'help a customer from hello to the till'],[32,'handle a flat, a doctor and an office'],[36,'tell a story'],[40,'get through a job interview'],[44,'talk about other people'],[48,'give advice and ask favours'],[52,'talk about wishes and ifs'],[56,'give your opinion and defend it'],[60,'sound like a friend']];
// Parts 6, 7 and 8 stand alone: she picks which comes first.
export const partOrder=(first,all)=>{const f=[6,7,8].includes(+first)?+first:6,o=[1,2,3,4,5,f,...[6,7,8].filter(x=>x!==f),9,10,11,12,13,14,15];return o.filter(p=>all.includes(p))};
export const firstPart=(p={},set)=>+set||({shop:7,settling:8}[Object.entries(packWeights(p)).sort((a,b)=>b[1]-a[1]).filter(x=>x[1]).map(x=>x[0]).find(k=>k==='shop'||k==='settling'||k==='music'||k==='friends')]||6);
export function milestones(from,to,lessons,first=6){const wk=to?Math.max(1,Math.floor(daysBetween(from,to)/7)):26,out=[],o=partOrder(first,MILES.map((_,i)=>i+1));
  for(const [n,t] of MILES.map((m,i)=>[m[0],MILES[o[i]-1][1]])){const w=Math.ceil(n/2.5);if(w<=wk&&n<=lessons)out.push([w,t])}return out}
export const VALID=p=>{const x=plan(p);return x.c+x.l+x.t===x.total&&Math.min(x.c,x.l,x.t)>=Math.floor(x.total*.2)};

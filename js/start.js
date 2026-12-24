// Welcome questions, My plan, Today.
import {S,save,status,replaceAll,readBackup,flush} from './store.js';
import * as E from './engine.js';
import * as U from './ui.js';
const {SCR,ACT,LANE,V:_,esc,ic,at,btn,lk,item,chip,seg,bar,foot,C,go,draw,toast,day,today,goal,pl,hm,plur}=U;
const L=(a)=>a.map(x=>Array.isArray(x)?x:[x,x[0].toUpperCase()+x.slice(1)]);
export const QS=[
 {k:'name',q:'What should I call you?',why:'Used in the greeting and in your talk prompts.',t:'text'},
 {k:'why',q:'Why Spanish?',why:'Decides which topics, scenes and talk missions come first.',m:1,o:L(['working holiday','making friends','working in Spain','music and nights out','travel','someone special','just for fun'])},
 {k:'where',q:'Where in Spain?',why:'Gives you one page of local tips.',o:L(['Madrid','Barcelona','Valencia','Seville',['islands','The islands'],'somewhere else',['unknown','I don’t know yet']])},
 {k:'date',q:'When do you go?',why:'Sets the countdown and your milestones.',t:'month'},
 {k:'first',q:'What do you want to do first in Spanish?',why:'Pick up to 3. They choose your first situations and extra words.',m:3,o:L(['make friends','help customers','get through a job interview','find a flat','order food and drinks','talk about clothes','talk about music','go clubbing','handle paperwork','see a doctor','make phone calls','dating'])},
 {k:'job',q:'What job would you like?',why:'Decides your work words and scenes.',o:L(['clothes shop','café or bar','hotel',['other','Something else'],'no job'])},
 {k:'level',q:'Do you know any Spanish?',why:'“A little” opens a 2-minute check that skips what you know.',o:L([['none','Nothing'],['few','A few words'],['some','A little']])},
 {k:'mins',q:'How much time on a normal day?',why:'Sets the size of your plan. You can change it any day.',t:'mins'},
 {k:'more',q:'What do you want more of?',why:'Splits your minutes. Each part stays at 20% or more.',o:L([['balanced','Balanced (suggested)'],['talking','More talking'],['listening','More listening'],['words','More words']])},
 {k:'new',q:'How many new words a day?',why:'More new words means more reviews later.',t:'new'},
 {k:'love',q:'What do you love?',why:'Chooses word packs and talk topics.',m:1,o:L(['clothes','vintage','R&B','hip-hop','UK garage','clubs','food','film','art','sport']),add:1},
 {k:'talkBy',q:'How do you want to practise talking?',why:'Sets up the Talk tab.',m:1,o:L([['ai-voice','AI by voice'],['ai-text','AI by text'],['people','Real people'],['solo','Alone, out loud']])},
 {k:'correct',q:'How should I correct you?',why:'Changes accents, second tries and the talk prompt.',o:L([['gently','Gently'],['normal','Normal'],['strictly','Strictly']])}];
const DEF={love:['clothes','vintage','R&B','hip-hop','UK garage'],mins:'30',days:6,more:'balanced',new:'10',correct:'normal',talkBy:['ai-voice'],level:'none'};
export const standalone=()=>navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
export const isPhone=()=>/iPhone|iPad|iPod/.test(navigator.userAgent);
const homeHelp=`<div class="pics"><div>${ic('share')}<p>1. Tap Share in Safari</p></div><div>${ic('plus')}<p>2. Tap Add to Home Screen</p></div></div><p>3. Open the app from its new icon and go on there.</p>`;
export const place=()=>({islands:'the islands',unknown:'Spain','somewhere else':'Spain'}[S.profile.where]||S.profile.where||'Spain');
SCR.welcome=(st)=>{const p=S.profile,i=S.misc.step??-1;
  if(i<0){const tab=isPhone()&&!standalone();return {bare:1,h:`<div class="st" style="margin:auto 0;gap:18px"><h1>Español a diario</h1><p>Spanish from Spain, a little every day: cards, listening and talking. First, a few questions, about 3 minutes. No answer is wrong.</p>
    ${tab?`<div class="card"><h2>Put it on your Home Screen first</h2>${homeHelp}<p class="q">Progress made in this Safari tab does not move over by itself.</p></div>`:''}</div>${foot(btn(tab?'Go on here anyway':'Start','wStart')+`<button class="lk" style="justify-content:center" ${at('go','restore')}>I have a backup</button>`)}`}}
  const q=QS[i],v=p[q.k]??DEF[q.k];let b='';
  if(q.t==='text')b=`<input type="text" id="wt" aria-label="${q.q}" maxlength="40" autocomplete="given-name" value="${esc(v||'')}">`;
  if(q.t==='month')b=`<input type="month" id="wm" aria-label="Month" min="${today().slice(0,7)}" placeholder="2027-04" value="${esc(v&&v!=='unknown'?v:'')}">${chip('I don’t know yet','wPick','unknown',v==='unknown')}`;
  if(q.t==='mins')b=`<div class="wrap">${E.MINUTES.map(m=>chip(m+' min','wPick',m,+v===m)).join('')}</div><h3>Days a week</h3><div class="wrap">${[3,4,5,6,7].map(d=>chip(d,'wDays',d,+(p.days??DEF.days)===d)).join('')}</div>`;
  if(q.t==='new'){const n=+v,x=E.plan({...p,new:n}),to=dateOf(p);b=`<div class="wrap">${E.NEWS.map(m=>chip(m+(m===10?' (suggested)':''),'wPick',m,n===m)).join('')}</div><div class="board">${to?`<p><span class="num big hi">${E.wordsBy(x,today(),to,C.core.words.length)}</span> words met by the day you go</p>`:`<p><span class="num big hi">${E.wordsBy(x,today(),E.addDays(today(),182),C.core.words.length)}</span> words met in half a year</p>`}<p class="q">About ${x.review} minutes of reviews a day later on.</p></div>`}
  if(q.o)b=(q.m?`<div class="wrap">`:'<div class="st">')+[...q.o,...(q.add?(v||[]).filter(x=>!q.o.some(o=>o[0]===x)).map(x=>[x,x]):[])].map(([k,t])=>q.m?chip(esc(t),'wPick',k,(v||[]).includes(k)):`<button class="opt" ${at('wPick',k)} aria-pressed="${v===k}">${esc(t)}</button>`).join('')+'</div>'+(q.add?`<form class="row" ${at('wAdd')}><input class="g" type="text" id="wa" maxlength="30" placeholder="Add your own" aria-label="Add your own"><button class="btn s a">Add</button></form>`:'');
  return {t:`<span class="num">${i+1} of ${QS.length}</span>`,h:`${bar((i+1)/QS.length*100)}<div class="st"><h1>${q.q}</h1><p class="q">${q.why}</p></div>${b}`+foot(`<div class="row">${btn('Skip','wSkip',undefined,'s')}${btn('Next','wNext')}</div>`)}};
const wv=()=>{const q=QS[S.misc.step];return q&&(S.profile[q.k]??DEF[q.k])};
const wset=v=>{S.profile[QS[S.misc.step].k]=v;save('profile')};
function step(d){S.misc.step=(S.misc.step??-1)+d;save('misc');if(S.misc.step>=QS.length){for(const k in DEF)S.profile[k]??=DEF[k];S.profile.start??=today();S.profile.goalAt??=today();S.misc.welcomed=1;save('profile','misc');return go(S.misc.editing?'myplan':'plan',undefined,{root:true})}draw(true)}
Object.assign(ACT,{wBack(){if(S.misc.step>=0)step(-1)},wStart(){for(const k in DEF)S.profile[k]??=DEF[k];save('profile');step(1)},
  wPick(x){const q=QS[S.misc.step];if(q.m){let v=[...(wv()||[])];if(v.includes(x))v=v.filter(y=>y!==x);else{if(q.m>1&&v.length>=q.m)return toast(`Pick up to ${q.m}. Tap one to remove it.`);v.push(x)}wset(v)}else wset(x);draw()},
  wDays(d){S.profile.days=+d;save('profile');draw()},
  wAdd(){const v=U.$('#wa').value.trim().slice(0,30);if(!v)return;const c=wv()||[];if(!c.includes(v))wset([...c,v]);draw()},
  wSkip(){step(1)},wNext(){const t=U.$('#wt'),m=U.$('#wm');if(t)wset(t.value.trim().slice(0,40));if(m){const v=m.value.trim();if(v){if(!/^20\d\d-(0[1-9]|1[0-2])$/.test(v))return toast('Write it like 2027-04.');if(v<today().slice(0,7))return toast('That month is already over.');wset(v)}}step(1)}});
export const dateOf=p=>/^\d{4}-\d\d$/.test(p?.date||'')?p.date+'-01':null;
export const lessonCount=()=>C.core.lessons.length;
const NAMES={balanced:'Balanced',talking:'More talking',listening:'More listening',words:'More words'};
function planHtml(){const p=S.profile,x=pl(),to=dateOf(p),ms=E.milestones(p.start||today(),to,lessonCount(),E.firstPart(p,S.settings.first)),ed=k=>`<button class="ib t" ${at('editQ',k)} aria-label="Change">${ic('edit')}</button>`;
  const f=(p.first||[]).slice(0,3),W=E.packWeights(p),top=Object.keys(W).sort((a,b)=>W[b]-W[a])[0],PN={clothes:'clothes and vintage',shop:'working in a shop',music:'music and nights out',settling:'settling in Spain',friends:'friends and dating'};
  return `<div class="board"><p class="row"><span class="g"><span class="num big hi">${x.total}</span> minutes, ${plur(x.days,'day')} a week</span></p>${[['Cards',x.c],['Listen',x.l],['Talk',x.t]].map(([n,m])=>`<div><p class="row"><span class="g">${n}</span><b class="num">${m} min</b></p><div class="bar" style="background:#ffffff22"><i style="width:${m/x.total*100}%;background:var(--hi)"></i></div></div>`).join('')}</div>
  <div class="card list"><div class="item"><span class="g"><b>Time</b><span class="q">${x.total} min, ${plur(x.days,'day')} a week</span></span>${ed('mins')}</div><div class="item"><span class="g"><b>Mix</b><span class="q">${NAMES[p.more]||'Balanced'}</span></span>${ed('more')}</div><div class="item"><span class="g"><b>New words</b><span class="q">${x.new} a day</span></span>${ed('new')}</div><div class="item"><span class="g"><b>First goals</b><span class="q">${esc(f.join(', ')||'not chosen')}</span></span>${ed('first')}</div><div class="item"><span class="g"><b>Going to</b><span class="q">${esc(place())}${to?', '+new Date(to+'T12:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'}):''}</span></span>${ed('where')}</div></div>
  <div class="card"><h2>Your first four weeks</h2><p><b>Week 1.</b> Greetings, soy and estoy, your first story. Say your name and where you are from.</p><p><b>Week 2.</b> Your job, things around you, un and el. A first short talk.</p><p><b>Week 3.</b> Order in a bar, ask for a size, prices.</p><p><b>Week 4.</b> Tapas with friends and the bill. More words about ${PN[top]}.</p></div>
  ${ms.length?`<div class="card"><h2>Milestones</h2>${ms.map(([w,t])=>`<p><b>By week ${w}:</b> ${t}.</p>`).join('')}</div>`:''}`}
SCR.plan=()=>({bare:1,h:`<h1>My plan</h1>${planHtml()}`+foot(btn('Start','planGo')+`<button class="lk" style="justify-content:center" ${at('editQ','why')}>Change something</button>`)});
SCR.myplan=()=>({t:'My plan',h:planHtml()+`<div class="card list">${QS.filter(q=>!['mins','more','new','first','where'].includes(q.k)).map(q=>item(q.q,esc([].concat(S.profile[q.k]??'not answered').join(', ')||'not answered'),'editQ',q.k,`<span class="t">${ic('edit')}</span>`)).join('')}</div><p class="q">Changing the plan never deletes progress.</p>`});
SCR.editq=(st,k)=>{const i=QS.findIndex(q=>q.k===k);if(S.misc.step!==i){S.misc.step=i}const v=SCR.welcome(st);return {t:'Change',h:v.h.replace(/<div class="foot">[\s\S]*$/,'')+foot(btn('Done','editDone'))}};
Object.assign(ACT,{editQ(k){S.misc.prev=S.misc.step;go('editq',k)},editDone(){const t=U.$('#wt'),m=U.$('#wm');if(t)wset(t.value.trim().slice(0,40));if(m){const v=m.value.trim();if(v&&!/^20\d\d-(0[1-9]|1[0-2])$/.test(v))return toast('Write it like 2027-04.');if(v)wset(v)}delete S.settings.new;S.misc.step=QS.length;save('misc','profile','settings');U.back()},
  planGo(){if(S.profile.level==='some'&&!S.misc.checked)return go('levelcheck');firstRun()}});
export function firstRun(){if(isPhone()&&!standalone()&&!S.misc.home)return go('addhome');if(!S.misc.first5)return go('review','first');go('today',undefined,{root:true})}
SCR.addhome=()=>({t:'Add to Home Screen',h:`<div class="card"><h2>Keep your progress safe</h2>${homeHelp}<p>Progress in this Safari tab does not move over by itself. Copy it, then paste it in the new app under “I have a backup”.</p>${btn('Copy my answers','copyBackup',undefined,'s')}</div>${foot(btn('Go on here','homeOk'))}`});
ACT.homeOk=()=>{S.misc.home=1;save('misc');firstRun()};
SCR.levelcheck=st=>{st.l??=C.core.words.filter(w=>w.pk==='core'&&!w.f).filter((w,i)=>i%7===3).slice(0,20);st.i??=0;st.busy=true;const w=st.l[st.i];return {t:'What do you know?',h:`${bar(st.i/st.l.length*100)}<div class="label"><p class="w">${U.show(w.es)}</p>${st.o?`<h2>${esc(w.en)}</h2><p class="ja">${esc(w.ja)}</p>`:''}</div>`+foot(st.o?`<div class="row">${btn('I didn’t know','lcA',0,'s')}${btn('I knew it','lcA',1)}</div>`:btn('Show meaning','lcO'))}};
Object.assign(ACT,{lcO(){U.V.st.o=1;draw()},lcA(v){const st=U.V.st,w=st.l[st.i],all=C.core.words.filter(x=>x.pk==='core');
  if(+v){const i=all.indexOf(w);for(const x of all.slice(Math.max(0,i-3),i+4))if(x===w||(st.i>0&&st.ok)){const k=x.id+'|a';if(!S.cards[k]){S.cards[k]=E.choices(E.newCard(),Date.now(),.9)[3];save('card:'+k)}}}st.ok=+v;st.i++;st.o=0;if(st.i>=st.l.length){S.misc.checked=1;save('misc');return firstRun()}draw(true)}});

/* ---------- Today ---------- */
export function progress(){const g=goal(),d=day(),q=ACT.queue(),left=q.counts[0]+q.counts[1]+q.counts[2],did=d.ans||0;
  return {g,q,left,c:left?Math.min(97,Math.round(did/(did+left)*100)):100,l:Math.min(100,Math.round(Math.max(d.l/60/g.l,(d.li||0)/Math.ceil(g.l/8))*100)),t:Math.min(100,Math.round(Math.max(d.t/60/g.t,(d.ti||0)/Math.ceil(g.t/12))*100))}}
SCR.today=()=>{const p=S.profile,h=new Date().getHours(),d=day(),P=progress(),g=P.g,to=dateOf(p),n=to?E.daysBetween(today(),to):0,sk=E.streak(S.days,today(),pl().days);
  const hi=h>=4&&h<14?'Buenos días':h>=14&&h<21?'Buenas tardes':'Buenas noches',ns=ACT.nextStory();
  const stops=[['c','Cards',P.c,P.left?`${P.q.counts[0]} new, ${P.q.counts[1]+P.q.counts[2]} to review`:'All cards done','cards',btn('Start cards','go','review')],['l','Listen',P.l,ns.t,'listen',btn(ns.b,'go',ns.go)],['t','Talk',P.t,`${g.t} minutes`,'talk',btn('Choose a talk','tab','talk')]];
  const open=stops.findIndex(s=>s[2]<100),all=open<0;
  return {h:`<div class="st" style="gap:4px"><div class="row"><h1 class="g">${hi}${p.name?', '+esc(p.name):''}</h1><span class="q row" style="gap:4px" title="Saved">${status.ok?ic('check')+'saved':'not saved'}</span></div><p class="q">${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}. ${sk?plur(sk,'day')+' in a row':'Day one starts now'}${n>0?`. ${plur(n,'day')} until ${esc(place())}`:''}</p></div>
  ${checkin()}${seg('size',d.size||'normal',[['short','Short'],['normal','Normal'],['long','Long']])}
  <div class="line">${stops.map((s,i)=>`<div class="stop"><div class="ring ${s[2]>=100?'d':''}" style="--p:${s[2]}" role="img" aria-label="${s[1]} ${s[2]} percent">${ic(s[2]>=100?'check':s[4])}</div>${i===open?`<div class="board"><div class="row"><h2 class="g">${s[1]}</h2><span class="num q">${[g.c,g.l,g.t][i]} min</span></div><p class="q">${s[3]}</p>${s[5]}</div>`:`<button class="hd" ${at('tab',s[4])}><h3>${s[1]}</h3><span class="q">${s[2]>=100?'Done':s[3]}</span></button>`}</div>`).join('')}</div>
  ${all?`<div class="board c"><h1 class="hi">¡Todo listo!</h1><p>All three done. See you tomorrow.</p></div>`:''}${week()}
  ${btn(ic('person')+'I used Spanish with a real person','go','person','s')}<p class="q c">${plur(realWeek(),'time')} this week. A good goal is ${S.settings.people||1}.</p>
  <details class="card"><summary>Extras${ic('down')}</summary>${item('Lesson',ACT.nextLesson().t,'go',ACT.nextLesson().go)}${item('Grammar cards','Build, type, say','go','grammar')}${item('Sounds','l and r, z and s','go','sounds')}${item('Quick replies','Answer within 5 seconds','go','replies')}</details>
  <div class="st" style="gap:0">${backupDue()?lk('Save a backup file, it has been a week','go','backup'):''}${lk('Add a word I heard','go','addword')}${d.pause?'<p class="q">Paused today. Your streak is safe.</p>':lk('Pause today','pause')}</div>`}};
const realWeek=()=>(S.misc.people||[]).filter(x=>E.daysBetween(x.d,today())<7).length;
export const backupDue=()=>Object.keys(S.cards).length>20&&E.daysBetween(S.misc.exported||S.profile.start||today(),today())>=7;
export const monday=()=>{const k=today(),w=(new Date(k+'T12:00:00Z').getUTCDay()+6)%7;return E.addDays(k,-w)};
function week(){const m=monday(),D=[...Array(7)].map((_,i)=>S.days[E.addDays(m,i)]),g=E.sized(pl()),lv=(d,k)=>{if(!d)return'';const v=d[k]/60;return v>=g[k]*.8?'y':v>0||k==='c'&&d.ans>0?'h':''},T=D.reduce((a,d)=>a+(d?d.c+d.l+d.t:0),0),full=D.every(d=>E.active(d));
  if(full)return `<div class="sleeve"><div class="vinyl"></div><div><h3>Seven days, one record</h3><p style="color:var(--bq)">${hm(T)} of Spanish this week.</p></div></div>`;
  return `<div class="card"><div class="row"><h3 class="g">This week</h3><span class="num">${hm(T)}</span></div><div class="week"><span></span>${['M','T','W','T','F','S','S'].map(x=>`<span>${x}</span>`).join('')}${[['c','Cards'],['l','Listen'],['t','Talk']].map(([k,n])=>`<span style="text-align:left">${n}</span>${D.map(d=>`<i class="${lv(d,k)}"></i>`).join('')}`).join('')}</div></div>`}
/* one small suggestion, she says yes or no */
function checkin(){const wd=new Date(today()+'T12:00:00Z').getUTCDay(),m=today().slice(0,7),c=S.misc.ci||{};
  if(c.ask)return `<div class="card"><p>${esc(c.ask.t)}</p><div class="row">${btn('No, keep it','ciNo',undefined,'s')}${btn('Yes','ciYes')}</div></div>`;
  if(wd===0&&c.w!==monday()&&Object.keys(S.days).length>3)return `<div class="card"><h3>One minute: how was this week?</h3><div class="row">${[['much','Too much'],['right','Right'],['little','Too little']].map(([k,t])=>`<button class="btn s" style="padding:8px 4px" ${at('ci',k)}>${t}</button>`).join('')}</div></div>`;
  if(S.profile.goalAt&&E.daysBetween(S.profile.goalAt,today())>=30)return `<div class="card"><h3>Still the same goal?</h3><p class="q">${esc((S.profile.first||[]).join(', ')||'No goal chosen yet')}</p><div class="row">${btn('Change it','goalNew',undefined,'s')}${btn('Same goal','goalOk')}</div></div>`;return ''}
const setNew=n=>{S.settings.new=n;S.profile.new=n;save('settings','profile')};
Object.assign(ACT,{size(x){day().size=x;save('days');draw()},pause(){const m=today().slice(0,7),u=Object.keys(S.days).filter(k=>k.startsWith(m)&&S.days[k].pause).length;if(u>=2)return toast('Both pauses of this month are used.');day().pause=1;save('days');toast('Paused. Your streak is safe.');draw()},
  ci(k){const c=S.misc.ci??={};c.w=monday();c.no??={};const x=pl(),i=E.NEWS.indexOf(x.new),mi=E.MINUTES.indexOf(x.total);let a=null;
    if(k==='much')a=i>0?{k:'new',v:E.NEWS[i-1],t:`${E.NEWS[i-1]} new words a day instead of ${x.new}? Fewer new words means shorter reviews.`}:mi>0?{k:'mins',v:E.MINUTES[mi-1],t:`${E.MINUTES[mi-1]} minutes a day instead of ${x.total}?`}:null;
    if(k==='little')a=mi<4?{k:'mins',v:E.MINUTES[mi+1],t:`${E.MINUTES[mi+1]} minutes a day instead of ${x.total}? More listening and talking.`}:null;
    if(k==='right'&&S.profile.more==='balanced')a={k:'more',v:'listening',t:'A bit more listening next week? It makes the talks easier.'};
    if(a&&!c.no[a.k+a.v])c.ask=a;else toast('Good. Nothing changes.');save('misc');draw()},
  ciYes(){const c=S.misc.ci,a=c.ask;if(!a)return;if(a.k==='new')setNew(a.v);else S.profile[a.k]=a.k==='mins'?String(a.v):a.v;delete c.ask;save('misc','profile');toast('Done. You can change it back in My plan.');draw()},ciNo(){const c=S.misc.ci;if(c?.ask){(c.no??={})[c.ask.k+c.ask.v]=1;delete c.ask}save('misc');draw()},
  goalOk(){S.profile.goalAt=today();save('profile');draw()},goalNew(){S.profile.goalAt=today();save('profile');go('myplan')},
  async copyBackup(){const {exportText}=await import('./store.js');(await ACT.copy(exportText()))?toast('Copied.'):toast('Copying did not work. Use More, Backup.')}});
SCR.person=st=>({t:'With a real person',h:`<p class="q">Counts as Talk. Everything is optional except the minutes.</p><label>Who<input type="text" id="p1" maxlength="60" placeholder="A customer, Lucía…"></label><label>Where<input type="text" id="p2" maxlength="60" placeholder="Language exchange, a bar, online"></label><label>Minutes<input type="number" id="p3" inputmode="numeric" min="1" max="600" value="10"></label><label>A phrase you used<input type="text" id="p4" maxlength="120" lang="es"></label><label>A phrase you wished you knew<input type="text" id="p5" maxlength="120" placeholder="In English or Spanish"></label><p class="q">The last one becomes a card.</p>`+foot(btn('Save','pSave'))});
ACT.pSave=()=>{const v=i=>U.$('#p'+i).value.trim(),m=Math.min(600,Math.max(0,Math.round(+v(3)||0)));if(!m)return toast('How many minutes?');(S.misc.people??=[]).push({d:today(),who:v(1),where:v(2),m,used:v(4)});const d=day();d.t+=m*60;d.x+=m;d.ti=(d.ti||0)+1;save('misc','days');if(v(5))return go('addword',v(5),{replace:true});toast('Saved. That is the best practice there is.');U.back()};

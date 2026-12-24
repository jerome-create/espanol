// Builds the prompt for the outside AI and reads the result block that comes back.
export const PARTNERS={lucia:{n:'Lucía',age:27,city:'Madrid',t:'warm and direct, sells vintage clothes, collects seventies jackets, hates waking up early, says tía, vale, qué fuerte'},
  dani:{n:'Dani',age:29,city:'Valencia',t:'calm and curious, DJs R&B and garage on Fridays, swears by old vinyl, thinks festivals are too big, says qué guay, me flipa, venga'}};
export const RESULT=`===ESPANOL-RESULT===
{"date":"","minutes":0,"summary":"one line","words_per_answer":0,
"mistakes":[{"said":"","better":"","en":"","why":"max 10 words","type":"verb|article|gender|pronoun|word|other"}],
"used_words":[],"new_words":[{"es":"","en":""}],"good":"","next":""}
===END===`;
const cut=(s,n)=>{s=String(s||'').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1)+'…':s};
export function buildPrompt(o){
  const p=PARTNERS[o.partner]||PARTNERS.lucia,weak=(o.weak||[]).slice(0,3).map(w=>`${cut(w.said,60)} → ${cut(w.better,60)}`).join('; ');
  const corr={gently:'- Correct only what blocks meaning. At most one fix every three answers.',normal:'- One fix per answer. First what blocks meaning, then verb endings, un/el, gender.',strictly:'- Fix every real mistake, one at a time. First what blocks meaning, then verb endings, un/el, gender.'}[o.correct]||'- One fix per answer. First what blocks meaning, then verb endings, un/el, gender.';
  const lv={easy:'Use very easy words and short sentences.',normal:'Speak a little above my level.',challenge:'Speak naturally, as to a Spanish friend.'}[o.level]||'';
  return `You are ${p.n}: ${p.age}, from ${p.city}, ${p.t}. You are my friend. We ${o.mode==='text'?'write':'talk by voice'} in casual Spanish from Spain (tú, vosotros, "he comido hoy"). You also quietly coach me.

ABOUT ME: ${cut(o.about,300)}. I speak Japanese and English.
MY LEVEL: ${cut(o.levelLine,140)} ${lv} I know: ${cut((o.know||[]).slice(-12).join(', ')||'only greetings',300)}. Not yet: ${cut((o.notYet||[]).slice(0,3).join(', ')||'the past, commands',140)}.
LAST TALK: ${cut(o.last,160)||'this is our first one'}. Still hard for me: ${weak||'nothing noted yet'}.

TODAY
Mission: ${cut(o.mission,160)}
1. ${cut(o.step1,320)}
2. My story: ask me to tell one real thing in 4 sentences. Listen without correcting. Give me 2 fixes. Talk about something else, then ask for the same story again.
3. Free talk. Stay on one topic for 5 turns. Share your own opinion.
Help me use: ${(o.words||[]).slice(0,6).map(w=>cut(w,30)).join(', ')}.

HOW TO TALK
- 1 or 2 short sentences, then one question. Never two questions.
- React first, like a friend.
- If I freeze, offer two answers to choose from.
- If I use English or Japanese, give me the Spanish once, I repeat it, we go on.
- After a mistake: a tiny hint in English, I try once, then you give the right sentence and we move on.
${corr}
- Speech-to-text makes errors with l/r, z/s and similar sounds. If my sentence works with the similar word, accept it.
- Do not correct correct Spanish: dropped subjects and short answers are fine.

When I say "terminamos", stop talking and write only the block below, filled in.
${RESULT}

Now reply only: "¡Listo! ${o.mode==='text'?'Write hola.':'Start voice mode and say hola.'}"`}

const TYPES=['verb','article','gender','pronoun','word','other'],str=(x,n=300)=>typeof x==='string'||typeof x==='number'?String(x).slice(0,n).trim():'';
function tidy(o){if(!o||typeof o!=='object'||Array.isArray(o))return null;const arr=x=>Array.isArray(x)?x:[];
  const r={date:str(o.date,20),minutes:Math.min(180,Math.max(0,+o.minutes||0)),summary:str(o.summary),wpa:Math.min(100,Math.max(0,+o.words_per_answer||0)),good:str(o.good),next:str(o.next),
    mistakes:arr(o.mistakes).slice(0,40).map(m=>({said:str(m?.said),better:str(m?.better),en:str(m?.en),why:str(m?.why,120),type:TYPES.includes(m?.type)?m.type:'other'})).filter(m=>m.better&&m.better!==m.said),
    used:arr(o.used_words).slice(0,60).map(x=>str(x,60)).filter(Boolean),words:arr(o.new_words).slice(0,30).map(w=>typeof w==='string'?{es:str(w,80),en:''}:{es:str(w?.es,80),en:str(w?.en,120)}).filter(w=>w.es)};
  return r}
export function readResult(text){
  let t=String(text||'').slice(0,60000);if(!t.trim())return {ok:false,why:'empty'};
  const i=t.search(/=+\s*ESPA[NÑ]OL.RESULT\s*=+/i);if(i>=0)t=t.slice(i).replace(/^=+[^=\n]*=+/,'');const e=t.search(/=+\s*END\s*=+/i);if(e>=0)t=t.slice(0,e);
  const a=t.indexOf('{'),b=t.lastIndexOf('}');
  if(a>=0){
    const raw=t.slice(a,b>a?b+1:undefined);
    const fix=s=>s.replace(/[“”„«»]/g,'"').replace(/[\u00a0\u200b\ufeff]/g,' ').replace(/```\w*/g,'').replace(/([}\]"0-9])\s*\n\s*(["{])/g,'$1,$2').replace(/([}\]])\s*(["{])/g,'$1,$2').replace(/"\s+"/g,'","').replace(/,\s*([}\]])/g,'$1').replace(/:\s*,/g,':"",').replace(/[\n\r\t]+/g,' ');
    for(const s of[raw,fix(raw),fix(raw)+'}',fix(raw)+']}',fix(raw)+'"}]}'])try{const r=tidy(JSON.parse(s));if(r&&(r.mistakes.length||r.summary||r.minutes||r.words.length||r.used.length||r.good))return {ok:true,...r}}catch{}
    const q=raw.replace(/[“”„«»]/g,'"'),f=(k,z=q)=>(z.match(new RegExp('"?'+k+'"?\\s*:\\s*"([^"\\n]*)"'))||[])[1]||'';
    const ms=[...q.matchAll(/"?said"?\s*:\s*"([^"\n]*)"([\s\S]*?)(?="?said"?\s*:|$)/g)].map(m=>({said:m[1],better:f('better',m[2]),en:f('en',m[2]),why:f('why',m[2]),type:f('type',m[2])}));
    const r=tidy({summary:f('summary'),good:f('good'),next:f('next'),minutes:(q.match(/minutes"?\s*:\s*"?(\d+)/)||[])[1],words_per_answer:(q.match(/words_per_answer"?\s*:\s*"?([\d.]+)/)||[])[1],mistakes:ms});
    if(r.mistakes.length||r.summary)return {ok:true,partly:true,...r}}
  const L=String(text).split('\n').map(l=>l.replace(/^[\s\-*•\d.)]+/,'').split(/\s*(?:→|->|=>|⇒)\s*/)).filter(x=>x.length===2&&x[0]&&x[1]);
  if(L.length)return {ok:true,plain:true,...tidy({mistakes:L.map(([said,better])=>({said,better}))})};
  return {ok:false,why:'nothing found'}}

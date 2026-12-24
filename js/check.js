// Checks a typed answer with plain rules. No AI.
export const clean=s=>String(s).toLowerCase().normalize('NFC').replace(/[¿?¡!.,;:"“”'’()…]/g,' ').replace(/\s+/g,' ').trim();
export const bare=s=>s.normalize('NFD').replace(/n\u0303/g,'\u0001').replace(/[\u0300-\u036f]/g,'').replace(/\u0001/g,'ñ');
const LATAM={celular:'móvil',computadora:'ordenador',departamento:'piso',apartamento:'piso',carro:'coche',jugo:'zumo',papas:'patatas',lentes:'gafas',boleto:'entrada',plata:'dinero',chamarra:'chaqueta',jeans:'vaqueros',playera:'camiseta',remera:'camiseta',refrigerador:'nevera'};
const ART=new Set('el la los las un una unos unas'.split(' '));
const PAIRS=new Set('tu el mi si te se de mas esta papa aun'.split(' ')); // the accent makes another word
const changes=(u,r)=>u!==r&&(PAIRS.has(u)||PAIRS.has(r)||(bare(u)===bare(r)&&/[oe]$/.test(bare(r))&&/[óé]$/.test(r)!==/[óé]$/.test(u)&&!/^(qu|caf|t[eé]$)/.test(r)));
export function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[b.length]}
export function check(input,answers,{strict=false}={}){
  const u=clean(input);if(!u)return {r:'empty',note:'Type your answer first.'};
  const A=answers.map(a=>({a,c:clean(a)}));
  let x=A.find(o=>o.c===u);if(x)return {r:'ok',best:x.a};
  const us=u.split(' '),sw=us.map(w=>LATAM[w]||w).join(' ');
  if(sw!==u&&(x=A.find(o=>bare(o.c)===bare(sw)))){const w=us.find(w=>LATAM[w]);return {r:'ok',best:x.a,note:`“${w}” is right in Latin America. In Spain people say “${LATAM[w]}”.`}}
  for(const o of A)if(bare(o.c)===bare(u)){const cs=o.c.split(' '),i=us.findIndex((w,i)=>changes(w,cs[i]));
    if(i>=0)return {r:'accent-no',best:o.a,note:`The accent changes the word here: “${cs[i]}”, not “${us[i]}”.`};
    const j=us.findIndex((w,i)=>w!==cs[i]);return strict?{r:'retry',best:o.a,note:`Mind the accent in “${cs[j]}”.`,hint:'The words are right. One accent is not.'}:{r:'ok',best:o.a,note:`Right. With the accent: ${cs[j]}.`}}
  const noT=s=>bare(s).replace(/ñ/g,'n');
  if(x=A.find(o=>noT(o.c)===noT(u)))return {r:'retry',best:x.a,note:'ñ and n are different letters.',hint:'Look at your n. Should it be ñ?'};
  let best=null;for(const o of A){const d=lev(bare(o.c),bare(u));if(!best||d<best.d)best={...o,d}}
  for(const o of A){const cs=o.c.split(' '),strip=w=>w.filter(x=>!ART.has(x)).join(' ');
    if(bare(strip(cs))===bare(strip(us))){const ca=cs.filter(w=>ART.has(w)),ua=us.filter(w=>ART.has(w)),i=ca.findIndex((w,i)=>w!==ua[i]);
      return {r:'article',best:o.a,note:ca.length<ua.length?`Only the article is wrong: no “${ua.find(w=>!ca.includes(w))||ua[0]}” here.`:!ua[i]?`Only the article is missing: “${ca[i]}”.`:`Only the article is wrong: “${ca[i]}”, not “${ua[i]}”.`}}
    if(cs.length===us.length){const df=cs.map((w,i)=>[w,us[i]]).filter(([a,b])=>bare(a)!==bare(b));
      if(df.length===1){const [a,b]=df[0];let n=0;while(n<a.length&&bare(a)[n]===bare(b)[n])n++;if(n>=2&&n>=a.length-3&&b.length-n<=3)return {r:'ending',best:o.a,note:`Only the ending is wrong: “${a}”, not “${b}”.`}}}}
  if(best.d<=1&&u.length>3)return {r:'retry',best:best.a,note:'One letter was off.',hint:'Almost. One letter is off.'};
  return {r:'no',best:best.a,note:''}}

/* 內容檢查：課程、動畫路徑、題庫、實驗、考綱、官方文件、新手路線與指令說明都要完整且互相對得上。
   用法：node tests/content.test.js */
global.window=globalThis;const A=require('path').join(__dirname,'..','/');
for(const f of ['lessons-core','lessons-start','lessons-adv','lessons-wired','lessons-wifi','lessons-field','lessons-ccna','catalog','questions','sim','labs','reference','guide','explain'])require(A+f+'.js');
let bad=0;const T=(c,m)=>{if(!c){bad++;console.log('FAIL',m)}};
const ids=new Set();
for(const l of NL.lessons){T(!ids.has(l.id),'dup '+l.id);ids.add(l.id);
 const N=l.scene.nodes,Z=l.scene.zones||{},links=new Set();
 for(const s of (l.scene.links||'').split(/\s+/).filter(Boolean)){const m=s.match(/^(\w+)([-~.])(\w+)$/);T(m&&N[m[1]]&&N[m[3]],l.id+' link '+s);if(m){links.add(m[1]+m[2]+m[3]);links.add(m[3]+m[2]+m[1])}}
 const key=k=>{if(k[0]==='*')return ['*cable','*arc','*air'].includes(k);const[a,b]=k.split('-');return ['-','~','.'].some(c=>links.has(a+c+b))};
 const state=(s,w)=>{if(!s)return;for(const h of [...(s.hi||[]),...(s.off||[]),...(s.hide||[]),...Object.keys(s.tags||{})])T(N[h],`${w} node ${h}`);for(const k of Object.keys(s.links||{}))T(key(k),`${w} linkstate ${k}`);for(const z of s.noz||[])T(Z[z],`${w} zone ${z}`);for(const v of Object.values(s.links||{}))T(['up','hot','good','block','down','hide'].includes(v),w+' state '+v);if(s.tbl)for(const r of s.tbl.r)T(r.length===s.tbl.h.length,w+' tbl');for(const k of Object.keys(s))T(['hi','off','hide','tags','links','noz','tbl'].includes(k),w+' key '+k)};
 l.steps.forEach((s,i)=>{const w=l.id+'#'+(i+1);T(s[0]&&s[1],w+' text');state(s[2],w);const hid=new Set((s[2]||{}).hide||[]);
  for(const f of (s[3]||[]).flat()){T(/^\w+([>~]\w+)+$/.test(f.p),w+' path '+f.p);const t=f.p.match(/\w+|[>~]/g);for(let j=0;j+2<t.length;j+=2){const a=t[j],b=t[j+2];T(N[a]&&N[b],w+' p '+f.p);T(!hid.has(a)&&!hid.has(b),w+' hidden '+f.p);if(a!==b)T(t[j+1]==='~'?links.has(a+'~'+b):links.has(a+'-'+b)||links.has(a+'.'+b),`${w} no link ${a}${t[j+1]}${b}`)}state(f.s,w)}});
 T(!l.lab||NL.labs.some(x=>x.id===l.lab),l.id+' lab');const n=NL.bank.filter(q=>q.l===l.id).length;T(n>=2,`${l.id} 題數 ${n}`);
 const tags=JSON.stringify([l.hook,l.steps.map(s=>s[1]),l.keys,l.traps]);const o=(tags.match(/<(b|code|sup)>/g)||[]).length,c=(tags.match(/<\/(b|code|sup)>/g)||[]).length;T(o===c,l.id+' tag balance');T(!/<(?!\/?(b|code|sup)>)[a-zA-Z]/.test(tags),l.id+' stray tag '+(tags.match(/<(?!\/?(b|code|sup)>)[a-zA-Z].{0,20}/)||''));
}
const seen=new Set();
for(const q of NL.bank){T(q.o.length>=4,q.id+' opts');T(new Set(q.o).size===q.o.length,q.id+' dup opt');T(!seen.has(q.q),'dup q '+q.q);seen.add(q.q);T(ids.has(q.l),q.id+' lesson '+q.l);T(NL.domains[q.d],q.id);T(q.n<q.o.length,q.id+' n');T(q.n===1||new RegExp('選 '+q.n).test(q.q),q.id+' 選n 標示');T(!/以上(皆|都)/.test(q.o.join()),q.id+' 以上')}
let long=0;for(const q of NL.bank.filter(q=>q.n===1)){const L=q.o.map(x=>x.length);if(L[0]>Math.max(...L.slice(1)))long++}
for(const e of NL.exams){T(Object.values(e.w).reduce((a,b)=>a+b)===100,e.id+' w');for(const d in e.w){const c=NL.bank.filter(q=>q.d===d&&!(e.noPro&&q.p)).length,need=Math.max(...e.sizes)*e.w[d]/100;if(c<need)console.log('不足',e.id,d,c,need)}}
for(const l of NL.labs)T(ids.has(l.lesson),l.id);
console.log('課程',NL.lessons.length,'步驟',NL.lessons.reduce((a,l)=>a+l.steps.length,0),'題目',NL.bank.length,'實驗',NL.labs.length,'名詞',NL.terms.length,'正解最長',long,'問題',bad);
// 目錄、官方文件與考綱對照
const K=new Set(),used=new Set(),cov=new Set();const allow=/^https:\/\/(www\.cisco\.com|learningcontent\.cisco\.com|learningnetwork\.cisco\.com|documentation\.meraki\.com|arubanetworking\.hpe\.com|certification-learning\.hpe\.com|support\.hpe\.com|www\.hpe\.com|www\.rfc-editor\.org|docs\.ansible\.com|www-api\.moda\.gov\.tw)\//;
for(const [k,[t,u]] of Object.entries(NL.docs)){T(allow.test(u),k+' 非官方網址 '+u);K.add(k)}
for(const l of NL.lessons){T(Array.isArray(l.src)&&l.src.length,l.id+' 沒有官方文件');for(const s of l.src||[]){T(K.has(s),l.id+' src '+s);used.add(s)}T(NL.tracks[l.track],l.id+' track')}
for(const b of NL.blue){T(K.has(b.src),b.t);for(const[n,ids]of b.rows)for(const i of ids){T(ids.length&&NL.lessons.some(l=>l.id===i),b.t+' '+i);cov.add(i)}}
for(const l of NL.lessons)if(!cov.has(l.id))T(0,'考綱未對應 '+l.id);
// 更新紀錄與產品近況：連結要存在
for(const [d,t,x,h,s] of NL.news){T(/^\d{4}-\d\d-\d\d$/.test(d)&&t&&x&&K.has(s),'news '+t);T(['map','labs','exams','tools'].includes(h)||/^lesson-/.test(h)&&ids.has(h.slice(7)),'news link '+h)}
for(const r of NL.gear)T(r.length===4&&K.has(r[3]),'gear '+r[0]);
for(const r of NL.certs)T(r.length===4,'cert '+r[0]);
const cited=new Set([...used,...NL.news.map(n=>n[4]),...NL.gear.map(g=>g[3])]);
// 新手路線：項目存在、不重複，先備課程一定排在前面
{const P=NL.path.flatMap(p=>p.items),pos=new Map(P.map((x,i)=>[x.kind+':'+x.id,i]));T(pos.size===P.length,'新手路線有重複項目');
 for(const x of P)T({lesson:NL.lessons,lab:NL.labs,exam:NL.exams}[x.kind].some(y=>y.id===x.id),'新手路線 '+x.kind+' '+x.id);
 for(const x of P)if(x.kind==='lesson')for(const p of NL.pre[x.id]||[])T(pos.get('lesson:'+p)<pos.get('lesson:'+x.id),`新手路線 ${x.id} 排在先備課程 ${p} 前面`);
 for(const x of P)if(x.kind==='lab'){const l=NL.labs.find(y=>y.id===x.id).lesson;T(pos.get('lesson:'+l)<pos.get('lab:'+x.id),`新手路線 實驗 ${x.id} 排在課程 ${l} 前面`)}
 const cyc=(id,seen)=>seen.includes(id)||(NL.pre[id]||[]).some(p=>cyc(p,[...seen,id]));
 for(const l of NL.lessons){T(l.id==='start'||NL.pre[l.id],l.id+' 沒有先備課程');for(const p of NL.pre[l.id]||[])T(ids.has(p),l.id+' 先備 '+p);T(!cyc(l.id,[]),l.id+' 先備課程繞圈')}
 for(const k in NL.pre)T(ids.has(k),'先備課程代號 '+k);
 // 路線上的課程與所有實驗解答，每一行指令都要有白話說明
 const need=new Map();for(const l of NL.lessons)if(pos.has('lesson:'+l.id))for(const k of['ios','cx'])if(l.cli[k])for(const c of l.cli[k].split('\n'))need.set(c.trim(),l.id);
 for(const d of NL.labs)for(const t of Object.values(d.sol))for(const c of t.split('\n'))need.set(c.trim(),d.id);
 for(const[c,w]of need)T(!c||/^[!#]/.test(c)||NL.explain(c),`${w} 沒有指令說明：${c}`);T(![...need.keys()].some(c=>/\$\d|undefined/.test(NL.explain(c))),'指令說明有沒填到的欄位');
 const names=[...NL.basics,...NL.terms].map(t=>t[0]);T(new Set(names).size===names.length,'名詞重複 '+names.find((n,i)=>names.indexOf(n)!==i));}
// 用到的封包組成都要有圖例
{const src=require('fs').readFileSync(A+'scene.js','utf8'),L=new Set([...src.slice(src.indexOf('const LAYER'),src.indexOf('const SEP')).matchAll(/(\w+): \[0x/g)].map(m=>m[1]));
 for(const l of NL.lessons)for(const s of l.steps)for(const f of(s[3]||[]).flat())for(const k of f.L||[])T(L.has(k),l.id+' 封包組成沒有圖例 '+k)}
console.log('文件',K.size,'未使用',[...K].filter(k=>!cited.has(k)&&!NL.blue.some(b=>b.src===k)),'最終問題',bad);
process.exitCode = bad ? 1 : 0;

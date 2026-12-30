const faces={U:[1,1],D:[1,-1],R:[0,1],L:[0,-1],F:[2,1],B:[2,-1]};
const palette={U:'#fbd849',D:'#f7f7f3',R:'#ed4c53',L:'#ff893d',F:'#22b887',B:'#367ce9'};
const stickers=[];
for(const [f,[axis,sign]] of Object.entries(faces)){
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
 let p=[0,0,0],n=[0,0,0];p[axis]=sign;n[axis]=sign;
 let j=[0,1,2].filter(x=>x!==axis);p[j[0]]=a;p[j[1]]=b;stickers.push({p,n,c:f});
 }
}
const id=(p,n)=>p.join(',')+'|'+n.join(',');
const idx=new Map(stickers.map((s,i)=>[id(s.p,s.n),i]));
const solved=stickers.map(s=>s.c).join('');
const rotation=(v,a,d)=>{let [x,y,z]=v;return a===0?[x,-d*z,d*y]:a===1?[d*z,y,-d*x]:[-d*y,d*x,z]};
const moves={};
for(const [f,[axis,sign]] of Object.entries(faces)){
 for(const suffix of ['',"'","2"]){
 let count=suffix==='2'?2:1,d=suffix==="'"?sign:-sign;
 moves[f+suffix]=stickers.map(({p,n},i)=>{if(p[axis]!==sign)return i;for(let t=0;t<count;t++){p=rotation(p,axis,d);n=rotation(n,axis,d)}return idx.get(id(p,n))});
 }
}
function turn(state,m){let r=state.split('');moves[m].forEach((to,from)=>r[to]=state[from]);return r.join('')}
function seq(s){return s.trim().split(/\s+/).filter(Boolean)}
function apply(state,alg){for(const m of Array.isArray(alg)?alg:seq(alg))state=turn(state,m);return state}
function inverse(alg){return (Array.isArray(alg)?alg:seq(alg)).slice().reverse().map(m=>m.endsWith('2')?m:m.endsWith("'")?m[0]:m+"'")}
function simplify(alg){const o=[];for(const m of alg){let p=o.at(-1);if(p&&p[0]===m[0]){o.pop();let k=(val(p)+val(m))%4;if(k)o.push(m[0]+['','','2',"'"][k])}else o.push(m)}return o}
function val(m){return m.endsWith('2')?2:m.endsWith("'")?3:1}
function stageOK(s,stage){return stickers.every((t,i)=>stage==='cross'?(t.p[1]===-1&&Math.abs(t.p[0])+Math.abs(t.p[2])<=1?s[i]===t.c:true):stage==='f2l'?(t.p[1]<1?s[i]===t.c:true):stage==='oll'?(t.p[1]<1||t.n[1]===1?s[i]===t.c:true):s[i]===t.c)}
function canonical(s,key){let a=[];for(let i=0;i<4;i++){a.push(key(s));s=turn(s,'U')}return a.sort()[0]}
const okey=s=>Array.from(s).map(c=>c==='U'?'1':'0').join('');
const ring=['F','R','B','L'];
const pkey=s=>{let a=[];for(let i=0;i<4;i++)a.push(Array.from(s).map((c,j)=>stickers[j].p[1]===1?(ring.includes(c)?ring[(ring.indexOf(c)+i)%4]:c):'-').join(''));return a.sort()[0]}
const cornerIndices=stickers.map((t,i)=>t.p.join(',')==='1,-1,1'?i:-1).filter(i=>i>=0)
function pairkey(s){const found={};for(let i=0;i<54;i++){const t=stickers[i],p=t.p.join(',');(found[p]??=[]).push([s[i],t.n.join(',')])}let k=[];for(const [p,list] of Object.entries(found)){let colors=list.map(x=>x[0]).sort().join('');if(colors==='DFR'||colors==='FR')k.push(colors+':'+p+':'+list.sort().map(x=>x.join('=')).join(';'))}return k.sort().join('|')}
function enumerate(gens,key,canonicalKey,condition,max=10000){let queue=[{state:solved,alg:[]}],seen=new Set([key(solved)]),out=new Map();for(let i=0;i<queue.length&&i<max;i++){let cur=queue[i],k=canonicalKey(cur.state);if(condition(cur.state)&&!out.has(k))out.set(k,cur);for(const g of gens){let state=apply(cur.state,g),k=key(state);if(!seen.has(k)){seen.add(k);queue.push({state,alg:simplify([...cur.alg,...g])})}}}
 return [...out.values()].map(c=>({state:c.state,alg:inverse(c.alg).join(' ')}))}
const macros=arr=>arr.flatMap(a=>[seq(a),inverse(a)]);
const f2=()=>enumerate(macros(["U","R U R'","R U' R'","F' U F","F' U' F"]),pairkey,s=>canonical(s,pairkey),s=>pairkey(s)!==pairkey(solved)&&canonical(s,pairkey)!==canonical(solved,pairkey));
const oll=()=>enumerate(macros(["U","R U R' U R U2 R'","F R U R' U' F'","R U2 R' U' R U' R'","F U R U' R' F'"]),okey,s=>canonical(s,okey),s=>!stageOK(s,'oll'));
const pll=()=>enumerate(macros(["U","R U R' U' R' F R2 U' R' U' R U R' F'","R U' R U R U R U' R' U' R2","R' U L' U2 R U' R' U2 R L"]),s=>s,s=>canonical(s,pkey),s=>canonical(s,pkey)!==canonical(solved,pkey));
if(typeof module!=='undefined')module.exports={solved,apply,inverse,seq,simplify,stageOK,f2,oll,pll,pairkey,canonical,pkey,okey,stickers,moves};

const fs=require('fs'),vm=require('vm'),assert=require('assert');
let now=0,id=0,raf=new Map(),timers=new Map();const fakeCanvas={clientWidth:400,clientHeight:300,width:0,height:0,getContext:()=>({setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}})};
function el(){const classes=new Set(['hidden']);return {...fakeCanvas,style:{setProperty(){}},dataset:{},value:'1',textContent:'',innerHTML:'',checked:true,disabled:false,scrollTop:0,classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k),toggle(k,b){if(b??!classes.has(k))classes.add(k);else classes.delete(k)}},querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){},scrollIntoView(){},setPointerCapture(){},getBoundingClientRect:()=>({width:400,height:300})}}
const els=new Map();const byId=k=>{if(!els.has(k))els.set(k,el());return els.get(k)};
byId('search').value='';byId('filter').value='all';byId('speed').value='450';byId('solveSpeed').value='1';
const ctx=vm.createContext({console,assert,Date,URLSearchParams,location:{search:''},localStorage:{getItem:()=>null,setItem(){}},document:{hidden:false,getElementById:byId,querySelectorAll:()=>[],querySelector:()=>el(),createElement:()=>el(),addEventListener(){}},window:{devicePixelRatio:1,addEventListener(){}},navigator:{},performance:{now:()=>now},requestAnimationFrame:fn=>{raf.set(++id,fn);return id},cancelAnimationFrame:i=>raf.delete(i),setTimeout:(fn,delay)=>{timers.set(++id,{fn,at:now+delay});return id},clearTimeout:i=>timers.delete(i),setInterval:()=>0,clearInterval(){},advance(ms=16){now+=ms;let pending=[...raf.values()];raf.clear();for(let f of pending)f(now);for(let [i,t] of [...timers])if(t.at<=now&&timers.delete(i))t.fn();}});
for(const f of ['cube.js','animation.js','app.js','solver.js','scan.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),ctx,{filename:f});
vm.runInContext(`
for(const m in moves){const t=turnTransform(m,1);for(let i=0;i<stickers.length;i++){let {p,n}=stickers[i];let dest=i;if(p[t.axis]===t.sign){const r=v=>rotateAngle(v,t.axis,t.angle).map(Math.round);dest=idx.get(id(r(p),r(n)))}assert.equal(dest,moves[m][i],m+' sticker '+i);}}
assert.equal(cubieGeometry.filter(f=>f.colorIndex!==undefined).length,54);
let calls=0,seen=[];let aa=createTurnAnimator({draw:(_s,_m,p)=>seen.push(p)});aa.start(solved,'R',100,()=>calls++);advance(50);assert(aa.active&&seen.at(-1)>.49&&seen.at(-1)<.51);aa.cancel();advance(100);assert.equal(calls,0);aa.start(solved,'R2',100,()=>calls++);advance(100);assert.equal(calls,1);assert(!aa.active);advance(1000);assert.equal(calls,1);
const testAlg="R U F2 L' B R2 D U2",scanState=apply(solved,seq(testAlg));const parts=solveCFOP(scanState);assert.equal(parts.at(-1).state,solved);
openSolution({state:scanState,parts,swap:false,rot:[0,0,0,0,0,0]});assert.equal(solutionStates.at(-1),solved);
$('solveNext').onclick();assert.equal(solutionStep,0);advance(1000);assert.equal(solutionStep,1);
$('solvePrev').onclick();advance(1000);assert.equal(solutionStep,0);assert.equal(solutionStates[solutionStep],scanState);
$('solveAuto').onclick();advance(200);$('solveAuto').onclick();advance(1000);assert.equal(solutionStep,1);advance(1000);assert.equal(solutionStep,1);
$('solveAuto').onclick();advance(100);$('solveAuto').onclick();$('solveAuto').onclick();advance(1000);assert(solutionPlaying);assert(solutionStep>=2);
$('solveReset').onclick();advance(10000);assert.equal(solutionStep,0);assert(!solutionPlaying&&!solutionAnimator.active);
$('solveAuto').onclick();for(let i=0;i<4000&&solutionPlaying;i++)advance(100);assert.equal(solutionStep,solutionMoves.length);assert(!solutionPlaying);assert.equal(solutionStates[solutionStep],solved);
$('solveAuto').onclick();advance(100);$('backScan').onclick();advance(10000);assert.equal(solutionStep,0);assert(!solutionAnimator.active);
const initial=apply(solved,seq("U R2 F' D L B"));assert.equal(solveCFOP(initial).at(-1).state,solved);
let testCase={id:'test',state:apply(solved,['R','U']),alg:"U' R'",stage:'custom',name:'Test'};select(testCase);$('play').onclick();advance(100);$('play').onclick();advance(1000);assert.equal(step,1);advance(1000);assert.equal(step,1);$('play').onclick();advance(1000);assert.equal(step,2);assert(!playing);$('prev').onclick();advance(1000);assert.equal(step,1);$('reset').onclick();assert.equal(step,0);
console.log('PASS: all 18 turn geometries (972 sticker mappings), animation ease/cancel/complete, solver final state, manual forward/reverse, pause commits exactly one turn, resume, reset, full autoplay, back/navigation cancellation, library playback.');
`,ctx);

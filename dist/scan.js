/* Camera-assisted face capture; all images are processed locally. */
const scanNames={F:'Xanh lá',R:'Đỏ',B:'Xanh dương',L:'Cam',U:'Vàng',D:'Trắng'};
const scanLabels={F:'Mặt trước',R:'Mặt phải',B:'Mặt sau',L:'Mặt trái',U:'Mặt trên',D:'Mặt dưới'};
const scanOrder=['F','R','B','L','U','D'];
const upNeighbor={F:'U',R:'U',B:'U',L:'U',U:'B',D:'F'};
const faceRight={F:[1,0,0],R:[0,0,-1],B:[-1,0,0],L:[0,0,1],U:[1,0,0],D:[1,0,0]};
const faceUp={F:[0,1,0],R:[0,1,0],B:[0,1,0],L:[0,1,0],U:[0,0,-1],D:[0,0,1]};
function gridIndices(f){const [axis,sign]=faces[f],n=[0,0,0];n[axis]=sign;return Array.from({length:9},(_,i)=>{let r=Math.floor(i/3),c=i%3,p=n.map((x,j)=>x+(c-1)*faceRight[f][j]+(1-r)*faceUp[f][j]);return idx.get(id(p,n))})}
let solutionSwap=false;let scanColors={},scanRaw={},manualEdits={},savedFaces=new Set(),scanFace='F',paint='F',stream=null,scanInitial='',solutionParts=[],solutionMoves=[],solutionStep=0,liveTimer=null,lastLive='',stableFrames=0,lastRaw=null,stableSince=0,waitUntil=0,previewQuality=null;
const AUTO_HOLD_MS=1250, AUTO_COOLDOWN_MS=1000;
function resetLive(now=0){lastLive='';lastRaw=null;stableFrames=0;stableSince=0;waitUntil=now;}
function setAutoCapture(on){$('autoCapture').checked=on;$('autoHint').textContent=on?'Giữ yên khoảng 1–2 giây':'Bấm nút Chụp mặt này';resetLive(Date.now()+400);}
function initScan(){resetLive();$('scanRepair').classList.add('hidden');scanColors=Object.fromEntries(scanOrder.map(f=>[f,Array.from({length:9},(_,i)=>i===4?f:null)]));scanRaw={};manualEdits={};savedFaces=new Set();scanFace='F';paint='F';renderScan()}
const scanColor=c=>c?palette[c]:'#8c9aa1';
$('cameraGrid').innerHTML='<span></span>'.repeat(9);
function renderScan(){$('scanRepair').classList.add('hidden');
 $('scanProgress').textContent=savedFaces.size+' / 6 mặt đã lưu';$('scanFaceTitle').textContent='Mặt '+scanNames[scanFace].toLowerCase();
 $('scanGuide').textContent='Hướng tâm '+scanNames[scanFace].toLowerCase()+' về camera, tâm '+scanNames[upNeighbor[scanFace]].toLowerCase()+' ở cạnh trên.';
 $('centerSwatch').style.background=palette[scanFace];$('editTitle').textContent='Mặt '+scanNames[scanFace].toLowerCase();
 $('scanFaces').innerHTML=scanOrder.map(f=>'<button class="scan-face '+(f===scanFace?'selected':'')+'" data-face="'+f+'"><span class="face-mini">'+scanColors[f].map(c=>'<i style="background:'+scanColor(c)+'"></i>').join('')+'</span><span>'+scanNames[f]+' '+(savedFaces.has(f)?'✓':'')+'</span></button>').join('');
 $('scanFaces').querySelectorAll('button').forEach(b=>b.onclick=()=>{scanFace=b.dataset.face;paint=scanFace;resetLive(Date.now()+400);if(savedFaces.has(scanFace))setAutoCapture(false);renderScan()});
 $('editGrid').innerHTML=scanColors[scanFace].map((c,i)=>'<button type="button" '+(i===4?'disabled':'')+' style="background:'+scanColor(c)+'" aria-label="Ô '+(i+1)+': '+(c?scanNames[c]:'chưa nhập')+'" data-cell="'+i+'">'+(i===4?'●':c?'':'?')+'</button>').join('');
 $('editGrid').querySelectorAll('button').forEach(b=>b.onclick=()=>{let i=+b.dataset.cell;setAutoCapture(false);scanColors[scanFace][i]=paint;(manualEdits[scanFace]??=new Set()).add(i);renderScan()});
 $('colorChoices').innerHTML=scanOrder.map(f=>'<button class="'+(paint===f?'active':'')+'" data-paint="'+f+'"><i style="background:'+palette[f]+'"></i>'+scanNames[f]+'</button>').join('');
 $('colorChoices').querySelectorAll('button').forEach(b=>b.onclick=()=>{paint=b.dataset.paint;renderScan()});
 const flat=Object.values(scanColors).flat();$('colorCounts').textContent=scanOrder.map(f=>scanNames[f]+': '+flat.filter(c=>c===f).length+'/9').join(' · ');
 $('nextFace').disabled=scanColors[scanFace].some(x=>!x);
 $('solveScanned').disabled=savedFaces.size!==6;
}
function advanceFace(auto=false){if(scanColors[scanFace].some(x=>!x))return;const finished=scanFace;savedFaces.add(finished);let next=scanOrder.find(f=>!savedFaces.has(f));resetLive(Date.now()+AUTO_COOLDOWN_MS);$('scanError').textContent='';
 if(next){scanFace=next;paint=next;$('cameraStatus').textContent='✓ Đã lưu '+scanNames[finished]+'. Đưa tâm '+scanNames[next].toLowerCase()+' vào lưới, đúng hướng chỉ dẫn.';if(auto&&navigator.vibrate)navigator.vibrate(65);}
 else{stopScanner();$('cameraStatus').textContent='✓ Đã lưu đủ 6 mặt. Kiểm tra lại 54 ô rồi tính lời giải CFOP.';if(auto&&navigator.vibrate)navigator.vibrate([65,60,65]);}
 renderScan();}
$('nextFace').onclick=()=>advanceFace();$('autoCapture').onchange=()=>setAutoCapture($('autoCapture').checked);
$('clearScan').onclick=()=>{stopSolution();initScan();$('scanEditor').classList.remove('hidden');$('scanSolution').classList.add('hidden');$('scanError').textContent=''};
function stopScanner(){clearInterval(liveTimer);liveTimer=null;resetLive();$('liveBadge').classList.add('hidden');if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}$('camera').srcObject=null;$('camera').classList.remove('live');$('cameraPlaceholder').classList.remove('hidden');$('cameraGrid').classList.add('hidden');$('captureFace').disabled=true;$('stopCamera').disabled=true;$('startCamera').disabled=false}
$('startCamera').onclick=async()=>{if(!navigator.mediaDevices?.getUserMedia){$('cameraStatus').textContent='Camera không khả dụng. Hãy mở liên kết HTTPS trong Safari/Chrome hoặc chọn ảnh.';return}$('startCamera').disabled=true;try{
 stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:1280}},audio:false});
 if($('scan').classList.contains('hidden')){stopScanner();return}
 $('camera').srcObject=stream;await $('camera').play();$('camera').classList.add('live');$('cameraPlaceholder').classList.add('hidden');$('cameraGrid').classList.remove('hidden');$('captureFace').disabled=false;$('stopCamera').disabled=false;$('cameraStatus').textContent='Camera đã bật. Căn đúng tâm và hướng mặt; giữ yên để tự chụp.';$('liveBadge').classList.remove('hidden');liveTimer=setInterval(liveFrame,180);
 }catch(e){stopScanner();$('cameraStatus').textContent='Không mở được camera. Kiểm tra quyền camera trên trình duyệt hoặc dùng Chọn ảnh.'}};
$('stopCamera').onclick=stopScanner;
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.page!=='scan'){stopScanner();stopSolution();}else if(!$('scanSolution').classList.contains('hidden'))requestAnimationFrame(renderSolution)}));
window.addEventListener('pagehide',()=>{stopScanner();stopSolution()});
function hsv(rgb){let [r,g,b]=rgb.map(x=>x/255),v=Math.max(r,g,b),d=v-Math.min(r,g,b),s=v?d/v:0,h=0;if(d){h=v===r?(g-b)/d:v===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360}return {h,s,v}}
const nominal={R:[230,45,40],L:[255,135,30],U:[240,215,40],D:[230,230,230],F:[20,160,85],B:[30,100,215]};
function colorDistance(a,b){let x=hsv(a),y=hsv(b),dh=Math.min(Math.abs(x.h-y.h),360-Math.abs(x.h-y.h))/180;return Math.abs(x.s-y.s)*1.15+dh*Math.min(x.s,y.s)*3+Math.abs(x.v-y.v)*.15}
function classify(rgb,center=null){const h=hsv(rgb);if(h.s<.19)return 'D';const ref=f=>f===scanFace&&center?center:scanRaw[f]?.[4]||nominal[f];return scanOrder.reduce((best,f)=>colorDistance(rgb,ref(f))<colorDistance(rgb,ref(best))?f:best,'D')}
// Independent center classification: never assume the requested center is what the camera sees.
function rankColor(rgb){return scanOrder.map(f=>({f,d:colorDistance(rgb,scanRaw[f]?.[4]||nominal[f])})).sort((a,b)=>a.d-b.d)}
function centerMatches(rgb,f){const h=hsv(rgb),rank=rankColor(rgb);if(h.v<.20)return false;
 if(f==='D')return h.s<.25&&h.v>.35;
 if(h.s<.28)return false;
 return rank[0].f===f&&rank[0].d<.58;}
function frameRecognition(raw,quality,now){
 const center=raw[4],match=centerMatches(center,scanFace),colors=raw.map((rgb,i)=>i===4?(match?scanFace:rankColor(rgb)[0].f):classify(rgb,match?center:null));
 const plausible=raw.every((rgb,i)=>{const h=hsv(rgb),f=colors[i];return h.v>.17&&(f==='D'?h.s<.38&&h.v>.32:h.s>.23)&&colorDistance(rgb,i===4&&match?center:(f===scanFace&&match?center:scanRaw[f]?.[4]||nominal[f]))<.65});
 const valid=match&&plausible&&quality.uniform>=8&&quality.grid;
 const key=scanFace+colors.join('');const unchanged=lastRaw&&raw.every((v,i)=>v.every((x,j)=>Math.abs(x-lastRaw[i][j])<25));
 if(!valid||now<waitUntil){lastLive='';lastRaw=null;stableFrames=0;stableSince=0;}
 else if(key!==lastLive||!unchanged){lastLive=key;lastRaw=raw;stableFrames=1;stableSince=now}
 else{stableFrames++;lastRaw=raw;}
 const elapsed=stableSince?now-stableSince:0,ready=valid&&stableFrames>=6&&elapsed>=AUTO_HOLD_MS&&now>=waitUntil;
 return {colors,match,valid,ready,elapsed};
}
function liveFrame(){if(!stream)return;let v=$('camera');if(v.readyState<2)return;try{
 const raw=sampleFace(v,v.videoWidth,v.videoHeight),now=Date.now(),r=frameRecognition(raw,previewQuality,now);
 $('cameraGrid').querySelectorAll('span').forEach((el,i)=>{el.style.setProperty('--detected',palette[r.colors[i]]);el.textContent=r.colors[i];el.classList.add('detected')});
 const auto=$('autoCapture').checked&&!savedFaces.has(scanFace);
 let label=now<waitUntil?'Đổi sang tâm '+scanNames[scanFace]:!r.match?'Chờ đúng tâm '+scanNames[scanFace]:!r.valid?'Căn đủ 9 ô vào lưới':r.ready?(auto?'✓ Đã nhận diện':'✓ Màu ổn định · Có thể chụp'):auto?'Giữ yên… '+Math.min(99,Math.floor(r.elapsed/AUTO_HOLD_MS*100))+'%':'Đang nhận diện màu';
 $('liveBadge').textContent=label;$('liveBadge').classList.toggle('stable',r.ready);
 if(auto&&r.ready){captured(raw);advanceFace(true)}
 }catch(e){$('liveBadge').textContent='Đang chờ hình ảnh rõ nét';}}
const sampleCanvas=document.createElement('canvas');sampleCanvas.width=sampleCanvas.height=300;
function sampleFace(source,w,h,photo=false){
 if(!w||!h)throw Error('Chưa có ảnh camera.');
 const c=sampleCanvas;const ctx=c.getContext('2d',{willReadFrequently:true});
 const box=photo?null:document.querySelector('.camera-box').getBoundingClientRect(), ratio=photo?1:box.width/box.height;
 const sw=Math.min(w,h*ratio),sh=Math.min(h,w/ratio);
 ctx.drawImage(source,(w-sw)/2,(h-sh)/2,sw,sh,0,0,300,300);
 const inset=photo?0:24,span=300-2*inset;
 const pixels=ctx.getImageData(0,0,300,300).data;const pixel=(x,y)=>{let p=(Math.max(0,Math.min(299,Math.round(y)))*300+Math.max(0,Math.min(299,Math.round(x))))*4;return [pixels[p],pixels[p+1],pixels[p+2]]};
 let uniform=0;let raw=Array.from({length:9},(_,i)=>{let x=inset+(i%3+.5)*span/3,y=inset+(Math.floor(i/3)+.5)*span/3,values=[];for(let dy=-9;dy<=9;dy+=3)for(let dx=-9;dx<=9;dx+=3)values.push(pixel(x+dx,y+dy));let med=[0,1,2].map(k=>values.map(v=>v[k]).sort((a,b)=>a-b)[Math.floor(values.length/2)]);if(values.filter(v=>v.every((q,k)=>Math.abs(q-med[k])<34)).length>=values.length*.80)uniform++;return med});
 // Look for actual divisions between cubies, not just a solid colored background.
 const delta=(a,b)=>Math.max(...a.map((q,i)=>Math.abs(q-b[i])));
 let edges=0;for(const vertical of [true,false])for(let line=1;line<=2;line++){const at=inset+span*line/3;let evidence=0;for(let k=0;k<9;k++){let along=inset+span*(k+.5)/9,peak=0;for(let offset=-8;offset<=8;offset+=2){let q=at+offset;const a=vertical?pixel(q-3,along):pixel(along,q-3),b=vertical?pixel(q+3,along):pixel(along,q+3);peak=Math.max(peak,delta(a,b))}if(peak>22)evidence++;}if(evidence>=4)edges++;}
 let distinct=new Set(raw.map(x=>rankColor(x)[0].f)).size;previewQuality={uniform,grid:edges>=2||(edges>=1&&distinct>=3)};
 return raw;
}
function captured(raw){scanRaw[scanFace]=raw;manualEdits[scanFace]=new Set();savedFaces.delete(scanFace);scanColors[scanFace]=raw.map((rgb,i)=>i===4?scanFace:classify(rgb));
 if(Object.keys(scanRaw).length===6){for(const f of scanOrder)if(scanRaw[f]){let corrected=scanRaw[f].map((rgb,i)=>i===4?f:manualEdits[f]?.has(i)?scanColors[f][i]:classify(rgb));scanColors[f]=corrected;}$('cameraStatus').textContent='Đã hiệu chỉnh theo màu tâm cả 6 mặt. Kiểm tra lại tất cả màu trước khi giải.'}
 else $('cameraStatus').textContent='Đã nhận diện 9 ô. Kiểm tra màu, chỉnh nếu cần rồi lưu mặt.';
 renderScan()}
$('captureFace').onclick=()=>{try{let v=$('camera');setAutoCapture(false);captured(sampleFace(v,v.videoWidth,v.videoHeight))}catch(e){$('cameraStatus').textContent=e.message}};
$('photoFace').onchange=async()=>{const f=$('photoFace').files?.[0];if(!f)return;const url=URL.createObjectURL(f);let img=new Image();try{img.src=url;await img.decode();setAutoCapture(false);captured(sampleFace(img,img.naturalWidth,img.naturalHeight,true))}catch(e){$('cameraStatus').textContent='Không đọc được ảnh. Chọn ảnh khác hoặc nhập màu thủ công.'}finally{URL.revokeObjectURL(url);$('photoFace').value=''}};
function swapSide(c,swap){return swap?(c==='R'?'L':c==='L'?'R':c):c}
function rotateGrid(g){return [6,3,0,7,4,1,8,5,2].map(i=>g[i])}
function fullScanState(swap=false,rotationSteps=[0,0,0,0,0,0]){
 let s=Array(54).fill('?');scanOrder.forEach((f,i)=>{let physical=swapSide(f,swap),g=scanColors[physical].map(c=>swapSide(c,swap));for(let n=0;n<rotationSteps[i];n++)g=rotateGrid(g);gridIndices(f).forEach((k,j)=>s[k]=g[j]||'?')});return s.join('');
}
function colorCountsOK(){let flat=Object.values(scanColors).flat();return scanOrder.every(f=>flat.filter(x=>x===f).length===9)}
function findScanSolutions(){
 if(!colorCountsOK())throw Error('Mỗi màu cần đúng 9 ô. Hãy sửa màu nhận diện bị sai.');
 let found=[],seen=new Set();const check=(swap,rot)=>{
  let s=fullScanState(swap,rot);let key=swap+':'+s;if(seen.has(key))return;seen.add(key);
  try{validateColors(s);let parts=solveCFOP(s);found.push({state:s,swap,rot,parts});}catch{}
 };
 // If the face directions provided by the user work, prefer that exact arrangement.
 check(false,[0,0,0,0,0,0]);check(true,[0,0,0,0,0,0]);if(found.length)return found;
 // Scans may have been taken at any of the four in-plane rotations. Test all rotations
 // in both red/orange conventions, and only keep states the solver actually solves.
 for(let swap of [false,true])for(let n=1;n<4096;n++){let rot=scanOrder.map((_,i)=>(n>>(i*2))&3);check(swap,rot);if(found.length>=10)return found}
 return found;
}
function correctionSummary(c){
 let corrected=c.rot.map((r,i)=>r?scanNames[swapSide(scanOrder[i],c.swap)]+': '+(r===3?'90° ngược chiều':r===2?'180°':'90° thuận chiều'):null).filter(Boolean);
 return [c.swap?'Sơ đồ tâm: cam bên phải, đỏ bên trái.':'Sơ đồ tâm: đỏ bên phải, cam bên trái.',corrected.length?'Đã hiệu chỉnh hướng ảnh: '+corrected.join(', ')+'.':'Không cần xoay ảnh.'].join(' ');
}
function candidateHTML(c){
 return '<div class="candidate-faces">'+scanOrder.map(f=>'<div><small>'+scanNames[swapSide(f,c.swap)]+'</small><div class="candidate-grid">'+gridIndices(f).map(i=>'<i style="background:'+palette[swapSide(c.state[i],c.swap)]+'"></i>').join('')+'</div></div>').join('')+'</div>';
}
function openSolution(c){
 stopSolution();scanInitial=c.state;solutionSwap=c.swap;solutionParts=c.parts;solutionMoves=solutionParts.flatMap(p=>seq(p.alg).map(m=>({move:m,stage:p.name})));solutionStep=0;solutionYaw=.65;solutionPitch=.48;solutionStates=[scanInitial];for(const item of solutionMoves)solutionStates.push(apply(solutionStates.at(-1),[item.move]));stopScanner();$('scanRepair').classList.add('hidden');$('scanEditor').classList.add('hidden');$('scanSolution').classList.remove('hidden');
 $('solveOrientation').textContent='Giữ tâm xanh lá hướng về bạn, vàng ở trên và '+(c.swap?'cam':'đỏ')+' bên phải. Không đổi hướng cầm giữa các nước.';
 $('solveCorrection').textContent=correctionSummary(c);renderSolution();$('scanSolution').scrollIntoView({behavior:'smooth'});
}
function showCandidates(candidates){
 let panel=$('scanRepair');panel.innerHTML='<h4>'+(candidates.length===1?'Đã tìm được trạng thái hợp lệ':'Có nhiều cách hiệu chỉnh hợp lệ')+'</h4><p>'+(candidates.length===1?'Hướng các mặt hoặc quy ước màu đã được hiệu chỉnh. So khớp với Rubik thật trước khi giải.':'Không thể tự xác định chính xác hướng quét. So sánh các mặt bên dưới với Rubik thật và chọn trạng thái khớp, hoặc quét lại.')+'</p>'+candidates.map((c,i)=>'<div class="repair-candidate"><b>'+correctionSummary(c)+'</b>'+candidateHTML(c)+'<button class="primary" data-candidate="'+i+'">Dùng trạng thái này</button></div>').join('');
 panel.classList.remove('hidden');panel.querySelectorAll('button').forEach(b=>b.onclick=()=>openSolution(candidates[+b.dataset.candidate]));
}
$('solveScanned').onclick=()=>{const button=$('solveScanned');button.disabled=true;button.textContent='Đang kiểm tra hướng…';$('scanError').textContent='';$('scanRepair').classList.add('hidden');setTimeout(()=>{try{let candidates=findScanSolutions();if(!candidates.length){$('scanError').textContent='Đủ 9 ô mỗi màu nhưng không tạo thành khối Rubik hợp lệ, kể cả sau khi thử mọi hướng xoay ảnh. Hãy kiểm tra lại màu hoặc quét lại các mặt.';return;}if(candidates.length===1&&!candidates[0].swap&&!candidates[0].rot.some(Boolean))openSolution(candidates[0]);else showCandidates(candidates);}catch(e){$('scanError').textContent=e.message}finally{button.disabled=false;button.textContent='Tính lời giải CFOP'}},30)};
const moveFace={U:'mặt trên',D:'mặt dưới',R:'mặt phải',L:'mặt trái',F:'mặt trước',B:'mặt sau'};
let solutionStates=[],solutionYaw=.65,solutionPitch=.48,solutionPlaying=false,solutionTimer=null,activeSolutionMove=null;
function displaySolutionState(s){return [...s].map(c=>swapSide(c,solutionSwap)).join('')}
const solutionAnimator=createTurnAnimator({draw:(s,m,p)=>draw($('solveCube'),displaySolutionState(s),solutionYaw,solutionPitch,m,p)});
function stopSolution(cancel=true){solutionPlaying=false;clearTimeout(solutionTimer);solutionTimer=null;if(cancel){solutionAnimator.cancel();activeSolutionMove=null;}syncSolutionPlayback();}
function syncSolutionPlayback(){
 if(!$('scanSolution').classList.contains('hidden')&&solutionStates.length){
  $('solveAuto').textContent=solutionPlaying?'⏸ Tạm dừng':solutionStep===solutionMoves.length?'▶ Chạy lại':'▶ Tự chạy';
  $('solveAuto').disabled=!solutionMoves.length;
 }
}
function describeTurn(m){return 'Xoay '+moveFace[m[0]]+(m.endsWith('2')?' 180°':m.endsWith("'")?' 90° ngược chiều kim đồng hồ':' 90° theo chiều kim đồng hồ')+' (nhìn thẳng vào mặt đó).';}
function renderSolution(){
 if(!solutionStates.length)return;
 let a=solutionMoves,cur=a[solutionStep],shown=activeSolutionMove||cur;
 if(solutionAnimator.active)solutionAnimator.redraw();else draw($('solveCube'),displaySolutionState(solutionStates[solutionStep]),solutionYaw,solutionPitch);
 $('solveStage').textContent=shown?shown.stage:'ĐÃ GIẢI XONG';$('solveMove').textContent=shown?shown.move:'✓';$('solveMoveDesc').textContent=shown?(activeSolutionMove?'Đang xoay: ':'')+describeTurn(shown.move):'Tất cả 6 mặt đã cùng màu.';
 $('solveStep').textContent=solutionStep+' / '+a.length+' nước đã thực hiện';$('solveBar').style.width=(a.length?solutionStep/a.length*100:100)+'%';
 $('solvePrev').disabled=solutionAnimator.active||solutionStep===0;$('solveNext').disabled=solutionAnimator.active||solutionStep===a.length;$('solveReset').disabled=solutionStep===0&&!solutionAnimator.active&&!solutionPlaying;
 syncSolutionPlayback();
 $('solutionStages').innerHTML=solutionParts.map(x=>'<span class="'+(x.name===shown?.stage?'active':'')+'">'+x.name+' · '+seq(x.alg).length+'</span>').join('');
 const tokenIndex=activeSolutionMove?.index??solutionStep;
 $('solutionTokens').innerHTML=a.map((x,i)=>'<button class="token '+(i===tokenIndex?'current':i<solutionStep?'passed':'')+'" data-index="'+i+'" aria-label="Xem trước bước '+(i+1)+': '+x.move+'"'+(i===tokenIndex?' aria-current="step"':'')+'>'+x.move+'</button>').join('');
 $('solutionTokens').querySelectorAll('button').forEach(b=>b.onclick=()=>{stopSolution();solutionStep=+b.dataset.index;renderSolution()});
 const selected=$('solutionTokens').querySelector('.current');if(selected){const p=$('solutionTokens'),r=selected.getBoundingClientRect(),pr=p.getBoundingClientRect();if(r.top<pr.top)p.scrollTop-=pr.top-r.top;else if(r.bottom>pr.bottom)p.scrollTop+=r.bottom-pr.bottom;}
}
function solutionSpeed(){return Number($('solveSpeed').value)||1}
function animateSolutionStep(direction,onDone){
 if(solutionAnimator.active||!solutionStates.length)return false;
 const next=solutionStep+direction;if(next<0||next>solutionMoves.length)return false;
 const index=direction>0?solutionStep:solutionStep-1,item=solutionMoves[index],m=direction>0?item.move:inverse([item.move])[0];
 activeSolutionMove={move:m,stage:item.stage,index};
 const duration=540*(m.endsWith('2')?1.35:1)/solutionSpeed();
 solutionAnimator.start(solutionStates[solutionStep],m,duration,()=>{solutionStep=next;activeSolutionMove=null;if(solutionStep===solutionMoves.length)stopSolution(false);renderSolution();onDone?.();});
 renderSolution();return true;
}
function tickSolution(){if(!solutionPlaying)return;if(solutionStep===solutionMoves.length){stopSolution(false);renderSolution();return;}animateSolutionStep(1,scheduleSolution);}
function scheduleSolution(){if(solutionPlaying&&solutionStep<solutionMoves.length)solutionTimer=setTimeout(()=>{solutionTimer=null;tickSolution()},Math.max(80,420/solutionSpeed()));}
$('solveAuto').onclick=()=>{
 if(solutionPlaying){stopSolution(false);renderSolution();return;}
 if(solutionStep===solutionMoves.length){solutionStep=0;renderSolution();}
 solutionPlaying=true;syncSolutionPlayback();
 // Resuming while a paused turn is finishing attaches to its existing completion.
 if(!solutionAnimator.active)tickSolution();
};
$('solveNext').onclick=()=>{if(solutionAnimator.active)return;stopSolution(false);animateSolutionStep(1,scheduleSolution)};
$('solvePrev').onclick=()=>{if(solutionAnimator.active)return;stopSolution(false);animateSolutionStep(-1,scheduleSolution)};
$('solveReset').onclick=()=>{stopSolution();solutionStep=0;renderSolution()};
let solveDrag=null;
$('solveCube').onpointerdown=e=>{solveDrag=[e.clientX,e.clientY];$('solveCube').setPointerCapture(e.pointerId)};
$('solveCube').onpointermove=e=>{if(!solveDrag||!solutionStates.length)return;solutionYaw-=(e.clientX-solveDrag[0])*.012;solutionPitch=Math.max(-1.5,Math.min(1.5,solutionPitch+(e.clientY-solveDrag[1])*.012));solveDrag=[e.clientX,e.clientY];if(solutionAnimator.active)solutionAnimator.redraw();else draw($('solveCube'),displaySolutionState(solutionStates[solutionStep]),solutionYaw,solutionPitch)};
$('solveCube').onpointerup=$('solveCube').onpointercancel=()=>{solveDrag=null};
$('solveViewReset').onclick=()=>{solutionYaw=.65;solutionPitch=.48;renderSolution()};
$('backScan').onclick=()=>{stopSolution();$('scanSolution').classList.add('hidden');$('scanEditor').classList.remove('hidden');renderScan()};
window.addEventListener('resize',()=>{if(!$('scan').classList.contains('hidden')&&!$('scanSolution').classList.contains('hidden'))renderSolution()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&solutionPlaying){stopSolution(false);renderSolution()}});
initScan();
// Optional share/import of the six face grids in capture order F R B L U D.
const importedScan=new URLSearchParams(location.search).get('scan');
if(importedScan&&/^[FRBLUD]{54}$/.test(importedScan)&&scanOrder.every((f,i)=>importedScan[i*9+4]===f)){
 scanOrder.forEach((f,i)=>{scanColors[f]=[...importedScan.slice(i*9,i*9+9)];savedFaces.add(f)});switchPage('scan');renderScan();$('cameraStatus').textContent='Đã nạp dữ liệu 6 mặt từ liên kết. Kiểm tra rồi tính lời giải.';
}

/* Geometric turn animations. Each of the 26 visible cubies is a small solid.
   The same axis/direction convention as cube.js drives both visuals and state. */
function turnTransform(move,fraction){
 if(!move)return null;
 const [axis,sign]=faces[move[0]],dir=move.endsWith("'")?sign:-sign;
 return {axis,sign,angle:dir*(move.endsWith('2')?Math.PI:Math.PI/2)*fraction};
}
function rotateAngle(v,axis,angle){
 const [x,y,z]=v,c=Math.cos(angle),s=Math.sin(angle);
 return axis===0?[x,y*c-z*s,y*s+z*c]:axis===1?[x*c+z*s,y,z*c-x*s]:[x*c-y*s,x*s+y*c,z];
}
const cubieGeometry=[];
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
 if(x===0&&y===0&&z===0)continue;
 const p=[x,y,z];
 for(let a=0;a<3;a++)for(let sign of [-1,1]){
  let n=[0,0,0];n[a]=sign;let axes=[0,1,2].filter(k=>k!==a),colorIndex=p[a]===sign?idx.get(id(p,n)):undefined;
  const points=(half,depth)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([r,t])=>{let v=p.slice();v[a]+=sign*depth;v[axes[0]]+=r*half;v[axes[1]]+=t*half;return v});
  // Internal faces are dark plastic, visible between slices during a turn.
  cubieGeometry.push({p,n,outer:points(.487,.487),inner:colorIndex===undefined?null:points(.425,.489),colorIndex});
 }
}
function drawCubeAnimated(canvas,state,yaw=.65,pitch=.48,move=null,fraction=0){
 const w=canvas.clientWidth||60,h=canvas.clientHeight||60,dpr=Math.min(window.devicePixelRatio||1,2);
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 const ctx=canvas.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),scale=Math.min(w,h)*(w>100?.165:.195),twist=turnTransform(move,fraction);
 const trans=([x,y,z])=>{let a=x*cy-z*sy,b=x*sy+z*cy;return [a,y*cp-b*sp,y*sp+b*cp]};
 const proj=v=>{let p=trans(v);return [w/2+p[0]*scale,h/2-p[1]*scale,p[2]]};
 const items=[];
 for(const face of cubieGeometry){
  const active=twist&&face.p[twist.axis]===twist.sign;
  const tf=active?v=>rotateAngle(v,twist.axis,twist.angle):v=>v;
  let normal=trans(tf(face.n));if(normal[2]<=.008)continue;
  let outer=face.outer.map(v=>proj(tf(v))),inner=face.inner?.map(v=>proj(tf(v)));
  items.push({outer,inner,depth:outer.reduce((sum,p)=>sum+p[2],0)/4,normal,color:face.colorIndex===undefined?null:palette[state[face.colorIndex]]});
 }
 items.sort((a,b)=>a.depth-b.depth);
 const path=points=>{ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath()};
 for(const it of items){path(it.outer);ctx.fillStyle='#10191e';ctx.fill();if(it.inner&&it.color){path(it.inner);ctx.fillStyle=it.color;ctx.fill();path(it.inner);ctx.fillStyle='rgba(0,0,0,'+(0.075*(1-Math.max(0,it.normal[1])))+')';ctx.fill()}}
}
// Animation engine: state is committed exactly once after a completed turn.
// Cancellation invalidates any scheduled callback and returns to the last committed state.
function createTurnAnimator({draw,onComplete}){
 let raf=0,run=0,frame=null;
 const cancel=()=>{run++;if(raf)cancelAnimationFrame(raf);raf=0;frame=null};
 const redraw=()=>{if(frame)draw(frame.state,frame.move,frame.progress)};
 function start(state,move,duration,done){
  cancel();const generation=run;const begin=performance.now();frame={state,move,progress:0};
  const render=t=>{if(generation!==run)return;const raw=Math.min(1,Math.max(0,(t-begin)/Math.max(1,duration))),p=raw*raw*(3-2*raw);frame.progress=p;draw(state,move,p);
   if(raw<1)raf=requestAnimationFrame(render);else{raf=0;frame=null;onComplete?.();done?.();}};
  draw(state,move,0);raf=requestAnimationFrame(render);
 }
 return {start,cancel,redraw,get active(){return !!frame}};
}

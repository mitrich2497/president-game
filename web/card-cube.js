// Orthographic camera. Unit vectors point right, down and towards the viewer.
// Angles and heights are cosmetic only. At rest +Z is the saved face.
const rad=Math.PI/180;
const arc=t=>4*t*(1-t);
export function cardDiePose(t,side=-1,turns=1){
 const height=t<.39 ? .52*(1-t/.39)+.22*arc(t/.39)
  :t<.70 ? .29*arc((t-.39)/.31)
  :t<.87 ? .087*arc((t-.70)/.17) : 0;
 const spin=Math.pow(Math.max(0,1-t/.96),1.85)*turns;
 const rock=t>.87?Math.sin((t-.87)/.13*Math.PI)*-5:0;
 return diePose(15+484*spin+rock,side*(13+334*spin),side*(9-125*spin),height,side*.89*spin);
}

export function diePose(pitch,yaw,roll,height,travel=0){
 const a=pitch*rad,b=yaw*rad,c=roll*rad;
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
 const x=[cc*cb,sc*cb,-sb],y=[cc*sb*sa-sc*ca,sc*sb*sa+cc*ca,cb*sa],z=[cc*sb*ca+sc*sa,sc*sb*ca-cc*sa,cb*ca];
 return {x,y,z,height,travel};
}

function gradient(ctx,x,y,u,v,stops){
 const g=ctx.createLinearGradient(x,y,u,v);
 for(const [offset,color] of stops)g.addColorStop(offset,color);
 return g;
}

// The same projected axes are used for each face and its inset pips.
// Stroke the cube's inset core with round joins for continuous enamel bevels.
function face(ctx,[u,v,n],pips,jade){
 const shine=Math.min(1,Math.max(0,.84*n[2]-.32*n[0]-.37*n[1]));
 const tint=(r,g,b)=>'rgb('+[r,g,b].map((v,i)=>Math.round(v-([72,86,83][i]*(1-shine)))).join(',')+')';
 const x=.4*n[0],y=.4*n[1];
 const point=(a,b)=>[x+.4*(a*u[0]+b*v[0]),y+.4*(a*u[1]+b*v[1])];
 ctx.beginPath();
 ctx.moveTo(...point(-1,-1));ctx.lineTo(...point(1,-1));
 ctx.lineTo(...point(1,1));ctx.lineTo(...point(-1,1));ctx.closePath();
 ctx.lineJoin='round';
 const material=jade?gradient(ctx,-.31,-.53,.25,.52,[[0,tint(123,232,185)],[.16,tint(37,158,115)],[.46,tint(9,85,65)],[.68,tint(2,47,45)],[.92,tint(7,107,76)],[1,tint(66,197,153)]]):gradient(ctx,-.3,-.56,.3,.64,[[0,tint(255,254,243)],[.47,tint(255,238,199)],[.85,tint(223,186,128)],[1,tint(190,138,88)]]);
 ctx.strokeStyle=jade?gradient(ctx,-.22,-.49,.25,.52,[[0,"#f9ffdc"],[.13,"#9ef9c7"],[.29,"#145f49"],[.6,"#072d23"],[.88,"#4ebc98"],[1,"#001e1b"]]):gradient(ctx,-.28,-.48,.3,.56,[[0,'#fff9de'],[.17,'#ffe4a8'],[.65,'#bf8742'],[1,'#75441d']]);
 ctx.lineWidth=.2;ctx.stroke();
 ctx.strokeStyle=ctx.fillStyle=material;
 ctx.lineWidth=.17;ctx.stroke();ctx.fill();
 ctx.save();
 ctx.transform(u[0],u[1],v[0],v[1],.5*n[0],.5*n[1]);
 // Fine gold fillet and shell highlight.
 ctx.beginPath();ctx.roundRect(-.422,-.422,.844,.844,.075);
 ctx.lineWidth=.008;ctx.strokeStyle=jade?'#e8c675ad':'#8c5c2799';ctx.stroke();
 ctx.beginPath();ctx.roundRect(-.412,-.412,.824,.824,.065);
 ctx.strokeStyle='#ffffe8aa';ctx.stroke();
 const rims=jade?gradient(ctx,0,-.09,0,.09,[[0,"#031712"],[.65,"#00130f"],[1,"#9bffd3"]]):gradient(ctx,0,-.09,.02,.09,[[0,'#754213'],[.42,'#e1ac55'],[1,'#fffbc9']]);
 const enamel=jade?gradient(ctx,.01,-.09,-.01,.09,[[0,"#a16420"],[.27,"#ffdb69"],[.52,"#ffeeb6"],[.8,"#ffb442"],[1,"#7b4213"]]):gradient(ctx,0,-.08,.015,.08,[[0,'#010a08'],[.58,'#102321'],[1,'#295346']]);
 const disk=(r,fill)=>{ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();};
 for(const [px,py] of pips){
  ctx.save();ctx.translate(px,py);
  disk(.096,rims);
  disk(.083,enamel);
  ctx.translate(-.024,-.028);disk(.015,'#fffad77a');ctx.restore();
 }
 ctx.restore();
}

function draw(ctx,marks,t,side=-1,pose=cardDiePose(t,side),orbit=false){
 const {x,y,z,height,travel}=pose;
 const neg=a=>a.map(v=>-v);
 const faces=[[x,y,z],[neg(z),y,x],[z,y,neg(x)],[x,z,neg(y)],[x,neg(z),y],[neg(x),y,neg(z)]];
 const {width:w,height:h}=ctx.canvas;
 const size=w/(orbit?2.4:3.6);
 ctx.resetTransform();ctx.clearRect(0,0,w,h);
 ctx.setTransform(size,0,0,size,w/2+travel*size,h/2);
 // The much higher airport throw has a separate shadow on the wheel.
 if(!orbit){
  ctx.save();ctx.translate(.08,.51);ctx.scale(.93+.22*height,.34+.14*height);
  const shadow=ctx.createRadialGradient(0,0,.05,0,0,1);
  shadow.addColorStop(0,'#000e');shadow.addColorStop(.55,'#0007');shadow.addColorStop(1,'#0000');
  ctx.globalAlpha=1-.96*height;ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 // Support height varies as a face turns onto an edge or a corner.
 const radius=.1+.4*(Math.abs(x[1])+Math.abs(y[1])+Math.abs(z[1]));
 ctx.translate(0,orbit ? .14-radius*.21-height*.34 : .64-radius*.9-height*.62);
 const scale=1+height*.18;ctx.scale(scale,scale);
 const order=[0,1,2,3,4,5].filter(i=>faces[i][2][2]>.001).sort((a,b)=>faces[a][2][2]-faces[b][2][2]);
 for(const index of order)face(ctx,faces[index],marks[index],!orbit);
}

export function paintCardCube(cube){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx?.roundRect||!cube.getAnimations)return null;
 // Read the existing die once, without generating or even simulating a roll.
 const marks=[...cube.children].map(el=>[...el.children].flatMap((pip,i)=>
  pip.classList.contains('pip')?[[(i%3-1)*.255,(Math.floor(i/3)-1)*.255]]:[]));
 const edge=Math.min(256,Math.round(cube.offsetWidth*Math.max(1.5,devicePixelRatio)));
 canvas.width=Math.round(edge*3.6);canvas.height=Math.round(edge*2.9);
 canvas.className='die-ivory-model';canvas.setAttribute('aria-hidden','true');
 cube.append(canvas);cube.classList.add('polished');
 let frame;
 const settle=()=>{cancelAnimationFrame(frame);draw(ctx,marks,1);};
 const start=()=>{
  const flight=cube.getAnimations().find(a=>a.animationName==='card-tumble');
  if(!flight){settle();return;}
  function tick(){
   const t=flight.effect.getComputedTiming().progress??0;
   draw(ctx,marks,t);
   if(t<1&&cube.isConnected)frame=requestAnimationFrame(tick);
  }
  tick();
 };
 return {start,settle};
}

// Same gold and enamel as the card die. The two casts are offset in time,
// roll inwards and have distinct angular velocities but fixed opposite faces.
export function movementFaces(front){
 const [right,top]=[null,[2,3],[3,1],[1,2],[2,1],[1,3],[3,2]][front];
 return [front,right,7-right,top,7-top,7-front];
}
const inks=[[],[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]];
const pips=inks.map(side=>side.map(n=>[((n-1)%3-1)*.255,(Math.floor((n-1)/3)-1)*.255]));

// The airport supplies its own path around the wheel, but uses the same
// projection, bevels, contact shadow and opposite faces as a board roll.
export function movementPainter(canvas,edge,value,side,orbit=false){
 const ctx=canvas.getContext('2d');
 if(!ctx?.roundRect)return null;
 // On the wheel the entire canvas moves, so it only needs space for a
 // tumbling cube and its cast shadow. Avoid clearing unused pixels each frame.
 canvas.width=Math.round(edge*(orbit?2.4:3.6));canvas.height=Math.round(edge*2.9);
 if(orbit){canvas.style.width='240%';canvas.style.left='-70%';}
 const marks=movementFaces(value).map(n=>pips[n]);
 return (t,pose)=>draw(ctx,marks,t,side,pose,orbit);
}
export function paintMovementPair(stage,dice,values){
 if(!stage||dice.length!==2||!stage.offsetWidth)return null;
 const casts=dice.map((die,i)=>{
  if(!die.offsetWidth)return null;
  const canvas=document.createElement('canvas');
  const edge=Math.min(210,Math.round(die.offsetWidth*Math.max(1.5,devicePixelRatio)));
  canvas.className='movement-model';canvas.setAttribute('aria-hidden','true');
  const paint=movementPainter(canvas,edge,values[i],i?1:-1);
  return paint?{canvas,paint}:null;
 });
 if(casts.some(cast=>!cast))return null;
 stage.classList.add('sculpted');
 for(const cast of casts)stage.append(cast.canvas);
 let frame;
 function paint(elapsed){
  casts[0].paint(Math.min(1,elapsed/790));
  casts[1].paint(Math.min(1,Math.max(0,(elapsed-38)/815)));
 }
 return {
  start(){
   const start=performance.now();
   function step(now){
    if(!stage.isConnected)return;
    const delta=Math.max(0,now-start);
    paint(delta);
    if(delta<853)frame=requestAnimationFrame(step);
   }
   step(start);
  },
  settle(){cancelAnimationFrame(frame);paint(860);}
 };
}

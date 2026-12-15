// Orthographic camera. Unit vectors point right, down and towards the viewer.
// Angles and heights are cosmetic only. At rest +Z is the saved face.
const rad=Math.PI/180;
const arc=t=>4*t*(1-t);
export function cardDiePose(t){
 const height=t<.39 ? .52*(1-t/.39)+.22*arc(t/.39)
  :t<.70 ? .29*arc((t-.39)/.31)
  :t<.87 ? .087*arc((t-.70)/.17) : 0;
 const spin=Math.pow(Math.max(0,1-t/.96),1.85);
 const rock=t>.87?Math.sin((t-.87)/.13*Math.PI)*-5:0;
 const a=(15+484*spin+rock)*rad,b=(-13-334*spin)*rad,c=(-9+125*spin)*rad;
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
 const x=[cc*cb,sc*cb,-sb],y=[cc*sb*sa-sc*ca,sc*sb*sa+cc*ca,cb*sa],z=[cc*sb*ca+sc*sa,sc*sb*ca-cc*sa,cb*ca];
 return {x,y,z,height,travel:-.89*spin};
}

function gradient(ctx,x,y,u,v,stops){
 const g=ctx.createLinearGradient(x,y,u,v);
 for(const [offset,color] of stops)g.addColorStop(offset,color);
 return g;
}

// The same projected axes are used for each face and its inset pips.
// Stroke the cube's inset core with round joins for continuous ivory bevels.
function face(ctx,[u,v,n],pips){
 const shine=Math.min(1,Math.max(0,.84*n[2]-.32*n[0]-.37*n[1]));
 const tint=(r,g,b)=>'rgb('+[r,g,b].map((v,i)=>Math.round(v-([72,86,83][i]*(1-shine)))).join(',')+')';
 const x=.4*n[0],y=.4*n[1];
 const point=(a,b)=>[x+.4*(a*u[0]+b*v[0]),y+.4*(a*u[1]+b*v[1])];
 ctx.beginPath();
 ctx.moveTo(...point(-1,-1));ctx.lineTo(...point(1,-1));
 ctx.lineTo(...point(1,1));ctx.lineTo(...point(-1,1));ctx.closePath();
 ctx.lineJoin='round';
 const ivory=gradient(ctx,-.3,-.56,.3,.64,[[0,tint(255,254,243)],[.47,tint(255,238,199)],[.85,tint(223,186,128)],[1,tint(190,138,88)]]);
 ctx.strokeStyle=gradient(ctx,-.28,-.48,.3,.56,[[0,'#fff9de'],[.17,'#ffe4a8'],[.65,'#bf8742'],[1,'#75441d']]);
 ctx.lineWidth=.2;ctx.stroke();
 ctx.strokeStyle=ctx.fillStyle=ivory;
 ctx.lineWidth=.17;ctx.stroke();ctx.fill();
 ctx.save();
 ctx.transform(u[0],u[1],v[0],v[1],.5*n[0],.5*n[1]);
 // Fine gold fillet and shell highlight.
 ctx.beginPath();ctx.roundRect(-.422,-.422,.844,.844,.075);
 ctx.lineWidth=.008;ctx.strokeStyle='#8c5c2799';ctx.stroke();
 ctx.beginPath();ctx.roundRect(-.412,-.412,.824,.824,.065);
 ctx.strokeStyle='#ffffe8aa';ctx.stroke();
 const rims=gradient(ctx,0,-.09,.02,.09,[[0,'#754213'],[.42,'#e1ac55'],[1,'#fffbc9']]);
 const enamel=gradient(ctx,0,-.08,.015,.08,[[0,'#010a08'],[.58,'#102321'],[1,'#295346']]);
 const disk=(r,fill)=>{ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();};
 for(const [px,py] of pips){
  ctx.save();ctx.translate(px,py);
  disk(.096,rims);
  disk(.083,enamel);
  ctx.translate(-.024,-.028);disk(.015,'#fffad77a');ctx.restore();
 }
 ctx.restore();
}

function draw(ctx,marks,t){
 const {x,y,z,height,travel}=cardDiePose(t);
 const neg=a=>a.map(v=>-v);
 const faces=[[x,y,z],[neg(z),y,x],[z,y,neg(x)],[x,z,neg(y)],[x,neg(z),y],[neg(x),y,neg(z)]];
 const {width:w,height:h}=ctx.canvas;
 const size=w/3.6;
 ctx.resetTransform();ctx.clearRect(0,0,w,h);
 ctx.setTransform(size,0,0,size,w/2+travel*size,h/2);
 // Contact shadow tightens as the die returns to the table.
 ctx.save();ctx.translate(.08,.51);ctx.scale(.93+.22*height,.34+.14*height);
 const shadow=ctx.createRadialGradient(0,0,.05,0,0,1);
 shadow.addColorStop(0,'#000e');shadow.addColorStop(.55,'#0007');shadow.addColorStop(1,'#0000');
 ctx.globalAlpha=1-.96*height;ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
 // Support height varies as a face turns onto an edge or a corner.
 const radius=.1+.4*(Math.abs(x[1])+Math.abs(y[1])+Math.abs(z[1]));
 ctx.translate(0,.64-radius*.9-height*.62);
 const scale=1+height*.18;ctx.scale(scale,scale);
 const order=[0,1,2,3,4,5].filter(i=>faces[i][2][2]>.001).sort((a,b)=>faces[a][2][2]-faces[b][2][2]);
 for(const index of order)face(ctx,faces[index],marks[index]);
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

// The game never waits for a lighting cue. No RNG calls, timers in the
// background, downloads, or changes to the saved campaign.
const TAU=Math.PI*2;
const bursts=[[.17,.29,.10,0],[.81,.27,.12,.43],[.69,.2,.073,.77],[.26,.22,.07,1.14],[.86,.34,.066,1.56]];
export function fireworkPoint(age,index,count,radius){
 const theta=index*TAU/count;
 const speed=radius*(.72+.28*Math.sin(index*31)**2);
 const distance=speed*(1-Math.exp(-3.75*age));
 return [Math.sin(theta)*distance,Math.cos(theta)*distance+.39*radius*age*age];
}
// Only the upper sky/window is painted. Portraits, typography and all
// controls are separate layers and never transformed by this effect.
function skyline(host,won,motionAllowed){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 canvas.className='sky-light';canvas.setAttribute('aria-hidden','true');
 host.prepend(canvas);
 let frame,w,h,unit;
 function resize(){
  const density=Math.min(1.65,devicePixelRatio,1340/Math.max(1,canvas.clientWidth));
  w=canvas.width=Math.round(canvas.clientWidth*density);h=canvas.height=Math.round(canvas.clientHeight*density);
  unit=Math.min(w,2*h);
 }
 resize();
 if(!unit){canvas.remove();return;}
 function shower(time){
  ctx.globalCompositeOperation='lighter';
  for(const [x,y,size,delay] of bursts){
   const t=time-delay,age=t-.4;
   if(t<0||age>1.3)continue;
   const cx=x*w,cy=y*2*h,r=unit*size;
   if(age<0){
    const y0=cy+age*age*1.65*h;
    ctx.fillStyle='#ffcf73cb';ctx.fillRect(cx,y0,1.3,5);
    ctx.fillStyle='#f4993b88';ctx.fillRect(cx,y0+5,1,7);continue;
   }
   if(age<.36){
    const light=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
    light.addColorStop(0,'rgba(255,215,119,'+(.78*(1-age/.36))+')');
    light.addColorStop(1,'#ffb13f00');ctx.fillStyle=light;ctx.fillRect(cx-r,cy-r,r*2,r*2);
   }
   const count=w<680?35:58;
   ctx.lineCap='round';
   for(let i=0;i<count;i++){
    const [ex,ey]=fireworkPoint(age,i,count,r);
    const [sx,sy]=fireworkPoint(Math.max(0,age-.095),i,count,r);
    const k=Math.max(0,1-age/(.76+.51*Math.sin(13*i)**2));
    if(k<=0)continue;
    ctx.globalAlpha=k;ctx.lineWidth=1+unit/1150;
    ctx.strokeStyle=i%4?'#ffe7a4':'#ff9645';
    ctx.beginPath();ctx.moveTo(cx+sx,cy+sy);ctx.lineTo(cx+ex,cy+ey);ctx.stroke();
    if(i%3===0){ctx.fillStyle='#ffdc81';ctx.fillRect(cx+ex-1,cy+ey-1,2.1,2.1);}
   }
   ctx.globalAlpha=1;
  }
 }
 function rain(time){
  ctx.strokeStyle='#c5efff';ctx.lineWidth=1.1;
  ctx.globalAlpha=Math.min(.35,time*.5,Math.max(0,(4-time)*.6));
  ctx.beginPath();
  for(let i=0;i<58;i++){
   const x=(.71+(i*37%100)*.00265)*w,y=((time*(.37+(i%7)*.043)+i*.38196)%1)*h;
   ctx.moveTo(x,y);ctx.lineTo(x-1,y+h*.016);
  }
  ctx.stroke();ctx.globalAlpha=1;
 }
 const start=performance.now();
 let last=-100;
 function stop(){
  cancelAnimationFrame(frame);canvas.remove();
  window.removeEventListener('resize',resize);
  document.removeEventListener('visibilitychange',stop);
  host.closest('dialog')?.removeEventListener('close',stop);
 }
 function tick(now){
  const time=(now-start)/1000;
  if(!host.isConnected||!host.closest('dialog[open]')||!motionAllowed()||time>4){stop();return;}
  if(now-last>29&&unit){
   last=now;ctx.clearRect(0,0,w,h);
   if(won)shower(time);else rain(time);
  }
  frame=requestAnimationFrame(tick);
 }
 window.addEventListener('resize',resize);
 document.addEventListener('visibilitychange',stop);
 host.closest('dialog')?.addEventListener('close',stop,{once:true});
 frame=requestAnimationFrame(tick);
}

export function accentDialog(dialog,animate,motionAllowed){
 if(!motionAllowed())return;
 const hero=dialog.querySelector('.election-scene');
 if(hero)skyline(hero,hero.classList.contains('election-win'),motionAllowed);
 // Scoped selectors prevent shared button styles from changing other scenes.
 for(const selector of ['.turn-menu .pause-art','.sg-steps .sg-icon','.guide-place .guide-name','.ledger .race-meter i','.election-scores svg','.edition-effect-buttons img']){
  const items=dialog.querySelectorAll(selector);
  const bar=selector.includes('meter');
  items.forEach((element,i)=>{
   if(element.closest('[hidden]'))return;
   const stagger=bar?Math.floor(i/2):i;
   animate(element,bar?[{scale:'0 1'},{scale:'1 1'}]:
    [{opacity:.3,translate:'0 5px',scale:'.93'},{opacity:1,translate:'0 -1px',scale:'1.03',offset:.72},{opacity:1,translate:'0 0',scale:'1'}],
    {duration:bar?510:360,delay:55+Math.min(stagger,7)*39});
  });
 }
}

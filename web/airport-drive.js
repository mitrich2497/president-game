// The gesture and motion are strictly visual. Gameplay (or the room) picks
// exactly one result, irrespective of how hard the wheel was spun.
const mod=(a,n)=>((a%n)+n)%n;

// Contact times in each die's own flight, shared by its path and the audio.
export const secondDieDelay=.038;
export const castImpacts=[[.16,.365,.58,.74],[.16,.365,.58,.73]];

export function flightMotion(center,launch,{teeth=25,casts=true}={}){
 const pitch=360/teeth;
 const from=launch?.angle||0;
 const direction=from<0?-1:1;
 // Centre the assigned destination under the fixed aircraft after 2–3 laps.
 const turns=launch?1080-mod(direction*(from+center),360):1080-center;
 const end=from+direction*turns;
 const firstTick=mod(pitch/2-direction*from,pitch)||pitch;
 // Release the dice at peak rotor speed. Keep their 2.95 s flight separate
 // from the initial acceleration so neither the bounces nor the clicks drift.
 const castDelay=800,flight=2950,duration=castDelay+flight;
 const ramp=castDelay/duration,drag=2.45,carried=launch?.speed||0;
 const entry=ramp*(1+carried)*.5,travel=entry+(1-ramp)/drag;
 // Integrate the smooth clutch pickup, then coast under decreasing friction.
 // Sample the very same curve for animation, departure board and sound.
 const progress=t=>t<=ramp?
  ((1+carried)*t-(1-carried)*ramp/Math.PI*Math.sin(Math.PI*t/ramp))/(2*travel):
  1-(1-ramp)/(drag*travel)*Math.pow((1-t)/(1-ramp),drag);
 const impacts=casts?castImpacts.flatMap((contacts,die)=>
  contacts.map(t=>(castDelay+flight*(t+die*secondDieDelay))/duration)
 ).sort((a,b)=>a-b):[];
 return {duration,castDelay,from,end,turns,firstTick,pitch,progress,impacts};
}

export function sectorAt(rotation,sectors){
 const angle=mod(-rotation-sectors[0].start,360)+sectors[0].start;
 return sectors.find(s=>angle<s.end)?.value||sectors[0].value;
}

// Only the plated ring accepts a drag. A tap, a radial pull across the
// aircraft, a second finger, or a cancelled gesture must never spend a turn.
export function bindAirportDrag(wheel,{launch,allowed,reduced}){
 const rotor=wheel.querySelector('.flight-rotor');
 let drag=null;
 const point=e=>{
  const dx=e.clientX-drag.cx,dy=e.clientY-drag.cy;
  return {angle:Math.atan2(dy,dx)*180/Math.PI,r:Math.hypot(dx,dy)/drag.radius};
 };
 function stop(commit){
  if(!drag)return;
  const {id,total,velocity}=drag;
  drag=null;
  wheel.classList.remove('in-hand');
  if(wheel.hasPointerCapture(id))wheel.releasePointerCapture(id);
  if(commit&&Math.abs(total)>=24&&allowed()){
   launch({angle:total,speed:Math.min(.84,Math.abs(velocity))});
  }else if(allowed()){
   rotor.style.transform='';
   if(total&&!reduced()&&rotor.animate)rotor.animate(
    [{transform:'rotate('+total+'deg)'},{transform:'rotate(0deg)'}],
    {duration:200,easing:'ease-out'});
  }
 }
 wheel.addEventListener('pointerdown',e=>{
  if(!e.isPrimary){stop(false);return;}
  if(!allowed()||e.button!==0||drag)return;
  const box=wheel.getBoundingClientRect();
  drag={id:e.pointerId,cx:box.x+box.width*617/1254,cy:box.y+box.height*618/1254,
   radius:box.width*.49,total:0,velocity:0,time:e.timeStamp};
  const {r,angle}=point(e);
  if(r<.34||r>1.03){drag=null;return;}
  drag.angle=angle;
  wheel.setPointerCapture(e.pointerId);
  wheel.classList.add('in-hand');
  e.preventDefault();
 });
 const move=e=>{
  if(drag?.id!==e.pointerId)return;
  const {r,angle}=point(e);
  if(r<.26||!allowed()){stop(false);return;}
  const delta=mod(angle-drag.angle+180,360)-180;
  if(Math.abs(delta)>100){stop(false);return;}
  if(delta)drag.velocity=delta/Math.max(4,e.timeStamp-drag.time);
  drag.angle=angle;drag.time=e.timeStamp;drag.total+=delta;
  if(!reduced())rotor.style.transform='rotate('+drag.total+'deg)';
 };
 wheel.addEventListener('pointermove',move);
 wheel.addEventListener('pointerup',e=>{move(e);if(drag?.id===e.pointerId)stop(true);});
 for(const type of ['pointercancel','lostpointercapture']){
  wheel.addEventListener(type,e=>{if(drag?.id===e.pointerId)stop(false);});
 }
}

// A quick second tap can land on the action that has just replaced the
// launch or confirmation button, particularly when animations are off.
export function airportClickGuard(){
 let press;
 return event=>{
  if(!event.detail)return false; // keyboard and assistive activation
  const {clientX:x,clientY:y,timeStamp:time}=event;
  if(press&&time-press.time>=0&&(time-press.time<300||event.detail>1)&&Math.hypot(x-press.x,y-press.y)<16)return true;
  press=event.target.closest('[data-action="spin"],[data-action="confirmRoute"]')?{x,y,time}:null;
  return false;
 };
}

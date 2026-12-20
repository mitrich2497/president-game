// The spring passes a tooth between each pair of markers. Locate those
// crossings on the same easing curve as the rotor, independent of frame rate.
export function toothTimes({duration,turns,progress,pitch=360/25,firstTick=pitch/2}){
 const times=[];
 if(!Number.isFinite(turns)||!Number.isFinite(firstTick)||!Number.isFinite(pitch)||pitch<=0)return times;
 for(let tooth=0;firstTick+pitch*tooth<turns-1e-6;tooth++){
  const angle=firstTick+pitch*tooth;
  let low=0,high=1;
  for(let i=0;i<16;i++){
   const mid=(low+high)/2;
   if(progress(mid)*turns<angle)low=mid;
   else high=mid;
  }
  times.push((low+high)*duration/2);
 }
 return times;
}

// Two very short impulses: a damped brass pawl and ivory on a padded rim.
// The noise seed is local so this layer cannot affect a game's random draws.
function strike(rate,metal){
 const data=new Float32Array(Math.round(rate*(metal?.045:.115)));
 let seed=metal?8729:1943,grain=0;
 for(let i=0;i<data.length;i++){
  const t=i/rate,x=2*Math.PI*t;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  grain+=((seed/2147483648-1)-grain)*(metal?.6:.26);
  const transient=grain*Math.exp(-t*(metal?620:320));
  const body=metal?
   (.36*Math.sin(1468*x)+.22*Math.sin(2773*x)+.12*Math.sin(4037*x))*Math.exp(-t*142):
   (.56*Math.sin(212*x)+.34*Math.sin(396*x)+.19*Math.sin(857*x))*Math.exp(-t*51);
  data[i]=(body+transient)*Math.min(1,t/.0006,(data.length-i-1)/(.003*rate));
 }
 return data;
}

// Mix into one mono source per spin, with no timers or per-frame audio work.
export function wheelBuffer(ctx,plan){
 const rate=ctx.sampleRate;
 const buffer=ctx.createBuffer(1,Math.ceil(plan.duration*rate/1000),rate);
 const out=buffer.getChannelData(0),tooth=strike(rate,true),ivory=strike(rate,false);
 const mix=(data,ms,gain)=>{
  const start=Math.round(ms*rate/1000);
  for(let i=0;i<data.length&&start+i<out.length;i++)out[start+i]+=gain*data[i];
 };
 toothTimes(plan).forEach((ms,i,times)=>{
  // At speed the spring glances off alternating teeth. Let those quiet
  // strokes fade back in gradually as the rotor slows down.
  const rebound=i%2?Math.max(0,Math.min(1,(ms-times[i-1]-16)/20)):1;
  const level=(.127-.058*ms/plan.duration)*(i%3===0?1:.86)*rebound;
  if(level===0)return;
  mix(tooth,ms,level);
  mix(tooth,ms+5.5,level*.22);
 });
 // The two dice land in alternation. Reduce the level by ~21% per pair.
 plan.impacts?.forEach((time,i)=>mix(ivory,time*plan.duration,.205*.89**i));
 return buffer;
}

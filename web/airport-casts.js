import {diePose,movementPainter} from './card-cube.js';
import {castImpacts,secondDieDelay} from './airport-drive.js';

// Time, radius on the leather, remaining counter-clockwise sweep,
// remaining tumble, height. Each die approaches a different side of
// the rim, then ricochets off the hub and docks beside the aircraft.
const [left,right]=castImpacts;
const flights=[
 [[0,325,454,1090,.96],[left[0],399,406,775,.46],[left[1],250,229,484,.24],
  [left[2],396,94,216,.11],[left[3],247,27,61,.045],[.806,268,12,19,.016],[.94,168,0,0,0]],
 [[0,303,302,967,.89],[right[0],395,277,670,.38],[right[1],246,143,398,.20],
  [right[2],398,58,147,.09],[right[3],244,21,53,.037],[.808,279,9,15,.012],[.95,170,0,0,0]]
];
const point=(radius,degrees)=>{
 const a=degrees*Math.PI/180;
 return [617+Math.sin(a)*radius,618-Math.cos(a)*radius];
};

// Sample absolute time so a slow frame, reduced motion or interrupted spin
// lands at the same place. No draws from the game's random number stream.
export function castFrame(time,index,reverse=false){
 // Mirror the paths for a backwards flick while keeping the left die
 // first on the departure board and in the recorded game state.
 const lane=reverse?1-index:index;
 const track=flights[lane],last=track.length-1;
 const t=Math.max(0,Math.min(time-lane*secondDieDelay,track[last][0]));
 let i=0;
 while(i<last-1&&t>track[i+1][0])i++;
 const [start,r0,angle0,spin0,hop]=track[i];
 const [end,r1,angle1,spin1]=track[i+1];
 const u=(t-start)/(end-start);
 const fraction=i===last-1?1-(1-u)**2:u;
 const radius=r0+(r1-r0)*fraction;
 // With piecewise linear radial travel, angular momentum conservation
 // gives this exact sweep fraction. The die accelerates past the hub.
 const sweep=fraction*r1/radius;
 const angle=(reverse?-1:1)*((lane?128:232)+angle0+(angle1-angle0)*sweep);
 const position=point(radius,angle);
 const spin=spin0+(spin1-spin0)*fraction;
 // Project the release from above the outer bezel. A little downward
 // launch velocity precedes gravity. The shadow stays on the leather.
 const fall=i===0 ? (1-u)*(1+.78*u) : 0;
 const height=i===0 ? hop*fall : 4*hop*u*(1-u);
 // At release the centre clears the top rim while the tumbling corners
 // stay below the header, including the compact landscape layout.
 const lift=i===0 ? (position[1]-66)*fall : 125*height;
 const rock=i===last-1?Math.sin(2*Math.PI*u)*(1-u)*9:0;
 const side=index?1:-1;
 const pose=diePose(14+spin+rock,side*(11+spin*(index ? .63 : .74)-rock),
  side*(8+rock)+spin*(index ? .49 : .38),height);
 return {position,pose,lift,scale:1+.43*fall};
}

export function castPosition(t,index){return castFrame(t,index).position;}

export function createCasts(wheel,dice,reverse=false){
 const size=Math.min(160,Math.max(72,Math.round(wheel.clientWidth*.087*Math.max(1.5,globalThis.devicePixelRatio||1))));
 // Special routes use only the airborne frames. They never roll game dice.
 return (dice||[1,6]).map((value,index)=>{
  const lane=reverse?1-index:index;
  const element=document.createElement('span');
  element.className='flight-cast';
  element.setAttribute('aria-hidden','true');
  element.style.opacity='0';
  const canvas=document.createElement('canvas');
  const paint=movementPainter(canvas,size,value,index?1:-1,true);
  let shadow;
  if(paint){
   shadow=document.createElement('i');
   shadow.style.cssText='position:absolute;inset:0;background:radial-gradient(ellipse closest-side,#000e 5%,#0007 55%,#0000 100%)';
   element.append(shadow,canvas);
  }else element.textContent=value;
  wheel.append(element);
  let settled=false;
  return t=>{
   if(settled)return;
   if(t<=lane*secondDieDelay){element.style.opacity='0';return;}
   if(!dice&&t>=.825){element.remove();settled=true;return;}
   const {position:[x,y],pose,lift,scale}=castFrame(t,index,reverse);
   // Each .flight-cast has a 109-unit edge in the 1254-unit wheel.
   element.style.transform='translate3d('+((x-617)/1.09)+'%,'+((y-618-lift)/1.09)+'%,0) scale('+scale+')';
   const reveal=Math.min(1,(t-lane*secondDieDelay)*26);
   element.style.opacity=String(Math.min(reveal*reveal*(3-2*reveal),dice?1:(.825-t)*10));
   if(shadow){
    const h=pose.height,unit=1.09*scale;
    shadow.style.opacity=String(1-.96*h);
    shadow.style.transform='translate3d('+((5+24*h)/unit)+'%,'+((lift+20+41*h)/unit)+'%,0) scale('+((1.64+.36*h)/scale)+','+((1.46+.28*h)/scale)+')';
    paint(t,pose);
   }
   settled=t>=flights[lane].at(-1)[0]+lane*secondDieDelay;
  };
 });
}

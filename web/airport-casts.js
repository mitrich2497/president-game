import {diePose,movementPainter} from './card-cube.js';

// Time, radius, remaining counter-clockwise sweep, remaining tumble, hop height.
// The two launches lose different amounts of momentum at each contact. Keep
// the centres one half-diagonal away from the rim (503) and raised hub (166)
// until the last little hop docks the pair alongside the aircraft.
const flights=[
 [[0,315,671,1090,.64],[.16,399,460,775,.40],[.365,250,275,484,.24],
  [.58,396,113,216,.11],[.74,247,38,61,.045],[.806,268,18,19,.016],[.94,168,0,0,0]],
 [[0,287,578,967,.56],[.16,395,381,670,.34],[.365,246,199,398,.20],
  [.58,398,78,147,.09],[.73,244,29,53,.037],[.808,279,12,15,.012],[.95,170,0,0,0]]
];
const delay=.038;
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
 const t=Math.max(0,Math.min(time-lane*delay,track[last][0]));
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
 const spin=spin0+(spin1-spin0)*fraction;
 const height=4*hop*u*(1-u)+(i===0 ? .34*(1-u) : 0);
 const rock=i===last-1?Math.sin(2*Math.PI*u)*(1-u)*9:0;
 const side=index?1:-1;
 const pose=diePose(14+spin+rock,side*(11+spin*(index ? .63 : .74)-rock),
  side*(8+rock)+spin*(index ? .49 : .38),height);
 return {position:point(radius,angle),pose};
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
  const canvas=document.createElement('canvas');
  const paint=movementPainter(canvas,size,value,index?1:-1,true);
  if(paint)element.append(canvas);
  else element.textContent=value;
  wheel.append(element);
  let settled=false;
  return t=>{
   if(settled)return;
   if(!dice&&t>=.825){element.remove();settled=true;return;}
   const {position:[x,y],pose}=castFrame(t,index,reverse);
   // Each .flight-cast has a 109-unit edge in the 1254-unit wheel.
   element.style.transform='translate3d('+((x-617)/1.09)+'%,'+((y-618)/1.09)+'%,0)';
   element.style.opacity=Math.max(0,Math.min(1,(t-lane*delay)*18,dice?1:(.825-t)*10));
   paint?.(t,pose);
   settled=t>=flights[lane].at(-1)[0]+lane*delay;
  };
 });
}

import {AIRPORTS,tileName} from './engine.js';
import {point,piecePlacement,GATES,EXIT_GATES} from './view.js';
import {visualMotionAllowed} from './visual-director.js';

// All presentation paths are derived from the same numbered route as the rules.
export function journeyStops(transition,before,after){
 let previous=transition.from;
 const stops=[{...point(previous,transition.player,before),position:previous}];
 for(const position of transition.path){
  if(AIRPORTS.includes(position))stops.push({...GATES[position],position:null,gate:position,direction:'in'});
  else if(AIRPORTS.includes(previous)&&EXIT_GATES[position])stops.push({...GATES[EXIT_GATES[position]],position:null,gate:EXIT_GATES[position],direction:'out'});
  stops.push({...point(position,transition.player,after),position});previous=position;
 }
 return stops;
}
const journeyAnimations=new Set();
const translate=(p,scale)=>`translate(${p.x}px,${p.y}px) scale(${scale})`;

// Move the other counters inside their cell while the traveller is airborne.
// This also handles different gates leading to the same airport circle.
export function neighborMoves(player,before,after){
 const moves=[];
 for(const {id,position} of before.players){
  if(id===player||after.players[id]?.position!==position)continue;
  const from=piecePlacement(position,id,before),to=piecePlacement(position,id,after);
  if(from.x!==to.x||from.y!==to.y||from.size!==to.size)
   moves.push({id,from,to,leaving:from.count>to.count});
 }
 return moves;
}
function makeRoom({id,from,to,leaving},reduced){
 const pawn=document.querySelector('#pawn-'+id);
 if(!pawn)return;
 const transform=translate(to,to.size/from.size);
 pawn.style.transform=transform;
 if(reduced||document.hidden||typeof pawn.animate!=='function')return;
 const slide=pawn.animate([{transform:translate(from,1)},{transform}],{
  duration:105,delay:leaving?20:0,fill:'backwards',easing:'cubic-bezier(.2,.65,.3,1)'
 });
 journeyAnimations.add(slide);
 const done=()=>journeyAnimations.delete(slide);
 slide.finished.then(done,done);
}
function journeyRibbon(token,stops){
 if(!visualMotionAllowed())return null;
 const board=token.closest('.board-svg');if(!board)return null;
 const ribbon=document.createElementNS('http://www.w3.org/2000/svg','g');ribbon.setAttribute('class','journey-ribbon');ribbon.setAttribute('aria-hidden','true');ribbon.setAttribute('pointer-events','none');
 ribbon.innerHTML='<path class="route-haze"/><path class="route-thread"/><path class="route-light"/><g class="route-waypoints"/><circle class="route-origin" cx="'+stops[0].x+'" cy="'+stops[0].y+'" r="3"/>';
 board.insertBefore(ribbon,board.querySelector('.pawn'));
 return {step(index){const d=stops.slice(Math.max(0,index-7),index+1).map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');ribbon.querySelectorAll('path').forEach(p=>p.setAttribute('d',d));
  const recent=stops.slice(Math.max(1,index-6),index);
  ribbon.querySelector('.route-waypoints').innerHTML=recent.map((p,i)=>p.gate||AIRPORTS.includes(p.position)?'':'<circle cx="'+p.x+'" cy="'+p.y+'" r="'+(4-(recent.length-i)*.32)+'" fill="#fff1ba" stroke="#926527" stroke-width="1"/>').join('');},remove(){ribbon.remove();}};
}
export function settleAnimations(){for(const animation of journeyAnimations){try{animation.finish();}catch{animation.cancel();}}}
export async function animateJourney(transition,{before,after,onStep=()=>{}}={}){
 const token=document.querySelector('#pawn-'+transition.player);if(!token)return;
 const stops=journeyStops(transition,before,after),reduced=!visualMotionAllowed();
 // Enlarge a chip leaving a group while it travels, then settle into the
 // destination's spacing before the scene swaps to the next game state.
 const diameter=Number(token.dataset.diameter)||56;
 const target=piecePlacement(stops.at(-1).position,transition.player,after);
 const cruising=56/diameter;
 const neighbors=neighborMoves(transition.player,before,after);
 const ribbon=journeyRibbon(token,stops);
 const status=document.querySelector('#movement-status');
 let runway;
 token.parentNode.append(token);
 token.classList.add('travelling');
 try{
  for(let i=1;i<stops.length;i++){
   const from=stops[i-1],to=stops[i];
   const start=i===1?1:cruising,end=i===stops.length-1?target.size/diameter:cruising;
   const landing=translate(to,end);
   for(const move of neighbors)if(i===(move.leaving?1:stops.length-1))makeRoom(move,reduced);
   if(from.gate || to.gate){
    runway?.removeAttribute('data-lit');
    runway=null;
    if(to.gate && !reduced && !document.hidden){
     runway=token.closest('.board-svg')?.querySelector(`[data-gate="${to.gate}"] .route-${to.direction}`);
     runway?.setAttribute('data-lit','');
    }
   }
   if(!reduced&&!document.hidden&&typeof token.animate==='function'){
    const hop={x:(from.x+to.x)/2,y:(from.y+to.y)/2-10};
    const animation=token.animate([{transform:translate(from,start)},{transform:translate(hop,Math.max(cruising,(start+end)/2)*1.08),offset:.48},{transform:landing}],{duration:Math.min(200,125+Math.hypot(to.x-from.x,to.y-from.y)*.2),easing:'cubic-bezier(.2,.65,.3,1)',fill:'forwards'});
    journeyAnimations.add(animation);try{await animation.finished;}catch{}finally{token.style.transform=landing;journeyAnimations.delete(animation);animation.cancel();}
   }else token.style.transform=landing;
   ribbon?.step(i);
   if(to.position!==null){
    onStep(to.position);
    const viewport=document.querySelector('.board-window.zoomed');if(viewport&&!document.hidden){const b=token.getBoundingClientRect(),v=viewport.getBoundingClientRect();if(b.left<v.left+28||b.right>v.right-28||b.top<v.top+28||b.bottom>v.bottom-28)viewport.scrollTo({left:viewport.scrollLeft+b.x+b.width/2-v.x-v.width/2,top:viewport.scrollTop+b.y+b.height/2-v.y-v.height/2,behavior:reduced?'instant':'smooth'});}
    document.querySelectorAll('.journey-step').forEach(el=>el.classList.remove('journey-step'));
    document.querySelector(`[data-tile="${to.position}"]`)?.classList.add('journey-step');
    if(status)status.textContent=tileName(to.position)+' · '+String(to.position).padStart(2,'0');
   }
  }
 }finally{runway?.removeAttribute('data-lit');ribbon?.remove();token.classList.remove('travelling');document.querySelectorAll('.journey-step').forEach(el=>el.classList.remove('journey-step'));
  const viewport=document.querySelector('.board-window.zoomed');if(viewport&&!document.hidden){const b=token.getBoundingClientRect(),v=viewport.getBoundingClientRect();if(b.left<v.left||b.right>v.right||b.top<v.top||b.bottom>v.bottom)viewport.scrollTo({left:viewport.scrollLeft+b.x+b.width/2-v.x-v.width/2,top:viewport.scrollTop+b.y+b.height/2-v.y-v.height/2,behavior:'instant'});}
 }
}
export function celebrateArrival(position,at,development=false){
 const tile=document.querySelector(`[data-tile="${position}"]`);tile?.classList.add(development?'city-developed':'city-arrived');
 const board=document.querySelector('.board-svg');if(!board)return;
 const burst=document.createElementNS('http://www.w3.org/2000/svg','g');burst.setAttribute('class','arrival-burst');burst.setAttribute('transform',`translate(${at.x} ${at.y})`);burst.setAttribute('pointer-events','none');
 burst.innerHTML='<circle r="24" fill="none" stroke="#ffe4a3" stroke-width="1.6"/><circle r="34" fill="none" stroke="#83d5bd" stroke-width=".8"/>'+(development?Array.from({length:8},(_,i)=>`<path d="M0-30v-8" transform="rotate(${i*45})" stroke="#f3d594" stroke-width="2"/>`).join(''):'');
 board.append(burst);setTimeout(()=>{burst.remove();tile?.classList.remove('city-developed','city-arrived');},1400);
}

import {playVisual,visualMotionAllowed} from './visual-director.js';

// A reveal is keyed to a real arrival, not a rerender, preview click or resize.
// Never gate a game action on animation completion.
export function createArrivalDirector(root,{play=playVisual,allowed=visualMotionAllowed}={}){
 let previous=null;
 return {rendered(screen,{busy=false}={}){
  if(screen!=='game'){previous=null;return;}
  if(busy)return;
  const panel=root.querySelector('.focus-turn>[data-arrival-key],.order[data-arrival-key]');
  if(!panel){previous=null;return;}
  const key=panel.dataset.arrivalKey,changed=key!==previous;previous=key;
  if(!changed||!allowed())return;
  if(panel.classList.contains('maneuver-panel')){
   play(panel.querySelector('.maneuver-dice-faces'),[
    {opacity:.25,translate:'0 -8px'},{opacity:1,translate:'0 2px',offset:.72},{translate:'0 0'}
   ],{duration:330});
   // The solid leg leads into the optional extension. The route has no
   // pointer events, so the player can choose either destination immediately.
   for(const [i,tone] of ['gold','teal'].entries()){
    const layer=root.querySelector('.maneuver-route-'+tone+':not(.maneuver-destination)');
    const line=layer?.querySelector('.maneuver-route-line');
    play(layer,[{opacity:0},{opacity:1}],{duration:360,delay:260*i});
    if(i===0&&line?.getTotalLength){
     const length=line.getTotalLength();
     play(line,[{strokeDasharray:length+' '+length,strokeDashoffset:length},{strokeDasharray:length+' '+length,strokeDashoffset:0}],{duration:460});
    }else play(line,[{strokeDashoffset:69},{strokeDashoffset:0}],{duration:530,delay:230});
    play(root.querySelector('.maneuver-destination.maneuver-route-'+tone),[{opacity:0},{opacity:1}],{duration:290,delay:200+235*i});
    play(panel.querySelector(i?'.maneuver-double':'.maneuver-normal'),[{opacity:.4,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:410,delay:120*i});
   }
   return;
  }
  if(panel.classList.contains('court-choice')){
   play(panel.querySelector('.court-choice-scene img'),[{opacity:.58},{opacity:1}],{duration:450});
   play(panel.querySelector('.court-choice-progress'),[{opacity:.25,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:380});
   return;
  }
  if(panel.classList.contains('city-offer')){
   play(panel.querySelector('.offer-place'),[{opacity:.3,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:470});
   for(const [i,town] of [...panel.querySelectorAll('.offer-town img')].entries())
    play(town,[{opacity:.3,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:380,delay:85*i});
   play(panel.querySelector('.offer-contract'),[{opacity:.64,translate:'0 9px'},{opacity:1,translate:'0 0'}],{duration:520});
   return;
  }
  const card=panel.querySelector('.brief'),deck=panel.dataset.arrivalKind!=='city';
  const mobile=globalThis.matchMedia?.('(max-aspect-ratio:1/1)').matches;
  play(card,deck?[{opacity:0,transform:'perspective(1100px) rotateY(-16deg) translateY(14px)',filter:'brightness(.65)'},{opacity:1,transform:'perspective(1100px) rotateY(0deg) translateY(0)',filter:'brightness(1)'}]:[{opacity:0,transform:`translate(${mobile?'0, 18px':'18px, 0'}) scale(.975)`},{opacity:1,transform:'translate(0, 0) scale(1)'}],{duration:deck?720:780});
  play(panel.querySelector('.arrival-light'),[{opacity:0,transform:'translateX(-110%)'},{opacity:.55,offset:.35},{opacity:0,transform:'translateX(110%)'}],{duration:780,delay:90});
  const tile=root.querySelector(`[data-tile="${panel.dataset.arrivalPosition}"] .tile-hit`);
  play(tile,[{fill:'#ffe1a7',fillOpacity:.24,stroke:'#fff1c2',strokeWidth:4},{fill:'transparent',fillOpacity:0,stroke:'#f4d691',strokeWidth:2}],{duration:700});
 }};
}

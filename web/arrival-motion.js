import {playVisual,visualMotionAllowed} from './visual-director.js';

// Only non-interactive details move. Do not translate the large buttons,
// their focus outlines or the live balances while the player is choosing.
function markStop(badge,play,delay){
 play(badge,[
  {opacity:.5,scale:'1.24',rotate:'-6deg'},
  {opacity:1,scale:'.95',rotate:'0deg',offset:.65},
  {opacity:1,scale:'1',rotate:'0deg'}
 ],{duration:285,delay,easing:'cubic-bezier(.36,.1,.24,1)'});
}

function showTicket(ticket,play){
 const receipt=ticket.querySelector('.rail-receipt');
 play(ticket.querySelector('.rail-hero strong'),[
  {opacity:.54,translate:'0 4px'},{opacity:1,translate:'0 0'}
 ],{duration:290});
 if(!receipt)return;
 play(receipt.querySelector('.rail-paper'),[
  {opacity:.64,translate:'-3% 3px',rotate:'-.65deg'},{opacity:1,translate:'0 0',rotate:'0deg'}
 ],{duration:320});
 const [from,to]=receipt.querySelectorAll('.rail-stop b');
 markStop(from,play,80);
 play(receipt.querySelector('.rail-line>svg:first-child'),[
  {clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}
 ],{duration:490,delay:170});
 play(receipt.querySelector('.rail-train'),[
  {opacity:0,translate:'-37% 0'},
  {opacity:1,translate:'-18% 0',offset:.31},
  {opacity:1,translate:'2% 0',offset:.78},
  {opacity:1,translate:'0 0'}
 ],{duration:650,delay:130,easing:'ease-out'});
 play(receipt.querySelector('.rail-smoke'),[
  {opacity:.1,translate:'4px 2px'},{opacity:.9,offset:.4},
  {opacity:.4,translate:'-5px -2px',offset:.68},{opacity:.72,translate:'0 0'}
 ],{duration:720,delay:210});
 markStop(to,play,515);
 play(receipt.querySelector('.rail-credit svg'),[
  {rotate:'-14deg',scale:'.82'},{rotate:'5deg',scale:'1.09',offset:.55},{rotate:'0deg',scale:'1'}
 ],{duration:310,delay:575});
}

function openConsultation(panel,play){
 play(panel.querySelector('.cs-gavel'),[
  {rotate:'12deg',translate:'0 -5%',transformOrigin:'82% 68%'},
  {rotate:'-2deg',translate:'0 0',offset:.61},
  {rotate:'2deg',offset:.81},{rotate:'0deg',translate:'0 0',transformOrigin:'82% 68%'}
 ],{duration:360,delay:80,easing:'ease-in-out'});
 panel.querySelectorAll('.cs-backs img').forEach((img,i)=>{
  play(img,[
   {translate:i?'-8% 0':'15% 0',rotate:i?'-13deg':'13deg',opacity:.68},
   {translate:'0 0',rotate:'0deg',opacity:1}
  ],{duration:370,delay:190});
 });
 play(panel.querySelector('.cs-alert svg'),[
  {rotate:'0deg'},{rotate:'-14deg'},{rotate:'12deg'},{rotate:'-5deg'},{rotate:'0deg'}
 ],{duration:465,delay:330,easing:'ease-in-out'});
}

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
  const ticket=panel.querySelector('.rail-pass');
  if(ticket){showTicket(ticket,play);return;}
  const audience=panel.querySelector('.audience');
  if(audience){
   play(audience.querySelector('.aud-signet'),[{scale:'.12 1'},{scale:'1 1'}],{duration:470});
   audience.querySelectorAll('.aud-rounds b').forEach((node,i)=>markStop(node,play,90+i*185));
   play(audience.querySelector('.aud-body p strong'),[{opacity:.56},{opacity:1}],{duration:385,delay:295});
   return;
  }
  const counsel=panel.querySelector('.counsel');
  if(counsel){openConsultation(counsel,play);return;}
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
    const option=panel.querySelector(i?'.maneuver-double':'.maneuver-normal');
    play(option?.querySelector('.maneuver-card-art'),[{opacity:.4,scale:'1.045'},{opacity:1,scale:'1'}],{duration:410,delay:120*i});
    play(option?.querySelector('.maneuver-card-arrow'),[{opacity:.5,translate:'-5px 0'},{opacity:1,translate:'0 0'}],{duration:305,delay:120*i+65});
   }
   return;
  }
  if(panel.classList.contains('court-choice')){
   play(panel.querySelector('.court-choice-scene img'),[{opacity:.58},{opacity:1}],{duration:450});
   play(panel.querySelector('.court-choice-progress'),[{opacity:.25,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:380});
   return;
  }
  if(panel.querySelector('.city-offer')){
   play(panel.querySelector('.offer-identity'),[{opacity:.48,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:390});
   play(panel.querySelector('.offer-contract'),[{opacity:.64,translate:'0 9px'},{opacity:1,translate:'0 0'}],{duration:520});
   return;
  }
  const plans=panel.querySelector('.city-plans');
  if(plans){
   play(plans.querySelector('.cp-scene'),[{opacity:.44},{opacity:1}],{duration:380});
   plans.querySelectorAll('.cp-project,.cp-result').forEach((item,index)=>{
    play(item,[{opacity:.55},{opacity:1}],{duration:280,delay:55*index});
    play(item.querySelector('img'),[{scale:'.88'},{scale:'1.035',offset:.75},{scale:'1'}],{duration:380,delay:50*index});
   });
   return;
  }
  // The card itself contains controls. Move only the printed title;
  // the backing, its hit area and the action row are already in place.
  const title=panel.querySelector('.brief .picture .place-name');
  play(title,[{opacity:.55,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:380});
  play(panel.querySelector('.brief .picture .credit'),[{opacity:.44},{opacity:1}],{duration:290});
  play(panel.querySelector('.arrival-light'),[{opacity:0,transform:'translateX(-110%)'},{opacity:.55,offset:.35},{opacity:0,transform:'translateX(110%)'}],{duration:780,delay:90});
  const tile=root.querySelector(`[data-tile="${panel.dataset.arrivalPosition}"] .tile-hit`);
  play(tile,[{fill:'#ffe1a7',fillOpacity:.24,stroke:'#fff1c2',strokeWidth:4},{fill:'transparent',fillOpacity:0,stroke:'#f4d691',strokeWidth:2}],{duration:700});
 }};
}

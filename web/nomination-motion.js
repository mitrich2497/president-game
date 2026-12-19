import {playVisual,visualMotionAllowed} from './visual-director.js';

// The selected candidate is already committed to the DOM when the paper lifts.
// Only inert, disposable layers move. A second choice never waits on the first.
const ease='cubic-bezier(.25,.68,.22,1)';
function ornament(parent,kind){
 const layer=document.createElement('span');
 layer.className=kind;
 layer.setAttribute('aria-hidden','true');
 parent.append(layer);
 return layer;
}
function gild(button,delay=0){
 if(!button||!button.getClientRects().length)return;
 const window=ornament(button,'nom-glint');
 const light=ornament(window,'nom-light');
 playVisual(light,[{transform:'translateX(-112%) skewX(-24deg)'},{transform:'translateX(112%) skewX(-24deg)'}],
  {duration:640,easing:'ease-in-out',delay},()=>window.remove());
}
function turnPaper(target,previous,direction,delay=0){
 if(!target||!target.getClientRects().length)return;
 const mask=ornament(target,'nom-turn');
 const surface=ornament(mask,'nom-surface');
 const fold=ornament(mask,'nom-fold');
 // A window onto the outgoing print keeps the old sheet still as the
 // curved paper edge crosses it. No duplicate controls or event targets.
 if(previous){
  surface.append(previous);
  surface.inert=true;
 }
 // A left swipe advances the list, but the outgoing page edge follows
 // the finger to the left. The previous page opens in the opposite direction.
 const leftward=direction>0;
 const frames=[0,.16,.48,.8,1];
 const duration=previous?410:480;
 const options={duration,delay,easing:'cubic-bezier(.32,.08,.19,1)'};
 const crop=frames.map((t,i)=>{
  const lean=[0,5,8,4,0][i],top=100*t+lean,bottom=100*t-lean;
  return {offset:t,clipPath:leftward?
   `polygon(0 0,${100-top}% 0,${100-bottom}% 100%,0 100%)`:
   `polygon(${top}% 0,100% 0,100% 100%,${bottom}% 100%)`};
 });
 playVisual(surface,crop,options);
 const roll=frames.map((t,i)=>{
  const side=leftward?-1:1;
  const x=side*(t-.5)*100;
  const shear=side*[0,-.10,-.16,-.08,0][i];
  return {offset:t,opacity:[0,.95,1,.75,0][i],transform:`translateX(${x}%) matrix(1,0,${shear*target.clientWidth/target.clientHeight},1,0,0) scaleX(${side*[.12,.8,1,.65,.1][i]})`};
 });
 playVisual(fold,roll,options,()=>mask.remove());
}
function ink(scene,delay){
 const mark=scene.querySelector('.nom-box svg');
 if(!mark?.getClientRects().length)return;
 playVisual(mark,[
  {clipPath:'polygon(0 0,0 0,0 100%,0 100%)'},
  {clipPath:'polygon(0 0,10% 0,42% 100%,0 100%)',offset:.36},
  {clipPath:'polygon(0 0,100% 0,100% 100%,0 100%)'}
 ],{duration:245,delay,easing:'ease-in-out'});
}
export function showNomination(before,scene,direction){
 const portrait=matchMedia('(orientation:portrait)').matches;
 const sheet=portrait&&scene.classList.contains('sheet');
 const wasSheet=portrait&&before?.classList.contains('sheet');
 const pageChanged=!!before&&sheet!==wasSheet;
 const differentHero=scene.dataset.previewPersona!==before?.dataset.previewPersona;
 const faction=scene.dataset.faction!==before?.dataset.faction;
 const changedSeat=scene.dataset.seat!==before?.dataset.seat;
 const cta=scene.querySelector('.nom-final');
 const confirmed=before?.querySelector('.nom-final')?.dataset.action==='chooseHero'&&cta.dataset.action==='startGame'&&!differentHero;
 const selected='.nom-roll [aria-pressed=true]';
 if(!document.querySelector('dialog[open]')){
  let focus;
  if(pageChanged)focus=sheet?'.nom-list':selected;
  else if(confirmed)focus='.nom-final';
  else if(direction&&sheet)focus=direction>0?'.nom-next':'.nom-prev';
  else if(direction&&!faction)focus=selected;
  if(focus)scene.querySelector(focus)?.focus({preventScroll:true});
 }
 if(!visualMotionAllowed())return;
 const ballot=scene.querySelector('.nom-paper'),flyer=scene.querySelector('.nom-sheet');
 const index=(root,selector)=>[...root.querySelectorAll(selector)].findIndex(b=>b.getAttribute('aria-pressed')==='true');
 const ordered=faction?'.nom-tabs button':'.nom-roll button';
 const way=direction||(before&&index(scene,ordered)<index(before,ordered)?-1:1);
 // Keep all values readable while the printed sequence catches the light.
 if((!before||differentHero||pageChanged)&&(!portrait||sheet)){
  const print=flyer.querySelector('.nom-front candidate-flyer')?.shadowRoot;
  const delay=before?290:350;
  print?.querySelectorAll('.graphic .step').forEach((piece,i)=>{
   playVisual(piece,[{opacity:.64,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],
    {duration:320,delay:delay+i*82,easing:ease});
  });
  const enamel=print?.querySelector('.mark');
  if(enamel)gild(enamel,delay);
 }
 if(!before){
  playVisual(scene.querySelector('.nom-title'),[{opacity:0,translate:'0 -8px'},{opacity:1,translate:'0 0'}],{duration:425,easing:ease});
 }
 if(!before||faction||changedSeat||pageChanged){
  if(!sheet)turnPaper(ballot,null,pageChanged?-1:way);
  if(!portrait||sheet)turnPaper(flyer,before&&(!portrait||wasSheet)?before.querySelector('.nom-front candidate-flyer'):null,way,!portrait?65:0);
  const title=scene.querySelector(portrait?'.nom-factions strong':'.nom-tabs [aria-pressed=true]');
  if(faction&&title)playVisual(title,[{opacity:.42},{opacity:1}],{duration:285});
  ink(scene,245);
  gild(portrait&&!sheet?scene.querySelector('.nom-read'):cta,155);
 }else if(differentHero){
  if(portrait&&!sheet)turnPaper(ballot,null,way);
  else turnPaper(flyer,before.querySelector('.nom-front candidate-flyer'),way);
  ink(scene,0);
 }else if(confirmed){
  ink(scene,0);
  gild(cta);
  playVisual(cta,[{scale:'.975'},{scale:'1.006',offset:.61},{scale:'1'}],{duration:310});
 }
}

export function installNominationInput(app,dialog){
 const getScene=()=>!dialog.open&&app.querySelector('.nomination');
 const step=(scene,delta)=>scene.querySelector(delta<0?'.nom-prev':'.nom-next')?.click();
 document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.altKey)return;
  const scene=getScene();
  if(!scene)return;
  if(event.key==='Escape'&&scene.classList.contains('sheet')&&matchMedia('(orientation:portrait)').matches){
   event.preventDefault();scene.querySelector('.nom-list').click();
  }
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
   event.preventDefault();step(scene,event.key==='ArrowRight'?1:-1);
  }
 });
 let start;
 app.addEventListener('touchstart',event=>{
  const sheet=event.target.closest('.nom-sheet,.nom-paper');
  start=sheet&&event.touches.length===1?{sheet,touch:event.touches[0]}:null;
 },{passive:true});
 app.addEventListener('touchcancel',()=>{start=null;},{passive:true});
 app.addEventListener('touchend',event=>{
  if(!start)return;
  const {sheet,touch}=start;start=null;
  const scene=getScene(),end=event.changedTouches[0];
  if(!scene||!scene.contains(sheet)||!end||end.identifier!==touch.identifier)return;
  const dx=end.clientX-touch.clientX,dy=end.clientY-touch.clientY;
  if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.5){
   event.preventDefault();
   step(scene,dx<0?1:-1);
  }
 },{passive:false});
}

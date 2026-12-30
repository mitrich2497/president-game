import {accentDialog} from './illumination.js';
import {getVotes,viewerId,voteTarget} from './engine.js';

// Presentation is observational: it never changes the campaign or consumes dice.
const visualAnimations=new Map(),visualEphemera=new Set();
const visualEase='cubic-bezier(.22,.72,.2,1)';
export function visualMotionAllowed(){return !globalThis.document?.hidden&&!globalThis.document?.body?.classList.contains('reduce-motion')&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;}
export function playVisual(element,frames,options={},cleanup=()=>{}){
 if(!element||!visualMotionAllowed()||typeof element.animate!=='function'){cleanup();return null;}
 let animation;
 try{animation=element.animate(frames,{duration:460,easing:visualEase,fill:'backwards',...options});}catch{cleanup();return null;}
 let complete=false;
 const finish=()=>{if(complete)return;complete=true;visualAnimations.delete(animation);animation.cancel();cleanup();};
 visualAnimations.set(animation,{element,finish});animation.finished.then(finish,finish);
 return animation;
}
export function clearVisualEffects(){
 for(const [animation,entry] of [...visualAnimations]){animation.cancel();entry.finish();}
 for(const element of visualEphemera)element.remove();visualEphemera.clear();
 globalThis.document?.querySelector('#effects-layer')?.replaceChildren();
}
function visualPrune(){for(const [animation,entry] of [...visualAnimations])if(!entry.element.isConnected){animation.cancel();entry.finish();}}
function visualReveal(root,selector,stagger=45){
 const interactive='button,a[href],input,select,[role="button"],[data-action]';
 [...root.querySelectorAll(selector)].forEach((element,i)=>{
  const fixed=element.matches(interactive)||element.querySelector(interactive);
  const duration=fixed?235:420;
  const frames=fixed?[{opacity:.55},{opacity:1}]:[{opacity:.15,translate:'0 9px'},{opacity:1,translate:'0 0'}];
  playVisual(element,frames,{duration,delay:Math.min(i,6)*stagger});
 });
}
export function presentationPlan(before,after){
 if(!before||before.screen!==after.screen)return ['screen'];
 if(after.screen==='setup')return ['hero','faction','roster'].filter(key=>before[key]!==after[key]);
 if(after.screen==='game')return ['location','decision','forecast'].filter(key=>before[key]!==after[key]);
 return [];
}
// The play area is rebuilt for ordinary network and sound updates as well.
// Animate only genuine changes, leaving the hit targets in place.
function revealTurnPanel(root,previous,current){
 const hero=root.querySelector('.rp-hero');
 if(!hero||!visualMotionAllowed())return;
 const changingSum=current.forecast&&previous?.forecast;
 if(previous?.location===current.location&&previous.forecast===current.forecast)return;
 const direction=changingSum?Math.sign(current.forecast-previous.forecast):current.forecast?1:-1;
 const slide=direction*(changingSum?10:17);
 playVisual(hero.querySelector('.rp-art'),[
  {opacity:.55,transform:`scale(1.075) translateX(${direction*2}%)`},
  {opacity:1,transform:'scale(1) translateX(0)'}
 ],{duration:changingSum?270:560});
 for(const node of hero.querySelectorAll('.rp-address,.rp-detail,.rp-origin')){
  playVisual(node,[{opacity:.15,transform:`translateX(${slide}px)`},{opacity:1,transform:'translateX(0)'}],
    {duration:changingSum?205:340,delay:node.matches('.rp-detail')?45:0});
 }
 if(current.forecast){
  if(!changingSum){
   root.querySelectorAll('.rp-options button i').forEach((bar,i)=>{
    playVisual(bar,[{transform:'scaleY(0)'},{transform:'scaleY(1)'}],{duration:310,delay:50+Math.abs(i-5)*22});
   });
  }
  playVisual(root.querySelector('.rp-options [aria-pressed=true] span'),
    [{transform:'scale(.87)'},{transform:'scale(1.08)',offset:.55},{transform:'scale(1)'}],{duration:240});
 }else{
  root.querySelectorAll('.rp-goal>i>i').forEach((fill,i)=>{
   playVisual(fill,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:510,delay:80+i*60});
  });
  playVisual(hero.querySelector('.rp-crest'),[{opacity:0,transform:'scale(.79)'},{opacity:1,transform:'scale(1)'}],{duration:400,delay:75});
 }
 if(!changingSum){
  const light=document.createElement('span');
  light.className='rp-sheen';light.setAttribute('aria-hidden','true');hero.append(light);
  visualTransient(light,[{transform:'translateX(-75%)'},{transform:'translateX(75%)'}],{duration:800,easing:'ease-in-out'});
 }
}

export function createVisualDirector(root){
 let previous=null;
 return {rendered(screen,{skipEntrance=false}={}){
  visualPrune();
  const value=selector=>root.querySelector(selector)?.textContent||'';
  const selection=root.querySelector('.character-selection');
  const current={screen,hero:selection?.dataset.previewPersona||'',faction:selection?.dataset.faction||'',roster:value('.selection-players')+value('.selection-footer'),location:value('.rp-name,.place-name,.picture h1,.swap-cover h1'),decision:value('.turn-copy'),
   forecast:Number(root.querySelector('.rp-options [aria-pressed=true]')?.dataset.sum)||0};
  const prior=previous,changes=presentationPlan(prior,current);previous=current;
  if(changes.includes('screen')){
   clearVisualEffects();
   const selectors={menu:'.palace-brand,.palace-save,.palace-invitation,.palace-navigation,.palace-menu-footer',setup:'.selection-header,.selection-factions,.selection-character,.selection-dossier,.selection-footer',game:'.mast,.score,.board-window,.order'};
   if(!skipEntrance)visualReveal(root,selectors[screen]);
  }else{
   if(changes.includes('hero'))visualReveal(root,'.selection-portrait,.selection-dossier',65);
   if(changes.includes('faction'))visualReveal(root,'.selection-thumbnails>button',60);
   if(changes.includes('roster'))visualReveal(root,'.selection-players,.selection-footer',0);
   if(changes.includes('location')&&!root.querySelector('.order[data-arrival-key]'))visualReveal(root,'.standard .picture',30);
   if(changes.includes('decision')&&!root.querySelector('.order[data-arrival-key],.rp-panel'))visualReveal(root,'.standard .turn-copy,.standard .turn-actions>button',45);
  }
  if(screen==='game'&&!skipEntrance)revealTurnPanel(root,prior,current);
 }};
}

const visualDialogVersions=new WeakMap();
export function revealVisualDialog(dialog){
 visualDialogVersions.set(dialog,(visualDialogVersions.get(dialog)||0)+1);
 delete dialog.dataset.vfxClosing;
 for(const [animation,entry] of [...visualAnimations])if(entry.element===dialog||dialog.contains(entry.element)||!entry.element.isConnected){animation.cancel();entry.finish();}
 accentDialog(dialog,playVisual,visualMotionAllowed);
 // Register large decisions at their final hit coordinates from frame one.
 // The inner ornaments and score markers have their own entrance.
 if(dialog.querySelector('.swan-scene,.election-scene,.decision-sheet,.court-offer-dialog')){
  playVisual(dialog,[{opacity:.62},{opacity:1}],{duration:215});
  return;
 }
 // Keep the city panorama off a full-screen scaling surface on mobile GPUs.
 if(dialog.querySelector('.city-dialog')&&globalThis.matchMedia?.('(pointer:coarse), (max-width:900px)').matches){
  visualReveal(dialog,'.city-dialog .primary',30);
  return;
 }
 playVisual(dialog,[{opacity:.58},{opacity:1}],{duration:230});
 visualReveal(dialog,'.modal-top,.city-model-hero,.district-landscape,.law-card,.special-detail,.faction-library>section',30);
 if(dialog.querySelector('.victory-dialog')){
  const crown=dialog.querySelector('.victory');
  visualSparks(crown,18,true);
 }
}
export function dismissVisualDialog(dialog){
 if(!dialog.open||dialog.dataset.vfxClosing)return;
 if(dialog.querySelector('.city-dialog')&&globalThis.matchMedia?.('(pointer:coarse), (max-width:900px)').matches){dialog.close();return;}
 const version=visualDialogVersions.get(dialog);
 dialog.dataset.vfxClosing='true';
 playVisual(dialog,[{opacity:1},{opacity:0}],{duration:135,fill:'forwards'},()=>{
  if(visualDialogVersions.get(dialog)===version){delete dialog.dataset.vfxClosing;dialog.close();}
 });
}

function visualTransient(element,frames,options){
 visualEphemera.add(element);
 playVisual(element,frames,options,()=>{element.remove();visualEphemera.delete(element);});
}
function visualSparks(anchor,count=9,ceremony=false){
 if(!anchor||!visualMotionAllowed())return;
 const host=anchor.closest('dialog')?.querySelector('.modal-body')||document.querySelector('#effects-layer');if(!host)return;
 const box=anchor.getBoundingClientRect(),base=host.getBoundingClientRect();
 const x=box.left+box.width/2-base.left+host.scrollLeft,y=box.top+box.height/2-base.top+host.scrollTop;
 for(let i=0;i<count;i++){
  const star=document.createElement('i');star.className='vfx-mote';star.setAttribute('aria-hidden','true');
  star.style.left=x+'px';star.style.top=y+'px';star.style.background=i%3===0?'#a5e5cc':'#f5d997';
  const angle=i/count*Math.PI*2,reach=(ceremony?85:34)+(i%3)*11,dx=Math.cos(angle)*reach,dy=Math.sin(angle)*reach;
  host.append(star);
  visualTransient(star,[{opacity:0,transform:'translate(0,0) scale(.4)'},{opacity:.9,offset:.2},{opacity:0,transform:`translate(${dx}px,${dy}px) scale(.1)`}],{duration:ceremony?1550:850,delay:i*15});
 }
}
export function resourceDeltas(before,after){
 return after.players.map(p=>({id:p.id,name:p.name,cash:p.cash-before.players[p.id].cash,votes:getVotes(after,p.id)-getVotes(before,p.id)})).filter(p=>p.cash||p.votes);
}
export function showResourceFeedback(before,after){
 if(!visualMotionAllowed()||after.phase==='finished')return;
 // Highlight both ends of a payment in the existing scoreboard. Never replace
 // a balance with its delta, even during a very short turn or a mobile reflow.
 const owner=viewerId(after);
 for(const {id,cash,votes} of resourceDeltas(before,after)){
  const seat=document.querySelector(`.score .candidate[data-player="${id}"]`);
  const bar=document.querySelector(`.turnhead .turn-identity[data-actor="${id}"]`)?.parentElement.querySelector('.balance');
  const targets=[[seat?.querySelector('.seat-budget'),cash],[seat?.querySelector('.seat-votes'),votes],[bar,cash]];
  for(const [stat,delta] of targets){
   if(!stat||!delta||!stat.getClientRects().length)continue;
   const glow=delta>0?'#abffe1':'#ffb490';
   playVisual(stat,[
    {color:glow,textShadow:'0 0 7px '+glow+'9c',offset:0},
    {color:glow,textShadow:'0 0 4px '+glow+'3d',offset:.42},
    {color:getComputedStyle(stat).color,textShadow:'none'}
   ],{duration:1060});
   if(delta>0&&id===owner&&stat!==bar)visualSparks(stat,5);
  }
  if(votes){
   const progress=seat?.querySelector('.gauge>span'),target=voteTarget(after);
   const from=Math.min(100,getVotes(before,id)/target*100),to=Math.min(100,getVotes(after,id)/target*100);
   playVisual(progress,[{width:from+'%'},{width:to+'%'}],{duration:740});
  }
 }
}
export function showActorChange(){
 for(const label of document.querySelectorAll('.turnhead .kicker,.mast .scene-actor .kicker')){
  if(!label.getClientRects().length)continue;
  playVisual(label,[{color:'#fff6c1',textShadow:'0 0 12px #fff3a477'},{color:'#fff6c1',offset:.32},{}],{duration:1040});
 }
 document.querySelector('.score .candidate.current')?.classList.add('new-turn');
}
export function emphasizeDevelopment(position){
 const tile=document.querySelector(`[data-tile="${position}"]`);if(!tile)return;
 playVisual(tile.querySelector('.territory-mark'),[{opacity:0},{opacity:1}],{duration:800});
 const seal=tile.querySelector('.map-campaign-flag>svg');
 playVisual(seal,[{opacity:0,translate:'0 -13px'},{opacity:1,translate:'0 2px',offset:.7},{opacity:1,translate:'0 0'}],{duration:750});
 visualSparks(seal||tile,10);
}
export function revealMovementPhase(){
 document.querySelectorAll('.turn-steps>span').forEach((step,i)=>{
  step.classList.toggle('current',i===1);step.classList.toggle('done',i<1);
  if(i===1)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');
  const number=step.querySelector('i');if(number)number.textContent=i<1?'✓':String(i+1);
 });
}
export function revealAirportRoute(value){
 const wheel=document.querySelector('.wheel-wrap');if(!wheel)return;
 wheel.classList.remove('is-routing');wheel.classList.add('route-revealed');
 wheel.querySelectorAll('.instrument-sector').forEach(sector=>sector.classList.toggle('selected-sector',Number(sector.dataset.sector)===value));

 visualSparks(wheel.querySelector('.wheel-hub'),10);
 visualReveal(document,'#wheel-outcome,#wheel-description,#wheel-action',60);
}

export function installVisualInteractions(root){
 const press=event=>{
  if(!visualMotionAllowed())return;
  if(event.type==='click'&&event.detail!==0)return;
  if(event.type==='pointerdown'&&(event.button!==0||event.isPrimary===false))return;
  const button=event.target.closest('button');if(!button||button.disabled||button.getAttribute('aria-disabled')==='true')return;
  const box=button.getBoundingClientRect();if(!box.width||!box.height)return;
  const ripple=document.createElement('span');ripple.className='vfx-press';ripple.setAttribute('aria-hidden','true');
  // Button captions use relative positioning. The ripple must never join
  // their flex layout or it briefly expands the button and shifts the dial.
  ripple.style.position='absolute';
  ripple.style.left=(event.type==='click'?box.width/2:event.clientX-box.left)+'px';ripple.style.top=(event.type==='click'?box.height/2:event.clientY-box.top)+'px';
  button.append(ripple);
  visualTransient(ripple,[{opacity:.65,transform:'translate(-50%,-50%) scale(.15)'},{opacity:0,transform:'translate(-50%,-50%) scale(1)'}],{duration:480});
 };
 root.addEventListener('pointerdown',press,{passive:true});root.addEventListener('click',press);
 return ()=>{root.removeEventListener('pointerdown',press);root.removeEventListener('click',press);};
}

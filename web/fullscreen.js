import {PAUSE_TEXT} from './edition-text.js';

// The document stays mounted across screen changes. Native fullscreen must
// begin synchronously in the gesture, before a transition or network request.
export function installFullscreen(doc,{notify=()=>{}}={}){
 const button=doc.querySelector('#fullscreen-toggle'),root=doc.documentElement;
 const active=()=>!!(doc.fullscreenElement||doc.webkitFullscreenElement);
 const enter=root.requestFullscreen||root.webkitRequestFullscreen;
 const exit=doc.exitFullscreen||doc.webkitExitFullscreen;
 let pending=false,wasFull=active(),allowAutomatic=true;
 function restoreDialog(dialog){
  // WebKit can promote the document above an already open modal. Restore
  // its place in the top layer without rebuilding content or losing focus.
  if(!dialog.open||!active())return;
  const r=dialog.getBoundingClientRect();
  if(dialog.contains(doc.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))return;
  const focused=doc.activeElement,top=dialog.scrollTop;
  dialog.close();
  dialog.showModal();
  if(dialog.contains(focused))focused.focus({preventScroll:true});
  dialog.scrollTop=top;
 }
 function sync(){
  const full=active(),label=full?PAUSE_TEXT.exitFull:PAUSE_TEXT.toggleFull;
  if(full&&!wasFull){
   const dialog=doc.querySelector('dialog[open]');
   if(dialog)doc.defaultView.requestAnimationFrame(()=>restoreDialog(dialog));
  }
  if(wasFull&&!full)allowAutomatic=false; // Includes Esc and the OS back gesture.
  wasFull=full;
  for(const control of doc.querySelectorAll('#fullscreen-toggle,[data-action="toggleFull"]')){
   control.setAttribute('aria-pressed',String(full));
   control.setAttribute('aria-label',label);
   control.title=full?label+' · Esc':label;
   control.dataset.fullscreen=String(full);
   if(control===button)continue;
   const text=control.querySelector('[data-fullscreen-label]');
   if(text&&text.textContent!==label)text.textContent=label;
   const icon=control.querySelector('svg');
   if(icon&&!icon.querySelector('.expand'))icon.innerHTML=button.querySelector('svg').innerHTML;
  }
 }
 function denied(){
  const text='Браузер не разрешил полный экран. Игра остаётся в этом окне.';
  const dialog=doc.querySelector('dialog[open]');
  if(!dialog){notify(text);return;}
  // A normal toast outside a modal dialog would be invisible and inert.
  dialog.querySelector('.fullscreen-note')?.remove();
  const note=doc.createElement('div');
  note.className='fullscreen-note';note.setAttribute('role','status');
  note.textContent=text;dialog.append(note);setTimeout(()=>note.remove(),3500);
 }
 async function request(automatic=false){
  if(pending||(automatic&&(!allowAutomatic||active())))return;
  const leaving=active();
  const enabled=doc.fullscreenEnabled??doc.webkitFullscreenEnabled;
  if(leaving ? !exit : !enter || enabled===false){
   if(!automatic)denied();
   return;
  }
  pending=true;
  try{
   if(leaving){allowAutomatic=false;await exit.call(doc);}
   else await enter.call(root);
  }catch{if(!automatic)denied();}
  finally{pending=false;sync();}
 }
 function toggle(){return request(false);}
 button.addEventListener('click',toggle);
 doc.addEventListener('fullscreenchange',sync);
 doc.addEventListener('webkitfullscreenchange',sync);
 sync();
 return {
  sync,toggle,enterForGame:()=>request(true),
  dispose(){
   button.removeEventListener('click',toggle);
   doc.removeEventListener('fullscreenchange',sync);
   doc.removeEventListener('webkitfullscreenchange',sync);
  }
 };
}

// A native dialog makes all controls outside it inert. Use the same state and
// action inside its own header, including the folios that replace that header.
export function addDialogFullscreen(dialog){
 if(dialog.querySelector('[data-action="toggleFull"]'))return;
 const header=dialog.querySelector('.edition-head-actions,.folio-game-head,.lawyer-swap-header,.folio-library-top,.rb-header,.atlas-heading,.reference-header')||dialog.querySelector('.modal-top');
 if(!header)return;
 const control=dialog.ownerDocument.createElement('button');
 control.type='button';
 control.dataset.action='toggleFull';
 control.className='dialog-fullscreen';
 control.innerHTML=dialog.ownerDocument.getElementById('fullscreen-toggle').innerHTML;
 const close=header.querySelector('[data-action="close"]:last-child');
 if(close)close.before(control);
 else header.append(control);
}

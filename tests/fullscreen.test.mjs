import test from 'node:test';
import assert from 'node:assert/strict';
import {installFullscreen} from '../web/fullscreen.js';
import {pauseGuide} from '../web/pause-guide.js';

function control(){
 return Object.assign(new EventTarget(),{
  dataset:{},setAttribute(key,value){this[key]=value;},querySelector(){return null;}
 });
}
function fixture(){
 const button=control(),other=control(),root={},messages=[];
 const doc=Object.assign(new EventTarget(),{
  documentElement:root,fullscreenEnabled:true,fullscreenElement:null,
  querySelector:key=>key==='#fullscreen-toggle'?button:null,
  querySelectorAll:()=>[button,other]
 });
 const changes=[];
 function change(element){
  doc.fullscreenElement=element;
  changes.push(Boolean(element));
  doc.dispatchEvent(new Event('fullscreenchange'));
 }
 root.requestFullscreen=async()=>change(root);
 doc.exitFullscreen=async()=>change(null);
 const install=()=>installFullscreen(doc,{notify:value=>messages.push(value)});
 return {button,other,root,doc,messages,changes,change,install};
}

test('fullscreen entry respects Escape and remains available through the toolbar',async()=>{
 const {install,button,other,change,changes}=fixture();
 const controller=install();
 await controller.enterForGame();
 await controller.enterForGame();
 assert.deepEqual(changes,[true]);
 assert.equal(other['aria-pressed'],'true');
 assert.equal(button['aria-label'],'Выйти из полного экрана');
 change(null);
 await controller.enterForGame();
 assert.deepEqual(changes,[true,false]);
 assert.equal(other['aria-label'],'На весь экран');
 await controller.toggle();
 await controller.toggle();
 assert.deepEqual(changes,[true,false,true,false]);
 controller.dispose();
 button.dispatchEvent(new Event('click'));
 assert.equal(changes.length,4);
});

test('blocked fullscreen does not interrupt launch, explicit taps explain the restriction',async()=>{
 const {doc,install,messages,changes}=fixture();
 doc.fullscreenEnabled=false;
 const controller=install();
 await controller.enterForGame();
 assert.equal(messages.length,0);
 await controller.toggle();
 assert.match(messages[0],/полный экран/);
 assert.equal(changes.length,0);
});

test('only the pause caption changes on fullscreen entry, never a click effect inside an icon',async()=>{
 const {doc,button,other,install}=fixture();
 const pause=control(),caption={textContent:''},ripple={textContent:''};
 const html=pauseGuide({name:'Игрок',persona:'stolypin',round:1}).body;
 assert.match(html,/data-action="toggleFull"[^>]*>[^]*?<span data-fullscreen-label>На весь экран<\/span>/);
 other.querySelector=key=>key==='span'?ripple:null;
 pause.querySelector=key=>key==='[data-fullscreen-label]'?caption:null;
 doc.querySelectorAll=()=>[button,other,pause];
 const controller=install();
 await controller.toggle();
 assert.equal(caption.textContent,'Выйти из полного экрана');
 assert.equal(ripple.textContent,'');
 await controller.toggle();
 assert.equal(caption.textContent,'На весь экран');
 assert.equal(ripple.textContent,'');
 controller.dispose();
});

test('only one request can run at a time, rejection permits a retry',async()=>{
 const {install,root,change,other,messages}=fixture();
 let reject,count=0;
 root.requestFullscreen=()=>{
  if(++count===1)return new Promise((_,no)=>{reject=no;});
  change(root);
 };
 const controller=install();
 const first=controller.enterForGame();
 await controller.toggle();
 assert.equal(count,1);
 reject(new Error('Permission denied'));
 await first;
 assert.equal(messages.length,0);
 await controller.toggle();
 assert.equal(other['aria-pressed'],'true');
});

test('a document placed over an open modal restores its focus and scrolling',async()=>{
 const {install,doc,button}=fixture();
 let reopened=0;
 const input={focus(){doc.activeElement=this;}};
 const dialog={
  open:true,scrollTop:103,contains:node=>node===input,
  getBoundingClientRect:()=>({left:0,top:0,width:500,height:300}),
  close(){this.open=false;this.scrollTop=0;doc.activeElement=null;},
  showModal(){this.open=true;reopened++;}
 };
 doc.defaultView={requestAnimationFrame:cb=>cb()};
 doc.querySelector=key=>key==='#fullscreen-toggle'?button:dialog;
 doc.elementFromPoint=()=>doc.documentElement;
 doc.activeElement=input;
 const controller=install();
 await controller.toggle();
 assert.equal(reopened,1);
 assert.equal(dialog.open,true);
 assert.equal(dialog.scrollTop,103);
 assert.equal(doc.activeElement,input);
});

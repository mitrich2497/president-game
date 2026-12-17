// Decorative frames never determine the result: the reducer has already saved it.
import {paintCardCube,paintMovementPair} from './card-cube.js';
let finishCurrentDice=null,showCardResult=null;
export function settleDice(){finishCurrentDice?.();}
export function skipDice(){(showCardResult??finishCurrentDice)?.();}
export function animateDice(values,{play=()=>{},reduced=globalThis.document?.body?.classList.contains('reduce-motion')||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches}={}){
 const stage=document.querySelector('.dice-theatre');if(!stage)return Promise.resolve();
 settleDice();
 const single=values.length===1;
 const dice=[...stage.querySelectorAll('.ivory-die')],pips={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
 const paint=(el,value)=>{[...el.children].forEach((pip,i)=>pip.classList.toggle('pip',pips[value].includes(i+1)));el.setAttribute('aria-label','Кубик: '+value);};
 return new Promise(resolve=>{
  let interval,timer,landing,closed=false,shown=false;
  const cube=single&&stage.querySelector('.card-cube');
  const model=cube?paintCardCube(cube):!single&&!reduced&&!document.hidden?paintMovementPair(stage.querySelector('.dice-stage'),dice,values):null;
  const reveal=()=>{
   if(shown)return;
   shown=true;
   showCardResult=null;
   if(cube)cube.removeEventListener('animationend',land);
   model?.settle();
   clearInterval(interval);
   dice.forEach((el,i)=>paint(el,values[i]));
   stage.classList.add('settled');
   stage.querySelector?.('.dice-outcome')?.setAttribute('aria-hidden','false');
   const skip=stage.querySelector?.('.dice-skip');
   if(skip)skip.textContent='Продолжить';
  };
  const land=()=>{
   if(shown)return;
   clearTimeout(landing);
   reveal();
   timer=setTimeout(finish,single?1650:790);
   play('diceLand');
  };
  const finish=()=>{if(closed)return;closed=true;reveal();clearTimeout(timer);clearTimeout(landing);document.removeEventListener('visibilitychange',onHidden);finishCurrentDice=null;resolve();};
  const onHidden=()=>{if(document.hidden)finish();};finishCurrentDice=finish;
  showCardResult=land;
  document.addEventListener('visibilitychange',onHidden);
  if(reduced||document.hidden){reveal();timer=setTimeout(finish,single&&!document.hidden?1000:120);return;}
  stage.classList.add('throwing');let frame=0;
  // The card die rotates as a solid with six fixed faces.
  if(!single&&!model)interval=setInterval(()=>{dice.forEach((el,i)=>paint(el,(frame+i*3)%6+1));frame++;},65);
  if(cube)cube.addEventListener('animationend',land);
  model?.start();
  // When animation is disabled or interrupted, the result must still be shown.
  landing=setTimeout(land,cube?1600:860);
 });
}

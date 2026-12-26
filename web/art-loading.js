import {builtArt} from './asset-variants.js';
import {boardSheet} from './board-sheet.js';

// Warm only public artwork. Never fetch a deck, private hand or room data here.
export function warmArt(urls){
 if(!builtArt||document.hidden||typeof Image==='undefined')return;
 for(const url of urls){
  const image=new Image();
  image.fetchPriority='low';
  image.src=url;
 }
}

let scheduled=false;
export function prepareBoard(){
 const link=navigator.connection;
 if(!builtArt||scheduled||link?.saveData||['slow-2g','2g','3g'].includes(link?.effectiveType))return;
 scheduled=true;
 // Give the visible ballot or lobby priority, even when a player swipes quickly.
 setTimeout(()=>{
  if(document.hidden||!document.querySelector('.nomination,.grand-lobby')){
   scheduled=false;
   return;
  }
  warmArt([boardSheet]);
 },1200);
}

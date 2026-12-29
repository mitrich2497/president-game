import {builtArt} from './asset-variants.js';
import {boardSheet} from './board-sheet.js';

function canWarm(){
 if(!builtArt||typeof document==='undefined'||document.hidden||typeof Image==='undefined')return false;
 const link=globalThis.navigator?.connection;
 return !link?.saveData&&!['slow-2g','2g','3g'].includes(link?.effectiveType);
}

// Keep only URLs, not decoded images. A failed transfer can be retried.
const recent=new Set();
// Warm only public artwork. Never fetch a deck, private hand or room data here.
export function warmArt(urls){
 if(!canWarm())return;
 for(const url of urls){
  if(!url||recent.has(url))continue;
  if(recent.size>=40)recent.delete(recent.values().next().value);
  recent.add(url);
  const image=new Image();
  image.fetchPriority='low';
  image.onerror=()=>recent.delete(url);
  image.src=url;
 }
}

const boardArt=[boardSheet,...['tl','tr','bl','br'].map(id=>'./assets/board-tiles/districts-'+id+'.webp'),
 './assets/board-tiles/emerald-hide.webp','./assets/board-tiles/golden-hour.webp'];
let scheduled;
export function prepareBoard({entering=false}={}){
 if(!canWarm())return;
 if(entering){
  clearTimeout(scheduled);
  scheduled=undefined;
  warmArt(boardArt);
  return;
 }
 if(scheduled||boardArt.every(url=>recent.has(url)))return;
 // Give the visible ballot or lobby priority, even when a player swipes quickly.
 scheduled=setTimeout(()=>{
  scheduled=undefined;
  if(document.querySelector('.nomination,.grand-lobby'))warmArt(boardArt);
 },900);
}

// Only lists with their own pair of paging buttons opt in. A gesture uses
// the same controls as a tap, so it cannot submit a city or a card choice.
const lists=[
 ['folio-pages','folio-pages','.fp-nav [data-spread]'],
 ['.folio-reading','.folio-reading','[data-action="deckStep"]'],
 ['.dl-cities','.dl-cities','[data-action="infraPage"]'],
 ['.rt-grid,.rt-pages','route-tickets','[data-rt-step]'],
 ['.fr-browser','.fr-browser','[data-fr-page]'],
 ['.ledger-tray','.ledger-tray','.ledger-nav [data-step]'],
 ['#card-review article,#card-review nav','#card-review','[data-shift]'],
 ['.salon-rows,.salon-pages','.salon-sheet','[data-action="salonPage"]'],
 ['.atlas-records','.atlas-records','.atlas-pages [data-page]'],
 ['.atlas-navigation','.atlas-navigation','.atlas-district [data-direction]'],
 ['.world-records,.world-chronicle footer','.world-chronicle','[data-action="worldPage"]']
];

function pager(target){
 if(target.closest('input,select,textarea,[contenteditable="true"]'))return;
 for(const [area,scope,buttons] of lists){
  const list=target.closest(area);
  if(!list)continue;
  const pair=list.closest(scope)?.querySelectorAll(buttons);
  if(pair?.length===2&&[...pair].some(b=>!b.disabled&&b.getClientRects().length))return pair;
 }
}

export function installListSwipes(root){
 let start;
 const cancel=()=>{start=null;};
 root.addEventListener('touchstart',event=>{
  cancel();
  if(event.touches.length!==1||event.defaultPrevented)return;
  const pair=pager(event.composedPath()[0]);
  if(!pair)return;
  const {identifier,clientX,clientY}=event.touches[0];
  start={identifier,clientX,clientY,pair};
 },{passive:true});
 root.addEventListener('touchcancel',cancel,{passive:true});
 root.addEventListener('touchmove',event=>{
  if(!start)return;
  const point=event.touches[0];
  if(event.touches.length!==1||point.identifier!==start.identifier)return cancel();
  const dy=Math.abs(point.clientY-start.clientY);
  if(dy>14&&dy>Math.abs(point.clientX-start.clientX))cancel();
 },{passive:true});
 root.addEventListener('touchend',event=>{
  const from=start;
  cancel();
  if(!from||event.defaultPrevented||event.touches.length)return;
  const point=event.changedTouches[0];
  if(point?.identifier!==from.identifier)return;
  const dx=point.clientX-from.clientX,dy=point.clientY-from.clientY;
  if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy)*1.5)return;
  // Suppress the tap even on the first/last page. Don't let a delayed
  // release advance a new dialog after a rotation or a multiplayer update.
  if(event.cancelable)event.preventDefault();
  const button=from.pair[dx<0?1:0];
  if(button.isConnected&&!button.disabled&&button.getAttribute('aria-disabled')!=='true'&&button.getClientRects().length)button.click();
 },{passive:false});
}

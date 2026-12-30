import {catalogueCard,infrastructureTurn,money,PERSONAS,swanTravelBlock} from './engine.js';
import {cardArt,deckEscape,deckMark,DECK_NAMES} from './deck-folio.js';
import {swanTermsFor} from './swan-terms.js';

// Only revealed events. Never enumerate a hand, the draw pile or queued draws.
export function reviewCards(s){
 if(!['ready','decision'].includes(s.phase))return [];
 const chain=s.cardChain,d=s.decision,result=[];
 if(chain){
  const {used}=chain,indices={swan:0,travel:0};
  // Legacy saves only retain the order within each deck.
  const lastTrip=catalogueCard('travel',used.travel.at(-1));
  const swanLast=d?.deck==='swan'||d?.kind==='swan'||['swan','swan-double'].includes(lastTrip?.effect);
  const decks=swanLast?['travel','swan']:['swan','travel'];
  for(const {deck,actor,income} of chain.order??decks.flatMap(deck=>used[deck].map(()=>({deck})))){
   const id=used[deck][indices[deck]++];
   if(d?.kind===deck&&d.card?.id===id)continue; // Still showing the drawn card.
   const card=catalogueCard(deck,id);
   const recipient=actor??(d?.deck===deck&&d.card?.id===id?d.actor:undefined);
   if(card)result.push({deck,card,actor:recipient,income});
  }
 }
 // The public verdict can require a decision, even without a trip.
 if(d?.kind==='cardChoice'&&d.deck==='lawyer'&&d.caseResult?.cardId===d.card.id){
  const card=catalogueCard('lawyer',d.card.id);
  if(card)result.push({deck:'lawyer',card});
 }
 return result;
}

const book='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 8l4 1m-4 3 4 1M15 9l4-1m-4 5 4-1"/></svg>';
const number=card=>String(card.number).padStart(2,'0');
export function reviewButton(s,placement='art'){
 const cards=reviewCards(s);
 if(!cards.length)return '';
 const {deck,card}=cards.at(-1),title=DECK_NAMES[deck]+' № '+number(card);
 const label='Перечитать карту «'+deckEscape(card.name)+'» · '+title;
 const caption=placement==='sheet'?'<span class="cr-source">'+title+'</span>':'';
 return `<button type="button" class="cr-link cr-${placement}" data-action="reviewCard" aria-haspopup="dialog" aria-label="${label}" title="${label}">${book}${caption}<span class="cr-label">Перечитать<span> карту</span></span></button>`;
}

function infrastructureNote(s,card){
 const d=s.decision;
 if(d?.kind==='cardChoice'&&d.deck==='travel'&&d.purpose==='remove'){
  return 'Снятие объекта считается действием на этой клетке.';
 }
 if(!infrastructureTurn(s))return '';
 if(d.followup){
  const hero=PERSONAS[s.players[s.current].persona];
  return 'Дополнительное действие даёт способность «'+hero.style+'» ('+hero.name+').';
 }
 if(card.effect==='infra-remove')return 'В ваших городах нет чужих объектов. Доступны обычные действия клетки.';
 if(['infra','any-tile','player'].includes(card.effect))return 'Поставить свой объект или убрать чужой можно бесплатно. Строительство штаба платное.';
 return '';
}

export function reviewPage(s,cards,index){
 const {deck,card,actor,income}=cards[index];
 let text=card.text,note='',heading='';
 if(deck==='travel'&&index===cards.length-1){
  heading='Инфраструктура';
  note=infrastructureNote(s,card);
 }else if(deck==='swan'&&s.players[actor]){
  const terms=swanTermsFor(card,s.players[actor]);
  // Later cards can cause detention after a valid trip. Only this event's
  // own resolution can say that the trip was unavailable.
  const blocked=s.decision?.kind==='end'&&s.decision.title===card.name&&swanTravelBlock(card,s.players[actor]);
  if(blocked)text=blocked;
  else if(terms.reverse||terms.note){
   text=terms.reverse?terms.board:terms.description;
   note=terms.reverse?'Екатерина I получает бонус вместо штрафа.':terms.note;
  }
 }else if(deck==='swan'){
  note='Текст карты без учёта способностей кандидата.';
 }
 return `<div class="cr-picture">${cardArt(deck,card,{scene:true})}</div>
  <div class="cr-copy">
   <div class="cr-series">${deckMark(deck)}${DECK_NAMES[deck]} · № ${number(card)}</div>
   <h2>${deckEscape(card.name)}</h2>
   <p>${deckEscape(text)}</p>
   ${income?`<div class="cr-credit">За проход «Старта» уже начислено +${money(income)}</div>`:''}
   ${note?`<aside>${heading?`<strong>${heading}</strong>`:''}${deckEscape(note)}</aside>`:''}
  </div>`;
}

// An independent modal keeps the original controls, selection, page and focus
// intact. Reading never replays a command or computes a route from a new cell.
export function createCardReview(onClose){
 const reader=document.createElement('dialog');
 reader.id='card-review';
 reader.setAttribute('aria-label','Карты текущего хода');
 reader.addEventListener('close',()=>{
  if(reader.open)return;
  reader.remove();
  reader.replaceChildren();
  reader.onclick=reader.onkeydown=null;
  onClose();
 });
 function show(s){
  const cards=reviewCards(s);
  if(!cards.length||reader.open)return;
  let index=cards.length-1;
  reader.innerHTML=`<article aria-live="polite" aria-atomic="true"></article>
   <footer>${cards.length>1?`<nav aria-label="Карты этого хода">
    <button type="button" data-shift="-1" aria-label="Предыдущая карта">‹</button>
    <output></output>
    <button type="button" data-shift="1" aria-label="Следующая карта">›</button>
   </nav>`:''}
    <button type="button" class="cr-return" autofocus>Вернуться к ходу</button>
   </footer>`;
  function display(next){
   if(next<0||next>=cards.length)return;
   index=next;
   reader.querySelector('article').innerHTML=reviewPage(s,cards,index);
   if(cards.length>1){
    reader.querySelector('output').textContent=(index+1)+' / '+cards.length;
    for(const button of reader.querySelectorAll('[data-shift]')){
     const dest=index+Number(button.dataset.shift);
     button.setAttribute('aria-disabled',String(dest<0||dest>=cards.length));
    }
   }
  }
  reader.onclick=e=>{
   const button=e.target.closest('button');
   if(button?.dataset.shift)display(index+Number(button.dataset.shift));
   else if(button||e.target===reader)reader.close();
  };
  reader.onkeydown=e=>{
   if(['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    display(index+(e.key==='ArrowRight'?1:-1));
   }
  };
  display(index);
  document.body.append(reader);
  reader.showModal();
 }
 return {show,get open(){return reader.open;},close(){if(reader.open)reader.close();}};
}

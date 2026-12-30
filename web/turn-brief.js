import {lawyerBadge} from './campaign-hand.js';
import {actionPlayerId,canControl,cardChoice,LAWYERS,PERSONAS,viewerId} from './engine.js';
import {arrivalKind} from './arrival-ui.js';
import {cityPlans} from './city-plans.js';
import {cityOffer} from './city-offer.js';
import {railPass} from './rail-pass.js';
import {deckAsset,deckEscape as esc} from './deck-folio.js';

const divider='<div class="hr" aria-hidden="true"><svg viewBox="0 0 56 12"><path d="M1 6h13l5-3 5 3-5 3-5-3M55 6H42l-5-3-5 3 5 3 5-3M22 6l6-5 6 5-6 5Z" stroke="currentColor" fill="none"/><circle cx="28" cy="6" r="1.7" fill="currentColor"/></svg></div>';
const art=(deck,card)=>deckAsset(deck+'-'+String(card.number).padStart(2,'0'));

function button({label,short,action,symbol,disabled,pass=false,value},icon){
 return `<button type="button" class="${pass?'pass':'commit'}" aria-label="${esc(label)}" data-action="${action}" ${value===undefined?'':`data-value="${value}"`} ${disabled?'disabled':''}>
  ${symbol?icon(symbol):''}<span class="full-choice">${esc(label)}</span><span class="compact-choice" aria-hidden="true">${esc(short)}</span>
 </button>`;
}

function exchangeBrief(s,icon,choice,disabled){
 const actor=s.players[actionPlayerId(s)],card=s.decision.card;
 const heading=`<div class="swap-cover" style="--art:url(${art('travel',card)})"><span class="credit">Командировка · ${esc(card.name)}</span><h2 class="place-name"><span class="full-choice">Обмен карты</span><span class="compact-choice">Обмен на случайную карту</span></h2></div>`;
 if(actor.bot||actor.id!==viewerId(s)){
  return `<div class="brief brief-private">${heading}<p>${esc(PERSONAS[actor.persona].short)} решает, обменять ли карту «Юрист».</p></div>`;
 }
 const choices=cardChoice(s);
 const cards=actor.hand.map((id,i)=>({
  i,card:LAWYERS.find(entry=>entry.id===id),option:choices.find(entry=>entry.value===String(i))
 }));
 const selected=cards.find(entry=>entry.i===choice&&entry.card&&entry.option&&!entry.option.disabled);
 const hand=cards.map(({i,card:held,option})=>{
  if(!held)return '';
  const checked=selected?.i===i;
  return `<button type="button" class="hand-card${checked?' checked':''}" data-action="chooseLawyer" data-index="${i}" aria-pressed="${checked}" aria-label="Выбрать карту «${esc(held.name)}»" aria-describedby="brief-lawyer-${i}" ${disabled||!option||option.disabled?'disabled':''}>
   <span class="hc-art" style="background-image:url(${art('lawyer',held)})">${lawyerBadge(held)}<span aria-hidden="true">${checked?'✓':''}</span></span>
   <span class="brief-card-name">${esc(held.name)}</span>${divider}
   <span class="brief-card-description" id="brief-lawyer-${i}">${esc(held.text)}</span>
  </button>`;
 }).join('');
 return `<div class="brief">${heading}<p class="swap-note">Взамен выпадет случайная карта.</p>
  <div class="hand" aria-label="Ваши карты «Юрист»">${hand}</div>
  <div class="brief-actions main-command">
   ${button({label:selected?'Заменить «'+selected.card.name+'»':'Выберите карту для обмена',short:'Заменить',action:'cardChoice',value:selected?.i,symbol:'cards',disabled:disabled||!selected},icon)}
   ${button({label:'Оставить обе карты',short:'Оставить обе',action:'cardChoice',value:'continue',pass:true,disabled:disabled||!choices.some(entry=>entry.value==='continue'&&!entry.disabled)},icon)}
  </div>
 </div>`;
}

export function turnBrief(s,{busy=false,icon,choice=null}){
 if(s.phase!=='decision')return '';
 const kind=arrivalKind(s),decision=s.decision;
 const disabled=busy||!canControl(s);
 if(kind==='city')return decision.kind==='city'?cityOffer(s,{icon,busy}):cityPlans(s,{icon,busy,disabled});
 if(kind==='travel')return railPass(s,{icon,busy,disabled});
 if(decision?.kind==='cardChoice'&&decision.deck==='travel'&&decision.purpose==='swap')return exchangeBrief(s,icon,choice,disabled);
 return '';
}

import {actionPlayerId,canControl,getVotes,money} from './engine.js';
import {swanPainting,deckEscape as esc,deckFolio,deckMark,DECK_NAMES} from './deck-folio.js';
import {AVATAR_ASSETS} from './design-assets.js';
import {decisionIcon} from './decision-sheet.js';
import {reviewButton} from './card-review.js';
import {coinOrVote,engravings} from './gilt-emblems.js';

export const divider='<i class="sw-fleur" aria-hidden="true"><svg viewBox="0 0 36 20"><path d="M18 18C17 10 5 4 3 12Q8 10 18 18ZM18 18C19 10 31 4 33 12Q28 10 18 18ZM18 14Q11 4 18 1Q25 4 18 14Z"/></svg></i>';
const clock='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>';

// All amounts displayed after a decision come from the engine's projection.
export function swanScene(s,{description,note,reverse},choices){
 const {card}=s.decision;
 const p=s.players[actionPlayerId(s)],canAct=canControl(s);
 const actions=choices.map(o=>{
  const debt=card.penalty&&!reverse;
  const price=debt?card.penalty.cash:(card.cost||0)*(p.persona==='catherine'?2:1);
  const title=debt&&!o.accept?`Принять −${card.penalty.votes}% голосов`:o.label;
  const locked=!o.allowed||!canAct;
  const minor=!o.allowed?(price>p.cash?'Не хватает '+money(price-p.cash):'Сейчас недоступно')
   :o.followup?o.reason||'':`${o.cash<p.cash?'Останется':'Итог'} ${money(o.cash)} · ${o.votes}%`;
  const symbol=o.followup?decisionIcon('cards'):coinOrVote(card.penalty?!o.accept?'votes':'bank':card.votes&&!card.cost?'votes':'bank');
  return `<button type="button" class="sw-option${o.accept?' sw-primary':''}" data-action="${o.accept?'swanYes':'swanNo'}"
    ${locked?'disabled':''} aria-label="${esc(title+(minor?'. '+minor+(o.allowed&&!o.followup?' голосов':''):''))}">
   <span class="sw-symbol" aria-hidden="true">${symbol}</span>
   <span class="sw-choice-text"><strong>${esc(title)}</strong>${minor?`<small>${esc(minor)}</small>`:''}</span>
   ${decisionIcon('right')}
  </button>`;
 }).join('');
 const message=reverse?'Поворот судьбы · Штраф заменён бонусом':note;
 return swanFrame(s,choices.length,`
   <p class="sw-prompt">${esc(description)}</p>
   <div class="sw-options">${actions}</div>
   ${message?`<p class="sw-detail">${card.penalty&&!reverse?clock:''}${esc(message)}</p>`:''}`);
}

export function eventMast(deck,card,p){
 return `<h2 class="sw-label">${deckMark(deck)}${DECK_NAMES[deck]} <span>·</span> ${deckFolio(deck,card)}</h2>
  <div class="sw-identity"><img src="${AVATAR_ASSETS[p.persona]}" alt=""><b>${esc(p.name)}</b></div>
  <div class="sw-tools">
   <button type="button" data-action="toggleFull" aria-label="На весь экран">${decisionIcon('full')}</button>
   <button type="button" data-action="close" aria-label="Закрыть">${decisionIcon('x')}</button>
  </div>`;
}

// Keep the event identity, active player and balances in exactly the same
// place whether the card offers fixed choices or a single die.
export function swanFrame(s,count,content,check=false){
 const {card,recipient,kind}=s.decision;
 const p=s.players[actionPlayerId(s)],canAct=canControl(s);
 const pass=kind==='swan'&&p.persona==='milyukov'&&recipient===undefined;
 const review=reviewButton(s,'inline');
 return `<article class="swan-scene${check?' ev-swan':''}" data-card="${esc(card.id)}" data-choices="${count}" ${pass?'data-transfer':''}>
  ${engravings}
  ${eventMast('swan',card,p)}
  <div class="sw-art">
   <img class="sw-painting" fetchpriority="high" src="${swanPainting(card)}" alt="" draggable="false">
   ${review}
   <h3>${esc(card.name)}${divider}</h3>
  </div>
  <section class="sw-body">
   <div class="sw-now" role="group" aria-label="До решения">
    <span>${coinOrVote('bank')}${money(p.cash)}</span><span>${coinOrVote('votes')}${getVotes(s,p.id)}% голосов</span>
   </div>
   ${content}
   ${pass?`<button type="button" class="sw-give" data-action="swanPass" ${canAct?'':'disabled'}>${decisionIcon('exchange')}Передать событие</button>`:''}
  </section>
 </article>`;
}

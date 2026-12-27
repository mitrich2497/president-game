import {swanCheck} from './swan-check.js';
import {arrivalScenes,compactArt} from './asset-variants.js';
import {cityTierShort,ownerReceipts} from './infrastructure-ui.js';
import {folioPages} from './folio-pages.js';
import {decisionSheet,decisionIcon,decisionRule,decisionSeal} from './decision-sheet.js';
import {lawyerBadge,lawyerOutcome} from './campaign-hand.js';
import {freedomContent} from './freedom.js';
import {routeTickets} from './route-tickets.js';
import {isDieCard,canSwapAfterCourt,lawsuitTargets,SWAN,TRAVEL,LAWYERS,PERSONAS,AIRPORTS,EXITS,CITY_BY_ID,TILE_BY_ID,actionPlayerId,cityFee,getVotes,money,tileName,canSettleSwan,reduce,travelRoute,cardChoice,canControl,viewerId} from './engine.js';
import {AVATAR_ASSETS,DESIGN_ASSETS} from './design-assets.js';
import {referenceCorners} from './reference-art.js';
import {DECK_NAMES,deckAsset,deckEscape,deckFolio,deckMark,deckBack,cardArt,chapterDivider,collectionLobby,catalogueContent,catalogueResults,catalogueSearch} from './deck-folio.js';

export {DECK_NAMES};
const catalogues={lawyer:LAWYERS,swan:SWAN,travel:TRAVEL};
export function searchDeckCollection(kind,filter){return catalogueResults(catalogues,kind,filter);}
export function matchingDeckCards(kind,filter){return catalogueSearch(catalogues,kind,filter);}
export function deckCollection(view){return view?.kind?catalogueContent(catalogues,view):collectionLobby();}

export function deckPainting(kind,part='scene',card=null){
 return part==='back'?deckBack(kind):cardArt(kind,card||catalogues[kind][0],{scene:true});
}
function deckButton(label,action,{secondary=false,disabled=false,attrs=''}={}){
 return `<button class="deck-button ${secondary?'deck-button-secondary':''}" data-action="${action}" ${disabled?'disabled':''} ${attrs}>${label}</button>`;
}
export function deckTileLabel(n){
 return CITY_BY_ID[n]?.city||({infra:'Инфраструктура',swan:'Чёрный лебедь',travel:'Командировка',lawyer:'Юрист',court:'Судебное следствие',president:'Президент',start:'Старт'})[TILE_BY_ID[n]?.kind]||tileName(n);
}
function deckPortrait(player){
 return `<span class="deck-portrait"><img src="${AVATAR_ASSETS[player.persona]}" alt="" draggable="false"></span>`;
}
function deckTitle(kind,card){
 const f=deckFolio(kind,card);
 return `${deckMark(kind)}${DECK_NAMES[kind]}${f?' <span aria-hidden="true">·</span> '+f:''}`;
}
function closeButton(){
 return '<button class="folio-utility folio-x" data-action="close" aria-label="Закрыть">×</button>';
}
function deckFace(kind,card){
 return `<div class="deck-face deck-face-compact deck-${kind}">${referenceCorners()}<div class="deck-scene">${cardArt(kind,card)}</div><div class="deck-face-title"><strong>${deckEscape(card.name)}</strong></div><div class="deck-paper"><p>${deckEscape(card.text)}</p></div></div>`;
}
function lawyerSwapPanel({heading,description,cards,footer,source='Юрист',result=false}){
 return `<article class="lawyer-swap-panel${result?' lawyer-swap-result':''}">${referenceCorners()}
  <header class="lawyer-swap-header"><div><span class="deck-eyebrow">${deckEscape(source)}</span><h2>${heading}</h2></div>${closeButton()}</header>
  <p class="lawyer-swap-description">${description}</p>
  <div class="lawyer-swap-cards" aria-label="${result?'Полученная карта':'Ваши карты «Юрист»'}">${cards}</div>
  <footer class="lawyer-swap-footer">${footer}</footer>
 </article>`;
}
function lawyerSwapFace(card,button=''){
 return `<article class="lawyer-swap-card">
  <div class="lawyer-swap-art">${lawyerBadge(card)}${cardArt('lawyer',card,{scene:true})}<span>${deckFolio('lawyer',card)}</span></div>
  <h3${card.name.split(" ").some(word=>word.length>13)?' class="long-title"':''}>${deckEscape(card.name)}</h3><p>${deckEscape(card.text)}</p>${button}
 </article>`;
}
// The cards belong to the defendant. Keep the numbers from the deck and
// address the person making the exchange rather than the other party.
function lawyerCardText(card){
 return card.text
  .replace('Истец и ответчик','Оба')
  .replace('Ответчик платит истцу','Вы платите истцу')
  .replace('Истец платит ответчику','Истец платит вам')
  .replace('Ответчик получает +','Вы получаете ')
  .replace('Ответчик отправляется','Вы попадаете')
  .replace('Истец ставит инфраструктуру в городе ответчика','Истец ставит объект в вашем городе')
  .replace('100 млн ₽ ответчику','100 млн ₽ вам')
  .replace('и отправляется под судебное следствие','и попадаете под следствие')
  .replace(/(Вы платите истцу .+?) и отправляется/,'$1 и попадаете')
  .replace('Оба переходят на «Старт». Каждый получает 1 млрд ₽ из казны и платит в неё 150 млн ₽.','Оба идут на «Старт». Каждому 1 млрд ₽, затем сбор 150 млн ₽.')
  .replace('Оба получают по 150 млн ₽ из казны. Каждый может поставить штаб в любом городе.','Обоим по 150 млн ₽ и право поставить штаб в любом городе.')
  .replace(/(\d+) (млн|млрд) ₽/g,'$1 $2 ₽');
}

export function lawyerSwapContent(s){
 const decision=s.decision,reward=canSwapAfterCourt(s),political=decision?.kind==='politicalSwap';
 const travel=decision?.kind==='cardChoice'&&decision.deck==='travel'&&decision.purpose==='swap';
 const player=s.players[actionPlayerId(s)];
 if(player.bot||viewerId(s)!==player.id)return lawyerSwapPanel({
  heading:'Обмен карты',description:'Карты видит только их владелец.',cards:'',footer:''
 });
 const choices=travel?cardChoice(s):[];
 const cards=player.hand.map((id,index)=>{
  const card=LAWYERS.find(entry=>entry.id===id);
  if(!card)return null;
  const option=choices.find(entry=>entry.value===String(index));
  const disabled=!canControl(s)||(travel&&(!option||option.disabled));
  const tone=lawyerOutcome(card);
  const [side,label]=({win:['plus','В вашу пользу'],loss:['minus','Против вас'],draw:['equal','Нейтрально']})[tone];
  return {index,card,disabled,tone,side,label,number:String(card.number).padStart(2,'0'),name:deckEscape(card.name)};
 }).filter(Boolean);
 const hand=cards.map(({index,card,disabled,tone,side,label,number,name})=>`
  <button type="button" class="dl-playing ch-${tone}" data-action="chooseLawyer" data-index="${index}" aria-pressed="false" ${disabled?'disabled':''}>
   <span class="dl-art">
    <img src="${deckAsset('lawyer-'+number)}" alt="" draggable="false">
    <span class="dl-tag">${decisionIcon(side)} ${label}</span>
    <span class="dl-chosenmark">${decisionSeal}</span>
   </span>
   <span class="dl-copy">
    <span class="dl-kicker">Юрист · № ${number}</span>
    <strong class="dl-serif">${name}</strong>${decisionRule}
    <span class="dl-cardtext">${deckEscape(lawyerCardText(card))}</span>
   </span>
  </button>`).join('');
 // Each confirmation is bound to the same slot as its preview. None is
 // available before an explicit selection, even while the dialog is opening.
 const confirm=cards.filter(c=>!c.disabled).map(({index,name})=>`
  <button class="dl-gold dl-swap" hidden disabled data-confirm-slot="${index}" data-action="${travel?'cardChoice':'swapCard'}" ${travel?'data-value':'data-index'}="${index}" aria-label="Заменить карту «${name}»">
   <span>Заменить <b>«${name}»</b></span>
  </button>`).join('');
 const keep=political?'data-action="politicalPass"':reward?'data-action="end"':travel?'data-action="cardChoice" data-value="continue"':'data-action="close"';
 const keepDisabled=!canControl(s)||travel&&!choices.some(entry=>entry.value==='continue'&&!entry.disabled);
 const tag=political?'Аэропорт · Политическая рулетка':reward?'Дело выиграно · Клетка 12':travel?'Командировка · Справедливость':'Судебная практика';
 const description=travel?'Вы не задержаны. Можно заменить одну карту «Юрист».':'Можно заменить одну карту «Юрист» или оставить обе.';
 return decisionSheet({kind:'lawyer',art:'edition/lawyer.webp',tag,title:'Обмен карты',description,persona:player.persona,name:deckEscape(player.name),round:s.round,
  body:`<div class="dl-exchange">
   <div class="dl-hand" role="group" aria-label="Ваши карты «Юрист»">${hand}</div>
   <aside class="dl-decision">
    <div class="dl-deck dl-flex">
     <span class="dl-stack">${[1,2,3].map(()=>`<img src="${compactArt(deckAsset('back-lawyer'))}" alt="" draggable="false">`).join('')}</span>
     <div class="dl-decktext"><h2>Колода «Юрист»</h2><p>Взамен выпадет случайная карта.</p></div>
    </div>
    <div class="dl-swapline">${decisionRule}</div>
    <button class="dl-gold dl-swap" disabled data-confirm-slot="">${decisionIcon('exchange')}Выберите карту для обмена</button>
    ${confirm}
    <button class="dl-outline dl-keep" ${keepDisabled?'disabled':''} ${keep}>${reward?(s.extraRoll?'Оставить обе и бросить ещё раз':'Оставить обе и завершить ход'):'Оставить обе карты'}${decisionIcon('cards')}</button>
   </aside>
  </div>`});
}
export function receivedLawyerCard(before,after,action){
 const travel=action.type==='CARD_CHOICE'&&before.decision?.kind==='cardChoice'
  &&before.decision.deck==='travel'&&before.decision.purpose==='swap';
 if(!travel&&action.type!=='LAW_SWAP'&&action.type!=='POLITICAL_SWAP')return null;
 const index=travel?action.value==='0'?0:action.value==='1'?1:-1:action.index;
 if(index!==0&&index!==1)return null;
 const actor=actionPlayerId(before),player=before.players[actor];
 if(player.bot||(before.network&&before.network.viewer!==actor)||(after.network&&after.network.viewer!==actor))return null;
 const old=player.hand[index],received=after.players[actor]?.hand[index];
 return received&&received!==old?LAWYERS.find(card=>card.id===received)||null:null;
}
export function lawyerSwapResultContent(card){
 return lawyerSwapPanel({
  heading:'Новая карта «Юрист»',
  description:'Эта карта теперь у вас на руке.',
  cards:lawyerSwapFace(card),
  footer:deckButton('Продолжить','close'),
  result:true
 });
}
function defendant(s,player,choose){
 const name=deckEscape(player.name),votes=getVotes(s,player.id),cash=money(player.cash);
 const row=`<img class="suit-portrait" src="${AVATAR_ASSETS[player.persona]}" alt="" draggable="false">
  <strong>${name}</strong>
  <span class="suit-votes"><svg viewBox="0 0 28 24" aria-hidden="true"><circle cx="14" cy="7" r="5"/><circle cx="4.5" cy="10" r="3.5"/><circle cx="23.5" cy="10" r="3.5"/><path d="M7 22v-2a7 7 0 0 1 14 0v2ZM0 22v-2a5 5 0 0 1 7-5 10 10 0 0 0-2 7ZM28 22v-2a5 5 0 0 0-7-5 10 10 0 0 1 2 7Z"/></svg>${votes}%</span>
  <span class="suit-cash"><svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="4" rx="9" ry="3"/><path d="M3 7q9 4.5 18 0v3q-9 5-18 0Zm0 5q9 4.5 18 0v3q-9 5-18 0Zm0 5q9 4.5 18 0v3q-9 5-18 0Z"/></svg>${cash}</span>`;
 const label=`Ответчик ${name}. Поддержка ${votes}%. Бюджет ${cash}`;
 return choose?`<button class="suit-row" data-action="sueTarget" data-target="${player.id}" aria-label="${label}">${row}${decisionIcon('right')}</button>`
  :`<div class="suit-row" role="group" aria-label="${label}">${row}</div>`;
}

export function lawsuitPanel(s,target=null){
 if(s.phase!=='decision'||!['lawyer','lawyerSecond','courtAccusation','reaction'].includes(s.decision?.kind))return null;
 const rivals=lawsuitTargets(s);
 const player=target===null&&rivals.length===1?rivals[0]:rivals.find(p=>p.id===target);
 if(!rivals.length||target!==null&&!player)return null;
 // Court offers, reactions and single remaining rivals have no free choice of defendant.
 const twoSteps=rivals.length>1;
 const title=player?'Выберите карту':'Выберите ответчика';
 const step=twoSteps?` · ${player?2:1} из 2`:'';
 const body=`<section class="suit-sheet">${referenceCorners()}
  <header class="suit-head">
   ${player&&twoSteps?`<button class="suit-back" data-action="sue" aria-label="Назад к выбору ответчика">${decisionIcon('left')}<span>Назад</span></button>`:''}
   <div class="suit-step"><span>Юрист${step}</span>${twoSteps?'<i aria-hidden="true"></i>':''}</div>
   <div class="edition-head-actions"><button data-action="close" aria-label="Закрыть">${decisionIcon('x')}</button></div>
   <h2>${title}</h2><div class="suit-rule">${deckMark('lawyer')}</div>
  </header>
  ${player?`${defendant(s,player,false)}${lawyerCards(player,'sue')}`
    :`<div class="suit-roster">${rivals.map(p=>defendant(s,p,true)).join('')}</div>`}
 </section>`;
 return {title,body};
}

export function lawyerCards(player,kind='view'){
 // Only slot numbers leave the closed-hand path, even in a local pass-and-play game.
 if(kind==='sue')return `<div class="suit-cards">${[0,1].map(i=>`
  <button data-action="sueCard" data-index="${i}" data-target="${player.id}" aria-label="Выбрать закрытую карту ${i+1}">
   ${deckBack('lawyer')}<span>Карта ${i+1}</span>
  </button>`).join('')}</div><div class="suit-note">Карта ответчика определит исход дела.</div>`;
 const lead=kind==='swap'?'Выберите, какую карту заменить. Новую карту увидите только вы.':'Эти карты определяют исход судебных дел против вашей кампании.';
 return `<div class="deck-hand-intro">${deckPortrait(player)}<div><span class="deck-eyebrow">ЮРИСТ</span><h3>${deckEscape(player.name)}</h3><p>${lead}</p></div></div><div class="deck-hand">${player.hand.map((id,i)=>{
  const c=LAWYERS.find(x=>x.id===id);
  if(!c)return '';
  const action=kind==='swap'?'swapCard':null;
  const art=deckFace('lawyer',c);
  const tag=action?'button':'article';
  return `<${tag} class="deck-hand-card" ${action?`data-action="${action}" data-index="${i}" data-target="${player.id}" aria-label="Заменить карту «${deckEscape(c.name)}» ${i+1}"`:''}><span class="deck-slot">КАРТА ${i+1}</span>${art}${action?'<span class="deck-hand-caption">Заменить карту ↗</span>':''}</${tag}>`;
 }).join('')}</div>`;
}
export function travelPreview(s,card=s.decision?.card){return travelRoute(s,card);}
function travelTile(n){
 const kind=AIRPORTS.includes(n)?'airport':TILE_BY_ID[n]?.kind;
 const src=CITY_BY_ID[n]?compactArt(`./assets/board-tiles/city-${n}.webp`):
   ['infra','swan','travel','lawyer','court','president'].includes(kind)?'./assets/board-tiles/tile-'+kind+'.webp':DESIGN_ASSETS[kind];
 return `<span class="folio-route-tile"><span class="folio-route-art">${src?`<img src="${src}" alt="" draggable="false">`:''}<b>${String(n).padStart(2,'0')}</b></span><strong>${deckTileLabel(n)}</strong></span>`;
}
export function travelDecisionLabel(route){
 return route?`Перейти на клетку ${String(route.to).padStart(2,'0')}`:'Выбрать маршрут';
}
function transferArrow(reverse=false){
 return `<svg class="folio-arrow ${reverse?'folio-arrow-reverse':''}" viewBox="0 0 56 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M4 12h46m-9-8c4 4 7 6 12 8-5 2-8 4-12 8"/><path d="m3 12 5-4 5 4-5 4Z" fill="currentColor"/>
 </svg>`;
}
function travelContent(s){
 const c=s.decision.card,route=travelRoute(s);
 const detail=route?`<div class="folio-route" aria-label="Маршрут ${route.from} → ${route.to}">${travelTile(route.from)}${transferArrow()}${travelTile(route.to)}</div>${route.income?`<p class="folio-note">За проход «Старта» · +${money(route.income)}</p>`:''}`:'';
 return `<article class="folio-game folio-travel" data-art="${c.id}">${referenceCorners()}<header class="folio-game-head"><span></span><h2>${deckTitle('travel',c)}</h2>${closeButton()}</header><div class="folio-game-body"><div class="folio-game-art">${cardArt('travel',c,{scene:true})}${referenceCorners()}</div><section class="folio-game-detail"><h3>${deckEscape(c.name)}</h3>${chapterDivider()}<p class="folio-play-description">${deckEscape(c.text)}</p>${detail}${deckButton(travelDecisionLabel(route),'travel',{disabled:!canControl(s)})}</section></div></article>`;
}

// The displayed forecast uses the same transition as the live action.
export function swanDecisionOptions(s){
 if(s.phase!=='decision'||s.decision?.kind!=='swan')return [];
 const id=actionPlayerId(s),p=s.players[id],c=s.decision.card,reverse=p.persona==='catherine_i',factor=p.persona==='catherine'?2:1;
 if(c.effect)return [{accept:true,label:'Разыграть карту',cash:p.cash,votes:getVotes(s,id),allowed:true,followup:true}];
 const choices=[{accept:true,label:c.penalty?(reverse?'Получить ':'Оплатить ')+money(c.penalty.cash):c.cost?'Вложиться · '+money(c.cost*factor):c.cash?'Получить '+money(c.cash*factor):'Получить поддержку'}];
 if(c.cost||c.penalty)choices.push({accept:false,label:c.penalty?(reverse?'Получить +'+c.penalty.votes+'% поддержки':'Принять −'+c.penalty.votes+'% поддержки'):'Отказаться от вложения'});
 return choices.map(option=>{
  try{const next=reduce(s,{type:'SWAN',accept:option.accept});return {...option,cash:next.players[id].cash,votes:getVotes(next,id),allowed:true};}
  catch{return {...option,cash:p.cash,votes:getVotes(s,id),allowed:false};}
 });
}
// The recipient, including the player chosen by Milyukov, determines the
// actual terms. Keep the catalogue copy unchanged for the deck library.
export function swanTerms(s){
 const c=s.decision.card,p=s.players[actionPlayerId(s)],bonus=p.persona==='catherine_i';
 if(c.penalty){
  const {cash,votes}=c.penalty;
  if(bonus)return {reverse:true,description:'Выберите бонус вместо штрафа',board:'+'+money(cash)+' или +'+votes+'% поддержки'};
  return {description:'Заплатите '+money(cash)+' или потеряйте '+votes+'% голосов до уплаты.',note:'Поздняя оплата · '+money(cash*2)};
 }
 if(c.effect==='penalty-die'||c.effect==='sabotage'){
  if(!bonus)return {description:c.text};
  const alternative=c.effect==='sabotage'?'постройте бесплатный штаб.':'бросьте кубик. За 1–3 получите +'+c.votes+'% поддержки.';
  return {description:'Получите '+money(c.cash)+' или '+alternative,note:'Поворот судьбы · Екатерина I'};
 }
 if(p.persona!=='catherine')return {description:c.text};
 const cost=c.cost?money(c.cost*2):'',votes=c.votes?'+'+c.votes*2+'% поддержки':'';
 let description;
 switch(c.effect){
 case 'vote-die':description=(cost?'Бросок за '+cost:'Бесплатный бросок')+'. За '+c.threshold+'–6 на кубике получите '+votes+'.';break;
 case 'free-hq':description='Можно бесплатно открыть до двух штабов в своих городах.';break;
 case 'free-infra':description='Бесплатно разместите '+c.objects*2+' объекта в городе соперника.';break;
 case 'cleanup':description='Уберите до двух чужих объектов в своих городах. Их застройщики попадут под следствие.';break;
 case 'factory':description='Получайте ещё '+money(c.cashPerLap*2)+' за каждый круг.';break;
 case 'travel':description='Возьмите две карты «Командировка» по очереди.';break;
 default:description=cost?cost+' за '+votes+'.':'Получите '+(c.cash?money(c.cash*2):votes)+'.';
 }
 return {description,note:'×2 · Способность Екатерины II'};
}
function swanContent(s){
 const d=s.decision,c=d.card,id=actionPlayerId(s),p=s.players[id];
 const {description,note,reverse}=swanTerms(s);
 const choices=swanDecisionOptions(s),choiceList=[];
 for(const [i,o] of choices.entries()){
  const action=o.accept?'swanYes':'swanNo';
  const major=reverse?o.accept?'+'+money(c.penalty.cash):'+'+c.penalty.votes+'% голосов':o.label;
  const minor=reverse?(o.accept?'В бюджет':'В поддержку'):o.followup?'':o.allowed?'Итог · '+money(o.cash)+' · '+o.votes+'% поддержки':'Недостаточно средств';
  const icon=reverse?`<span class="folio-bonus-icon"><img src="${deckAsset(o.accept?'coin':'people')}" alt=""></span>`:'';
  if(i&&reverse)choiceList.push('<span class="folio-or">или</span>');
  const forecast=o.allowed&&!o.followup?'После решения бюджет '+money(o.cash)+' и '+o.votes+'% поддержки.':'';
  choiceList.push(`<button class="deck-button folio-swan-choice ${i&&!reverse?'deck-button-secondary':''}" data-action="${action}" aria-label="${deckEscape(o.label)}" ${forecast?`aria-describedby="folio-swan-result-${i}"`:''} ${!o.allowed||!canControl(s)?'disabled':''}>${icon}<span><strong>${deckEscape(major)}</strong>${minor?`<small>${minor}</small>`:''}</span>${forecast?`<span id="folio-swan-result-${i}" class="folio-only-voice">${forecast}</span>`:''}</button>`);
 }
 const pass=p.persona==='milyukov'&&d.recipient===undefined?deckButton('Передать событие','swanPass',{secondary:true,disabled:!canControl(s)}):'';
 return `<article class="folio-game folio-swan ${reverse?'folio-reversal':''}" data-card="${c.id}">${referenceCorners()}<header class="folio-game-head"><div class="folio-event-player">${deckPortrait(p)}<strong>${deckEscape(p.name)}</strong></div><h2>${deckTitle('swan',c)}</h2>${closeButton()}</header><div class="folio-swan-illustration">${cardArt('swan',c,{scene:true})}${referenceCorners()}</div><h3 class="folio-plaque">${deckEscape(c.name)}</h3><section class="folio-swan-details">${reverse?'<div class="folio-ability"><span aria-hidden="true">❧</span> Поворот судьбы</div>':''}<p class="folio-play-description">${deckEscape(description)}</p><div class="folio-swan-options">${choiceList.join('')}</div>${note?`<p class="folio-note">${note}</p>`:''}${pass}</section></article>`;
}
function departureHeader(s){
 const {card,actor}=s.decision,player=s.players[actor],active=canControl(s);
 return `<header class="folio-game-head">
    <div class="departure-deck">${deckMark('travel')}<span>${DECK_NAMES.travel}</span><b>${deckFolio('travel',card)}</b></div>
    <div class="departure-person">${deckPortrait(player)}<div><small>${active?'Ваш ход':'Ход игрока'}</small><strong>${deckEscape(player.name)}</strong></div></div>
    <div class="departure-tools">${closeButton()}</div>
   </header>`;
}
// A gate is the origin of the next roll. The city on its ticket is step one.
function departureChoice(s){
 const {card}=s.decision,active=canControl(s);
 const options=cardChoice(s).map(option=>({option,exit:EXITS.find(e=>String(e.value)===option.value)}));
 const routes=options.map(({option:o,exit})=>{
  const gate=String(exit.position).padStart(2,'0');
  const label=deckEscape(o.label+', выход '+gate+'. Первый шаг — '+o.details+'.');
  return `<button type="button" class="departure-ticket" id="gate-${exit.value}" data-action="cardChoice" data-value="${exit.value}" aria-label="${label}" ${!active||o.disabled?'disabled':''}>
    <img src="${compactArt(arrivalScenes[exit.value-1])}" alt="" draggable="false">
    <span class="departure-gate">Выход <b>${gate}</b></span>
    <span class="departure-crest" aria-hidden="true"></span>
    <span class="departure-name"><strong>${deckEscape(exit.wheelLabel)}</strong>
     <span><em>Первый шаг</em><em>1-й шаг</em><i aria-hidden="true"></i><b>${deckEscape(o.details)}</b></span>
    </span>
    <svg class="departure-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
   </button>`;
 }).join('');
 // Each wooden sign is another hit area for its ticket, not a second action.
 const lettering=options.map(({exit})=>
  `<label for="gate-${exit.value}">${deckEscape(exit.district)}</label>`
 ).join('');
 return `<article class="departure-folio" data-card="${deckEscape(card.id)}">
   ${departureHeader(s)}
   <div class="departure-cover">
    <div class="departure-art" aria-hidden="true">
     <img src="${deckAsset('airfield')}" alt="" draggable="false">
     ${lettering}
    </div>
    <h2><svg viewBox="0 0 176 56" aria-hidden="true" fill="currentColor">
     <path d="M0 14h61l3 5H8zm13 9h51l3 5H21zm14 9h40l5 5H36zm149-18h-61l-3 5h56zm-13 9h-51l-3 5h46zm-14 9h-40l-5 5h36Z"/>
     <circle cx="88" cy="26" r="21.5" stroke="currentColor" stroke-width="1.5" fill="none"/>
     <path d="M88 0l2 5h-4zm0 54-2-5h4zM72 30v-3l13-8c0-16 6-16 6 0l13 8v3l-13-4-1 10 5 4v2l-7-2-7 2v-2l5-4-1-10Z"/>
    </svg>${deckEscape(card.name)}</h2>
   </div>
   <section class="departure-options" aria-labelledby="departure-heading">
    <div class="departure-prompt"><h3 id="departure-heading">Выберите округ</h3>
     <p>Бросок начнётся с выбранного выхода.</p></div>
    <div class="departure-grid">${routes}</div>
   </section>
  </article>`;
}
function choiceButton(s,o){
 const purpose=s.decision.purpose;
 const city=CITY_BY_ID[o.value.split(':')[0]]?.position;
 const panorama=city?`<img class="fp-panorama" src="${compactArt(`./assets/board-tiles/city-${city}.webp`)}" alt="" loading="lazy" decoding="async" draggable="false">`:'';
 const label=deckEscape(o.label);
 let details=o.details?`<small>${deckEscape(o.details)}</small>`:'';
 if(city&&(purpose==='infra'||purpose==='legal-infra')){
  const region=s.regions[city],{amount}=ownerReceipts(region);
  details=`<small>${deckEscape(o.details)} · ${cityTierShort(region)}</small>
   <small>Остановка · <span>${money(cityFee(s,city))}</span></small>
   <small class="works-earned">${region.rentPartial?'С обновления':'Доход<span class="works-payee"> владельца</span>'} · <span>${amount}</span></small>`;
 }
 const body=`${panorama}<span class="fp-option"><strong>${label}</strong>${details}</span>`;
 return deckButton(body,'cardChoice',{disabled:o.disabled||!canControl(s),attrs:'data-value="'+deckEscape(o.value)+'"'});
}
function cardChoiceContent(s){
 const d=s.decision,c=d.card;
 if(d.deck==='travel'&&d.purpose==='swap')return lawyerSwapContent(s);
 if(d.deck==='travel'&&d.purpose==='airport')return departureChoice(s);
 if(d.deck==='travel'&&['visit','follow'].includes(d.purpose))return routeTickets(s,departureHeader(s));
 const options=cardChoice(s).map(o=>choiceButton(s,o)).join('');
 const pages=folioPages(`<div class="folio-choice-list" aria-label="Варианты решения">${options}</div>`,'Страницы вариантов');
 return `<article class="folio-game folio-followup" data-deck="${d.deck}">${referenceCorners()}
  <header class="folio-game-head"><div class="folio-event-player">${deckPortrait(s.players[d.actor])}<strong>${deckEscape(s.players[d.actor].name)}</strong></div><h2>${deckTitle(d.deck,c)}</h2>${closeButton()}</header>
  <div class="folio-game-body"><div class="folio-game-art">${cardArt(d.deck,c,{scene:true})}</div>
   <section class="folio-game-detail"><h3>${deckEscape(c.name)}</h3>${chapterDivider()}
    <p class="folio-play-description">${deckEscape(d.prompt||c.text)}</p>${pages}
   </section>
  </div>
 </article>`;
}
export function deckEventContent(s){
 const d=s.decision;
 if((d?.kind==='swan'||d?.kind==='cardChoice'&&d.deck==='swan')&&isDieCard(d.card))return swanCheck(s);
 if(s.decision?.kind==='cardChoice'&&s.decision.purpose==='freedom')return freedomContent(s);
 if(s.decision?.kind==='travel')return travelContent(s);
 if(s.decision?.kind==='swan')return swanContent(s);
 if(s.decision?.kind==='cardChoice')return cardChoiceContent(s);
 return '';
}
export function swanDebtContent(s,id){
 const p=s.players[id];if(!p.swanDebts?.length)return '';
 return `<section class="swan-debts"><h3>Сохранённые события</h3><p>Штраф действует до оплаты. Оплатить можно в свой ход перед броском или после основного действия.</p>${p.swanDebts.map((key,index)=>{
  const c=SWAN.find(x=>x.id===key);if(!c)return '';
  if(!c.penalty)return `<div class="deck-balance"><span><strong>${deckEscape(c.name)}</strong><small> Штраф поддержки · −${c.votes}%</small></span></div>`;
  return `<div class="deck-balance"><span><strong>${deckEscape(c.name)}</strong><small> −${c.penalty.votes}% поддержки</small></span>${deckButton('Оплатить · '+money(c.penalty.cash*2),'swanSettle',{disabled:id!==s.current||p.bot||!canSettleSwan(s,index),attrs:`data-index="${index}"`})}</div>`;
 }).join('')}</section>`;
}

export function retainedCampaignCards(p){
 const events=Object.entries(p.retainedSwan||{}).map(([id,count])=>{
  const card=SWAN.find(item=>item.id===id);
  if(!card)return '';
  const details=id==='factory'?'+'+money(count*200)+' за круг':(count>0?'+':'')+count+'% поддержки';
  return `<div class="deck-balance"><span><strong>${deckEscape(card.name)}</strong><small> · ${details}</small></span><small>Чёрный лебедь</small></div>`;
 }).join('');
 const people=(p.extraPersonas||[]).map(id=>PERSONAS[id]?`<div class="deck-balance"><span><strong>${deckEscape(PERSONAS[id].name)}</strong></span><small>Карта личности</small></div>`:'').join('');
 return events||people?`<section class="swan-debts"><h3>Карты, оставшиеся у вас</h3>${events}${people}</section>`:'';
}
export function campaignCardCount(p){
 return p.hand.length+(p.swanDebts?.length||0)+Object.keys(p.retainedSwan||{}).length+(p.extraPersonas?.length||0);
}

export function courtResult(before,after,a){
 if(!['LAW_SUE','KERENSKY_RESPONSE','COURT_RESPONSE'].includes(a.type)||a.accept===false)return null;
 const d=before.decision,result=after.decision?.caseResult;
 const plaintiff=before.players[result?.plaintiff??(a.type==='LAW_SUE'?before.current:d.actor)];
 const defendant=before.players[result?.defendant??(a.type==='LAW_SUE'?a.target??before.players.find(p=>p.id!==before.current).id:d.target)];
 if(!plaintiff||!defendant)return null;
 const card=LAWYERS.find(c=>c.id===(result?.cardId??defendant.hand?.[a.index]));
 if(!card)return null;
 const changes=[plaintiff,defendant].map(p=>({
  id:p.id,cash:after.players[p.id].cash-p.cash,votes:getVotes(after,p.id)-getVotes(before,p.id),
  jail:result?.jail?.includes(p.id)??(after.players[p.id].jail>p.jail)
 }));
 return {card,plaintiff,defendant,changes,text:result?.text||after.decision?.text,verdict:result?.verdict||after.decision?.verdict};
}
function trialParticipant(player,role,change,showDelta){
 const name=player.persona==='lenin'?'Ленин':player.name;
 const cash=showDelta&&change?.cash?`<small class="court-${change.cash<0?'loss':'gain'}">${change.cash<0?'−':'+'}${money(Math.abs(change.cash))}</small>`:'';
 const votes=change?.votes?`<small>${change.votes>0?'+':''}${change.votes}% поддержки</small>`:'';
 return `<div class="folio-party">${deckPortrait(player)}<strong>${deckEscape(name)}</strong><i>${role}</i>${cash}${votes}</div>`;
}
function rulingDescription(card,choice,changes,exchange,towardDefendant){
 if(exchange)return towardDefendant?'Истец платит ответчику':'Ответчик платит истцу';
 if(card.effect==='legal-infra')return choice?'Истец бесплатно размещает объект в городе ответчика.':'У ответчика нет подходящего города для размещения объекта.';
 if(card.effect==='legal-hq')return choice?'Можно открыть бесплатный штаб в своём городе.':'Выплаты из казны. Нет городов для нового штаба.';
 if(card.effect==='both-start')return changes.some(p=>p.jail)?'Истец переходит на «Старт».':'Оба участника переходят на «Старт».';
 if(card.award)return 'Оба участника получают выплату из казны.';
 if(card.bothLevy)return changes.every(p=>p.cash<0)?'Оба участника платят в казну.':'Сбор в казну платит только ответчик.';
 if(card.levy&&changes.some(p=>p.cash<0))return 'Истец платит ответчику и в казну.';
 if(card.treasury&&changes.some(p=>p.cash<0))return 'Истец платит судебные издержки.';
 if(card.payer)return 'Повторная выплата отменена.';
 if(card.jail==='both')return 'Суд признал вину обеих сторон.';
 return card.text;
}
export function deckVerdictContent(s,result){
 const {card,plaintiff,defendant,changes}=result;
 const payer=changes.find(p=>p.cash<0),payee=changes.find(p=>p.cash>0),jailed=changes.filter(p=>p.jail);
 const exchange=!!(payer&&payee&&payer.cash===-payee.cash);
 const towardDefendant=payer?.id===plaintiff.id;
 const choice=s.decision?.kind==='cardChoice'&&s.decision.deck==='lawyer'&&s.decision.card.id===card.id;
 const proceed=choice&&canControl(s);
 const payment=rulingDescription(card,choice,changes,exchange,towardDefendant);
 const note=result.text?.match(/Способность [^.]+\./g)?.join(' ');
 const investigation=jailed.length?'Под следствием · '+jailed.map(p=>deckEscape(s.players[p.id].name)).join(', '):'Без следствия';
 const reward=canSwapAfterCourt(s)&&canControl(s)&&viewerId(s)===s.current;
 const label=proceed?'Выбрать город':reward?'Выбрать карту для обмена':s.decision?.kind==='courtAccusation'?'Следующий участник':s.decision?.kind==='lawyerSecond'?'Продолжить · доступен второй иск':'Продолжить';
 const transfer=exchange?`<strong>${money(payee.cash)}</strong>${transferArrow(!towardDefendant)}`:deckMark('lawyer');
 return `<article class="folio-game folio-verdict">${referenceCorners()}
  <header class="folio-game-head"><h2>${deckTitle('lawyer',card)}</h2>${closeButton()}</header>
  <div class="folio-game-body">
   <div class="folio-game-art">${cardArt('lawyer',card,{scene:true})}${referenceCorners()}</div>
   <section class="folio-game-detail">
    <h3>${deckEscape(card.name)}</h3>${chapterDivider()}
    <p class="folio-play-description">${deckEscape(payment)}</p>
    <div class="folio-parties">
     ${trialParticipant(plaintiff,'Истец',changes.find(p=>p.id===plaintiff.id),!exchange)}
     <div class="folio-verdict-payment">${transfer}</div>
     ${trialParticipant(defendant,'Ответчик',changes.find(p=>p.id===defendant.id),!exchange)}
    </div>
    <p class="folio-investigation ${jailed.length?'has-investigation':''}">${investigation}</p>
    ${note?`<p class="folio-legal-notes">${deckEscape(note)}</p>`:''}
    ${deckButton(label,proceed?'eventCard':reward?'swap':'close')}
   </section>
  </div>
 </article>`;
}
export function deckDock(kind){return `<button class="deck-dock-preview" data-action="eventCard" aria-label="Открыть карту «${DECK_NAMES[kind]}»"><span>${deckBack(kind)}</span><div><strong>${DECK_NAMES[kind]}</strong><em>Открыть карту ↗</em></div></button>`;}
export function courtOfferContent(s){
 const d=s.decision,actor=s.players[d.actor],target=s.players[d.target];
 return `<div class="court-offer"><div class="court-offer-art">${cardArt('lawyer',LAWYERS[13],{scene:true})}</div><span class="deck-eyebrow">ОСТАНОВКА · КЛЕТКА 12</span><h3>Предъявить обвинение?</h3><div class="deck-parties">${[actor,target].map((p,i)=>`<div>${deckPortrait(p)}<small>${i?'НА КЛЕТКЕ':'РЕШАЕТ'}</small><strong>${deckEscape(p.name)}</strong></div>`).join('<b class="deck-versus">◆</b>')}</div><p>${deckEscape(target.name)} пока не под следствием. Для обвинения выберите вслепую одну из двух карт «Юрист».</p><p class="court-offer-warning">Карта может обязать вас заплатить или отправить под следствие.</p><div class="deck-actions">${deckButton('Обвинить','courtAccuse')}${deckButton('Не обвинять','courtDecline',{secondary:true})}</div><small class="court-offer-order">После ответов соперников ход продолжается.</small></div>`;
}

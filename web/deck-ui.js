import {compactArt} from './asset-variants.js';
import {folioPages} from './folio-pages.js';
import {lawyerBadge} from './campaign-hand.js';
import {freedomContent} from './freedom.js';
import {canSwapAfterCourt,SWAN,TRAVEL,LAWYERS,PERSONAS,AIRPORTS,EXITS,CITY_BY_ID,TILE_BY_ID,actionPlayerId,getVotes,money,tileName,canSettleSwan,reduce,travelRoute,cardChoice,canControl,viewerId} from './engine.js';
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
export function lawyerSwapContent(s){
 const decision=s.decision;
 const reward=canSwapAfterCourt(s);
 const political=decision?.kind==='politicalSwap';
 const travel=decision?.kind==='cardChoice'&&decision.deck==='travel'&&decision.purpose==='swap';
 const player=s.players[actionPlayerId(s)];
 const own=!player.bot&&viewerId(s)===player.id;
 const choices=travel?cardChoice(s):[];
 const cards=own?player.hand.map((id,index)=>{
  const card=LAWYERS.find(entry=>entry.id===id);
  if(!card)return '';
  const option=choices.find(entry=>entry.value===String(index));
  const disabled=!canControl(s)||(travel&&(!option||option.disabled));
  const attrs=(travel?'data-value':'data-index')+'="'+index+'" aria-label="Заменить карту «'+deckEscape(card.name)+'»"';
  return lawyerSwapFace(card,deckButton('Заменить',travel?'cardChoice':'swapCard',{disabled,attrs}));
 }).join(''):'';
 const stay=political?deckButton('Оставить обе карты','politicalPass',{secondary:true,disabled:!canControl(s)}):reward?deckButton(s.extraRoll?'Оставить обе и бросить ещё раз':'Оставить обе и завершить ход','end',{secondary:true,disabled:!canControl(s)}):travel?deckButton('Оставить обе карты','cardChoice',{secondary:true,disabled:!canControl(s),attrs:'data-value="continue"'}):deckButton('Отмена','close',{secondary:true});
 return lawyerSwapPanel({
  heading:'Замена карты «Юрист»',
  source:political?'Аэропорт · Политическая рулетка':reward?'Дело выиграно · Клетка 12':travel?'Командировка «Справедливость» · Клетка 12':'Судебная практика',
  description:!cards?'Карты видит только их владелец.':reward?'Обменяйте одну карту на случайную из колоды или оставьте обе.':travel
   ?'Вы не задержаны. Можно обменять одну карту «Юрист» на случайную.'
   :'Выберите карту для обмена на случайную из колоды «Юрист».',
  cards,footer:own?stay:''
 });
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
export function lawyerCards(player,kind='view'){
 const closed=kind==='sue',lead=closed?'Выберите одну из двух закрытых карт. Решение суда откроется после выбора.':kind==='swap'?'Выберите, какую карту заменить. Новую карту увидите только вы.':'Эти карты определяют исход судебных дел против вашей кампании.';
 return `<div class="deck-hand-intro">${deckPortrait(player)}<div><span class="deck-eyebrow">${closed?'ОТВЕТЧИК':'ЮРИСТ'}</span><h3>${deckEscape(player.name)}</h3><p>${lead}</p></div></div><div class="deck-hand ${closed?'deck-hand-closed':''}">${(closed?[null,null]:player.hand).map((id,i)=>{
  const c=closed?null:LAWYERS.find(x=>x.id===id);
  if(!closed&&!c)return '';
  const action=closed?'sueCard':kind==='swap'?'swapCard':null;
  const art=closed?`<span class="deck-back">${deckBack('lawyer')}</span>`:deckFace('lawyer',c);
  const tag=action?'button':'article';
  return `<${tag} class="deck-hand-card ${closed?'is-closed':''}" ${action?`data-action="${action}" data-index="${i}" data-target="${player.id}" aria-label="${closed?'Выбрать закрытую карту':`Заменить карту «${deckEscape(c.name)}»`} ${i+1}"`:''}><span class="deck-slot">КАРТА ${i+1}</span>${art}${action?`<span class="deck-hand-caption">${closed?'Выбрать карту':'Заменить карту'} ↗</span>`:''}</${tag}>`;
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
function swanContent(s){
 const d=s.decision,c=d.card,id=actionPlayerId(s),p=s.players[id],reverse=!!c.penalty&&p.persona==='catherine_i';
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
 const note=c.penalty&&!reverse?'Поздняя оплата · '+money(c.penalty.cash*2):p.persona==='catherine'&&!c.penalty?'Екатерина II удваивает положительные эффекты и затраты.':'';
 const description=reverse?'Вместо штрафа выберите один бонус':c.penalty?`Заплатите ${money(c.penalty.cash)} или потеряйте ${c.penalty.votes}% голосов до уплаты.`:c.text;
 const pass=p.persona==='milyukov'&&d.recipient===undefined?deckButton('Передать событие','swanPass',{secondary:true,disabled:!canControl(s)}):'';
 return `<article class="folio-game folio-swan ${reverse?'folio-reversal':''}" data-card="${c.id}">${referenceCorners()}<header class="folio-game-head"><div class="folio-event-player">${deckPortrait(p)}<strong>${deckEscape(p.name)}</strong></div><h2>${deckTitle('swan',c)}</h2>${closeButton()}</header><div class="folio-swan-illustration">${cardArt('swan',c,{scene:true})}${referenceCorners()}</div><h3 class="folio-plaque">${deckEscape(c.name)}</h3><section class="folio-swan-details">${reverse?'<div class="folio-ability"><span aria-hidden="true">❧</span> Поворот судьбы</div>':''}<p class="folio-play-description">${deckEscape(description)}</p><div class="folio-swan-options">${choiceList.join('')}</div>${note?`<p class="folio-note">${note}</p>`:''}${pass}</section></article>`;
}
function choiceButton(s,o){
 const purpose=s.decision.purpose;
 const exit=purpose==='airport'?EXITS.find(x=>String(x.value)===o.value):null;
 const city=exit?.city??(purpose==='follow'?null:CITY_BY_ID[o.value.split(':')[0]]?.position);
 const panorama=city?`<img class="fp-panorama" src="${compactArt(`./assets/board-tiles/city-${city}.webp`)}" alt="" loading="lazy" decoding="async" draggable="false">`:'';
 const person=purpose==='follow'?s.players.find(p=>String(p.id)===o.value):null;
 const label=exit?deckEscape(exit.wheelLabel)+'<span> федеральный округ</span>':deckEscape(o.label);
 const details=o.details?`<small>${deckEscape(o.details)}</small>`:'';
 const body=`${panorama}<span class="fp-option">${person?deckPortrait(person):''}<strong>${label}</strong>${details}</span>`;
 return deckButton(body,'cardChoice',{disabled:o.disabled||!canControl(s),attrs:'data-value="'+deckEscape(o.value)+'"'});
}
function cardChoiceContent(s){
 const d=s.decision,c=d.card;
 if(d.deck==='travel'&&d.purpose==='swap')return lawyerSwapContent(s);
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
 return `<div class="folio-party">${deckPortrait(player)}<strong>${deckEscape(name)}</strong><i>${role}</i>${showDelta&&change?.cash?`<small>${change.cash<0?'−':'+'}${money(Math.abs(change.cash))}</small>`:''}${change?.votes?`<small>${change.votes>0?'+':''}${change.votes}% поддержки</small>`:''}</div>`;
}
export function deckVerdictContent(s,result){
 const {card,plaintiff,defendant,changes}=result;
 const payer=changes.find(p=>p.cash<0),payee=changes.find(p=>p.cash>0),jailed=changes.filter(p=>p.jail);
 const exchange=!!(payer&&payee&&payer.cash===-payee.cash);
 const towardDefendant=payer?.id===plaintiff.id;
 const payment=exchange?(towardDefendant?'Истец платит ответчику':'Ответчик платит истцу'):(result.text||card.text).replace(/ ?(?:Под следствием: [^.]+|Без следствия)\./g,'');
 const note=exchange?result.text?.match(/Способность [^.]+\./g)?.join(' '):'';
 const investigation=jailed.length?'Под следствие: '+jailed.map(p=>deckEscape(s.players[p.id].name)).join(', '):'✓ Без следствия';
 const reward=canSwapAfterCourt(s)&&canControl(s)&&viewerId(s)===s.current;
 const label=reward?'Выбрать карту для обмена':s.decision?.kind==='courtAccusation'?'Следующий участник':s.decision?.kind==='lawyerSecond'?'Продолжить · доступен второй иск':'Продолжить';
 return `<article class="folio-game folio-verdict">${referenceCorners()}<header class="folio-game-head"><h2>${deckTitle('lawyer',card)}</h2>${closeButton()}</header><div class="folio-game-body"><div class="folio-game-art">${cardArt('lawyer',card,{scene:true})}${referenceCorners()}</div><section class="folio-game-detail"><h3>${deckEscape(card.name)}</h3>${chapterDivider()}<p class="folio-play-description">${deckEscape(payment)}</p><div class="folio-parties">${trialParticipant(plaintiff,'Истец',changes.find(p=>p.id===plaintiff.id),!exchange)}<div class="folio-verdict-payment">${exchange?`<strong>${money(payee.cash)}</strong>${transferArrow(!towardDefendant)}`:'<span aria-hidden="true">◆</span>'}</div>${trialParticipant(defendant,'Ответчик',changes.find(p=>p.id===defendant.id),!exchange)}</div><p class="folio-investigation ${jailed.length?'has-investigation':''}">${investigation}</p>${note?`<p class="folio-legal-notes">${deckEscape(note)}</p>`:''}${deckButton(label,reward?'swap':'close')}</section></div></article>`;
}
export function deckDock(kind){return `<button class="deck-dock-preview" data-action="eventCard" aria-label="Открыть карту «${DECK_NAMES[kind]}»"><span>${deckBack(kind)}</span><div><strong>${DECK_NAMES[kind]}</strong><em>Открыть карту ↗</em></div></button>`;}
export function courtOfferContent(s){
 const d=s.decision,actor=s.players[d.actor],target=s.players[d.target];
 return `<div class="court-offer"><div class="court-offer-art">${cardArt('lawyer',LAWYERS[13],{scene:true})}</div><span class="deck-eyebrow">ОСТАНОВКА · КЛЕТКА 12</span><h3>Предъявить обвинение?</h3><div class="deck-parties">${[actor,target].map((p,i)=>`<div>${deckPortrait(p)}<small>${i?'КАНДИДАТ НА КЛЕТКЕ':'РЕШЕНИЕ ПРИНИМАЕТ'}</small><strong>${deckEscape(p.name)}</strong></div>`).join('<b class="deck-versus">◆</b>')}</div><p>${deckEscape(target.name)} пока не под следствием. Для обвинения выберите вслепую одну из двух карт «Юрист».</p><p class="court-offer-warning">Карта может обязать вас заплатить или отправить под следствие.</p><div class="deck-actions">${deckButton('Обвинить','courtAccuse')}${deckButton('Не обвинять','courtDecline',{secondary:true})}</div><small class="court-offer-order">После ответов соперников ход продолжается.</small></div>`;
}

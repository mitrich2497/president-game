import {canControl,canSettleSwan,catalogueCard,money,PERSONAS,viewerId} from './engine.js';
import {cardArt,deckMark,deckEscape as esc,DECK_NAMES} from './deck-folio.js';
import {DESIGN_ASSETS,PORTRAIT_ASSETS} from './design-assets.js';
import {referenceCorners} from './reference-art.js';

const pageSize=4;
const groups={all:'Все',lawyer:DECK_NAMES.lawyer,swan:DECK_NAMES.swan,persona:'Личности'};
const tones={win:['+','В вашу пользу'],draw:['=','Нейтрально'],loss:['−','Против вас']};

// The owner of a lawyer card is the defendant. For joint decisions show
// the effect on the owner, including both transfers on the trip to Start.
export function lawyerOutcome(c){
 if(!c||!catalogueCard('lawyer',c.id))return null;
 if(c.payer==='defendant'||c.effect==='legal-infra'||['both','defendant'].includes(c.jail))return 'loss';
 if(c.payer==='plaintiff'||c.jail==='plaintiff'||c.votes==='defendant')return 'win';
 const net=(c.award||0)-(c.bothLevy||0);
 return net>0?'win':net<0?'loss':'draw';
}
export function lawyerBadge(card){
 const tone=lawyerOutcome(card);
 if(!tone)return '';
 const [mark,text]=tones[tone];
 return `<small class="ch-verdict ch-${tone}" aria-label="${text}" title="${text} · Без учёта способностей"><b aria-hidden="true">${mark}</b><em>${text}</em></small>`;
}

// No target parameter. A local hand follows the acting human. In an online
// game only the viewer's seat is eligible, including during an opponent's turn.
export function campaignHand(s){
 const player=s.players[viewerId(s)];
 if(!player||player.bot)return null;
 const cards=[];
 const add=(kind,id,details={})=>{
  const card=kind==='persona'?Object.hasOwn(PERSONAS,id)&&PERSONAS[id]:catalogueCard(kind,id);
  if(card)cards.push({kind,id,card,...details});
 };
 for(const id of player.hand||[])add('lawyer',id);
 player.swanDebts?.forEach((id,index)=>add('swan',id,{
  debt:index,canPay:player.id===s.current&&canControl(s)&&canSettleSwan(s,index)
 }));
 for(const [id,value] of Object.entries(player.retainedSwan||{}))add('swan',id,{value});
 for(const id of player.extraPersonas||[])add('persona',id);
 return {name:player.name,persona:player.persona,cash:player.cash,cards};
}

const amount=n=>money(n).replaceAll(' ','\u00a0');
function legalRows(c){
 const rows=[];
 if(c.payer==='defendant')rows.push(['money','Вы платите истцу '+amount(c.amount)]);
 if(c.payer==='plaintiff')rows.push(['money','Истец платит '+(c.treasury?'в казну ':'вам ')+amount(c.amount)]);
 if(c.levy)rows.push(['money','Истец платит в казну '+amount(c.levy)]);
 if(c.effect==='legal-infra')rows.push(['building','Истец ставит объект в вашем городе, если может']);
 if(c.effect==='both-start')rows.push(['flag','Оба переходят на «Старт»']);
 if(c.award)rows.push(['money','Каждый получает '+amount(c.award)]);
 if(c.bothLevy)rows.push(['money','Каждый платит '+amount(c.bothLevy)]);
 if(c.effect==='legal-hq')rows.push(['building','Каждый может бесплатно построить штаб']);
 if(c.votes)rows.push(['votes',(c.votes==='defendant'?'Вы получаете':'Истец получает')+' +1% поддержки']);
 if(c.jail)rows.push(['court',({defendant:'Вы попадаете',plaintiff:'Истец попадает',both:'Оба попадают'})[c.jail]+' под следствие']);
 if(!rows.length)rows.push(['court',c.text]);
 return rows;
}
const signed=value=>(value>0?'+':value<0?'−':'')+Math.abs(value)+'%';
const debtCost=c=>c.penalty.cash*2;
function summary(entry,hand){
 const {kind,card:c,value,debt,canPay}=entry;
 if(kind==='lawyer')return {rows:legalRows(c),note:'Вы — ответчик. Способности могут изменить исход.'};
 if(kind==='persona')return {rows:[['book',c.ability]],note:'Дополнительная карта не даёт второй способности.'};
 if(debt!==undefined){
  const rows=[['votes',signed(-(c.penalty?.votes??c.votes))+' поддержки'+(c.penalty?' до оплаты':'')]];
  if(!c.penalty)return {rows};
  const cost=debtCost(c);
  const note=hand.cash<cost?'Недостаточно средств.':'Оплата в свой ход до броска или после действия.';
  const pay=`<button data-action="swanSettle" data-index="${debt}" class="ch-pay" ${canPay?'':'disabled'}>Оплатить · ${money(cost)}</button>`;
  return {rows,note,pay};
 }
 const effect=c.effect==='factory'?['money','+'+amount(c.cashPerLap*value)+' за каждый круг']:['votes',signed(value)+' поддержки'];
 return {rows:[effect],note:'Эффект карты уже учтён в кампании.'};
}

const flourish='<svg class="ch-leaf" viewBox="0 0 100 38" aria-hidden="true" fill="currentColor"><path d="M2 28C28 4 43 14 64 25S91 35 99 30C82 40 71 33 55 27S30 12 2 28M15 30C39 20 57 34 68 35C51 26 33 20 15 30M94 30C76 28 76 9 59 7C42 5 41 16 49 16C53 16 54 12 50 11C56 10 60 17 67 22Q82 33 94 30M90 28C80 23 85 12 70 3Q77 23 90 28M25 14Q32 6 39 8Q34 16 25 14"/></svg>';
const trimmed=label=>flourish+label+flourish;
const personSeal='<span class="folio-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="16" cy="11" r="6"/><path d="M5 26q2-7 11-7t11 7z"/></svg></span>';
const seal=kind=>kind==='persona'?personSeal:deckMark(kind);
const magnify='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="9" cy="9" r="6.6"/><path d="M14 14l8 8"/></svg>';
function badge(entry){
 if(entry.kind==='lawyer')return lawyerBadge(entry.card);
 if(entry.kind==='persona')return '<small class="ch-status">Личность</small>';
 const status=entry.debt!==undefined?(entry.card.penalty?'К оплате':'Штраф'):'Чёрный лебедь';
 return `<small class="ch-status">${status}</small>`;
}
const portrait=id=>`<img src="${PORTRAIT_ASSETS[id]}" alt="" draggable="false">`;
// The hand shows the base effect from its owner's point of view. Full
// transfers, conditions and exceptions stay in the reader.
function preview(entry){
 const {kind,card:c,value,debt}=entry;
 if(kind==='persona')return [c.era,'Без нового бонуса'];
 if(kind==='swan'){
  if(debt!==undefined)return [signed(-(c.penalty?.votes??c.votes))+' поддержки',c.penalty?'Долг '+amount(debtCost(c)):'Штраф'];
  if(c.effect==='factory')return ['+'+amount(c.cashPerLap*value),'За каждый круг'];
  return [signed(value)+' поддержки','Уже учтено'];
 }
 const jail={both:'Оба под следствием',defendant:'Вы под следствием',plaintiff:'Истец под следствием'}[c.jail];
 if(c.effect==='legal-infra')return ['Объект истца',jail||'В вашем городе'];
 if(c.treasury)return ['Истец платит',amount(c.amount)+' в казну'];
 if(c.payer){
  const pay=c.payer==='defendant';
  const support=c.votes==='plaintiff'?'Истцу +1%':'Вам +1%';
  const transfer=c.levy?'Сбор с истца':pay?'Вы платите истцу':'Истец платит вам';
  return [(pay?'−':'+')+amount(c.amount),jail||(c.votes?support:transfer)];
 }
 if(c.award||c.bothLevy){
  const net=(c.award||0)-(c.bothLevy||0);
  const joint={'both-start':'Оба на «Старт»','legal-hq':'Штаб бесплатно'}[c.effect];
  return [(net>0?'+':'−')+amount(Math.abs(net)),jail||joint||(net>0?'Каждому':'С каждого')];
 }
 return jail?['Без выплат',jail]:['Дело закрыто','Без последствий'];
}
function illustration(entry,showName){
 const {card,kind,id}=entry;
 const long=card.name.split(' ').some(word=>word.length>12);
 const art=kind==='persona'?portrait(id):cardArt(kind,card,{scene:true,mount:true});
 const [effect,note]=showName?preview(entry):[];
 return `<span class="ch-picture ch-${kind}" data-deck="${kind}" data-art="${id}">${art}${showName?seal(kind):''}
  <span class="ch-label">${badge(entry)}
  ${showName?`<strong class="ch-name${long?' ch-long':''}">${esc(card.name)}</strong>
   <span class="ch-effect">${esc(effect)}</span><span class="ch-hint">${esc(note)}</span>`:''}</span></span>`;
}
function arrow(step,label){
 return `<button data-hand="step" data-step="${step}" class="ch-arrow" aria-label="${label}">${step===1?'›':'‹'}</button>`;
}
function gallery(hand,cards,group,index){
 const start=Math.floor(index/pageSize)*pageSize,visible=cards.slice(start,start+pageSize);
 const single=hand.cards.every(c=>c.kind===hand.cards[0].kind);
 const tabs=Object.entries(groups).map(([key,title])=>{
  const n=key==='all'?hand.cards.length:hand.cards.filter(c=>c.kind===key).length;
  if(!n)return '';
  if(single)return key==='all'?'':'<span class="ch-single">'+title+' · '+n+'</span>';
  return `<button data-hand="filter" data-group="${key}" aria-pressed="${group===key}">${title} <b>${n}</b></button>`;
 }).join('');
 const faces=visible.map((entry,i)=>`<button class="ch-card" data-deck="${entry.kind}" data-hand="read" data-index="${i+start}" aria-current="${i+start===index}"><span class="folio-sr">${esc(groups[entry.kind])} · </span>${illustration(entry,true)}</button>`).join('');
 const pages=cards.length>pageSize;
 const hint=visible.some(entry=>entry.kind==='lawyer')?'Вы — ответчик. Способности могут изменить исход дела.':'';
 return `<div class="ch-owner">${portrait(hand.persona)}<strong>${trimmed(esc(hand.name))}</strong></div>
  <div class="ch-tabs" role="group" aria-label="Виды карт">${tabs}</div>
  <div class="ch-grid" data-count="${visible.length}">${faces||'<p>На руках пока нет карт.</p>'}</div>
  ${cards.length?`<div class="ch-guide">${pages?arrow(-1,'Предыдущие карты'):''}
   <div><strong>${pages?`Страница ${start/pageSize+1} из ${Math.ceil(cards.length/pageSize)}`:magnify+'Нажмите на карту для просмотра'}</strong>
   ${hint?`<span>${hint}</span>`:''}</div>
   ${pages?arrow(1,'Следующие карты'):''}
  </div>`:''}`;
}
function reader(hand,cards,index){
 const entry=cards[index],{kind,card}=entry;
 const {rows,note,pay}=summary(entry,hand);
 const symbol=kind==='persona'?'':`<img src="${DESIGN_ASSETS[kind]}" alt="">`;
 const label=kind==='persona'?card.era:groups[kind];
 return `<div class="ch-focus" data-deck="${kind}">${illustration(entry,false)}
  <article class="ch-details">
   <div class="ch-category">${symbol}<strong>${trimmed(esc(label))}</strong></div>
   <h3>${esc(card.name)}</h3>
   <ul>${rows.map(([icon,line])=>`<li><i class="ch-icon ch-icon-${icon}" aria-hidden="true"></i><span>${esc(line)}</span></li>`).join('')}</ul>
   ${pay||''}${note?`<small class="ch-note">${note}</small>`:''}
  </article>
 </div>
 ${cards.length>1?`<div class="ch-page">${arrow(-1,'Предыдущая карта')}<b>${index+1} из ${cards.length}</b>${arrow(1,'Следующая карта')}</div>`:''}
 <div class="ch-actions"><button class="ch-primary" data-hand="back">${trimmed('К моим картам')}</button></div>`;
}

export function openCampaignHand(state,dialog,modal,play){
 const hand=campaignHand(state);
 if(!hand)return;
 let cards=hand.cards,group='all',index=0,reading=false;
 const title=()=>reading?'Просмотр карты':'Мои карты';
 modal(title(),referenceCorners()+'<section class="ch-view" aria-live="polite"></section>','','hand-dialog campaign-hand');
 const root=dialog.querySelector('.campaign-hand');
 if(!root)return;
 const view=root.querySelector('.ch-view'),heading=root.querySelector('h2');
 function render(focus){
  heading.innerHTML=trimmed(title());
  dialog.setAttribute('aria-label',title());
  view.innerHTML=reading?reader(hand,cards,index):gallery(hand,cards,group,index);
  if(focus){
   play?.();
   view.querySelector(focus)?.focus({preventScroll:true});
  }
 }
 function step(delta){
  if(cards.length<2)return;
  if(reading)index=(index+delta+cards.length)%cards.length;
  else{
   const pages=Math.ceil(cards.length/pageSize);
   index=((Math.floor(index/pageSize)+delta+pages)%pages)*pageSize;
  }
  render('[data-step="'+delta+'"]');
 }
 function select(i){
  if(reading||index===i)return;
  const previous=view.querySelector('[aria-current=true]');
  previous?.setAttribute('aria-current','false');
  index=i;
  view.querySelector('[data-index="'+i+'"]')?.setAttribute('aria-current','true');
 }
 function back(){
  reading=false;
  render('[aria-current=true]');
 }
 for(const type of ['focusin','pointerover'])view.addEventListener(type,e=>{
  const card=e.target.closest('.ch-card');
  if(card)select(Number(card.dataset.index));
 });
 view.addEventListener('click',e=>{
  const button=e.target.closest('button[data-hand]');
  if(!button||button.disabled)return;
  const d=button.dataset;
  if(d.hand==='step')step(Number(d.step));
  if(d.hand==='filter'){
   group=d.group;
   cards=group==='all'?hand.cards:hand.cards.filter(c=>c.kind===group);
   index=0;
   render('[aria-pressed=true]');
  }
  if(d.hand==='read'){
   if(d.index!==undefined)index=Number(d.index);
   reading=true;
   render('[data-hand=back]');
  }
  if(d.hand==='back')back();
 });
 root.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'&&reading){e.preventDefault();back();return;}
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||cards.length<2)return;
  e.preventDefault();
  const delta=e.key==='ArrowRight'?1:-1;
  if(reading)return step(delta);
  const next=(index+delta+cards.length)%cards.length;
  const card=view.querySelector('.ch-card[data-index="'+next+'"]');
  if(card)card.focus({preventScroll:true});
  else{index=next;render('[aria-current=true]');}
 });
 let touch=null;
 view.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null;},{passive:true});
 view.addEventListener('touchend',e=>{
  if(!touch||(!reading&&cards.length<=pageSize))return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  touch=null;
  if(Math.abs(dx)>Math.max(46,Math.abs(dy)*1.6)){
   if(e.cancelable)e.preventDefault();
   step(dx<0?1:-1);
  }
 });
 render();
}

import {builtArt,compactArt} from './asset-variants.js';

// Only the selected, revealed city supplies a URL to the deal sheet. The board
// still uses its own tiles. Wide views lose their sides on desktop, whereas
// square paintings lose their top and bottom in the phone layout.
const panoramas={
 1: {file:'office/deals/moscow.webp',portrait:'50% 5%'},
 3: {file:'office/deals/voronezh.webp',desktop:'66% 20%',portrait:'65% 36%'},
 5: {file:'reference-v30/yaroslavl-panorama.'+(builtArt?'webp':'png'),desktop:'2% 20%',portrait:'0% 12%'},
 9: {file:'office/deals/chelyabinsk.webp',desktop:'68% 20%',portrait:'62% 10%'},
 13:{portrait:'50% 5%'},
 15:{file:'federal/szfo.webp',desktop:'70% 30%',portrait:'70% 32%'},
 17:{file:'turn-scenes/kaliningrad.webp',desktop:'86% 30%',portrait:'97% 0%'},
 19:{file:'office/deals/omsk.webp'},
 23:{portrait:'50% 44%'},
 27:{portrait:'50% 0%'},
 29:{file:'federal/dfo.webp',desktop:'44% 30%',portrait:'38% 30%'},
 31:{file:'office/deals/makhachkala.webp',desktop:'65% 8%',portrait:'65% 1%'},
 33:{portrait:'50% 41%'},
 35:{portrait:'50% 49%'},
 39:{file:'office/deals/rostov.webp',desktop:'58% 32%',portrait:'58% 35%'},
 41:{desktop:'50% 0%',portrait:'50% 0%'},
 45:{portrait:'50% 3%'},
 47:{file:'federal/pfo.webp',desktop:'85% 30%',portrait:'84% 30%'}
};
function painting(position){
 const art=panoramas[position];
 const view=node('div','deal-panorama');
 const src='./assets/'+(art?.file||'board-tiles/city-'+position+'.webp');
 view.style.setProperty('--painting','url("'+src+'")');
 if(art?.desktop)view.style.setProperty('--wide-focus',art.desktop);
 if(art?.portrait)view.style.setProperty('--phone-focus',art.portrait);
 if(art?.file?.startsWith('federal/')||position===17)
  view.style.setProperty('--small-painting','url("'+compactArt(src)+'")');
 return view;
}

// The campaign owns offers and balances. This view only projects the result
// of one transfer and submits an explicit decision to the caller.
const tiers={base:'Без построек',headquarters:'Штаб',regional_office:'Региональное отделение'};
const crests=['ЦФО','СЗФО','ПФО','ЮФО','СКФО','УФО','СФО','ДФО'];
const marks={
 check:'<path d="m3.5 12 5.2 5.4 11.9-12" stroke-width="2.7"/>',
 cross:'<path d="m4 4 16 16M20 4 4 20" stroke-width="2.6"/>',
 quill:'<path d="M2 22 17 7M7 17C5 6 18 2 22 2c-1 5-2 8-5 10l-4 1 1 1q-2 2-7 3Z" fill="currentColor" fill-opacity=".4"/>',
 curl:'<path d="m1 12 8-1 3-3 3 3 8 1-8 1-3 3-3-3Z"/><path d="M7 11Q9 9 6 8T3 10m14 3q-2 2 1 3t3-2"/>',
 back:'<path d="m15 4-8 8 8 8"/>',
 down:'<path d="m5 9 7 7 7-7"/>',
 state:'<path d="m2 8 10-6 10 6H2Zm2 10h16M2 21h20M6 9v9m4-9v9m4-9v9m4-9v9"/>',
 letter:'<rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="m3 6 9 7 9-7"/>',
 people:'<circle cx="9" cy="6" r="3.8"/><path d="M2 21v-2.7a7 7 0 0 1 14 0V21H2ZM16 4a3.1 3.1 0 1 1 0 6.2m1.6 2c3 .3 4.4 2.9 4.4 5.4V21h-3.1"/>',
 coins:'<ellipse cx="9" cy="6" rx="6.8" ry="3"/><path d="M2.2 6v11c0 3 6 4 9 3m4.6-14v3M2.2 11c0 2.5 5.5 3.8 9 3"/><ellipse cx="17.5" cy="16.5" rx="4" ry="5.3"/>'
};
function node(tag,cls,...children){
 const el=document.createElement(tag);
 if(cls)el.className=cls;
 el.append(...children);
 return el;
}
function icon(key){
 const el=node('span','deal-icon');
 el.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+marks[key]+'</svg>';
 return el;
}
function button(key,label,click,cls=''){
 const el=node('button',cls,label);
 el.type='button';
 el.dataset.deal=key;
 el.onclick=click;
 return el;
}
function select(key,label,items,current,change){
 const el=node('select');
 el.dataset.deal=key;
 el.setAttribute('aria-label',label);
 for(const [id,text] of items)el.add(new Option(text,id,false,id===current));
 el.onchange=()=>change(Number(el.value));
 return el;
}
function row(name,value,accent=false){
 return node('div','deal-row'+(accent?' deal-amount':''),node('span','',name),node('i','deal-dots'),node('strong','',value));
}
// The art contains no labels or prices. All amounts and headings come from the current turn.
function ornament(kind){
 const el=node('span','deal-art art-'+kind);
 el.setAttribute('aria-hidden','true');
 return el;
}
function corners(){
 const f=node('div','deal-filigree');
 f.setAttribute('aria-hidden','true');
 const path='<path d="M1 56V1h55M1 34Q8 15 34 1M9 34q13-14 3-14C1 20 2 39 5 44m29-35q-14 13-14 3c0-11 19-10 24-7M8 16C-3 5 9 2 14 9S4 18 8 9M6 48l-2 6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 31c16-16 12-10 18-21-9 4-10 10-18 21M2 2l6 1-4 5ZM6 43l-3-5 3-5 2 5Z" fill="currentColor"/>';
 f.innerHTML=('<svg viewBox="0 0 56 56">'+path+'</svg>').repeat(4);
 return f;
}
function signedButton(key,mark,text,handler,cls=''){
 const b=button(key,text,handler,cls);
 b.prepend(mark==='wing'?ornament(mark):icon(mark));
 return b;
}
function note(text,tone=''){
 return node('div','deal-note '+tone,text);
}
function heading(text){
 const h=node('h2','',text);
 h.id='deals-title';
 h.tabIndex=-1;
 return h;
}

// The next sheet can put a different decision under a finger that's still
// double-tapping. Its host is replaced between offers, but the dialog persists.
// Keep only the tap coordinates and time, never a letter or its participants.
const lastDealTap=new WeakMap();
const commitments=new Set(['confirm','offer','cancel','accept','decline']);
function protectDecision(event){
 const button=event.target.closest('button[data-deal]');
 if(!button||!event.detail||button.disabled)return; // keyboard and assistive activation
 const action=button.dataset.deal;
 const dialog=button.closest('dialog')||event.currentTarget;
 const last=lastDealTap.get(dialog);
 const {clientX:x,clientY:y}=event,time=performance.now();
 if(last&&commitments.has(action)&&time-last.time<400&&Math.hypot(x-last.x,y-last.y)<18){
  event.preventDefault();
  event.stopImmediatePropagation();
  return;
 }
 if(commitments.has(action)||action==='reveal'||action==='review')lastDealTap.set(dialog,{x,y,time});
 else lastDealTap.delete(dialog);
}

// The outer envelope only knows the recipient. In a shared-device game
// the sender, city, terms and actionable controls belong inside the letter.
function sealedLetter(recipient,portraitUrl,open){
 const flap=node('div','mail-fold',corners(),ornament('private'));
 flap.setAttribute('aria-hidden','true');
 const face=node('img','');
 face.alt='';
 face.draggable=false;
 face.src=portraitUrl;
 const address=heading(recipient.name);
 address.style.setProperty('--letters',recipient.name.length);
 const cover=node('div','deal-cover mail-address',
  node('span','mail-label','Личное письмо'),
  node('div','mail-who',node('div','deal-medallion',face),address),
  node('p','mail-note','Передайте устройство игроку\u00a0'+(recipient.id+1)),
  signedButton('reveal','letter','Открыть письмо',open));
 return node('div','deal-letter',flap,cover);
}

export function mountOfficeDeals(host,{state,viewerId,engine,city,onBack,onAction,incoming,handoff,avatars={}}){
 const {CITY_BY_ID,PERSONAS,cityFee,getVotes,voteTarget,money,bankPrice,citySaleBlock,canTradeCities,validCityPrice}=engine;
 const {players,regions}=state;
 const root=node('section','office-deals');
 root.setAttribute('aria-labelledby','deals-title');
 root.addEventListener('click',protectDecision,true);
 root.addEventListener('change',()=>lastDealTap.delete(root.closest('dialog')||root));
 const paper=node('div','deal-paper');
 const me=players[viewerId];
 if(incoming&&(incoming.buyer!==viewerId||viewerId!==state.current)){
  host.replaceChildren();
  return ()=>{};
 }
 const owned=Object.values(CITY_BY_ID).filter(c=>regions[c.position]?.owner===viewerId);
 const offers=new Map((state.cityOffers||[]).filter(o=>o.seller===viewerId).map(o=>[o.position,o]));
 const others=players.filter(p=>p.id!==viewerId);
 // Preserve explicit picks. After a buyout the old city is gone, so offer
 // the next winning sale for review instead of an unrelated blocked city.
 let position=incoming?.position??owned.find(c=>c.position===Number(city))?.position
  ??(state.current===viewerId?engine.winningCitySales(state)[0]:null)??owned[0]?.position;
 let mode='bank',buyer=others[0]?.id,amount='';
 const focus=el=>el?.focus({preventScroll:true});
 const title=()=>focus(root.querySelector('#deals-title'));
 function send(action){
  if(!root.isConnected||state.current!==viewerId)return;
  onAction(action);
 }
 const blocked=()=>state.current!==viewerId?'Продажа доступна в начале вашего хода.':citySaleBlock(state,position);
 function support(id){
  // Let the engine apply the new owner's abilities, debt and zero floor.
  const projected={...regions,[position]:{...regions[position],owner:id===regions[position].owner?null:id}};
  return getVotes({players,regions:projected},id);
 }
 function plate(){
  const place=CITY_BY_ID[position],district=place.district_on_board;
  const panel=node('div','deal-city');
  const view=painting(position);
  const badge=node('div','deal-badge');
  if(!incoming&&owned.length===1)badge.append(icon('state'),'Ваш город');
  else if(!incoming){
   const options=owned.map(c=>[c.position,c.city+(offers.has(c.position)?' · ждёт ответа':'')]);
   const index=owned.findIndex(c=>c.position===position);
   badge.classList.add('deal-picker');
   badge.append('Город '+(index+1)+'/'+owned.length,icon('down'),
    select('city','Выбрать город',options,position,id=>{
     position=id;amount='';if(mode==='confirm')mode='bank';render();focus(root.querySelector('[data-deal="city"]'));
    }));
  }
  const crest=node('span','deal-crest');
  const i=crests.indexOf(district);
  crest.style.backgroundPosition=(i%4*100/3)+'% '+(i<4?0:100)+'%';
  const caption=node('div','deal-caption',crest,node('div','',
   node('h3','',place.city),node('span','deal-district',district+'  ·  '+tiers[regions[position].level])));
  caption.style.setProperty('--length',place.city.length);
  const stat=(mark,label,value)=>node('div','',icon(mark),node('div','',node('span','',label),node('strong','',value)));
  panel.append(view,corners());
  if(!incoming)panel.append(node('div','deal-ident',badge));
  panel.append(caption,node('div','deal-stats',
   stat('people','Ваша поддержка',getVotes(state,viewerId)+'% → '+support(viewerId)+'%'),
   stat('coins',incoming?'Доход за визит':'Плата за визит',money(cityFee(state,position)))));
  return panel;
 }
 function budget(price){
  const total=me.cash+price;
  return [
   row('После продажи',price?money(total):'—'),
   total>=15000&&price?row('Победа по бюджету','15 млрд ₽',true):row('До победы',money(Math.max(0,15000-total)))
  ];
 }
 function priceBlock(value,bank=false){
  const price=money(value);
  const el=node('div','deal-value'+(bank?' deal-buyout':''),
   bank?ornament('coins'):icon('curl'),
   node('div','deal-total',node('span','deal-label',bank?'Выкуп · 50%':'Цена города'),node('strong','',price)),
   bank?ornament('government'):icon('curl'));
  el.style.setProperty('--digits',price.length);
  return el;
 }
 function bank(){
  const region=regions[position],credit=bankPrice(state,position),confirm=mode==='confirm';
  const partial=region.rentPartial||region.rentCollected==null;
  const reason=blocked()||(!credit?'Нет сборов за визиты. Предложите город кандидату.':'');
  const payout=reason?0:credit;
  const consequence=region.level==='base'?'Город станет свободным.':'Город станет свободным. Постройки снесут.';
  const review=signedButton('review','state','Продать государству',()=>{mode='confirm';render();title()});
  review.disabled=!!reason;
  if(confirm)paper.append(node('h3','deal-subtitle','Подтвердите продажу'));
  const progress=node('div','deal-progress',node('i',''));
  progress.style.setProperty('--share',Math.min(1,Math.max(0,(me.cash+payout)/15000)));
  progress.setAttribute('aria-hidden','true');
  paper.append(priceBlock(credit,true),
   node('div','deal-ledger',row('Сборы за визиты',region.rentCollected==null?'Нет данных':money(region.rentCollected)),...budget(payout)),
   progress,note((partial&&!confirm?'Только новые визиты. ':'')+(reason||consequence),reason?'deal-alert':''),
   confirm?node('div','deal-actions',
    signedButton('edit','cross','Отмена',()=>{mode='bank';render();focus(paper.querySelector('[data-deal="review"]'))},'deal-secondary'),
    signedButton('confirm','check','Продать',()=>send({type:'CITY_BANK',position}))):review);
 }
 function participant(label,player,picker){
  const frame=node('div','deal-profile');
  const portrait=node('img','');
  portrait.alt='';portrait.draggable=false;
  const name=node('strong','');
  const person=node('div','deal-person'+(picker?' deal-picker':''),node('div','deal-medallion',portrait),
   node('div','deal-identity',node('span','deal-label',label),name));
  if(picker)person.append(icon('down'),picker);
  frame.append(person,ornament('private'));
  function set(p){
   const text=(picker&&p.name.length>12?PERSONAS[p.persona].short:p.name)+(p.bot?' · бот':'');
   name.textContent=text;
   name.style.setProperty('--length',text.length);
   portrait.src=avatars[p.persona]||'./assets/history/'+p.persona+'.webp';
  }
  set(player);
  return {frame,set};
 }
 function privateOffer(pending){
  const block=pending?(!canTradeCities(state)||state.current!==viewerId?'Отозвать можно до броска в свой ход.':''):blocked();
  const ledger=node('div','deal-ledger'),status=note('');
  status.setAttribute('role','status');
  const action=pending?
   signedButton('cancel','cross','Отозвать предложение',()=>send({type:'CITY_CANCEL',id:pending.id}),'deal-secondary'):
   signedButton('offer','wing','Отправить предложение',()=>send({type:'CITY_OFFER',position,buyer,price:Number(amount)}));
  const options=others.map(p=>[p.id,p.name+(p.bot?' · бот':'')]);
  const picker=pending?null:select('buyer','Покупатель',options,buyer,id=>{buyer=id;profile.set(players[id]);update()});
  const profile=participant('Покупатель',players[pending?.buyer??buyer],picker);
  const input=node('input');
  function update(){
   const p=players[pending?.buyer??buyer],price=pending?.price??Number(amount);
   const valid=validCityPrice(price);
   action.disabled=!!block||!valid;
   // A price above today's balance can still be sent, but is not spendable now.
   const payable=valid&&price<=p.cash&&(!block||pending);
   ledger.replaceChildren(row('Бюджет покупателя',money(p.cash)),...budget(payable?price:0));
   let warning=block;
   if(!warning&&!valid&&(amount||input.validity.badInput))warning='Введите целое число от 1 до 14 999 млн ₽.';
   if(!warning&&valid&&price>p.cash)warning='Сейчас покупателю не хватает '+money(price-p.cash)+'.';
   if(!warning&&valid&&support(p.id)>=voteTarget(state))warning=me.cash+price>=15000?
    'Оба достигнете цели. При продаже победите вы.':'При продаже покупатель победит по голосам.';
   status.classList.toggle('deal-alert',!!warning);
   status.textContent=warning||'Ответ в начале хода покупателя. Постройки сохранятся.';
  }
  if(pending){
   const sent=node('div','deal-subtitle','Предложение отправлено');
   sent.setAttribute('role','status');
   paper.append(sent,profile.frame,priceBlock(pending.price));
  }else{
   input.disabled=picker.disabled=!!block;
   input.type='number';input.inputMode='numeric';input.step='1';input.min='1';input.max='14999';
   input.placeholder='0';input.value=amount;input.autocomplete='off';input.dataset.deal='price';
   input.setAttribute('aria-label','Ваша цена в миллионах рублей');
   input.oninput=()=>{amount=input.value;update()};
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}};
   paper.append(profile.frame,node('label','deal-entry',node('span','','Ваша цена'),input,node('b','','млн ₽'),icon('quill')));
  }
  paper.append(ledger,status,action);
  update();
 }
 function seller(){
  const pending=offers.get(position);
  if(pending){privateOffer(pending);return}
  if(mode==='confirm'){bank();return}
  const nav=node('div','deal-tabs');
  for(const [key,mark,label] of [['bank','state','Государству'],['private','letter','Кандидату']]){
   const tab=button(key,label,()=>{mode=key;render();focus(paper.querySelector('[data-deal="'+key+'"]'))});
   tab.prepend(icon(mark));
   tab.setAttribute('aria-pressed',String(mode===key));
   nav.append(tab);
  }
  paper.append(nav);
  if(mode==='bank')bank();
  else privateOffer();
 }
 function reply(){
  const {price,id,seller}=incoming;
  const from=players[seller],total=from.cash+price,balance=me.cash-price;
  const sellerWins=total>=15000,buyerWins=support(viewerId)>=voteTarget(state);
  let text='Город и постройки перейдут к вам. Сборы начнутся с нуля.';
  if(sellerWins)text=buyerWins?'Оба достигнете цели, но победит продавец с бюджетом от 15 млрд ₽.':'При покупке продавец победит по бюджету.';
  else if(buyerWins)text='Покупка принесёт вам победу по голосам.';
  if(balance<0)text='Средств недостаточно. Купить город в долг нельзя.';
  const answer=accept=>send({type:'CITY_REPLY',id,accept});
  const buy=signedButton('accept','check','Купить',()=>answer(true));
  buy.disabled=balance<0;
  paper.append(participant('Продавец',from).frame,priceBlock(price),
   node('div','deal-ledger',row('Ваш бюджет',money(me.cash)),
    row(balance<0?'Не хватает':'Останется',money(Math.abs(balance)),balance<0),row('У продавца после',money(total))),
   note(text,balance<0||sellerWins?'deal-alert':buyerWins?'deal-win':''),
   node('div','deal-actions',signedButton('decline','cross','Отказаться',()=>answer(false),'deal-secondary'),buy));
 }
 function render(){
  // Count from the new decision appearing, even on a slow phone where
  // rerendering the previous purchase took longer than a double tap.
  const last=lastDealTap.get(root.closest('dialog')||root);
  if(last&&performance.now()-last.time<1500)last.time=performance.now();
  const view=incoming?'reply':offers.has(position)?'pending':mode;
  root.dataset.view=view;
  const bar=node('div','deal-header',heading(incoming?'Личное предложение':'Продажа города'));
  if(incoming)bar.prepend(node('div','deal-recipient',ornament('wing'),'Для вас · '+me.name));
  else{
   const back=button('back',icon('back'),onBack);
   back.append(node('span','','Назад'));
   back.setAttribute('aria-label','Назад');
   const cash=node('div','deal-cash',icon('coins'),money(me.cash));
   cash.setAttribute('aria-label','Ваш бюджет '+money(me.cash));
   bar.prepend(back);
   bar.append(cash);
  }
  if(!position){
   root.replaceChildren(node('div','deal-cover',ornament('coins'),heading('Пока нет городов'),
    note('Для продажи сначала откройте кампанию в свободном городе.'),button('back','Назад',onBack)));
   return;
  }
  paper.replaceChildren();
  if(incoming)reply();
  else seller();
  // Keep the illustration in place when switching tabs or reviewing a sale.
  if(root.dataset.city===String(position))return;
  root.dataset.city=position;
  root.replaceChildren(node('div','deal-frame',bar,node('div','deal-spread',plate(),paper)));
 }
 host.replaceChildren(root);
 // Do not create the city artwork, terms or reply controls until the recipient
 // reveals them. This also keeps them out of the accessibility tree.
 if(handoff&&incoming){
  root.append(sealedLetter(me,avatars[me.persona]||'./assets/history/'+me.persona+'.webp',()=>{render();title()}));
 }else render();
 title();
 return ()=>root.remove();
}

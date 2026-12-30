import { CITIES, TILES } from './data.js';
import {cityAt} from './city-cases.js';
import { LAWYERS, SWAN, TRAVEL } from './card-catalog.js';
export { LAWYERS, SWAN, TRAVEL };
export const CITY_BY_ID = Object.fromEntries(CITIES.map(c=>[c.position,c]));
export const TILE_BY_ID = Object.fromEntries(TILES.map(t=>[t.n,t]));
export const AIRPORTS=[6,18,30,42];
export const EXITS=[
 {value:1,chance:20,position:6,city:7,name:'Уральский федеральный округ',wheelLabel:'Уральский',district:'УФО',color:'#d8a34d'},
 {value:2,chance:20,position:18,city:19,name:'Сибирский федеральный округ',wheelLabel:'Сибирский',district:'СФО',color:'#528ab6'},
 {value:3,chance:20,position:30,city:31,name:'Северо-Кавказский федеральный округ',wheelLabel:'Северо-Кавказский',district:'СКФО',color:'#a58ac9'},
 {value:4,chance:20,position:42,city:43,name:'Приволжский федеральный округ',wheelLabel:'Приволжский',district:'ПФО',color:'#cb8ea5'},
 {value:5,chance:8,position:24,name:'Президент',color:'#beab77'},
 {value:6,chance:4,position:12,name:'Под следствием',color:'#a64d51'},
 {value:7,chance:4,position:12,name:'Остановка у суда',color:'#419992'},
 {value:8,chance:4,name:'Свободный выбор',color:'#dfac52'}
];
export const POLITICAL_EXITS=[
 {value:9,chance:25,name:'Дебаты',color:'#7ec9be'},
 {value:10,chance:25,name:'Выборы',color:'#dfac52'},
 {value:11,chance:25,name:'Президент',position:24,color:'#beab77'},
 {value:12,chance:25,name:'Юрист',color:'#a58ac9'}
];
export function airportExits(mode='classic'){
 assert(mode==='classic'||mode==='political','Неизвестный режим аэропорта.');
 return mode==='political'?POLITICAL_EXITS:EXITS;
}
// The wheel and all random draws use the same whole percentages. The two
// court sectors share a destination, but have different effects.
export function airportForTicket(ticket,mode){
 if(!Number.isInteger(ticket)||ticket<0||ticket>=100)throw new RangeError('Неверный номер жеребьёвки.');
 for(const exit of airportExits(mode)){
  if(ticket<exit.chance)return exit.value;
  ticket-=exit.chance;
 }
 throw new Error('Неверная сумма вероятностей аэропорта.');
}
export function randomAirport(random=Math.random,mode){return airportForTicket(Math.floor(random()*100),mode);}
// One authoritative draw. Only district flights consume dice, even when the
// presentation shows dice tumbling for every sector.
export function airportAction(value,die){
 const action={type:'AIRPORT',value};
 if(EXITS.find(exit=>exit.value===value)?.district)action.dice=[die(),die()];
 return action;
}
export function randomAirportAction(random=Math.random,mode){
 return airportAction(randomAirport(random,mode),()=>1+Math.floor(random()*6));
}
export function airportNotice(exit,dice){
 return exit.name+' · '+dice.join(' + ')+' = '+(dice[0]+dice[1])+'.';
}
function isDicePair(dice){
 return Array.isArray(dice)&&dice.length===2&&[...dice].every(x=>Number.isInteger(x)&&x>=1&&x<=6);
}
export function airportChoiceDecision(){
 return {kind:'airportChoice',title:'Свободный выбор',text:'Выберите любую клетку, кроме аэропорта. Её действие сработает сразу, без броска кубиков и выплаты за проход «Старта».'};
}
export function canChooseAirportTile(s,position){
 // The four gate numbers represent one airport and are absent from TILE_BY_ID.
 return s.phase==='decision'&&s.decision?.kind==='airportChoice'&&s.lastExit?.value===8&&
  AIRPORTS.includes(current(s).position)&&Number.isInteger(position)&&Object.hasOwn(TILE_BY_ID,position);
}
export const PERSONAS={
 catherine:{name:'Екатерина II',short:'Екатерина',portrait:0,era:'Императрицы',style:'Влияние и возможности',ability:'Положительные эффекты «Чёрного лебедя» и их стоимость удваиваются.'},
 nicholas:{name:'Николай II',short:'Николай',portrait:1,era:'Российская империя',style:'Развитие округов',ability:'Может построить региональное отделение в своей столице, не собирая весь округ.'},
 elizabeth:{name:'Елизавета Петровна',short:'Елизавета',portrait:2,era:'Императрицы',style:'Влияние в Сибири',ability:'Голоса подконтрольных городов Сибирского федерального округа удваиваются.'},
 lenin:{name:'Владимир Ленин',short:'Ленин',portrait:3,era:'Революция',style:'Непрерывная кампания',ability:'Не пропускает ход после встречи с президентом. Под следствием может бесплатно продолжить ход.'},
 brezhnev:{name:'Леонид Брежнев',short:'Брежнев',portrait:4,era:'СССР',style:'Ресурсы кампании',ability:'За каждый проход «Старта» получает дополнительно 500 млн ₽: всего 1,5 млрд ₽.'},
 stalin:{name:'Иосиф Сталин',short:'Сталин',portrait:7,era:'СССР',style:'Судебная стратегия',ability:'В его судебных делах выплаты удваиваются; ответчик в любом случае отправляется под следствие.'},
 kolchak:{name:'Александр Колчак',short:'Колчак',portrait:8,era:'Революция',style:'Решительный манёвр',ability:'Если сумма двух кубиков меньше 6, может удвоить число шагов. Перед выбором видны обе возможные остановки.'},
 milyukov:{name:'Павел Милюков',short:'Милюков',portrait:9,era:'Российская империя',style:'Передача инициативы',ability:'Может передать вытянутого «Чёрного лебедя» любому сопернику. Получатель решает, оплачивать ли необязательное событие.'},
 khrushchev:{name:'Никита Хрущёв',short:'Хрущёв',portrait:10,era:'СССР',style:'Двойной иск',ability:'На клетке «Юрист» может предъявить иски двум разным соперникам. Издержки платит только по одному делу. Следствие прерывает серию.'},
 kerensky:{name:'Александр Керенский',short:'Керенский',portrait:11,era:'Революция',style:'Ответный иск',ability:'Когда соперник заменяет карту на клетке «Юрист», может сразу предъявить ему иск вне своего хода. Автоматическое пополнение после суда не запускает новый иск.'},
 catherine_i:{name:'Екатерина I',short:'Екатерина I',portrait:12,era:'Императрицы',style:'Поворот судьбы',ability:'Если «Чёрный лебедь» предлагает заплатить или потерять голоса, получите один бонус на выбор: сумму штрафа или столько голосов, сколько могли потерять.'},
 anna:{name:'Анна Иоанновна',short:'Анна',portrait:13,era:'Императрицы',style:'Защита владений',ability:'На клетке «Инфраструктура» может бесплатно убрать по одному чужому объекту из двух разных своих городов.'},
 witte:{name:'Сергей Витте',short:'Витте',portrait:14,era:'Российская империя',style:'Ответное развитие',ability:'На клетке «Инфраструктура» после бесплатного удаления чужого объекта может бесплатно поставить свой в городе соперника.'},
 stolypin:{name:'Пётр Столыпин',short:'Столыпин',portrait:15,era:'Российская империя',style:'Развитие территорий',ability:'На клетке «Инфраструктура» может бесплатно поставить по одному объекту в двух разных городах соперников.'},
 kirov:{name:'Сергей Киров',short:'Киров',portrait:16,era:'СССР',style:'Опора на Северо-Западе',ability:'В подконтрольных ему городах СЗФО соперники не могут размещать инфраструктуру. Уже стоящие объекты сохраняются.'},
 trotsky:{name:'Лев Троцкий',short:'Троцкий',portrait:17,era:'Революция',style:'Быстрый перехват',ability:'Перехватывает чужой город двумя собственными объектами инфраструктуры вместо трёх. Объекты разных кандидатов не складываются.'}
};
export const PLAYER_COLORS=['#83d8bd','#edc47b','#bd9ae0','#e89782','#82bbeb','#d0d88b'];
export function voteTarget(s){const count=typeof s==='number'?s:s.players.length;return count===2?51:count<=4?41:31;}
export function cityVotes(s,pos,id=s.regions[pos]?.owner,level=s.regions[pos]?.level||'base'){const c=CITY_BY_ID[pos];return c.levels[level].votes_percent*(s.players[id]?.persona==='elizabeth'&&c.district_on_board==='СФО'?2:1);}
export function cityFee(s,pos){return CITY_BY_ID[pos].levels[s.regions[pos].level].money_million_rub;}
export function actionPlayerId(s){return s.phase==='decision'?(s.decision?.recipient??s.decision?.actor??s.current):s.current;}
export function canControl(s){return !s.players[actionPlayerId(s)].bot&&(!s.network||(s.network.connected&&s.network.viewer===actionPlayerId(s)));}
export function viewerId(s){if(s.network)return s.network.viewer;const id=actionPlayerId(s);return s.players[id].bot?s.players.find(p=>!p.bot).id:id;}
export function lawsuitTargets(s){const d=s.decision;return s.players.filter(p=>['reaction','courtAccusation'].includes(d?.kind)?p.id===d.target:p.id!==s.current&&!d?.accused?.includes(p.id));}
// Game state is also saved as JSON. Older embedded browsers lack structuredClone.
const clone=s=>typeof structuredClone==='function'?structuredClone(s):JSON.parse(JSON.stringify(s));
export class RuleViolation extends Error {}
const assert=(v,m)=>{if(!v)throw new RuleViolation(m);};
const shuffle=a=>{const r=[...a];for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]];}return r;};
// Reuse the two formatters across redraws. Four decimal places in billions
// preserve even a half-million bank payout.
let millions,billions;
export function money(n){
 if(Math.abs(n)>=1000){
  billions??=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4});
  return billions.format(n/1000)+' млрд ₽';
 }
 millions??=new Intl.NumberFormat('ru-RU');
 return millions.format(n)+' млн ₽';
}
export function tileName(n){return AIRPORTS.includes(n)?'Аэропорт':TILE_BY_ID[n]?.name||'Старт';}
function rawVotes(s,id){return s.players[id].bonusVotes-(s.players[id].swanDebts||[]).reduce((sum,key)=>sum+(SWAN.find(c=>c.id===key)?.penalty?.votes||0),0)+Object.entries(s.regions).reduce((sum,[pos,r])=>sum+(r.owner===id?cityVotes(s,+pos,id,r.level):0),0);}
const visibleVotes=total=>Math.max(0,total);
export function getVotes(s,id){return visibleVotes(rawVotes(s,id));}
export function projectSupport(s,id,delta){
 const current=rawVotes(s,id),before=visibleVotes(current),after=visibleVotes(current+delta);
 return {before,after,adjusted:after-before!==delta};
}
// Card amounts affect the raw total, while the scoreboard stops at zero.
// Explain just the cases where the card and the visible change differ.
function cardVoteNote(s,player,delta){
 if(!s||!delta)return '';
 const {before,after,adjusted}=projectSupport(s,player.id,delta);
 if(!adjusted)return '';
 const change=before+'% → '+after+'%';
 if(delta<0)return 'Штраф −'+Math.abs(delta)+'%. Поддержка '+change+' (минимум 0%)';
 const cause=player.swanDebts?.length?'С учётом штрафа':'С учётом прошлых потерь';
 return 'Награда +'+delta+'%. '+cause+' поддержка '+change;
}
// A winner at the zero floor must receive the displayed gain even with unresolved debts.
function gainSupport(s,id,amount){if(amount>0)s.players[id].bonusVotes+=amount-Math.min(0,rawVotes(s,id));}

// Persist only completed rounds, in seat order: [round, ...votes, ...cash].
// The current (possibly winning) round always comes from the live public totals.
export const HISTORY_LIMIT=512;
function historyRow(s,round){
 return [round,...s.players.map(p=>getVotes(s,p.id)),...s.players.map(p=>p.cash)];
}
function recordRound(s){
 s.history??=[]; // Rooms started before statistics were introduced.
 // Bound save and network size. Keep real round numbers when thinning long games.
 if(s.history.length>=HISTORY_LIMIT)s.history=s.history.filter((_,i)=>i%2===0);
 s.history.push(historyRow(s,s.round));
}
export function campaignHistory(s){
 const split=1+s.players.length;
 return [...(s.history||[]),historyRow(s,s.round)].map(row=>({
  round:row[0],votes:row.slice(1,split),cash:row.slice(split)
 }));
}
export function canSettleSwan(s,index){
 // A delegated trip gives the recipient control of the trip, not a personal turn.
 if(s.cardChain?.borrowed&&s.cardChain.borrowed.current!==s.current)return false;
 const p=s.players[s.current],c=SWAN.find(c=>c.id===p.swanDebts?.[index]);
 return (s.phase==='ready'&&!s.airportDice&&!incomingCityOffer(s)||s.phase==='decision'&&s.decision?.kind==='end')&&Number.isInteger(index)&&!!c?.penalty&&p.cash>=c.penalty.cash*2;
}
const minDebtRate=Math.min(...SWAN.filter(c=>c.penalty).map(c=>2*c.penalty.cash/c.penalty.votes));
// Keep the cheapest way to restore each number of votes, counting each
// card once. The budget limits this to 29 slots even in long legacy saves.
export function winningSwanPayments(s){
 const p=current(s),debts=p.swanDebts;
 if(!debts?.length||p.cash>=15000)return null;
 const before=rawVotes(s,p.id),need=voteTarget(s)-before;
 if(need<=0||p.cash<need*minDebtRate)return null;
 const best=[{cost:0,indices:[]}];
 for(let i=0;i<debts.length;i++){
  if(!canSettleSwan(s,i))continue;
  const {cash,votes}=catalogueCard('swan',debts[i]).penalty;
  for(let n=Math.min(need,best.length)-1;n>=0;n--){
   const base=best[n];
   if(!base)continue;
   const cost=base.cost+2*cash,key=Math.min(need,n+votes),old=best[key];
   if(cost>p.cash||old&&(old.cost<cost||old.cost===cost&&old.indices.length<=base.indices.length+1))continue;
   // Descending original indices remain valid as cards are removed.
   best[key]={cost,indices:[i,...base.indices],after:before+n+votes};
  }
 }
 return best[need]??null;
}
const LEGACY_CARDS={
 swan:['treasury','recognition','growth','debates','work','meeting','celebration','success','blizzard','leak'],
 travel:['industry','luck','humility','practical','resolve']
};
const DECKS={lawyer:LAWYERS,swan:SWAN,travel:TRAVEL};
export function catalogueCard(deck,id){return DECKS[deck]?.find(card=>card.id===id);}
export function newGame({human='catherine',mode='bot',players:roster,airportMode='classic'}={}){
 airportExits(airportMode);
 const other=human==='catherine'?'nicholas':'catherine';
 const seats=roster||[human,other].map((persona,i)=>({persona,bot:mode==='bot'&&i===1}));
 assert(Array.isArray(seats)&&seats.length>=2&&seats.length<=6,'Выберите от 2 до 6 участников.');
 assert(seats.every(p=>p&&Object.hasOwn(PERSONAS,p.persona)&&typeof p.bot==='boolean')&&new Set(seats.map(p=>p.persona)).size===seats.length,'У каждого участника должна быть своя личность.');
 assert(seats.some(p=>!p.bot),'Нужен хотя бы один игрок-человек.');
 mode=seats.some(p=>p.bot)?'bot':'manual';
 const lawyer=shuffle(LAWYERS.map(card=>card.id));
 const s={version:1,current:0,round:1,phase:'ready',decision:null,lastDice:[1,1],lastRoll:null,extraRoll:false,regions:{},log:[],serial:0,winner:null,mode,airportMode,scenario:null,
 players:seats.map(({persona,bot},i)=>({id:i,persona,name:PERSONAS[persona].name,cash:2000,bonusVotes:0,position:0,airportPending:false,jail:0,skip:0,hand:lawyer.splice(-2),bot})),
 decks:{edition:2,lawyer,swan:shuffle(SWAN.map(x=>x.id)),travel:shuffle(TRAVEL.map(x=>x.id))}};
 s.history=[historyRow(s,0)];
 log(s,'Начало кампании. У каждого кандидата — 2 млрд ₽.');return s;
}
export function adoptFullDecks(s){
 if(!s.decks||s.decks.edition===2)return;
 const held=new Set(s.players.flatMap(p=>p.hand));
 s.decks.lawyer=shuffle(LAWYERS.filter(card=>!held.has(card.id)).map(card=>card.id));
 for(const [key,legacy] of Object.entries(LEGACY_CARDS)){
  const known=new Set([...legacy,...s.decks[key]]);
  const additions=DECKS[key].filter(card=>!known.has(card.id)).map(card=>card.id);
  s.decks[key]=shuffle([...s.decks[key],...additions]);
 }
 s.decks.edition=2;
}
function log(s,message){s.log.unshift({id:++s.serial,turn:s.round,player:s.current,text:message});s.log=s.log.slice(0,60);}
function checkVictory(s,seller){
 if(s.phase==='finished')return;
 // If the same sale wins on both cash and support, the seller wins in any seat order.
 const p=seller?.cash>=15000?seller:s.players.find(p=>p.cash>=15000||getVotes(s,p.id)>=voteTarget(s));
 if(!p)return;
 s.winner=p.id;s.phase='finished';
 delete s.cityOffers;delete s.cityInbox;delete s.cityOfferSerial;
 log(s,p.name+' побеждает: '+(p.cash>=15000?'накоплено 15 млрд ₽.':'получено не менее '+voteTarget(s)+'% поддержки.'));
}
function current(s){return s.players[s.current];}
function done(s,title,text){s.phase='decision';s.decision={kind:'end',title,text};}
function draw(s,deck,exclude=[]){
 // Network previews can project public effects without access to any future card.
 if(!s.decks)return null;
 const items=DECKS[deck];
 const held=new Set(deck==='lawyer'
  ?s.players.flatMap(p=>p.hand)
  :deck==='swan'?s.players.flatMap(p=>[...(p.swanDebts||[]),...Object.keys(p.retainedSwan||{})]):[]);
 for(const id of [...(s.cardChain?.used?.[deck]||[]),...exclude])held.add(id);
 const available=s.decks[deck].filter(id=>!held.has(id));
 if(available.length){
  const id=available.pop();s.decks[deck]=available;return catalogueCard(deck,id);
 }
 // If pending cards are all temporarily ineligible, retain their place in the deck.
 const restored=shuffle(items.filter(card=>!held.has(card.id)).map(card=>card.id));
 if(!restored.length)return null;
 const id=restored.pop();s.decks[deck]=restored;return catalogueCard(deck,id);
}
function rememberCard(s,deck,id,actor=actionPlayerId(s)){
 // Keep interleaved draws and their recipients. Public IDs stay in used.
 s.cardChain??={used:{swan:[],travel:[]},order:[],queue:[]};
 const used=s.cardChain.used[deck],order=s.cardChain.order;
 if(!used.includes(id)){
  used.push(id);
  order?.push({deck,actor});
 }else if(order?.length){
  // Milyukov can give the drawn event to another candidate before play.
  order.at(-1).actor=actor;
 }
}
function beginCard(s,deck,actor=s.current){
 const card=draw(s,deck);
 if(!card)return false;
 rememberCard(s,deck,card.id,actor);
 s.phase='decision';
 s.decision={kind:deck,card,...(actor!==s.current?{actor}:{})};
 return true;
}
function queueCards(s,deck,actor,count){
 for(let i=0;i<count;i++)s.cardChain.queue.push({deck,actor});
}
export function hasQueuedCard(s){return !!s?.cardChain?.queue?.some(({actor})=>!s.players[actor].jail);}
function nextQueuedCard(s){
 while(s.cardChain?.queue.length){
  const {deck,actor}=s.cardChain.queue.shift();
  if(!s.players[actor].jail&&beginCard(s,deck,actor))return true;
 }
 return false;
}
function finishCard(s,title,message){
 done(s,title,message);
 checkVictory(s);
 if(s.phase!=='finished')nextQueuedCard(s);
}
export function lapIncome(s,id=s.current){
 const p=s.players[id];
 return (p.persona==='brezhnev'?1500:1000)+200*(p.retainedSwan?.factory||0);
}
export function planMove(from,steps){assert(Number.isInteger(from)&&from>=0&&from<48,'Неверная позиция.');assert(Number.isInteger(steps)&&steps>0&&steps<=48,'Неверное число шагов.');const path=Array.from({length:steps},(_,i)=>(from+i+1)%48);return {from,to:path[path.length-1],path,startPasses:path.filter(n=>n===0).length};}
function moveOnRoute(s,route){
 const p=current(s);
 p.position=route.to;p.airportPending=false;
 if(route.startPasses){
  const income=lapIncome(s)*route.startPasses;
  p.cash+=income;
  // Only credit the trip itself, never a later dice roll from an airport exit.
  const last=s.cardChain?.order?.at(-1);
  if(last?.deck==='travel'&&(s.decision?.kind==='travel'||s.decision?.deck==='travel'))last.income=income;
  log(s,p.name+': проход «Старта», +'+money(income)+'.');
 }
 s.transition={...route,id:++s.serial,player:s.current};checkVictory(s);return route;
}
function move(s,steps){return moveOnRoute(s,planMove(current(s).position,steps));}
function backwardRoute(from,to){
 const steps=(from-to+48)%48;
 return {from,to,path:Array.from({length:steps},(_,i)=>(from-i+47)%48),startPasses:0};
}
function teleport(s,id,to){const p=s.players[id];s.transition={id:++s.serial,player:id,from:p.position,to,path:[to],startPasses:0};p.position=to;p.airportPending=false;}
function sendJail(s,id){const p=s.players[id];teleport(s,id,12);p.jail=3;if(id===s.current)s.extraRoll=false;}
export const JAIL_FEE=250;
function releaseInvestigation(s,message){
 const p=current(s);p.jail=0;s.phase='ready';s.decision=null;s.extraRoll=false;
 s.notice=message+' Бросьте кубики для движения в этом ходу.';
 log(s,p.name+': '+message+' Продолжает текущий ход.');
}
function waitInvestigation(s,dice=null){
 const p=current(s);p.jail--;s.extraRoll=false;s.notice=null;
 const outcome=p.jail?'Осталось собственных ходов ожидания: '+p.jail+'.':'Три хода ожидания завершены. Движение — в следующий собственный ход.';
 done(s,p.jail?(dice?'Следствие продолжается':'Пропуск хода'):'Следствие завершено',outcome);
 log(s,p.name+': '+(dice?dice.join(' + ')+' — дубля нет. ':'Пропущен один ход ожидания. ')+(p.jail?outcome:'Следствие завершено. Движение — в следующий собственный ход.'));
}
export function airportTransferInfo(s,mode=s?.airportMode,actor=s?.current){
 const message=(compact,note,detail)=>({compact,note,text:detail?note+' '+detail:note});
 // A second trip may move the candidate away before the wheel is due.
 if(hasQueuedCard(s))return message('Сначала ещё карта','Сначала откройте следующую карту.');
 if(s?.players[actor].skip)return message('Колесо после пропуска','Пропустите один ход, затем крутите колесо.');
 return mode==='political'
  ?message('Колесо в следующий ход','В начале следующего хода колесо определит событие.','После него бросьте кубики, если не выпал Президент.')
  :message('Вылет в следующий ход','В начале следующего хода колесо определит направление.','Если выпадет округ, кубики сразу покажут число шагов.');
}
function arrive(s){
 if(s.phase==='finished')return;
 const p=current(s),pos=p.position;
 if(AIRPORTS.includes(pos)){
  p.airportPending=true;s.extraRoll=false;
  done(s,'Пересадка в аэропорту',airportTransferInfo(s).text);
  log(s,p.name+' останавливается в аэропорту.');return;
 }
 const t=TILE_BY_ID[pos];s.phase='decision';
 if(t.kind==='city'){
  const city=CITY_BY_ID[pos],r=s.regions[pos];
  if(!r){s.decision={kind:'city',position:pos,title:city.city,text:'Вложитесь в кампанию и закрепите поддержку города.'};return;}
  if(r.owner===p.id){s.decision={kind:'owncity',position:pos,title:city.city,text:'Развивайте собственную кампанию: штаб увеличивает поддержку и платёж за остановку.'};return;}
  const amount=cityFee(s,pos);p.cash-=amount;s.players[r.owner].cash+=amount;
  // Older campaigns have no complete payment history. Never infer it from the current rate.
  if(r.rentCollected===undefined)r.rentPartial=true;
  r.rentCollected=(r.rentCollected??0)+amount;
  log(s,p.name+' → '+s.players[r.owner].name+': '+money(amount)+' за остановку '+cityAt(pos)+'.');
  done(s,'Плата сопернику',city.city+' · −'+money(amount)+'. Получатель — '+s.players[r.owner].name+'.');checkVictory(s);return;
 }
 if(t.kind==='swan'){if(!beginCard(s,'swan'))finishCard(s,'Колода «Чёрный лебедь»','Нет доступных карт события.');return;}
 if(t.kind==='travel'){if(!beginCard(s,'travel'))finishCard(s,'Колода «Командировка»','Нет доступных карт маршрута.');return;}
 if(t.kind==='lawyer'){s.decision={kind:'lawyer',title:'Юрист',text:'Обновите одну свою карту или предъявите иск, выбрав закрытую карту соперника.'};return;}
 if(t.kind==='infra'){s.decision={kind:'infrastructure',title:'Инфраструктура',text:['anna','witte','stolypin'].includes(p.persona)?PERSONAS[p.persona].ability:'Одно действие: бесплатно разместите объект в чужом городе, уберите чужой объект из своего города или постройте платный штаб.'};return;}
 if(t.kind==='president'){p.skip=p.persona==='lenin'?0:1;s.extraRoll=false;s.decision={kind:'president',title:'Встреча с президентом',text:p.persona==='lenin'?'Способность Ленина: следующий ход не пропускается.':'Вы на встрече с президентом. Следующий ход будет пропущен.'};log(s,p.name+' прибывает на встречу с президентом.');return;}
 if(t.kind==='court'){const queue=Array.from({length:s.players.length-1},(_,i)=>(s.current+i+1)%s.players.length);log(s,p.name+' останавливается на «Судебном следствии». Соперники могут предъявить иск.');offerCourtAccusation(s,queue);return;}
 done(s,'Новый круг','Вы на старте кампании.');checkVictory(s);
}
export function infrastructureEntries(s,pos){return Object.entries(s.regions[pos]?.infrastructure||{}).map(([id,count])=>({player:Number(id),count})).filter(x=>s.players[x.player]&&x.count>0).sort((a,b)=>b.count-a.count||a.player-b.player);}
export function infrastructureLimit(s,id=s?.current){return s?.players[id]?.persona==='trotsky'?2:3;}
export function infrastructureProtected(s,pos){return s.players[s.regions[pos]?.owner]?.persona==='kirov'&&CITY_BY_ID[pos]?.district_on_board==='СЗФО';}
export function infrastructureTurn(s){return s.phase==='decision'&&['infrastructure','hq'].includes(s.decision?.kind)&&TILE_BY_ID[s.players[s.current].position]?.kind==='infra';}
function infrastructureAction(s,pos,mode){
 const next=s.decision?.followup;
 return Number.isInteger(pos)&&infrastructureTurn(s)&&(!next||next.mode===mode&&next.used!==pos);
}
export function canPlaceInfrastructure(s,pos){
 return infrastructureAction(s,pos,'place')&&!!CITY_BY_ID[pos]&&!!s.regions[pos]&&s.regions[pos].owner!==s.current&&!infrastructureProtected(s,pos);
}
export function canRemoveInfrastructure(s,pos,target){
 return infrastructureAction(s,pos,'remove')&&s.regions[pos]?.owner===s.current&&Number.isInteger(target)&&target!==s.current&&(s.regions[pos].infrastructure?.[target]||0)>0;
}
export function canHQ(s,pos,free=false){const r=s.regions[pos],c=CITY_BY_ID[pos];return !s.decision?.followup&&!!r&&r.owner===s.current&&r.level==='base'&&!infrastructureEntries(s,pos).length&&(free||current(s).cash>=c.headquarters_cost_million_rub);}
function extraInfrastructure(s,previous,action,pos){
 if(previous.followup)return;
 const hero=current(s).persona,mode=hero==='stolypin'&&action==='place'?'place':hero==='anna'&&action==='remove'?'remove':hero==='witte'&&action==='remove'?'place':null;
 if(!mode)return;
 const result=s.decision;
 s.decision={kind:'infrastructure',title:PERSONAS[hero].style,text:result.text+' Можно выполнить дополнительное действие или завершить ход.',followup:{mode,used:pos}};
 const available=CITIES.some(c=>mode==='place'?canPlaceInfrastructure(s,c.position):infrastructureEntries(s,c.position).some(x=>canRemoveInfrastructure(s,c.position,x.player)));
 if(!available)s.decision=result;
}
export function botInfrastructureAction(s){
 if(!infrastructureTurn(s))return null;
 const p=current(s),votes=getVotes(s,p.id),target=voteTarget(s);
 const rivals=CITIES.filter(c=>canPlaceInfrastructure(s,c.position)).sort((a,b)=>(s.regions[b.position].infrastructure?.[s.current]||0)-(s.regions[a.position].infrastructure?.[s.current]||0)||cityVotes(s,b.position,p.id)-cityVotes(s,a.position,p.id)||a.position-b.position);
 const captures=rivals.filter(c=>(s.regions[c.position].infrastructure?.[s.current]||0)===infrastructureLimit(s)-1),imminent=captures[0];
 const victory=captures.find(c=>votes+cityVotes(s,c.position,p.id)>=target);
 if(victory)return {type:'INFRA_PLACE',position:victory.position};
 // An inherited object in Kirov's protected district can still be removed,
 // but cannot be reinforced. Prioritize a city at real risk of takeover.
 const threats=CITIES.flatMap(c=>infrastructureEntries(s,c.position).filter(x=>canRemoveInfrastructure(s,c.position,x.player))
  .map(x=>({...x,position:c.position,protected:infrastructureProtected(s,c.position)})))
  .sort((a,b)=>Number(a.protected)-Number(b.protected)||(infrastructureLimit(s,a.player)-a.count)-(infrastructureLimit(s,b.player)-b.count)||cityVotes(s,b.position)-cityVotes(s,a.position));
 const upgrades=CITIES.filter(c=>canHQ(s,c.position)).sort((a,b)=>(cityVotes(s,b.position,p.id,'headquarters')-cityVotes(s,b.position))-(cityVotes(s,a.position,p.id,'headquarters')-cityVotes(s,a.position)));
 const winningHQ=upgrades.find(c=>votes+cityVotes(s,c.position,p.id,'headquarters')-cityVotes(s,c.position)>=target);
 if(winningHQ)return {type:'HQ',position:winningHQ.position};
 if(p.persona==='witte'&&threats.length&&rivals.length||p.persona==='anna'&&new Set(threats.map(x=>x.position)).size>=2)return {type:'INFRA_REMOVE',position:threats[0].position,target:threats[0].player};
 if(imminent)return {type:'INFRA_PLACE',position:imminent.position};
 if(threats[0]&&!threats[0].protected&&threats[0].count===infrastructureLimit(s,threats[0].player)-1)return {type:'INFRA_REMOVE',position:threats[0].position,target:threats[0].player};
 if(p.persona==='stolypin'&&rivals.length>=2)return {type:'INFRA_PLACE',position:rivals[0].position};
 const hq=upgrades.find(c=>p.cash-c.headquarters_cost_million_rub>=300);
 if(hq)return {type:'HQ',position:hq.position};
 if(rivals[0])return {type:'INFRA_PLACE',position:rivals[0].position};
 if(threats[0])return {type:'INFRA_REMOVE',position:threats[0].position,target:threats[0].player};
 return {type:'END_TURN'};
}
export function canOffice(s,pos){const r=s.regions[pos],c=CITY_BY_ID[pos];if(!r||r.owner!==s.current||!c.regional_office_cost_million_rub||r.level==='regional_office'||current(s).cash<c.regional_office_cost_million_rub)return false;
 if(current(s).persona==='nicholas')return true;
 return CITIES.filter(x=>x.district_on_board===c.district_on_board).every(x=>s.regions[x.position]?.owner===s.current&&s.regions[x.position].level!=='base');
}

export function incomingCityOffer(s){
 const id=s.cityInbox?.[0];
 if(!id||s.cardChain||s.airportDice||!['ready','airport','jailed'].includes(s.phase))return null;
 return s.cityOffers?.find(offer=>offer.id===id&&offer.buyer===s.current)??null;
}
export function canTradeCities(s){
 return s.phase==='ready'&&!s.airportDice&&!s.cardChain&&!s.cityInbox?.length;
}
export function bankPrice(s,position){
 const rent=s.regions[position]?.rentCollected;
 return Number.isSafeInteger(rent)&&rent>0?rent/2:0;
}
export function validCityPrice(price){
 return Number.isSafeInteger(price)&&price>=1&&price<15000;
}
function ownershipBlock(s,position,seller){
 if(!Number.isInteger(position)||!Object.hasOwn(CITY_BY_ID,position)||s.regions[position]?.owner!==seller)return 'Выберите свой город.';
 if(infrastructureEntries(s,position).length)return 'В городе есть чужая инфраструктура.';
 return '';
}
export function citySaleBlock(s,position){
 if(!canTradeCities(s))return 'Продажа доступна до броска кубиков.';
 const block=ownershipBlock(s,position,s.current);
 if(block)return block;
 if(s.cityOffers?.some(offer=>offer.position===position))return 'Предложение уже отправлено.';
 return '';
}
// Largest eligible buyouts first. Never suggest unwinding the campaign
// unless this exact sequence can finish the game before the next roll.
export function winningCitySales(s){
 if(!canTradeCities(s))return [];
 const candidates=Object.keys(s.regions).map(Number)
  .filter(pos=>bankPrice(s,pos)>0&&!citySaleBlock(s,pos))
  .sort((a,b)=>bankPrice(s,b)-bankPrice(s,a));
 let budget=current(s).cash;
 for(let i=0;i<candidates.length;i++){
  budget+=bankPrice(s,candidates[i]);
  if(budget>=15000)return candidates.slice(0,i+1);
 }
 return [];
}
function removeCityOffer(s,position){
 const offer=s.cityOffers?.find(item=>item.position===Number(position));
 if(!offer)return;
 s.cityOffers=s.cityOffers.filter(item=>item.id!==offer.id);
 if(!s.cityOffers.length)delete s.cityOffers;
 if(s.cityInbox){
  s.cityInbox=s.cityInbox.filter(id=>id!==offer.id);
  if(!s.cityInbox.length)delete s.cityInbox;
 }
}
function sellCity(s,a){
 const {position,buyer,price}=a,seller=s.current;
 const block=citySaleBlock(s,position);
 assert(!block,block);
 if(a.type==='CITY_BANK'){
  const credit=bankPrice(s,position);
  assert(credit>0,'Город ещё не приносил дохода за остановки.');
  current(s).cash+=credit;
  delete s.regions[position];
  log(s,'Город '+CITY_BY_ID[position].city+' снова свободен.');
  return;
 }
 assert(Number.isInteger(buyer)&&s.players[buyer]&&buyer!==seller,'Выберите другого кандидата.');
 assert(validCityPrice(price),'Укажите цену в целых миллионах. Она должна быть больше нуля и меньше победных 15 млрд ₽.');
 // Private actions must never advance the public log or animation counter.
 const id=(s.cityOfferSerial??0)+1;
 assert(Number.isSafeInteger(id)&&id>0,'Неверный номер предложения.');
 s.cityOfferSerial=id;
 (s.cityOffers??=[]).push({id,seller,buyer,position,price});
}
function replyToCityOffer(s,a){
 const offer=incomingCityOffer(s);
 assert(offer&&offer.id===a.id&&Number.isSafeInteger(a.id)&&a.id>0,'Предложение недоступно.');
 assert(typeof a.accept==='boolean','Примите или отклоните предложение.');
 const {seller,position,price}=offer;
 if(a.accept){
  assert(Number.isInteger(seller)&&s.players[seller]&&seller!==s.current&&!ownershipBlock(s,position,seller)&&validCityPrice(price),'Предложение недоступно.');
  assert(current(s).cash>=price,'Не хватает средств.');
  current(s).cash-=price;
  s.players[seller].cash+=price;
  takeOverCity(s.regions[position],s.current);
  log(s,'Город '+CITY_BY_ID[position].city+' сменил владельца.');
  checkVictory(s,s.players[seller]);
 }
 removeCityOffer(s,position);
}
function advanceTurn(s){
 if(nextQueuedCard(s))return;
 const borrowed=s.cardChain?.borrowed;
 delete s.cardChain;
 if(borrowed){s.current=borrowed.current;s.extraRoll=borrowed.extraRoll;}
 s.lastRoll=null;
 s.notice=null;
 const p=current(s);
 if(s.extraRoll&&!p.airportPending&&!p.jail&&!p.skip){s.extraRoll=false;s.phase='ready';s.decision=null;log(s,p.name+': дубль даёт дополнительный бросок.');return;}
 s.extraRoll=false;
 for(let i=0;i<s.players.length*2+1;i++){s.current=(s.current+1)%s.players.length;
  if(s.current===0){recordRound(s);s.round++;}
  const n=current(s);
  if(n.skip){n.skip--;log(s,n.name+' пропускает ход.');continue;}
  s.decision=null;s.phase=n.jail?'jailed':n.airportPending?'airport':'ready';
  // Only a new, unskipped turn opens the inbox. Extra rolls and borrowed turns do not.
  const inbox=s.cityOffers?.filter(offer=>offer.buyer===n.id).map(offer=>offer.id);
  if(inbox?.length)s.cityInbox=inbox;
  return;
 }
 throw new Error('Не удалось передать ход.');
}
function lawsuitWinner(card){
 return card.number<=10?'plaintiff':card.number<=20?'defendant':null;
}
// The entitlement records one public verdict, never a private hand slot.
// Only a successful defence during this visit can earn it.
export function isDefenceWin(id){
 const card=catalogueCard('lawyer',id);
 return !!card&&lawsuitWinner(card)==='defendant';
}
export function canSwapAfterCourt(s){
 const p=current(s);
 return s.phase==='decision'&&s.decision?.kind==='end'&&p.position===12&&!p.jail&&isDefenceWin(s.decision.courtWin);
}

// Only an ordinary exchange at a lawyer can invite an immediate counterclaim.
// The preview and the actual exchange must agree even after reconnection.
export function swapResponder(s){
 if(s.phase!=='decision'||s.decision?.kind!=='lawyer')return null;
 return s.players.find(x=>x.persona==='kerensky'&&x.id!==s.current&&!x.jail)??null;
}

// A normal visit opens a finite clockwise response window. Detention and
// teleports from verdicts bypass arrive(), so they cannot start another window.
function offerCourtAccusation(s,queue,result=null,priorWin=null){
 const win=priorWin||(result&&isDefenceWin(result.cardId)?result.cardId:null);
 if(!queue.length||current(s).jail||current(s).position!==12){
  done(s,result?.title||'Проверка завершена',result?.text||'Все соперники ответили. Кандидат остаётся на свободе и может завершить ход.');
  if(result){s.decision.verdict=result.verdict;s.decision.caseResult=result;}
  if(win&&current(s).position===12&&!current(s).jail)s.decision.courtWin=win;
  return;
 }
 s.phase='decision';s.decision={kind:'courtAccusation',...(win?{courtWin:win}:{}),actor:queue[0],target:s.current,queue:[...queue],title:'Возможность обвинить',text:current(s).name+' на клетке «Судебное следствие». Выберите закрытую карту этого кандидата или откажитесь от иска.',...(result?{caseResult:result}:{})};
}

function cardDie(a){return Number.isInteger(a.die)&&a.die>=1&&a.die<=6?a.die:1+Math.floor(Math.random()*6);}
export function isDieCard(card){return card?.effect==='vote-die'||card?.effect==='penalty-die';}
export function cardDieCost(player,card){return (card.cost||0)*(player.persona==='catherine'?2:1);}
// Preview and settlement read the same face. Neither may draw another number.
export function cardDieOutcome(player,card,value,s){
 const award=card.effect==='vote-die';
 const delta=award
  ?(value>=card.threshold?card.votes*(player.persona==='catherine'?2:1):0)
  :(value<=3?card.votes*(player.persona==='catherine_i'?1:-1):0);
 const summary=delta?(cardVoteNote(s,player,delta)||(delta>0?'+':'')+delta+'% поддержки')+'.':award?'Поддержка не начислена.':'Поддержка сохранена.';
 return {delta,summary};
}
function rollForCard(s,player,card,a){
 const die=cardDie(a);
 // Movement (including doubles) and a card check are independent rolls.
 s.cardRoll={player:player.id,cardId:card.id,value:die};
 log(s,player.name+', «'+card.name+'»: выпало '+die+'.');
 const {delta,summary}=cardDieOutcome(player,card,die,s);
 player.bonusVotes+=delta;
 if(delta&&(card.effect==='vote-die'||delta<0))retainSwan(player,card,delta);
 return 'Выпало '+die+'. '+summary;
}
function nextRoute(from,test){return planMove(from,Array.from({length:48},(_,i)=>i+1).find(n=>test((from+n)%48)));}
function forwardTo(from,to){return nextRoute(from,n=>n===to);}
export function remainingPersonas(s){
 const taken=new Set(s.players.flatMap(player=>[player.persona,...(player.extraPersonas||[])]));
 return Object.keys(PERSONAS).filter(persona=>!taken.has(persona));
}
export function travelRoute(s,c=s.decision?.card){
 const id=actionPlayerId(s),from=s.players[id].position;
 if(!c)return null;
 let route,note;
 const effect=c.effect||catalogueCard('travel',c.id)?.effect;
 const nextTurn=s.players[id].persona==='lenin'?'Ленин не пропустит ход.':'Вы пропустите следующий ход.';
 switch(effect){
 case 'back-start':route=backwardRoute(from,0);note='Возвращение на «Старт» без выплаты за круг.';break;
 case 'start':route=forwardTo(from,0);note='Завершите круг и получите выплату за «Старт».';break;
 case 'free-city':{
  const free=CITIES.some(city=>!s.regions[city.position]);
  route=free?nextRoute(from,n=>CITY_BY_ID[n]&&!s.regions[n]):backwardRoute(from,Array.from({length:48},(_,i)=>(from+47-i)%48).find(n=>AIRPORTS.includes(n)));
  note=free?'Кампания в этом городе откроется бесплатно.':'Свободных городов нет. Вернитесь в предыдущий аэропорт.';
  break;
 }
 case 'infra':case 'infra-remove':
  route=nextRoute(from,n=>TILE_BY_ID[n]?.kind==='infra');
  note=effect==='infra'?'Сразу выберите действие клетки. Строительство штаба платное.':'Снимите чужой объект у себя. Если их нет, выберите действие клетки.';break;
 case 'airport':route=nextRoute(from,n=>AIRPORTS.includes(n));note='Сразу выберите один из четырёх округов.';break;
 case 'president':case 'president-persona':
  route=forwardTo(from,24);note=nextTurn;
  if(effect==='president-persona')note+=(remainingPersonas(s).length?' Вы получите карту личности.':' Свободных карт личности нет.');
  break;
 case 'court-skip':case 'court-swap':
  route=forwardTo(from,12);note=effect==='court-skip'?nextTurn:'Можно заменить одну свою карту «Юрист».';break;
 case 'swan':case 'swan-double':route=nextRoute(from,n=>TILE_BY_ID[n]?.kind==='swan');note=effect==='swan'?'Возьмите одну карту события.':'Разыграйте две карты события по очереди.';break;
 case 'travel':route=nextRoute(from,n=>TILE_BY_ID[n]?.kind==='travel');note='Возьмите ещё одну карту «Командировка».';break;
 default:return null;
 }
 const income=route.startPasses*lapIncome(s,id);
 // Crossing Start can finish the campaign before the destination resolves.
 const winsOnStart=income>0&&s.players[id].cash+income>=15000;
 if(winsOnStart)note='Выплата за «Старт» принесёт победу. Действие клетки не потребуется.';
 return {...route,steps:route.path.length,income,note,winsOnStart};
}
function availableCities(s,actor,kind,context={}){
 switch(kind){
 case 'hq':
  return CITIES.filter(c=>s.regions[c.position]?.owner===actor&&s.regions[c.position].level==='base'&&!infrastructureEntries(s,c.position).length);
 case 'infra':
  return CITIES.filter(c=>s.regions[c.position]&&s.regions[c.position].owner!==actor&&(context.target===undefined||s.regions[c.position].owner===context.target)&&!infrastructureProtected(s,c.position));
 case 'sabotage':return CITIES.filter(c=>s.regions[c.position]?.owner===actor&&s.regions[c.position].level==='headquarters');
 case 'visit':return CITIES.filter(c=>s.regions[c.position]&&s.regions[c.position].owner!==actor);
 default:return [];
 }
}
export function sabotagePrompt(s,actor,card){
 const bonus=s.players[actor].persona==='catherine_i',amount=money(card.cash);
 if(bonus)return availableCities(s,actor,'hq').length?
  'Получите '+amount+' или откройте бесплатный штаб.':'Нет города для нового штаба. Получите '+amount+'.';
 return availableCities(s,actor,'sabotage').length?
  'Заплатите '+amount+' или закройте один свой штаб.':'У вас нет штабов. Можно продолжить бесплатно.';
}
function cardChoiceOptions(s,d){
 const p=s.players[d.actor],c=d.card,context=d.context||{},options=[];
 const reverse=p.persona==='catherine_i',f=p.persona==='catherine'?2:1;
 const add=(value,label,details='',disabled=false)=>options.push({value,label,details,disabled});
 const cities=(kind)=>{for(const c of availableCities(s,d.actor,kind,context))add(String(c.position),c.city,c.district_on_board);};
 const remove=()=>{for(const city of CITIES){
  if(s.regions[city.position]?.owner!==d.actor)continue;
  for(const {player,count} of infrastructureEntries(s,city.position))add(city.position+':'+player,city.city,s.players[player].name+' · объектов: '+count);
 }};
 switch(d.purpose){
 case 'hq':cities('hq');break;
 case 'infra':cities('infra');break;
 case 'legal-hq':cities('hq');add('continue','Пропустить');break;
 case 'legal-infra':cities('infra');break;
 case 'remove':remove();break;
 case 'airport':for(const exit of EXITS.slice(0,4))add(String(exit.value),exit.name,CITY_BY_ID[exit.city].city);break;
 case 'visit':cities('visit');break;
 case 'follow':for(const other of s.players.filter(x=>x.id!==d.actor))add(String(other.id),other.name,tileName(other.position));break;
 case 'freedom':for(const n of Array.from({length:48},(_,i)=>i).filter(n=>n!==p.position)){
  add(n+':forward',tileName(n)+' · вперёд',String(n).padStart(2,'0'));
  add(n+':backward',tileName(n)+' · назад',String(n).padStart(2,'0'));
 }break;
 case 'swap':
  if(d.actor===s.current&&TILE_BY_ID[p.position]?.kind==='court'&&!p.jail){
   add('0','Заменить первую карту «Юрист»');
   add('1','Заменить вторую карту «Юрист»');
   add('continue','Сохранить обе карты «Юрист»');
  }
  break;
 case 'vote-die':{
  const cost=cardDieCost(p,c);
  add('roll',cost?'Заплатить '+money(cost)+' и бросить кубик':'Бросить кубик',c.threshold+'–6 на кубике · +'+(c.votes*f)+'% поддержки',!!cost&&p.cash<cost);
  if(cost)add('continue','Отказаться от вложения');
  break;
 }
 case 'penalty-die':
  add('pay',(reverse?'Получить ':'Заплатить ')+money(c.cash),'Без изменения поддержки',!reverse&&p.cash<c.cash);
  add('roll','Бросить кубик','1–3 на кубике · '+(reverse?'+':'−')+c.votes+'% поддержки');
  break;
 case 'sabotage':{
  if(!reverse&&!availableCities(s,d.actor,'sabotage').length)add('continue','Продолжить бесплатно');
  const balance=p.cash+(reverse?c.cash:-c.cash),short=!reverse&&balance<0;
  add('pay',(reverse?'Получить ':'Заплатить ')+money(c.cash),(short?'Не хватает ':'Итог ')+money(short?-balance:balance),short);
  cities(reverse?'hq':'sabotage');
  break;
 }
 }
 return options;
}
function makeCardChoice(s,{deck,card,actor,purpose,prompt,context,caseResult}){
 const d={kind:'cardChoice',deck,card,actor,purpose,title:card.name,text:card.text,prompt,...(context?{context}:{}),...(caseResult?{caseResult}:{})};
 d.options=cardChoiceOptions(s,d);
 if(!d.options.length)return false;
 s.phase='decision';
 s.decision=d;
 return true;
}
export function cardChoice(s){return s.phase==='decision'&&s.decision?.kind==='cardChoice'?cardChoiceOptions(s,s.decision):[];}
const CHOICE_TYPES={
 swan:{'free-hq':'hq','free-infra':'infra',cleanup:'remove','vote-die':'vote-die','penalty-die':'penalty-die',sabotage:'sabotage'},
 travel:{airport:'airport','rival-city':'visit',player:'follow','any-tile':'freedom','infra-remove':'remove','court-swap':'swap'},
 lawyer:{'legal-hq':'legal-hq','legal-infra':'legal-infra'}
};
export function restoreCardChoice(s,d){
 if(!d||!s.players[d.actor]||!Object.hasOwn(CHOICE_TYPES,d.deck))return false;
 const card=catalogueCard(d.deck,d.card?.id);
 if(!card||CHOICE_TYPES[d.deck][card.effect]!==d.purpose)return false;
 const context=d.context;
 if(context!==undefined&&(!context||typeof context!=='object'||Array.isArray(context)))return false;
 if(context?.remaining!==undefined&&(!Number.isInteger(context.remaining)||context.remaining<1||context.remaining>4))return false;
 if(context?.target!==undefined&&!s.players[context.target])return false;
 if(d.deck==='lawyer'){
  if(!d.caseResult||d.caseResult.cardId!==card.id||!s.players[d.caseResult.plaintiff]||!s.players[d.caseResult.defendant]||d.caseResult.plaintiff===d.caseResult.defendant)return false;
  if(!['courtAccusation','lawyerSecond','end','legal-hq'].includes(context?.resume?.kind))return false;
 }
 if(d.deck!=='lawyer'&&context?.resume!==undefined)return false;
 if(typeof d.prompt!=='string'||d.prompt.length>300)return false;
 return makeCardChoice(s,{...d,card});
}
function takeOverCity(r,actor){
 r.owner=actor;
 r.rentCollected=0;
 delete r.rentPartial;
 if(!r.infrastructure)return;
 delete r.infrastructure[actor];
 if(!Object.keys(r.infrastructure).length)delete r.infrastructure;
}
export function projectInfrastructure(s,actor,pos,count=1){
 const placed=s.regions[pos].infrastructure?.[actor]||0,limit=infrastructureLimit(s,actor);
 return {placed,limit,next:placed+count,takeover:placed+count>=limit};
}
export function cardInfrastructureCount(s,d){
 return d.purpose==='infra'?d.card.objects*(s.players[d.actor].persona==='catherine'?2:1):1;
}
function placeInfrastructure(s,actor,pos,count=1){
 const r=s.regions[pos],c=CITY_BY_ID[pos],p=s.players[actor],formerOwner=r.owner;
 const {next,limit,takeover}=projectInfrastructure(s,actor,pos,count);
 removeCityOffer(s,pos);
 r.infrastructure??={};r.infrastructure[actor]=next;
 if(!takeover){
  log(s,p.name+' размещает инфраструктуру '+cityAt(pos)+': '+r.infrastructure[actor]+'/'+limit+'.');
  return c.city+' · '+r.infrastructure[actor]+'/'+limit+' объектов.';
 }
 takeOverCity(r,actor);
 log(s,p.name+' перехватывает лидерство '+cityAt(pos)+'. Прежний лидер — '+s.players[formerOwner].name+'.');
 return c.city+' теперь поддерживает вас.';
}
function removeInfrastructure(s,position,target){
 const r=s.regions[position];
 r.infrastructure[target]--;
 if(!r.infrastructure[target])delete r.infrastructure[target];
 if(!Object.keys(r.infrastructure).length)delete r.infrastructure;
}
function freeHQ(s,actor,position){
 s.regions[position].level='headquarters';
 const text='Бесплатный штаб открыт '+cityAt(position)+'.';
 log(s,s.players[actor].name+'. '+text);return text;
}
function retainSwan(p,c,value){
 p.retainedSwan??={};
 p.retainedSwan[c.id]=value;
}
export function swanTravelBlock(card,p){
 return card.effect==='travel'&&p.jail?'Под следствием командировка недоступна.':'';
}
function resolveSwanEffect(s,d,a){
 const c=d.card,actor=actionPlayerId(s),p=s.players[actor],f=p.persona==='catherine'?2:1;
 if(c.effect==='factory'){
  retainSwan(p,c,f);
  finishCard(s,c.name,'За каждый новый круг: +'+money(c.cashPerLap*f)+'.');
  return;
 }
 if(c.effect==='travel'){
  queueCards(s,'travel',actor,f);
  finishCard(s,c.name,swanTravelBlock(c,p)||'Получите карту «Командировка».');
  return;
 }
 const purpose=CHOICE_TYPES.swan[c.effect];
 const prompt=purpose==='sabotage'?sabotagePrompt(s,actor,c):{
  hq:'Выберите свой город для бесплатного штаба.',
  infra:'Выберите город соперника для инфраструктуры.',
  remove:'Уберите чужой объект в своём городе. Застройщик попадёт под следствие.',
  'vote-die':'Выполните проверку на одном кубике.',
  'penalty-die':p.persona==='catherine_i'?'Штраф превращается в награду. Выберите деньги или бросок за голоса.':'Выберите оплату или бросок кубика.'
 }[purpose];
 const context={remaining:f};
 if(!makeCardChoice(s,{deck:'swan',card:c,actor,purpose,prompt,context})){
  finishCard(s,c.name,'На поле пока нет подходящих городов или объектов.');
 }
}
function borrowTurn(s,id){
 if(id===s.current)return;
 s.cardChain.borrowed??={current:s.current,extraRoll:s.extraRoll};
 s.current=id;s.extraRoll=false;
}
function resolveTravel(s,d){
 const c=d.card,actor=actionPlayerId(s);
 const route=travelRoute(s,c);
 const purpose=CHOICE_TYPES.travel[c.effect];
 if(!route){
  if(!makeCardChoice(s,{deck:'travel',card:c,actor,purpose,prompt:{
   visit:'Выберите город соперника. Остановка будет бесплатной.',
   follow:'Выберите участника, к которому хотите отправиться.',
   freedom:'Выберите клетку и направление движения.'
  }[purpose]}))finishCard(s,c.name,'Подходящих пунктов назначения сейчас нет.');
  return;
 }
 borrowTurn(s,actor);
 const p=current(s);
 moveOnRoute(s,route);
 if(s.phase==='finished')return;
 switch(c.effect){
 case 'back-start':finishCard(s,c.name,route.note);return;
 case 'free-city':
  if(route.to===0||!CITY_BY_ID[route.to]){arrive(s);return;}
  s.regions[route.to]={owner:actor,level:'base',rentCollected:0};
  log(s,p.name+' бесплатно открывает кампанию '+cityAt(route.to)+'.');
  finishCard(s,c.name,CITY_BY_ID[route.to].city+' теперь поддерживает вас. Вложение не требуется.');return;
 case 'airport':
  s.extraRoll=false;
  makeCardChoice(s,{deck:'travel',card:c,actor,purpose,prompt:'Выберите округ, из которого начнётся следующий бросок.'});return;
 case 'infra-remove':
  if(!makeCardChoice(s,{deck:'travel',card:c,actor,purpose,prompt:'Уберите один чужой объект из своего города.'})){
   arrive(s);
   s.decision.text='В ваших городах нет чужих объектов. Вы можете воспользоваться «Инфраструктурой» как обычно.';
  }
  return;
 case 'president-persona':{
  p.extraPersonas??=[];
  const pool=remainingPersonas(s);
  const gift=pool[Math.floor(Math.random()*pool.length)];
  if(gift){p.extraPersonas.push(gift);log(s,p.name+' получает дополнительную карту личности «'+PERSONAS[gift].name+'».');}
  arrive(s);
  s.decision.text+=gift?' Получена карта личности «'+PERSONAS[gift].name+'».':' Свободных карт личности нет.';
  return;
 }
 case 'court-skip':
  if(p.persona!=='lenin')p.skip=1;
  s.extraRoll=false;
  finishCard(s,c.name,p.persona==='lenin'?'Способность Ленина сохраняет следующий ход.':'Вы пропустите следующий ход.');
  return;
 case 'court-swap':{
  const prompt='Вы прибыли на судебную клетку. Можете заменить одну из двух своих карт «Юрист» или сохранить обе.';
  if(!makeCardChoice(s,{deck:'travel',card:c,actor,purpose,prompt}))finishCard(s,c.name,'Обе карты «Юрист» остаются у вас.');
  return;
 }
 case 'swan-double':
  // «Риск» draws two consecutive events. The first is drawn by arrive();
  // the second must precede any still-pending trip from Catherine II.
  s.cardChain.queue.unshift({deck:'swan',actor});
  break;
 }
 arrive(s);
}
function resolveCardChoice(s,a){
 const d=s.decision,c=d.card,actor=d.actor,p=s.players[actor],context=d.context||{};
 const chosen=cardChoiceOptions(s,d).find(option=>option.value===a.value&&!option.disabled);
 assert(chosen,'Выберите доступный вариант карты.');
 const position=Number(a.value),reverse=p.persona==='catherine_i';
 let message;
 switch(d.purpose){
 case 'hq':case 'legal-hq':
  message=a.value==='continue'?'Штаб не строится.':freeHQ(s,actor,position);
  if(d.purpose==='hq'&&context.remaining>1&&makeCardChoice(s,{...d,context:{remaining:context.remaining-1}}))return;
  break;
 case 'infra':case 'legal-infra':
  message=placeInfrastructure(s,actor,position,cardInfrastructureCount(s,d));break;
 case 'remove':{
  const [pos,target]=a.value.split(':').map(Number);
  removeInfrastructure(s,pos,target);
  message='Чужой объект убран '+cityAt(pos)+'.';
  if(d.deck==='travel'){
   // The removal is the stop's action. Resolve hero bonuses before the next queued card.
   log(s,p.name+' · «'+c.name+'»: '+message);
   done(s,c.name,message);
   extraInfrastructure(s,d,'remove',pos);
   if(s.decision.kind==='end')nextQueuedCard(s);
   return;
  }
  if(d.deck==='swan'){
   sendJail(s,target);message+=' Застройщик отправлен под следствие.';
   if(context.remaining>1&&makeCardChoice(s,{...d,context:{remaining:context.remaining-1}}))return;
  }
  break;
 }
 case 'airport':{
  const exit=EXITS[position-1];
  p.position=exit.position;p.airportPending=false;
  s.phase='ready';s.decision=null;
  s.lastRoll=null;s.lastExit=exit;s.notice='Идите через '+exit.name+'. Бросьте кубики.';
  log(s,p.name+' выбирает направление: '+exit.name+'.');
  return;
 }
 case 'visit':case 'follow':case 'freedom':{
  borrowTurn(s,actor);
  const [tile,direction]=a.value.split(':');
  const to=d.purpose==='follow'?s.players[position].position:d.purpose==='freedom'?Number(tile):position;
  if(to!==p.position)moveOnRoute(s,direction==='backward'?backwardRoute(p.position,to):forwardTo(p.position,to));
  if(s.phase==='finished')return;
  if(d.purpose==='visit'){finishCard(s,c.name,CITY_BY_ID[to].city+' · остановка без оплаты.');return;}
  arrive(s);return;
 }
 case 'swap':{
  if(a.value==='continue'){message='Обе карты «Юрист» остаются у вас.';break;}
  const card=replaceLawyer(s,p,position);
  log(s,p.name+' заменяет карту «Юрист».');
  message=card?'Карта заменена.':'Нет свободных карт для замены.';break;
 }
 case 'vote-die':{
  if(a.value==='continue'){message='Вложение пропущено. Средства сохранены.';break;}
  p.cash-=cardDieCost(p,c);
  message=rollForCard(s,p,c,a);break;
 }
 case 'penalty-die':{
  if(a.value==='pay'){p.cash+=reverse?c.cash:-c.cash;message=(reverse?'+':'−')+money(c.cash)+'. Поддержка сохранена.';break;}
  message=rollForCard(s,p,c,a);break;
 }
 case 'sabotage':
  if(a.value==='pay'){p.cash+=reverse?c.cash:-c.cash;message=(reverse?'+':'−')+money(c.cash)+'. Штабы сохранены.';}
  else if(a.value==='continue')message='Штабов нет. Бюджет сохранён.';
  else if(reverse)message=freeHQ(s,actor,position);
  else{s.regions[position].level='base';message='Штаб закрыт '+cityAt(position)+'.';}
  break;
 }
 if(d.deck==='lawyer'){resumeLawsuit(s,d,message);return;}
 log(s,p.name+' · «'+c.name+'»: '+message);
 finishCard(s,c.name,message);
}

// Keep active hands disjoint. The old card becomes eligible the next time
// the deck is shuffled, along with all other previously played cards.
function replaceLawyer(s,player,index){
 const replacement=draw(s,'lawyer');
 if(replacement)player.hand[index]=replacement.id;
 return replacement;
}
// A verdict may open choices for two different participants. The decision
// which was scheduled after the case is restored after both respond.
function beginLawsuitChoices(s,result){
 const c=catalogueCard('lawyer',result.cardId),resume=s.decision;
 const purpose=c.effect;
 if(purpose==='legal-infra'){
  makeCardChoice(s,{deck:'lawyer',card:c,actor:result.plaintiff,purpose,prompt:'Выберите город ответчика для одного бесплатного объекта.',caseResult:result,context:{resume,target:result.defendant}});
 }
 if(purpose==='legal-hq'){
  const builders=[result.plaintiff,result.defendant].filter(id=>!s.players[id].jail&&availableCities(s,id,'hq').length);
  if(builders.length)makeCardChoice(s,{deck:'lawyer',card:c,actor:builders[0],purpose,prompt:'Вы можете бесплатно открыть штаб в своём городе.',caseResult:result,context:{resume,builders:builders.slice(1)}});
 }
}
function resumeLawsuit(s,d,message){
 const result={...d.caseResult,text:d.caseResult.text+' '+message};
 const remaining=d.context.builders||[];
 if(remaining.length){
  const [actor,...builders]=remaining;
  if(availableCities(s,actor,'hq').length&&makeCardChoice(s,{...d,actor,caseResult:result,context:{...d.context,builders}}))return;
 }
 s.phase='decision';s.decision={...d.context.resume,caseResult:result};
 if(['end','lawyerSecond'].includes(s.decision.kind))s.decision.text=result.text;
}
// Court resolution is shared by a normal turn, a court visit and Kerensky.
function resolveLawsuit(s,plaintiffId,target,index,{waiveCosts=false}={}){
 assert(index===0||index===1,'Выберите закрытую карту.');
 const plaintiff=s.players[plaintiffId],defendant=s.players[target];
 const c=catalogueCard('lawyer',defendant.hand[index]),roles={plaintiff,defendant};
 assert(c,'Закрытая карта недоступна.');
 const stalin=[plaintiff.persona,defendant.persona].includes('stalin'),factor=stalin?2:1;
 const amounts=[],jail=new Set(c.jail==='both'?[plaintiffId,target]:c.jail?[roles[c.jail].id]:[]);
 if(stalin)jail.add(target);
 let paid=false,waived=false;
 const transfer=(from,to,nominal)=>{
  if(waiveCosts&&from===plaintiff){waived=true;return;}
  if(from===plaintiff)paid=true;
  const amount=nominal*factor;
  if(from)from.cash-=amount;
  if(to)to.cash+=amount;
  amounts.push((from?.name||'Казна')+' → '+(to?.name||'Казна')+': '+money(amount)+'.');
 };
 if(c.payer)transfer(roles[c.payer],c.treasury?null:c.payer==='plaintiff'?defendant:plaintiff,c.amount);
 if(c.levy)transfer(plaintiff,null,c.levy);
 if(c.effect==='both-start')for(const player of [plaintiff,defendant]){
  teleport(s,player.id,0);player.jail=0;if(player.id===s.current)s.extraRoll=false;
 }
 if(c.award)for(const player of [plaintiff,defendant])transfer(null,player,c.award);
 if(c.bothLevy)for(const player of [plaintiff,defendant])transfer(player,null,c.bothLevy);
 if(c.votes){
  const recipient=roles[c.votes];
  amounts.push(recipient.name+': '+(cardVoteNote(s,recipient,1)||'+1% поддержки')+'.');
  recipient.bonusVotes++;
 }
 for(const id of jail)sendJail(s,id);
 if(waived)amounts.push('Способность Хрущёва: повторные издержки не выплачиваются.');
 if(stalin)amounts.push('Способность Сталина: выплаты удвоены.');
 const noDetention=plaintiff.jail||defendant.jail?'Без нового следствия.':'Без следствия.';
 amounts.push(jail.size?'Под следствием: '+[...jail].map(id=>s.players[id].name).join(', ')+'.':noDetention);
 if(c.effect==='legal-infra'&&!availableCities(s,plaintiffId,'infra',{target}).length)amounts.push('Нет подходящего города ответчика для инфраструктуры.');
 replaceLawyer(s,defendant,index);
 const winner=lawsuitWinner(c);
 const text=amounts.join(' '),verdict=winner==='plaintiff'?'Ответчик проиграл':winner==='defendant'?'Истец проиграл':'Общее решение';
 log(s,'«'+c.name+'»: '+text);
 return {title:c.name,text,verdict,paid,cardId:c.id,plaintiff:plaintiffId,defendant:target,jail:[...jail]};
}
export const DEBATE_BEATS=Object.freeze({attack:'persuasion',defense:'attack',persuasion:'defense'});
function debateDecision(s,target=null){
 const decision={kind:'debate',stage:'target',target,actor:s.current,choices:{}};
 if(target!==null){
  assert(s.players.some(x=>x.id===target&&target!==s.current),'Выберите другого кандидата.');
  decision.stage='pick';
  decision.before=[getVotes(s,s.current),getVotes(s,target)];
 }
 return decision;
}
function debatePick(d,challenger,strategy){
 assert(typeof strategy==='string'&&Object.hasOwn(DEBATE_BEATS,strategy),'Выберите стратегию дебатов.');
 d.choices[d.actor]=strategy;
 if(d.actor===challenger)d.actor=d.target;
 else{d.actor=challenger;d.stage='reveal';}
}
function debateOutcome(d,dice){
 assert(isDicePair(dice),'Неверные кубики.');
 const ids=[d.actor,d.target],picks=ids.map(id=>d.choices[id]);
 const scores=dice.map((die,i)=>die+(DEBATE_BEATS[picks[i]]===picks[1-i]?2:0));
 const outcome={stage:'tie',dice:[...dice],scores,winner:null,transfer:0};
 if(scores[0]===scores[1])return outcome;
 const win=scores[0]>scores[1]?0:1;
 return {...outcome,stage:'result',winner:ids[win],transfer:Math.min(2,d.before[1-win])};
}
function debateAction(s,a){
 const d=s.decision;
 assert(s.phase==='decision'&&d?.kind==='debate','Сейчас нет дебатов.');
 if(a.type==='DEBATE_TARGET'){
  assert(d.stage==='target'&&a.target!=null,'Сначала выберите соперника.');
  s.decision=debateDecision(s,a.target);
 }else if(a.type==='DEBATE_PICK'){
  assert(d.stage==='pick','Сейчас нельзя выбрать стратегию.');
  debatePick(d,s.current,a.strategy);
 }else if(a.type==='DEBATE_ROLL'){
  assert(['reveal','tie'].includes(d.stage),'Бросок в дебатах сейчас недоступен.');
  Object.assign(d,debateOutcome(d,a.dice));
  if(d.stage==='tie'){log(s,'Дебаты · ничья '+d.scores.join(' ∶ ')+'. Повторный бросок.');return;}
  const loser=d.winner===s.current?d.target:s.current;
  s.players[loser].bonusVotes-=d.transfer;
  gainSupport(s,d.winner,d.transfer);
  log(s,'Дебаты · '+current(s).name+' '+d.scores.join(' ∶ ')+' '+s.players[d.target].name+'. Победитель — '+s.players[d.winner].name+(d.transfer?' (+'+d.transfer+'% голосов).':'. Поддержка не изменилась.'));
 }else{
  assert(d.stage==='result','Сначала завершите дебаты.');
  s.notice='Дебаты завершены. Бросьте кубики для движения.';
  s.phase='ready';s.decision=null;
 }
}
function politicalSwapDecision(){
 return {kind:'politicalSwap',title:'Юрист',text:'Замените одну свою карту «Юрист» или оставьте обе. Затем бросьте кубики для движения.'};
}
// Rebuild the public result from the actual choices and dice. Never replay a
// transfer when resuming a saved campaign, even on a victory screen.
export function restorePoliticalDecision(s){
 const d=s.decision,p=current(s);
 const requireValid=ok=>assert(ok,'Повреждён ход в аэропорту.');
 requireValid(s.airportMode==='political'&&s.phase==='decision'&&AIRPORTS.includes(p.position));
 requireValid(!p.airportPending&&!p.skip&&!p.jail&&!s.extraRoll&&!s.cardChain&&!s.lastRoll&&!s.cardRoll&&s.airportDice===undefined&&d.recipient===undefined);
 if(d.kind==='politicalSwap'){
  requireValid(s.lastExit?.value===12&&d.actor===undefined);
  return politicalSwapDecision();
 }
 requireValid(s.lastExit?.value===9&&d.kind==='debate'&&d.target!==undefined);
 const expected=debateDecision(s,d.target);
 requireValid(d.choices&&typeof d.choices==='object'&&!Array.isArray(d.choices));
 if(d.target===null)requireValid(s.players.length>2&&d.dice===undefined);
 else{
  if(Object.hasOwn(d.choices,s.current))debatePick(expected,s.current,d.choices[s.current]);
  if(Object.hasOwn(d.choices,d.target)){
   requireValid(expected.actor===d.target);
   debatePick(expected,s.current,d.choices[d.target]);
  }
  if(d.dice!==undefined){
   requireValid(expected.stage==='reveal'&&Array.isArray(d.before)&&d.before.length===2&&d.before.every(v=>Number.isSafeInteger(v)&&v>=0&&v<voteTarget(s)));
   const live=expected.before;
   expected.before=[...d.before];
   Object.assign(expected,debateOutcome(expected,d.dice));
   requireValid([s.current,d.target].every((id,i)=>live[i]===expected.before[i]+(id===expected.winner?1:-1)*expected.transfer));
  }
 }
 requireValid(Object.keys(d.choices).length===Object.keys(expected.choices).length);
 for(const key of ['actor','stage','transfer','winner'])requireValid(d[key]===expected[key]);
 for(const key of ['before','scores'])requireValid(JSON.stringify(d[key])===JSON.stringify(expected[key]));
 return expected;
}
export function reduce(state,a){
 assert(state&&state.version===1,'Сохранение несовместимо.');const s=clone(state);s.transition=null;const p=current(s);
 delete s.cardRoll;
 assert(a&&typeof a.type==='string','Неизвестное действие.');
 assert(!incomingCityOffer(s)||a.type==='CITY_REPLY','Сначала ответьте на предложение.');
 if(a.type==='NEW_GAME')return newGame(a.options);
 assert(s.phase!=='finished','Партия уже завершена.');
 adoptFullDecks(s);
 switch(a.type){
 case 'CITY_BANK':case 'CITY_OFFER':sellCity(s,a);break;
 case 'CITY_CANCEL':{
  assert(canTradeCities(s),'Отзыв доступен до броска кубиков.');
  const offer=s.cityOffers?.find(item=>item.id===a.id&&item.seller===s.current);
  assert(offer&&Number.isSafeInteger(a.id)&&a.id>0,'Предложение недоступно.');
  removeCityOffer(s,offer.position);break;
 }
 case 'CITY_REPLY':replyToCityOffer(s,a);break;
 case 'AIRPORT_MOVE':
 case 'ROLL':{
  assert(s.phase==='ready','Сначала завершите текущее действие.');
  assert((a.type==='AIRPORT_MOVE')===!!s.airportDice,'Подтвердите результат аэропорта один раз.');
  const dice=s.airportDice??a.dice;
  assert(isDicePair(dice),'Неверные кубики.');
  delete s.airportDice;
  const steps=dice[0]+dice[1];
  s.notice=null;s.lastDice=[...dice];s.lastRoll={player:p.id,round:s.round,dice:[...dice],purpose:'move'};s.extraRoll=dice[0]===dice[1];log(s,p.name+': '+dice.join(' + ')+' = '+steps+'.');
  if(p.persona==='kolchak'&&steps<6){s.phase='decision';s.decision={kind:'moveChoice',title:'Решительный манёвр',text:'Удвоить число шагов или оставить обычный ход?',steps};}
  else{move(s,steps);arrive(s);}break;
 }
 case 'KOLCHAK_MOVE':{
  assert(s.phase==='decision'&&s.decision?.kind==='moveChoice'&&p.persona==='kolchak','Выбор манёвра недоступен.');
  assert(typeof a.double==='boolean','Выберите обычный или удвоенный ход.');
  const steps=s.decision.steps*(a.double?2:1);s.lastRoll.steps=steps;
  log(s,p.name+': '+(a.double?'удвоение':'обычный ход')+', '+steps+(steps<5?' шага.':' шагов.'));move(s,steps);arrive(s);break;
 }
 case 'AIRPORT':{
  assert(s.phase==='airport','Выбор направления сейчас недоступен.');
  const exit=airportExits(s.airportMode).find(e=>e.value===a.value);assert(exit,'Неверный сектор.');
  p.airportPending=false;s.extraRoll=false;s.lastRoll=null;s.lastExit=exit;s.notice=null;
  log(s,p.name+': аэропорт → '+exit.name+'.');
  if(exit.district){
   assert(isDicePair(a.dice),'Неверные кубики.');
   p.position=exit.position;s.phase='ready';s.decision=null;
   s.airportDice=[...a.dice];s.lastDice=[...a.dice];s.notice=airportNotice(exit,s.airportDice);
  }
  else if(exit.value===5||exit.value===11){teleport(s,p.id,exit.position);arrive(s);}
  else if(exit.value===6){
   sendJail(s,p.id);
   done(s,'Судебное следствие',p.persona==='lenin'?'Вы под следствием. В следующий ход Ленин может бесплатно выйти и бросить кубики.':'Вы отправлены под следствие. В следующий ход можно заплатить 250 млн ₽, попытаться выбросить дубль или ждать три хода.');
  }
  else if(exit.value===7){
   // A stop from the wheel bypasses the accusation offered on a normal visit.
   teleport(s,p.id,exit.position);
   done(s,exit.name,'Без обвинения и следствия. В следующий ход бросьте кубики как обычно.');
  }
  else if(exit.value===8){s.phase='decision';s.decision=airportChoiceDecision();}
  else if(exit.value===9){
   s.phase='decision';s.decision=debateDecision(s,s.players.length===2?1-s.current:null);
  }
  else if(exit.value===10){
   gainSupport(s,s.current,1);
   s.phase='ready';s.decision=null;s.notice='Выборы · +1% поддержки. Бросьте кубики для движения.';
   log(s,p.name+': +1% поддержки на выборах.');
  }
  else if(exit.value===12){s.phase='decision';s.decision=politicalSwapDecision();}
  break;
 }
 case 'POLITICAL_SWAP':{
  assert(s.phase==='decision'&&s.decision?.kind==='politicalSwap','Сейчас нельзя заменить карту.');
  assert([-1,0,1].includes(a.index),'Выберите одну карту или откажитесь от замены.');
  const swap=a.index!==-1;
  if(swap)assert(replaceLawyer(s,p,a.index),'Нет карты для замены.');
  log(s,p.name+(swap?' заменяет одну карту «Юрист».':' оставляет свои карты «Юрист».'));
  s.notice=(swap?'Карта заменена.':'Карты сохранены.')+' Бросьте кубики для движения.';
  s.phase='ready';s.decision=null;
  break;
 }
 case 'DEBATE_TARGET':case 'DEBATE_PICK':case 'DEBATE_ROLL':case 'DEBATE_CONTINUE':
  debateAction(s,a);
  // Keep the winning toss visible to both players until the challenger acknowledges it.
  if(s.decision?.kind==='debate')return s;
  break;
 case 'AIRPORT_CHOOSE':{
  assert(canChooseAirportTile(s,a.position),'Выберите доступную клетку для перелёта.');
  teleport(s,p.id,a.position);
  log(s,p.name+': перелёт на клетку «'+tileName(a.position)+'» № '+a.position+'.');
  arrive(s);
  break;
 }
 case 'BUY':{
  assert(s.phase==='decision'&&s.decision?.kind==='city','Сейчас нельзя приобрести город.');const c=CITY_BY_ID[p.position];assert(!s.regions[p.position]&&p.cash>=c.acquisition_cost_million_rub,'Не хватает средств.');
  p.cash-=c.acquisition_cost_million_rub;s.regions[p.position]={owner:p.id,level:'base',rentCollected:0};log(s,p.name+' открывает кампанию '+cityAt(p.position)+': '+money(c.acquisition_cost_million_rub)+'.');done(s,c.city+' поддерживает вас','Поддержка города: '+cityVotes(s,p.position)+'%. Доход за остановку соперника: '+money(c.levels.base.money_million_rub)+'.');checkVictory(s);break;
 }
 case 'HQ':{
  assert(s.phase==='decision'&&(['owncity'].includes(s.decision?.kind)||infrastructureTurn(s)),'Сейчас нельзя строить штаб.');assert(infrastructureTurn(s)||a.position===p.position,'Строительство доступно в текущем городе.');
  assert(canHQ(s,a.position),'Штаб недоступен.');const c=CITY_BY_ID[a.position];p.cash-=c.headquarters_cost_million_rub;s.regions[a.position].level='headquarters';
  log(s,p.name+' строит штаб '+cityAt(a.position)+': '+money(c.headquarters_cost_million_rub)+'.');done(s,'Штаб открыт',c.city+': '+cityVotes(s,a.position)+'% поддержки всего.');checkVictory(s);break;
 }
 case 'INFRA_PLACE':{
  assert(canPlaceInfrastructure(s,a.position),'Разместить инфраструктуру можно на соответствующей клетке, в городе соперника.');
  const previous=s.decision,limit=infrastructureLimit(s),r=s.regions[a.position],c=CITY_BY_ID[a.position],previousOwner=r.owner;
  removeCityOffer(s,a.position);
  r.infrastructure??={};r.infrastructure[p.id]=(r.infrastructure[p.id]||0)+1;
  if(r.infrastructure[p.id]>=limit){
   takeOverCity(r,p.id);
   log(s,p.name+' перехватывает лидерство '+cityAt(a.position)+'. Прежний лидер — '+s.players[previousOwner].name+'.');
   done(s,'Город перешёл к вам',c.city+': '+cityVotes(s,a.position)+'% поддержки. '+(r.level==='base'?'':r.level==='headquarters'?'Штаб сохранён. ':'Региональное отделение сохранено. ')+'Ваши объекты убраны.'+(infrastructureEntries(s,a.position).length?' Чужие объекты остались.':''));
  }else{
   log(s,p.name+' бесплатно размещает инфраструктуру '+cityAt(a.position)+': '+r.infrastructure[p.id]+'/'+limit+'.');
   done(s,'Инфраструктура размещена',c.city+': '+r.infrastructure[p.id]+'/'+limit+' ваших объектов. Владелец города: '+s.players[r.owner].name+'.');
  }
  extraInfrastructure(s,previous,'place',a.position);
  break;
 }
 case 'INFRA_REMOVE':{
  assert(canRemoveInfrastructure(s,a.position,a.target),'Можно убрать один чужой объект только из собственного города на клетке «Инфраструктура».');
  const previous=s.decision,r=s.regions[a.position],c=CITY_BY_ID[a.position];
  removeInfrastructure(s,a.position,a.target);
  log(s,p.name+' бесплатно убирает объект '+cityAt(a.position)+'. Владелец объекта — '+s.players[a.target].name+'.');
  done(s,'Объект убран',c.city+' · '+s.players[a.target].name+'. Осталось объектов: '+(r.infrastructure?.[a.target]||0)+'/'+infrastructureLimit(s,a.target)+'.');extraInfrastructure(s,previous,'remove',a.position);break;
 }
 case 'OFFICE':{
  assert(s.phase==='decision'&&s.decision?.kind==='owncity'&&p.position===a.position,'Отделение доступно при остановке в своей столице.');assert(canOffice(s,a.position),'Условия отделения не выполнены.');
  const c=CITY_BY_ID[a.position];p.cash-=c.regional_office_cost_million_rub;s.regions[a.position].level='regional_office';log(s,p.name+' открывает региональное отделение '+cityAt(a.position)+': '+money(c.regional_office_cost_million_rub)+'.');done(s,'Региональное отделение',c.city+': '+cityVotes(s,a.position)+'% поддержки всего.');checkVictory(s);break;
 }
 case 'SWAN_PASS':{
  const actor=s.players[actionPlayerId(s)];
  assert(s.phase==='decision'&&s.decision?.kind==='swan'&&actor.persona==='milyukov'&&s.decision.recipient===undefined,'Передача события недоступна.');
  assert(Number.isInteger(a.target)&&s.players[a.target]&&a.target!==actor.id,'Выберите другого кандидата.');
  s.decision.recipient=a.target;log(s,actor.name+' передаёт карту «'+s.decision.card.name+'». Получатель — '+s.players[a.target].name+'.');break;
 }
 case 'SWAN':{
  assert(s.phase==='decision'&&s.decision?.kind==='swan','Нет карты события.');
  const d=s.decision,recipient=s.players[actionPlayerId(s)],c=catalogueCard('swan',d.card?.id),f=recipient.persona==='catherine'?2:1;
  assert(c,'Нет карты события.');
  rememberCard(s,'swan',c.id);
  if(c.effect){
   assert(a.accept!==false,'Откройте варианты этой карты.');
   resolveSwanEffect(s,{...d,card:c},a);
   break;
  }
  if(c.penalty){
   const reverse=recipient.persona==='catherine_i',n=c.penalty;let text;
   if(a.accept===false){
    const note=cardVoteNote(s,recipient,reverse?n.votes:-n.votes);
    if(reverse){recipient.bonusVotes+=n.votes;text='Поворот судьбы · '+(note||'+'+n.votes+'% поддержки')+'.';}
    else{
     (recipient.swanDebts??=[]).push(c.id);
     text=(note||'−'+n.votes+'% поддержки до уплаты')+'. Поздняя оплата: '+money(n.cash*2)+'. Откройте «Карты» в свой ход.';
    }
   }else{assert(reverse||recipient.cash>=n.cash,'Не хватает средств.');recipient.cash+=reverse?n.cash:-n.cash;text=reverse?'Поворот судьбы · +'+money(n.cash)+'.':'−'+money(n.cash)+'. Поддержка сохранена.';}
   log(s,c.name+': '+recipient.name+', '+text);finishCard(s,c.name,recipient.name+': '+text);break;
  }
  if(a.accept===false){assert(c.cost,'Эту карту нужно выполнить.');finishCard(s,'Средства сохранены',recipient.name+' отказывается от дополнительных вложений.');break;}
  assert(!c.cost||recipient.cash>=c.cost*f,'Не хватает средств.');
  const votes=(c.votes||0)*f,reward=votes?(cardVoteNote(s,recipient,votes)||'+'+votes+'% поддержки'):'';
  recipient.cash+=(c.cash||0)*f-(c.cost||0)*f;recipient.bonusVotes+=votes;
  if(votes)retainSwan(recipient,c,votes);
  const details=[c.cash?'+'+money(c.cash*f):'',c.cost?'−'+money(c.cost*f):'',reward].filter(Boolean).join(' · ');
  log(s,c.name+': '+recipient.name+', '+details+'.');finishCard(s,c.name,(recipient.id!==p.id?recipient.name+': ':'')+details+(f===2?' · Способность Екатерины II.':''));
  break;
 }
 case 'SWAN_SETTLE':{
  assert(canSettleSwan(s,a.index),'Оплата доступна в свой ход перед броском или после завершения действия, если хватает средств.');
  const c=SWAN.find(x=>x.id===p.swanDebts[a.index]),before=getVotes(s,p.id);
  p.cash-=c.penalty.cash*2;p.swanDebts.splice(a.index,1);
  // An older debt can be paid while a different turn result is on screen.
  if(s.decision?.kind==='end'&&s.decision.title===c.name){
   const gain=getVotes(s,p.id)-before;
   s.decision.text='Долг погашен · −'+money(c.penalty.cash*2)+(gain?' · +'+gain+'% поддержки':' · штраф снят');
  }
  log(s,p.name+' оплачивает «'+c.name+'»: '+money(c.penalty.cash*2)+'. Штраф поддержки снят.');break;
 }
 case 'TRAVEL':{
  assert(s.phase==='decision'&&s.decision?.kind==='travel','Нет карты командировки.');
  const d=s.decision,c=catalogueCard('travel',d.card?.id);
  assert(c,'Нет карты командировки.');
  rememberCard(s,'travel',c.id);log(s,'Командировка «'+c.name+'».');
  resolveTravel(s,{...d,card:c});break;
 }
 case 'CARD_CHOICE':{
  assert(s.phase==='decision'&&s.decision?.kind==='cardChoice','Нет открытого решения карты.');
  assert(typeof a.value==='string'&&a.value.length<=24,'Выберите вариант карты.');
  resolveCardChoice(s,a);break;
 }
 case 'LAW_SWAP':{
  const defence=canSwapAfterCourt(s),responder=swapResponder(s);
  assert(defence||(s.phase==='decision'&&s.decision?.kind==='lawyer'),'Сейчас нельзя заменить карту «Юрист».');
  assert(a.index===0||a.index===1,'Выберите карту.');const card=replaceLawyer(s,p,a.index);assert(card,'Нет карты для замены.');done(s,'Карта заменена','Новая карта: «'+card.name+'». Её исход может определить дело против вас.');log(s,p.name+' заменяет карту «Юрист».');
  if(responder)s.decision={kind:'reaction',actor:responder.id,target:p.id,title:'Ответный иск Керенского',text:p.name+' заменяет карту «Юрист». '+responder.name+' может предъявить немедленный иск или отказаться.'};
  break;
 }
 case 'LAW_SUE':{
  assert(s.phase==='decision'&&['lawyer','lawyerSecond'].includes(s.decision?.kind),'Иск сейчас недоступен.');
  const d=s.decision,target=a.target??lawsuitTargets(s)[0]?.id;
  assert(lawsuitTargets(s).some(x=>x.id===target),'Выберите другого кандидата, против которого ещё не было иска.');
  const result=resolveLawsuit(s,p.id,target,a.index,{waiveCosts:!!d.costsPaid});
  done(s,result.title,result.text);s.decision.verdict=result.verdict;s.decision.caseResult=result;
  if(p.persona==='khrushchev'&&d.kind==='lawyer'&&s.players.length>2&&!p.jail&&TILE_BY_ID[p.position]?.kind==='lawyer'){s.decision={...s.decision,kind:'lawyerSecond',accused:[target],costsPaid:result.paid};}
  beginLawsuitChoices(s,result);checkVictory(s);break;
 }
 case 'COURT_RESPONSE':{
  assert(s.phase==='decision'&&s.decision?.kind==='courtAccusation','Нет предложения обвинить на судебной клетке.');
  const d=s.decision;assert(typeof a.accept==='boolean','Выберите: обвинить или отказаться.');
  assert(d.target===s.current&&d.actor!==d.target&&d.queue[0]===d.actor&&!p.jail,'Предложение обвинения уже недоступно.');
  if(!a.accept){log(s,s.players[d.actor].name+' отказывается от иска. На клетке — '+p.name+'.');offerCourtAccusation(s,d.queue.slice(1),null,d.courtWin);}
  else{const result=resolveLawsuit(s,d.actor,d.target,a.index);offerCourtAccusation(s,d.queue.slice(1),result,d.courtWin);beginLawsuitChoices(s,result);}
  break;
 }
 case 'KERENSKY_RESPONSE':{
  assert(s.phase==='decision'&&s.decision?.kind==='reaction','Нет ответного иска.');
  const d=s.decision;
  if(a.accept===false){log(s,s.players[d.actor].name+' отказывается от ответного иска.');done(s,'Карта заменена','Ответный иск не предъявлен. Можно завершить ход.');}
  else{assert(a.accept===true,'Выберите ответ на замену карты.');const result=resolveLawsuit(s,d.actor,d.target,a.index);done(s,result.title,result.text);s.decision.verdict=result.verdict;s.decision.caseResult=result;beginLawsuitChoices(s,result);}
  checkVictory(s);break;
 }
 case 'LENIN_CONTINUE':assert(s.phase==='jailed'&&p.persona==='lenin','Эта способность сейчас недоступна.');s.lastRoll=null;releaseInvestigation(s,'Выход из-под следствия бесплатно — способность Ленина.');break;
 case 'JAIL_PAY':assert(s.phase==='jailed','Кандидат не под следствием.');assert(p.cash>=JAIL_FEE,'Недостаточно средств для выхода.');p.cash-=JAIL_FEE;s.lastRoll=null;releaseInvestigation(s,'Уплачено в казну '+money(JAIL_FEE)+'. Следствие завершено.');break;
 case 'JAIL_TRY':{
  assert(s.phase==='jailed','Кандидат не под следствием.');assert(isDicePair(a.dice),'Неверные кубики.');s.lastDice=[...a.dice];s.lastRoll={player:p.id,round:s.round,dice:[...a.dice],purpose:'jail'};
  if(a.dice[0]===a.dice[1])releaseInvestigation(s,'Дубль '+a.dice.join(' + ')+': выход из-под следствия без оплаты.');
  else waitInvestigation(s,a.dice);break;
 }
 case 'JAIL_WAIT':assert(s.phase==='jailed','Ожидание сейчас недоступно.');s.lastRoll=null;waitInvestigation(s);break;
 case 'END_TURN':
  assert(s.decision?.kind!=='airportChoice','Сначала выберите клетку для перелёта.');
  assert(s.phase==='decision'&&!['swan','travel','moveChoice','reaction','courtAccusation','cardChoice','debate','politicalSwap'].includes(s.decision?.kind),'Сначала выполните карту.');
  advanceTurn(s);break;
 default:throw new Error('Неизвестное действие.');
 }
 checkVictory(s);return s;
}
export function scenario(kind,options={}){
 if(kind==='debate'){
  const s=newGame({airportMode:'political',players:['kolchak','nicholas'].map(persona=>({persona,bot:false}))});
  s.scenario=kind;s.round=13;s.phase='airport';
  Object.assign(s.players[0],{position:6,airportPending:true,bonusVotes:6,cash:2300});
  s.players[1].bonusVotes=5;
  return reduce(s,{type:'AIRPORT',value:9});
 }
 if(kind==='court-visit'){
  const s=newGame({players:['nicholas','catherine','lenin','stalin'].map(persona=>({persona,bot:false}))});
  s.scenario=kind;s.round=4;s.players[0].position=7;s.players[0].hand=['clean','false-votes'];
  return reduce(s,{type:'ROLL',dice:[2,3]});
 }

 if(['catherine_i','anna','witte','stolypin','kirov','trotsky'].includes(kind)){
  const s=newGame({players:[kind,'nicholas','lenin'].map(persona=>({persona,bot:false}))});s.scenario=kind;s.round=4;
  if(kind==='catherine_i'){s.players[0].position=4;s.phase='decision';s.decision={kind:'swan',card:SWAN.find(c=>c.id==='blizzard')};return s;}
  s.players[0].position=16;
  s.regions={1:{owner:0,level:'base',infrastructure:{1:1}},3:{owner:0,level:'base',infrastructure:{1:2}},5:{owner:1,level:'headquarters',infrastructure:{0:kind==='trotsky'?1:2,2:1}},15:{owner:0,level:'headquarters'},19:{owner:1,level:'base'}};
  arrive(s);return s;
 }
 if(kind==='infrastructure'){
  const s=newGame({players:['catherine','nicholas','lenin','stalin','elizabeth','brezhnev'].map(persona=>({persona,bot:false}))});s.scenario=kind;s.round=7;
  s.players.forEach((p,i)=>{p.position=[16,1,19,39,7,27][i];p.cash=2400;});
  s.regions={
   1:{owner:1,level:'regional_office',rentCollected:2000},
   3:{owner:1,level:'headquarters',rentCollected:150},
   5:{owner:1,level:'headquarters',rentCollected:750,infrastructure:{0:2,2:1}},
   15:{owner:0,level:'base',rentCollected:800,infrastructure:{1:2,3:1,4:1}},
   17:{owner:0,level:'base',rentCollected:0},
   19:{owner:2,level:'headquarters',rentCollected:0},
   39:{owner:3,level:'headquarters',rentCollected:1000}
  };
  arrive(s);log(s,'Инфраструктура: разные кандидаты ведут отдельные кампании. Екатерина может перехватить Ярославль третьим объектом.');return s;
 }
 if(['lawyer-deck','swan-deck','swan-blizzard','travel-deck'].includes(kind)){
  const s=newGame({players:['nicholas','catherine','lenin','stalin'].map(persona=>({persona,bot:false}))});s.scenario=kind;s.round=7;
  s.players[0].cash=2400;s.players[0].bonusVotes=20;
  s.players[1].hand=['unproven','false-votes'];
  if(kind==='lawyer-deck'){s.players[0].position=2;arrive(s);}
  if(['swan-deck','swan-blizzard'].includes(kind)){s.players[0].position=4;s.phase='decision';s.decision={kind:'swan',card:SWAN.find(c=>c.id===(kind==='swan-blizzard'?'blizzard':'debates'))};}
  if(kind==='travel-deck'){s.players[0].position=22;s.phase='decision';s.decision={kind:'travel',card:TRAVEL.find(c=>c.id==='industry')};}
  return s;
 }
 if(['kolchak','milyukov','khrushchev','kerensky'].includes(kind)){
  const heroes=kind==='kerensky'?['nicholas','kerensky','kolchak']: [kind,...['catherine','nicholas','lenin'].filter(id=>id!==kind)];
  let s=newGame({players:heroes.map(persona=>({persona,bot:false}))});s.scenario=kind;
  if(kind==='kolchak')return reduce(s,{type:'ROLL',dice:[2,3]});
  if(kind==='milyukov'){s.players[0].position=4;s.phase='decision';s.decision={kind:'swan',card:SWAN.find(c=>c.id==='debates')};return s;}
  s.players[0].position=2;s.phase='decision';s.decision={kind:'lawyer',title:'Юрист',text:'Проверка способности на клетке «Юрист».'};
  if(kind==='kerensky')return reduce(s,{type:'LAW_SWAP',index:0});
  s.players[1].hand[0]='unproven';s.players[2].hand[0]='unproven';return s;
 }

 const s=newGame(kind==='multiplayer'?{players:['catherine','nicholas','lenin','stalin'].map(persona=>({persona,bot:false}))}:options);s.scenario=kind;
 if(kind==='multiplayer'){
  const ownership=[[[1,'headquarters'],[3,'headquarters'],[5,'base'],[45,'headquarters']],[[15,'headquarters'],[17,'headquarters'],[13,'headquarters'],[11,'regional_office'],[7,'base'],[9,'base']],[[31,'headquarters'],[33,'headquarters'],[35,'headquarters'],[19,'base'],[21,'base'],[23,'base']],[[25,'headquarters'],[27,'headquarters'],[29,'headquarters'],[37,'headquarters'],[39,'headquarters'],[41,'headquarters']]];
  ownership.forEach((cities,owner)=>cities.forEach(([position,level])=>s.regions[position]={owner,level}));
  s.players.forEach((p,i)=>{p.position=[5,15,21,39][i];p.cash=[2400,1800,1600,2100][i];});
  s.lastDice=[2,3];s.lastRoll={player:0,round:s.round,dice:[2,3],purpose:'move'};arrive(s);log(s,'Екатерина II: 2 + 3 = 5. Прибыла в свой Ярославль.');
 }
 if(kind==='airport'){s.players[0].position=6;s.players[0].airportPending=true;s.phase='airport';log(s,'Сценарий: точная остановка в аэропорту. Наступил следующий ход.');}
 if(kind==='yaroslavl'){s.players[0].position=5;s.regions[5]={owner:0,level:'base'};arrive(s);log(s,'Сценарий: Ярославль даёт 1% поддержки. Штаб стоит 250 млн ₽.');}
 if(kind==='rent'){s.players[0].position=5;s.regions[5]={owner:1,level:'headquarters',rentCollected:0};arrive(s);log(s,'Сценарий: остановка в городе соперника со штабом.');}
 return s;
}


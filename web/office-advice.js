import {
 CITY_BY_ID, TILE_BY_ID, actionPlayerId, winningCitySales, bankPrice, botInfrastructureAction, canChooseAirportTile, canHQ, canOffice,
 winningSwanPayments, catalogueCard, cityVotes, getVotes, incomingCityOffer, infrastructureLimit, infrastructureProtected, lapIncome, money, planMove,
 projectInfrastructure, tileName, viewerId, voteTarget
} from './engine.js';
import {routeBudget} from './city-budget.js';
import {cityAt} from './city-cases.js';
import {developmentShortfall} from './arrival-ui.js';

const cities=Object.values(CITY_BY_ID);
const infrastructure=Object.values(TILE_BY_ID).find(t=>t.kind==='infra').n;
const change=(before,after)=>before+'% → '+after+'%';
const steps=n=>n+(n<5?' шага':' шагов');
const place=(what,pos)=>what+' '+cityAt(pos);

// Only project a publicly known change of ownership or tier. In particular,
// never run a hypothetical roll, draw the next card or inspect a player's hand.
function projectedVotes(s,id,pos,level){
 const regions={...s.regions,[pos]:{owner:id,level}};
 return getVotes({players:s.players,regions},id);
}
export function officePurchaseVotes(state,position,actor=state.current){
 return projectedVotes(state,actor,position,'base');
}

// Once a headquarters would win, extra votes need not cost the player more.
function bestHQ(s){
 const remaining=voteTarget(s)-getVotes(s,s.current);
 const gain=c=>Math.min(remaining,cityVotes(s,c.position,s.current,'headquarters')-cityVotes(s,c.position));
 return cities.filter(c=>canHQ(s,c.position)).sort((a,b)=>
  gain(b)-gain(a)||a.headquarters_cost_million_rub-b.headquarters_cost_million_rub)[0];
}
function officeProject(s){
 const action=botInfrastructureAction(s);
 // Bot reserves are not a restriction on a player's purchase.
 if(action?.type==='END_TURN'){
  const city=bestHQ(s);
  if(city)return {type:'HQ',position:city.position};
 }
 if(action?.type==='HQ'&&projectedVotes(s,s.current,action.position,'headquarters')>=voteTarget(s)){
  return {...action,position:bestHQ(s).position};
 }
 return action;
}

function arrivalState(s,id,position,cash){
 const {persona,bonusVotes,swanDebts}=s.players[id],players=s.players.slice();
 players[id]={id,persona,bonusVotes,swanDebts,cash,position};
 return {players,current:id,regions:s.regions};
}

// Explain an empty list after checking all three actions for this player.
export function unavailableInfrastructure(s){
 const protectedRival=Object.keys(s.regions).some(pos=>s.regions[pos].owner!==s.current&&infrastructureProtected(s,pos));
 const base=cities.filter(c=>canHQ(s,c.position,true)).sort((a,b)=>a.headquarters_cost_million_rub-b.headquarters_cost_million_rub)[0];
 const compact=protectedRival?'Защита Кирова':'Нет действий';
 const text=protectedRival?'Киров защищает свои города в СЗФО':base?'Не хватает денег на штаб':'Нет доступных действий';
 const gap=base?'На штаб '+cityAt(base.position)+' не хватает '+money(base.headquarters_cost_million_rub-s.players[s.current].cash)+'.':'';
 const reason=protectedRival?'Киров защищает свои города в СЗФО от чужих объектов. '+(gap||'Других действий нет.'):
  gap||(Object.keys(s.regions).length?'Сейчас нет городов, где можно разместить объект, убрать чужой или построить штаб.':'Пока никто не открыл кампанию в городе. Объекты и штабы станут доступны позже.');
 return {blocked:true,text,compact,reason};
}

// An infrastructure stop can be a free takeover or have no legal action.
// Check the arriving player's own abilities and budget, including Start.
export function infrastructureForecast(s,pos,cash,id=s.current){
 if(TILE_BY_ID[pos]?.kind!=='infra')return {};
 const arrival=arrivalState(s,id,pos,cash);
 const action=officeProject({...arrival,phase:'decision',decision:{kind:'infrastructure'}});
 if(action.type==='END_TURN')return unavailableInfrastructure(arrival);
 const at=action.position,hq=action.type==='HQ';
 if(!hq&&(action.type!=='INFRA_PLACE'||!projectInfrastructure(s,id,at).takeover))return {};
 const votes=projectedVotes(s,id,at,hq?'headquarters':s.regions[at].level);
 const cost=hq?CITY_BY_ID[at].headquarters_cost_million_rub:0;
 if(votes<voteTarget(s))return hq?{text:'Можно построить штаб за '+money(cost),compact:'Штаб · '+money(cost)}:
  {text:'Возможен перехват '+cityAt(at),compact:'Возможен перехват'};
 const compact=hq?'Штаб даст победу':'Перехват даст победу';
 return {project:at,cost,votes,balance:cash-cost,text:CITY_BY_ID[at].city+' · '+compact,compact};
}

function destination(s,pos,income=0){
 const id=s.current,budget=routeBudget(s,pos,income);
 const offer={...budget,pos,income};
 if(budget.kind==='open'&&!budget.short){
  offer.level='base';
  offer.votes=officePurchaseVotes(s,pos);
 }else if(budget.kind==='event'&&TILE_BY_ID[pos]?.kind==='infra'){
  return {...offer,...infrastructureForecast(s,pos,budget.cash)};
 }else if(budget.kind==='owned'){
  const arrival=arrivalState(s,id,pos,budget.cash);
  const office=canOffice(arrival,pos);
  if(canHQ(arrival,pos)&&(!office||projectedVotes(s,id,pos,'headquarters')>=voteTarget(s)))offer.level='headquarters';
  else if(office)offer.level='regional_office';
  if(offer.level){
   offer.cost=CITY_BY_ID[pos][offer.level+'_cost_million_rub'];
   offer.balance=budget.cash-offer.cost;
   offer.votes=projectedVotes(s,id,pos,offer.level);
  }
 }
 return offer;
}

// A suggestion only opens a preview. The player still confirms every sale.
export function officeAdvice(s,viewer=viewerId(s)){
 const id=s.network?.viewer??viewer,p=s.players[id],pos=p.position;
 const votes=getVotes(s,id),goal=voteTarget(s);
 const mine=cities.filter(c=>s.regions[c.position]?.owner===id);
 const late=Math.max(votes/goal,p.cash/15000)>=.75;
 const note=(title,rows,action,actionLabel,target=null,short=title)=>({title,rows,action,actionLabel,target,short,late});
 const status=()=>note('До победы',[
  ['Набрать ещё',Math.max(0,goal-votes)+'%'],['Или накопить ещё',money(Math.max(0,15000-p.cash))]
 ],mine.length?'summary':'map',mine.length?'Мои города':'Открыть карту',null,'Цели кампании');
 if(s.phase==='finished')return note(s.winner===id?'Победа':'Итоги кампании',[
  ['Поддержка',votes+'%'],['Бюджет',money(p.cash)]
 ],'back','К итогам');
 if(id!==s.current||actionPlayerId(s)!==id||incomingCityOffer(s))return status();
 const kind=s.phase==='decision'?s.decision.kind:null;
 const ready=s.phase==='ready'&&!s.airportDice;
 const current=kind==='city'||kind==='owncity'?destination(s,pos):null;
 const repeat=s.extraRoll&&!s.cardChain&&!p.jail&&!p.skip&&!p.airportPending&&(current||kind==='end')&&!(current?.votes>=goal);
 // A double can reopen the bank, but the current city must be left first.
 if((ready||repeat)&&pos>=46&&p.cash+lapIncome(s)>=15000){
  return note('Победа на старте',[
   [current?'Без вложений':'Любой бросок','+'+money(lapIncome(s))],['Бюджет',money(p.cash+lapIncome(s))]
  ],'back',ready?'К броску':'К выбору',null,'Победа по бюджету');
 }
 const afterDouble=repeat?{players:s.players,regions:s.regions,current:id,phase:'ready',cityOffers:s.cityOffers}:s;
 const sales=winningCitySales(afterDouble);
 if(sales.length){
  const total=sales.reduce((sum,at)=>sum+bankPrice(s,at),0);
  return note(repeat?'Выкуп после дубля':'Победа по бюджету',[
   [sales.length===1?CITY_BY_ID[sales[0]].city:'Городов к продаже',sales.length===1?'+'+money(total):String(sales.length)],
   [repeat?'Победа без трат':'После выкупа',money(p.cash+total)]
  ],repeat?'back':'deals',repeat?'К выбору':'Посмотреть выкуп',sales[0],'Продажа даст победу');
 }

 function purchase({pos,votes:after,balance},label){
  const win=after>=goal;
  const name=CITY_BY_ID[pos].city,title=win?place('Победа',pos):name;
  const item=name.length<=6&&name.endsWith('а')?' '+name.slice(0,-1)+'ы':'';
  const short=win?'Покупка'+item+' даст победу':'Открытие кампании';
  return note(title.length>23?name:title,[['При покупке',change(votes,after)],['Останется',money(balance)]],
   'back',label,pos,short);
 }
 function building(pos,level,label){
  const city=CITY_BY_ID[pos],what=level==='headquarters'?'Штаб':'Отделение';
  const title=place(what,pos);
  const after=projectedVotes(s,id,pos,level),win=after>=goal;
  return note(title.length>23?city.city:title,[
   win?['Победа',change(votes,after)]:['Поддержка города',change(cityVotes(s,pos),cityVotes(s,pos,id,level))],
   [title.length>23?what:'Стоимость',money(city[level+'_cost_million_rub'])]
  ],label?'back':'city',label||(city.city.length<=11?'Открыть '+city.city.replace(/а$/,'у'):'Открыть город'),pos,
   win?what+' даст победу':title.length>23?'Развитие города':title);
 }
 const payment=(ready||repeat||kind==='end')&&winningSwanPayments(afterDouble);
 if(payment){
  const cards=payment.indices.map(i=>catalogueCard('swan',p.swanDebts[i]));
  const amounts={};
  for(const {penalty} of cards)amounts[penalty.votes]=(amounts[penalty.votes]||0)+1;
  const list=Object.entries(amounts).map(([v,n])=>(n>1?n+'×':'')+v+'%').join(' + ');
  const label=cards.length===1?cards[0].name:cards.length===p.swanDebts.length?'Все штрафы':list;
  return note(current?'Сохраните бюджет':'Победа по голосам',[
   ['«Мои карты»',label],['Оплатить '+money(payment.cost),change(votes,payment.after)]
  ],'back',current?'К выбору':'К полю',null,current?'Победа после дубля':'Победа по голосам');
 }
 if(kind==='moveChoice'||kind==='airportChoice'){
  const flight=kind==='airportChoice';
  const label=flight?'К выбору клетки':'Сравнить маршруты';
  const options=flight?[...cities.map(c=>c.position),infrastructure].filter(at=>canChooseAirportTile(s,at)).map(at=>destination(s,at)):
   [s.decision.steps,s.decision.steps*2].map(n=>{
    const route=planMove(pos,n);
    return {...destination(s,route.to,route.startPasses*lapIncome(s)),steps:n};
   });
  const rich=options.find(o=>o.kind==='victory');
  if(rich)return note('Победа на старте',[
   [steps(rich.steps)+' · Старт','+'+money(rich.income)],['Бюджет',money(rich.cash)]
  ],'back',label,null,'Победа по бюджету');
  // Prefer more support, but once both routes win, preserve the larger budget.
  const best=options.filter(o=>o.level||o.project).sort((a,b)=>a.votes>=goal&&b.votes>=goal?
   b.balance-a.balance||b.votes-a.votes:b.votes-a.votes||b.balance-a.balance)[0];
  if(best?.project)return note('Инфраструктура №'+best.pos,[
   [best.cost?'Штаб':'Перехват',CITY_BY_ID[best.project].city],
   [best.cost?'Победа за '+money(best.cost):'Победа',change(votes,best.votes)]
  ],'back',label,best.project,best.compact);
  if(!flight&&!(best?.votes>=goal)){
   const losses=options.filter(o=>o.rivalWins);
   if(losses.length===2)return note('Соперник победит',losses.map(o=>[CITY_BY_ID[o.pos].city,'+'+money(o.cost)]),
    'back',label,null,'Оба хода проигрышны');
   const loss=losses[0];
   if(loss)return note(CITY_BY_ID[loss.pos].city,[
    ['Плата сопернику',money(loss.cost)],['Его победа',money(s.players[s.regions[loss.pos].owner].cash+loss.cost)]
   ],'back',label,loss.pos,steps(loss.steps)+' до поражения');
  }
  if(best)return best.level==='base'?purchase(best,label):building(best.pos,best.level,label);
  if(!flight){
   const risk=options.find(o=>o.kind==='fee'||o.short);
   if(risk)return note(CITY_BY_ID[risk.pos].city,[
    [risk.kind==='fee'?'Плата сопернику':'Стоимость',money(risk.cost)],
    [risk.short?(risk.kind==='fee'?'Долг после визита':'Не хватает'):'Останется',money(Math.abs(risk.balance))]
   ],'back',label,risk.pos,'Проверьте расходы');
   return note('Два маршрута',options.map(o=>{
    const name=tileName(o.pos);
    return [CITY_BY_ID[o.pos]?.city||name[0]+name.slice(1).toLowerCase(),steps(o.steps)];
   }),'back',label,null,'Выберите маршрут');
  }
  return status();
 }
 if(current){
  if(current.level==='base')return purchase(current,'К выбору');
  if(current.level)return building(pos,current.level);
  const gap=current.short?{missing:-current.balance,cost:current.cost}:developmentShortfall(s,pos);
  if(gap)return note(CITY_BY_ID[pos].city,[['Стоимость',money(gap.cost)],['Не хватает',money(gap.missing)]],
   'back','К выбору',pos,'Не хватает средств');
 }
 const infra=officeProject(s);
 if(infra?.position!=null){
  const {type,position:at,target}=infra;
  if(type==='HQ')return building(at,'headquarters');
  const remove=type==='INFRA_REMOVE',actor=remove?target:id;
  const count=s.regions[at].infrastructure?.[actor]||0,limit=infrastructureLimit(s,actor);
  if(remove&&infrastructureProtected(s,at))return note(CITY_BY_ID[at].city,[
   ['Защита Кирова','Перехват закрыт'],['После сноса',String(count-1)]
  ],'back','К объектам',at,'Защита Кирова');
  return note(CITY_BY_ID[at].city,[
   [remove?'Чужие объекты':'Ваши объекты',count+' из '+limit],
   [remove?'После сноса':'До перехвата',remove?String(count-1):String(limit-count)]
  ],'back','К объектам',at,remove?'Защитите город':count===limit-1?'Возможен перехват':'Разместите объект');
 }
 if(ready){
  const best=bestHQ(s);
  if(best&&projectedVotes(s,id,best.position,'headquarters')>=goal)return building(best.position,'headquarters');
  // Prefer a reachable win over the nearest affordable example. No dice are sampled.
  let nearest;
  for(let n=2;n<=12;n++){
   const route=planMove(pos,n);
   const budget=routeBudget(s,route.to,route.startPasses*lapIncome(s));
   if(budget.kind!=='open'||budget.short)continue;
   const city=CITY_BY_ID[route.to].city,after=officePurchaseVotes(s,route.to);
   const candidate=note(city,[['Если выпадет '+n,change(votes,after)],[after>=goal?'Победа за':'Стоимость',money(budget.cost)]],
    'map','Найти на карте',route.to,'Город на пути');
   if(after>=goal)return candidate;
   nearest??=candidate;
  }
  if(best)return building(best.position,'headquarters');
  if(nearest)return nearest;
 }
 return status();
}

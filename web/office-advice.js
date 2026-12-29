import {
 CITY_BY_ID, actionPlayerId, winningCitySales, bankPrice, botInfrastructureAction, canChooseAirportTile, canHQ, canOffice,
 cityVotes, getVotes, infrastructureLimit, lapIncome, money, planMove, tileName, viewerId, voteTarget
} from './engine.js';
import {routeBudget} from './city-budget.js';
import {cityLocative} from './city-cases.js';
import {developmentShortfall} from './arrival-ui.js';

const cities=Object.values(CITY_BY_ID);
const change=(before,after)=>before+'% → '+after+'%';
const steps=n=>n+(n<5?' шага':' шагов');
const place=(what,pos)=>what+(cityLocative[pos].startsWith('Вл')?' во ':' в ')+cityLocative[pos];

// Only project a publicly known change of ownership or tier. In particular,
// never run a hypothetical roll, draw the next card or inspect a player's hand.
function projectedVotes(s,id,pos,level){
 const regions={...s.regions,[pos]:{owner:id,level}};
 return getVotes({players:s.players,regions},id);
}
export function officePurchaseVotes(state,position,actor=state.current){
 return projectedVotes(state,actor,position,'base');
}

function destination(s,pos,income=0){
 const id=s.current,budget=routeBudget(s,pos,income);
 const offer={...budget,pos,income};
 if(budget.kind==='open'&&!budget.short){
  offer.level='base';
  offer.votes=officePurchaseVotes(s,pos);
 }else if(budget.kind==='owned'){
  const players=s.players.slice();
  players[id]={persona:s.players[id].persona,cash:budget.cash};
  const arrival={players,current:id,regions:s.regions};
  if(canOffice(arrival,pos))offer.level='regional_office';
  else if(canHQ(arrival,pos))offer.level='headquarters';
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
 if(id!==s.current||actionPlayerId(s)!==id)return status();
 const sales=winningCitySales(s);
 if(sales.length){
  const total=sales.reduce((sum,at)=>sum+bankPrice(s,at),0);
  return note('Победа по бюджету',[
   [sales.length===1?CITY_BY_ID[sales[0]].city:'Городов к продаже',sales.length===1?'+'+money(total):String(sales.length)],
   ['После выкупа',money(p.cash+total)]
  ],'deals','Посмотреть выкуп',sales[0],'Продажа даст победу');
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
  const win=projectedVotes(s,id,pos,level)>=goal;
  return note(title.length>23?city.city:title,[
   ['Поддержка города',change(cityVotes(s,pos),cityVotes(s,pos,id,level))],
   [title.length>23?what:'Стоимость',money(city[level+'_cost_million_rub'])]
  ],label?'back':'city',label||(city.city.length<=11?'Открыть '+city.city.replace(/а$/,'у'):'Открыть город'),pos,
   win?what+' даст победу':title.length>23?'Развитие города':title);
 }
 const kind=s.phase==='decision'?s.decision.kind:null;
 if(kind==='moveChoice'||kind==='airportChoice'){
  const flight=kind==='airportChoice';
  const label=flight?'К выбору клетки':'Сравнить маршруты';
  const options=flight?cities.filter(c=>canChooseAirportTile(s,c.position)).map(c=>destination(s,c.position)):
   [s.decision.steps,s.decision.steps*2].map(n=>{
    const route=planMove(pos,n);
    return {...destination(s,route.to,route.startPasses*lapIncome(s)),steps:n};
   });
  const rich=options.find(o=>o.kind==='victory');
  if(rich)return note('Победа на старте',[
   [steps(rich.steps)+' · Старт','+'+money(rich.income)],['Бюджет',money(rich.cash)]
  ],'back',label,null,'Победа по бюджету');
  // Prefer more support, but once both routes win, preserve the larger budget.
  const best=options.filter(o=>o.level).sort((a,b)=>a.votes>=goal&&b.votes>=goal?
   b.balance-a.balance||b.votes-a.votes:b.votes-a.votes||b.balance-a.balance)[0];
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
 if(kind==='city'||kind==='owncity'){
  const offer=destination(s,pos);
  if(offer.level==='base')return purchase(offer,'К выбору');
  if(offer.level)return building(pos,offer.level);
  const gap=offer.short?{missing:-offer.balance,cost:offer.cost}:developmentShortfall(s,pos);
  if(gap)return note(CITY_BY_ID[pos].city,[['Стоимость',money(gap.cost)],['Не хватает',money(gap.missing)]],
   'back','К выбору',pos,'Не хватает средств');
 }
 const infra=botInfrastructureAction(s);
 if(infra?.position!=null){
  const {type,position:at,target}=infra;
  if(type==='HQ')return building(at,'headquarters');
  const remove=type==='INFRA_REMOVE',actor=remove?target:id;
  const count=s.regions[at].infrastructure?.[actor]||0,limit=infrastructureLimit(s,actor);
  return note(CITY_BY_ID[at].city,[
   [remove?'Чужие объекты':'Ваши объекты',count+' из '+limit],
   [remove?'После сноса':'До перехвата',remove?String(count-1):String(limit-count)]
  ],'back','К объектам',at,remove?'Защитите город':count===limit-1?'Возможен перехват':'Разместите объект');
 }
 if(s.phase==='ready'&&!s.airportDice){
  const best=mine.filter(c=>canHQ(s,c.position)).sort((a,b)=>{
   const gain=c=>cityVotes(s,c.position,id,'headquarters')-cityVotes(s,c.position);
   return gain(b)-gain(a)||a.headquarters_cost_million_rub-b.headquarters_cost_million_rub;
  })[0];
  if(best)return building(best.position,'headquarters');
  // Show the nearest feasible example before the roll. No dice are sampled.
  for(let n=2;n<=12;n++){
   const route=planMove(pos,n);
   const budget=routeBudget(s,route.to,route.startPasses*lapIncome(s));
   if(budget.kind!=='open'||budget.short)continue;
   const city=CITY_BY_ID[route.to].city;
   return note(city,[['Если выпадет '+n,change(votes,officePurchaseVotes(s,route.to))],['Стоимость',money(budget.cost)]],
    'map','Найти на карте',route.to,'Город на пути');
  }
 }
 return status();
}

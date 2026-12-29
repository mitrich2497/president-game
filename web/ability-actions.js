import {incomingCityOffer,winningCitySales,canSwapAfterCourt,actionPlayerId,lawsuitTargets,planMove,CITY_BY_ID,TILE_BY_ID,AIRPORTS,randomAirportAction,getVotes,voteTarget,cityVotes,canHQ,canOffice,infrastructureTurn,botInfrastructureAction,canSettleSwan,LAWYERS,cardChoice,lapIncome,DEBATE_BEATS} from './engine.js';

// Decisions use public board information and the bot's own cards only.
// The same policy is used by the application and by complete-game tests.
export function botAbilityAction(s,random=Math.random){
 const p=s.players[actionPlayerId(s)],d=s.decision;if(s.phase!=='decision')return null;
 if(d.kind==='moveChoice'){
  const score=steps=>{const route=planMove(p.position,steps),c=CITY_BY_ID[route.to],r=s.regions[route.to];
   if(p.cash+route.startPasses*lapIncome(s,p.id)>=15000)return 10000;
   return route.startPasses*4+(c?(!r?(p.cash+route.startPasses*lapIncome(s,p.id)>=c.acquisition_cost_million_rub?3:0):r.owner===p.id?2:-c.levels[r.level].money_million_rub/200):AIRPORTS.includes(route.to)?-1:route.to===24?-3:1);};
  return {type:'KOLCHAK_MOVE',double:score(d.steps*2)>score(d.steps)};
 }
 // Court choices use no opponent card information: the slot is chosen blindly.
 if(d.kind==='courtAccusation')return p.cash<300&&p.persona!=='stalin'?{type:'COURT_RESPONSE',accept:false}:{type:'COURT_RESPONSE',accept:true,index:Math.floor(random()*2)};
 if(d.kind==='reaction')return {type:'KERENSKY_RESPONSE',accept:true,index:Math.floor(random()*2)};
 if(d.kind==='lawyerSecond'){const targets=lawsuitTargets(s);return targets.length?{type:'LAW_SUE',target:targets[Math.floor(random()*targets.length)].id,index:Math.floor(random()*2)}:{type:'END_TURN'};}
 if(d.kind==='swan'&&p.persona==='milyukov'&&d.recipient===undefined&&(d.card.penalty||['penalty-die','sabotage'].includes(d.card.effect))){
  // Do not turn a penalty into a gift for Catherine I.
  const target=s.players.filter(x=>x.id!==p.id&&x.persona!=='catherine_i').sort((a,b)=>getVotes(s,b.id)/voteTarget(s)+b.cash/15000-getVotes(s,a.id)/voteTarget(s)-a.cash/15000)[0];
  if(target)return {type:'SWAN_PASS',target:target.id};
 }
 return null;
}
export function botTurnAction(s,random=Math.random){
 if(s.phase==='finished')return null;
 const offer=incomingCityOffer(s);
 if(offer){
  const {id,position,seller,price}=offer,city=CITY_BY_ID[position],region=s.regions[position];
  const value=city.acquisition_cost_million_rub+(region.level==='base'?0:city.headquarters_cost_million_rub)
   +(region.level==='regional_office'?city.regional_office_cost_million_rub:0);
  const projected={...s,regions:{...s.regions,[position]:{...region,owner:s.current}}};
  const accept=s.players[s.current].cash>=price&&s.players[seller].cash+price<15000
   &&(price<=value||getVotes(projected,s.current)>=voteTarget(s));
  return {type:'CITY_REPLY',id,accept};
 }
 if(s.phase==='airport')return randomAirportAction(random,s.airportMode);
 if(s.phase==='ready'&&s.airportDice)return {type:'AIRPORT_MOVE'};
 const p=s.players[actionPlayerId(s)],d=s.decision,votes=getVotes(s,p.id),target=voteTarget(s),die=()=>1+Math.floor(random()*6);
 const [position]=winningCitySales(s);
 if(position!==undefined)return {type:'CITY_BANK',position};
 const ability=botAbilityAction(s,random);if(ability)return ability;
 if(s.phase==='ready'||s.phase==='decision'&&d.kind==='end'){
  const index=(p.swanDebts||[]).findIndex((_,i)=>canSettleSwan(s,i));if(index>=0)return {type:'SWAN_SETTLE',index};
 }
 if(s.phase==='ready')return {type:'ROLL',dice:[die(),die()]};
 if(s.phase==='jailed')return p.persona==='lenin'?{type:'LENIN_CONTINUE'}:p.cash>=500?{type:'JAIL_PAY'}:{type:'JAIL_TRY',dice:[die(),die()]};
 if(d.kind==='debate'){
  if(d.stage==='target'){
   const rivals=s.players.filter(r=>r.id!==p.id).sort((a,b)=>getVotes(s,b.id)-getVotes(s,a.id));
   return {type:'DEBATE_TARGET',target:rivals[0].id};
  }
  if(d.stage==='pick'){
   // The authoritative local state includes the rival's choice. Do not inspect it.
   const strategies=Object.keys(DEBATE_BEATS);
   return {type:'DEBATE_PICK',strategy:strategies[Math.floor(random()*strategies.length)]};
  }
  if(d.stage==='result')return {type:'DEBATE_CONTINUE'};
  return {type:'DEBATE_ROLL',dice:[die(),die()]};
 }
 if(d.kind==='airportChoice'){
  // Compare only public, affordable gains. Infrastructure still allows a free move when funds are low.
  const cities=Object.values(CITY_BY_ID).filter(c=>!s.regions[c.position]&&c.acquisition_cost_million_rub<=p.cash);
  const score=c=>cityVotes(s,c.position,p.id,'base');
  cities.sort((a,b)=>score(b)-score(a)||a.acquisition_cost_million_rub-b.acquisition_cost_million_rub);
  const position=cities[0]?.position??Object.values(TILE_BY_ID).find(t=>t.kind==='infra').n;
  return {type:'AIRPORT_CHOOSE',position};
 }
 if(d.kind==='city'){const c=CITY_BY_ID[p.position];return p.cash>=c.acquisition_cost_million_rub?{type:'BUY'}:{type:'END_TURN'};}
 if(d.kind==='owncity'){
  const c=CITY_BY_ID[p.position],r=s.regions[p.position],win=level=>votes+cityVotes(s,p.position,p.id,level)-cityVotes(s,p.position,p.id,r.level)>=target;
  if(canOffice(s,p.position)&&(win('regional_office')||p.cash-c.regional_office_cost_million_rub>=600))return {type:'OFFICE',position:p.position};
  if(canHQ(s,p.position)&&(win('headquarters')||p.cash-c.headquarters_cost_million_rub>=300))return {type:'HQ',position:p.position};
 }
 if(infrastructureTurn(s))return botInfrastructureAction(s);
 if(d.kind==='swan'){
  const c=d.card;
  if(c.effect)return {type:'SWAN',accept:true};
  if(c.penalty){
   if(p.persona==='catherine_i')return {type:'SWAN',accept:p.cash+c.penalty.cash>=15000?true:votes+c.penalty.votes>=target?false:p.cash<600};
   return {type:'SWAN',accept:p.cash-c.penalty.cash>=400};
  }
  const f=p.persona==='catherine'?2:1,cost=(c.cost||0)*f,win=votes+(c.votes||0)*f>=target;
  return {type:'SWAN',accept:!cost||p.cash>=cost&&(win||p.cash-cost>=400)};
 }
 if(d.kind==='travel')return {type:'TRAVEL'};
 if(d.kind==='cardChoice'){
  const choices=cardChoice(s).filter(option=>!option.disabled),meaningful=choices.filter(option=>option.value!=='continue');
  let choice=(d.purpose==='freedom'?meaningful.find(option=>option.value.endsWith(':forward')&&Number(option.value.split(':')[0])===0):null)||meaningful[0]||choices[0];
  if(['penalty-die','sabotage'].includes(d.purpose)&&p.persona!=='catherine_i'&&p.cash-d.card.cash<500){
   choice=choices.find(option=>option.value!=='pay')||choice;
  }
  if(d.purpose==='vote-die'&&d.card.cost&&p.cash-d.card.cost*(p.persona==='catherine'?2:1)<400&&votes+d.card.votes*(p.persona==='catherine'?2:1)<target){
   choice=choices.find(option=>option.value==='continue')||choice;
  }
  return choice?{type:'CARD_CHOICE',value:choice.value}:null;
 }
 if(d.kind==='politicalSwap'||canSwapAfterCourt(s)){
  const index=p.hand.findIndex(id=>{
   const card=LAWYERS.find(c=>c.id===id);
   return card&&(card.payer==='defendant'||card.jail==='both'||card.bothLevy||d.kind==='politicalSwap'&&card.effect==='legal-infra');
  });
  if(d.kind==='politicalSwap')return {type:'POLITICAL_SWAP',index};
  return index<0?{type:'END_TURN'}:{type:'LAW_SWAP',index};
 }
 if(d.kind==='lawyer'){
  // A dangerous card is known to its owner. Never inspect a rival's hand.
  const unsafe=p.hand.findIndex(id=>LAWYERS.find(c=>c.id===id)?.payer==='defendant');
  if(unsafe>=0&&!['stalin','khrushchev'].includes(p.persona)&&random()<.3)return {type:'LAW_SWAP',index:unsafe};
  const rivals=lawsuitTargets(s);return {type:'LAW_SUE',index:Math.floor(random()*2),target:rivals[Math.floor(random()*rivals.length)].id};
 }
 return {type:'END_TURN'};
}

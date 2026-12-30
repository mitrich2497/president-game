import {CITY_BY_ID,reduce,cityVotes,getVotes,actionPlayerId,canHQ,canOffice,hasQueuedCard} from './engine.js';

// advanceTurn resolves pending cards before returning to a double or passing
// the turn. The queue names the recipients without revealing a future card.
export function endTurnLabel(s,fallback){
 if(hasQueuedCard(s))return 'Следующая карта';
 // On a delegated trip the original player's roll resumes, not the traveller's.
 if(s.cardChain?.borrowed)return fallback??'Завершить действие';
 const p=s.players[s.current];
 return s.extraRoll&&!p.airportPending&&!p.jail&&!p.skip
  ?(s.cardRoll?'Ход за дубль':'Бросить ещё раз'):fallback??'Завершить ход';
}

// Read-only forecasts use the same transition as the confirmed action. No
// synthetic numbers or ownership changes are introduced by the presentation.
export function arrivalCityOptions(s){
 const p=s.players[s.current],c=CITY_BY_ID[p.position],d=s.decision;
 if(s.phase!=='decision'||!c||!['city','owncity'].includes(d?.kind))return [];
 const actions=d.kind==='city'?[{type:'BUY',action:'buy',label:'Открыть кампанию',cost:c.acquisition_cost_million_rub}]:[
  ...(canHQ(s,p.position)?[{type:'HQ',action:'buildHQ',label:'Построить штаб',cost:c.headquarters_cost_million_rub}]:[]),
  ...(canOffice(s,p.position)?[{type:'OFFICE',action:'buildOffice',label:'Открыть отделение',cost:c.regional_office_cost_million_rub}]:[])
 ];
 return actions.map(a=>{
  try{const next=reduce(s,{type:a.type,position:p.position}),r=next.regions[p.position];return {...a,allowed:true,cash:next.players[p.id].cash,votes:getVotes(next,p.id),cityVotes:cityVotes(next,p.position),payment:c.levels[r.level].money_million_rub};}
  catch{return {...a,allowed:false,cash:p.cash,votes:getVotes(s,p.id),cityVotes:0,payment:0};}
 });
}

// Only explain a funding gap when all non-financial requirements are met.
export function developmentShortfall(s,position){
 const p=s.players[s.current],c=CITY_BY_ID[position];
 if(!c||s.phase!=='decision'||s.decision?.kind!=='owncity'||p.position!==position)return null;
 const hq=c.headquarters_cost_million_rub,office=c.regional_office_cost_million_rub;
 if(canHQ(s,position,true)&&p.cash<hq)return {action:'buildHQ',label:'Штаб',cost:hq,missing:hq-p.cash};
 if(!office||p.cash>=office)return null;
 const players=s.players.slice();
 players[s.current]={persona:p.persona,cash:office};
 return canOffice({current:s.current,regions:s.regions,players},position)?{action:'buildOffice',label:'Отделение',cost:office,missing:office-p.cash}:null;
}

export function arrivalKind(s){
 if(s.phase!=='decision')return null;
 const kind=s.decision?.kind;
 if(['swan','travel'].includes(kind))return kind;
 if(kind==='cardChoice'&&s.decision.deck==='travel'&&s.decision.purpose==='swap')return 'exchange';
 if(CITY_BY_ID[s.players[s.current].position]&&['city','owncity','end'].includes(kind))return 'city';
 return null;
}

export function arrivalIdentity(s,kind=arrivalKind(s)){
 if(!kind)return null;
 return [s.round,s.current,s.players[s.current].position,kind,s.decision?.card?.id||'',actionPlayerId(s)].join(':');
}

import {CITY_BY_ID,reduce,cityVotes,getVotes,actionPlayerId,canHQ,canOffice} from './engine.js';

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

export function arrivalKind(s){
 if(s.phase!=='decision')return null;
 const kind=s.decision?.kind;
 if(['swan','travel'].includes(kind))return kind;
 if(kind==='cardChoice'&&s.decision.deck==='travel'&&s.decision.purpose==='swap')return 'exchange';
 if(CITY_BY_ID[s.players[s.current].position]&&['city','owncity','end'].includes(kind))return 'city';
 return null;
}

export function arrivalIdentity(s){
 const kind=arrivalKind(s);if(!kind)return null;
 return [s.round,s.current,s.players[s.current].position,kind,s.decision?.card?.id||'',actionPlayerId(s)].join(':');
}

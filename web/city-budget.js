import {CITY_BY_ID,cityFee,money} from './engine.js';

// Forecast only the known route payment and city cost. A move is legal even
// when opening a campaign at the destination is unaffordable.
export function routeBudget(s,position,income=0,actor=s.current){
 const player=s.players[actor],cash=player.cash+income;
 const city=CITY_BY_ID[position],region=s.regions[position];
 if(income&&cash>=15000)return {kind:'victory',cash,label:'Победа по бюджету'};
 if(!city)return {kind:'event',cash};
 if(region?.owner===player.id)return {kind:'owned',cash,label:'Ваш город'};
 const cost=region?cityFee(s,position):city.acquisition_cost_million_rub;
 const balance=cash-cost,short=balance<0;
 // A fee is paid even if it puts the visitor in debt. It may settle the race.
 const rivalWins=!!region&&s.players[region.owner].cash+cost>=15000;
 const label=rivalWins?'Победа соперника':short?(region?'Долг ':'Не хватает ')+money(-balance):'Останется '+money(balance);
 return {kind:region?'fee':'open',cash,cost,balance,short,rivalWins,label};
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,CITY_BY_ID,cityFee,cityVotes,getVotes,money} from '../web/engine.js';
import {turnBrief} from '../web/turn-brief.js';
import {parseCampaign} from '../web/storage.js';

const brief=s=>turnBrief(s,{icon:()=>''});
function stop(city,persona='nicholas'){
 const s=newGame({players:[persona,'kolchak'].map(persona=>({persona,bot:false}))});
 s.phase='decision';s.decision={kind:'owncity',position:city.position};
 s.regions[city.position]={owner:0,level:'base',rentCollected:500};
 Object.assign(s.players[0],{cash:14500.5,position:city.position,bonusVotes:9});
 return s;
}

test('Both proposals show the actual new totals, including half millions, Siberian bonus and penalties',()=>{
 let compared=0,dual=0;
 for(const c of Object.values(CITY_BY_ID)){
  for(const persona of ['nicholas','elizabeth']){
   for(const debt of [false,true]){
    const s=stop(c,persona);
    if(debt)Object.assign(s.players[0],{swanDebts:['blizzard','leak'],bonusVotes:0});
    const snapshot=structuredClone(s),html=brief(s);
    const cards=[...html.matchAll(/<button[^>]+class="cp-project"[^>]+data-action="(buildOffice|buildHQ)"[^>]+>[\s\S]*?<\/button>/g)];
    const both=persona==='nicholas'&&!!c.regional_office_cost_million_rub;
    if(both)dual++;
    assert.equal(cards.length,both?2:1);
    for(const [card,action] of cards){
     const result=reduce(s,{type:action==='buildHQ'?'HQ':'OFFICE',position:c.position});
     assert.ok(card.includes('Голоса города '+cityVotes(result,c.position)+'%'));
     for(const [label,value] of [['Голоса',getVotes(result,0)+'%'],['Бюджет',money(result.players[0].cash)],['Плата',money(cityFee(result,c.position))]]){
      assert.ok(card.includes(`<small>${label}</small><b>${value}</b>`),action+' '+persona+' '+c.city+' '+value);
     }
     assert.ok(card.includes(money(s.players[0].cash-result.players[0].cash)));
     compared++;
    }
    assert.deepEqual(s,snapshot);
   }
  }
 }
 assert.equal(dual,16);
 assert.equal(compared,112);
});

test('Forecast, confirmation and end controls remain inactive for the wrong seat and busy state',()=>{
 const s=stop(CITY_BY_ID[47]);
 for(const [viewer,connected,busy] of [[1,true,false],[0,false,false],[0,true,true]]){
  s.network={viewer,connected};
  const cards=turnBrief(s,{icon:()=>'',busy}).match(/<button[^>]+data-action="(?:buildHQ|buildOffice|end)"[^>]*>/g);
  assert.equal(cards.length,3);
  assert.ok(cards.every(button=>button.includes('disabled')));
 }
});

test('Funding gap, occupied building site, district prerequisites and max level are distinct',()=>{
 const s=stop(CITY_BY_ID[1],'lenin');
 const region=s.regions[1];
 s.players[0].cash=999.5;
 assert.match(brief(s),/Не хватает 0,5 млн ₽/);
 region.infrastructure={1:1};
 assert.match(brief(s),/Чужие объекты/);
 assert.doesNotMatch(brief(s),/Не хватает|data-action="buildHQ"/);
 region.infrastructure={};region.level='headquarters';
 assert.match(brief(s),/Штабы в округе · 1 из 3/);
 for(const pos of [3,5])s.regions[pos]={owner:0,level:'headquarters'};
 assert.match(brief(s),/Не хватает 1,0005 млрд ₽/);
 s.players[0].cash=2000;
 assert.match(brief(s),/data-action="buildOffice"/);
 const done=reduce(s,{type:'OFFICE',position:1});
 done.decision=s.decision;
 assert.match(brief(done),/Отделение открыто/);
});

test('A receipt from an occupied city only shows a payment once, restored saves keep the real recipient and balance',()=>{
 const s=newGame({players:['lenin','kolchak'].map(persona=>({persona,bot:false}))});
 s.players[0].cash=950;
 s.regions[3]={owner:1,level:'base',rentCollected:0};
 const landing=reduce(s,{type:'ROLL',dice:[2,1]});
 const restored=parseCampaign(JSON.stringify(landing));
 assert.ok(restored);
 const html=brief(restored);
 assert.match(html,/data-kind="rent"/);
 assert.ok(html.includes(s.players[1].name));
 assert.ok(html.includes('−'+money(cityFee(restored,3))));
 assert.ok(html.includes('Бюджет '+money(restored.players[0].cash)));
 assert.doesNotMatch(html,/data-action="(?:buy|buildHQ|buildOffice)"/);
 restored.decision={kind:'end',title:'Привал',text:'Отдохните.'};
 assert.doesNotMatch(brief(restored),/data-kind="rent"/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,reduce,cardChoice,PERSONAS,cityFee,money,infrastructureLimit,getVotes} from '../web/engine.js';
import {deckEventContent} from '../web/deck-ui.js';
import {parseCampaign} from '../web/storage.js';

function land(hero,card='construction'){
 const s=newGame({players:[hero,...['nicholas','lenin','kolchak'].filter(id=>id!==hero)].map(persona=>({persona,bot:false}))});
 s.decks.swan=[card];
 const rolled=reduce(s,{type:'ROLL',dice:[2,2]});
 return rolled.decision.kind==='moveChoice'?reduce(rolled,{type:'KOLCHAK_MOVE',double:false}):rolled;
}
const accept=s=>reduce(s,{type:'SWAN',accept:true});
const choose=(s,value)=>reduce(s,{type:'CARD_CHOICE',value});
const plain=s=>s.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');

test('Opening and closing a headquarters forecast visible support including a previous penalty',()=>{
 for(const [id,level] of [['hq-boom','base'],['sabotage','headquarters']]){
  const s=land('lenin',id);
  s.regions[19]={owner:0,level};
  s.players[0].swanDebts=['blizzard'];
  const pick=accept(s),result=choose(pick,'19');
  const shown=plain(deckEventContent(pick));
  assert.ok(shown.includes('Поддержка '+getVotes(pick,0)+' → '+getVotes(result,0)+'%'),shown);
  assert.equal(getVotes(result,0),level==='base'?1:0);
 }
});

test('Printed building count, progress and takeover agree with real execution, including both candidate bonuses',()=>{
 let compared=0;
 for(const id of Object.keys(PERSONAS)){
  for(const key of ['construction','development']){
   const s=land(id,key);
   const limit=infrastructureLimit(s,0);
   for(let placed=0;placed<limit;placed++){
    s.regions[15]={owner:1,level:'headquarters',rentCollected:2750,...(placed?{infrastructure:{0:placed}}:{})};
    const pick=accept(s),copy=JSON.stringify(pick);
    const html=deckEventContent(pick);
    assert.equal(JSON.stringify(pick),copy);
    assert.ok(parseCampaign(copy));
    const actual=choose(pick,'15'),city=actual.regions[15];
    const change=city.owner===0;
    assert.equal(html.includes('Перехват'),change,id+' '+key+' '+placed);
    assert.ok(html.includes(placed+' → '+(change?limit:city.infrastructure[0])+' из '+limit));
    assert.ok(html.includes('Санкт-Петербург'));
    assert.ok(html.includes(money(cityFee(pick,15))));
    assert.ok(html.includes('2,75 млрд ₽'));
    assert.equal(city.rentCollected,change?0:2750);
    assert.equal(city.level,'headquarters');
    compared++;
   }
  }
 }
 assert.equal(compared,(Object.keys(PERSONAS).length*3-1)*2);
});

test('Passing a card uses the recipient’s projects rather than the sender’s',()=>{
 const s=land('milyukov');
 s.regions[3]={owner:2,level:'base',infrastructure:{1:2},rentCollected:20,rentPartial:true};
 const pick=accept(reduce(s,{type:'SWAN_PASS',target:1}));
 assert.equal(pick.decision.actor,1);
 pick.network={connected:true,viewer:0};
 assert.match(deckEventContent(pick),/data-value="3" disabled/);
 pick.network.viewer=1;
 const html=deckEventContent(pick);
 assert.doesNotMatch(html,/data-value="3" disabled/);
 assert.match(html,/2 → 3 из 3/);
 assert.match(html,/С обновления/);
 assert.match(html,/Перехват/);
 assert.equal(choose(pick,'3').regions[3].owner,1);
});

test('Free and closed headquarters preview the new fee. A removal keeps different builders separate',()=>{
 for(const card of ['hq-boom','reinforcement','sabotage','cleanup']){
  const s=land('nicholas',card);
  s.regions[19]={owner:0,level:card==='sabotage'?'headquarters':'base',rentCollected:500};
  if(card==='cleanup')s.regions[19].infrastructure={1:1,2:2};
  const pick=accept(s),html=deckEventContent(pick);
  assert.match(html,/data-action="reviewCard"/);
  assert.equal(cardChoice(pick).length,html.match(/data-action="cardChoice"/g).length);
  if(card==='cleanup'){
   for(const [target,n] of [[1,1],[2,2]]){
    assert.ok(html.includes(s.players[target].name));
    assert.ok(html.includes(n+' → '+(n-1)));
    assert.equal(choose(pick,'19:'+target).players[target].jail,3);
   }
  }else{
   const next=choose(pick,'19');
   assert.ok(plain(html).includes('Новая плата '+money(cityFee(next,19))));
  }
 }
});
